/* Notas: cuaderno con lápiz, texto, formas, imágenes y sellos clínicos.
   Todo vive en IndexedDB de este dispositivo; nada se envía a ningún servidor. */
(function () {
  const W = 794, ALTO = 1123; // A4 a 96 ppp: todas las coordenadas van en estas unidades
  const FUENTE = 'system-ui, -apple-system, "Segoe UI", sans-serif';
  const TINTAS = ['#0f172a', '#1d4ed8', '#dc2626', '#15803d', '#9333ea', '#c2410c'];
  const MARCAS = ['#facc15', '#4ade80', '#38bdf8', '#f472b6'];
  const PORTADAS = ['#0f766e', '#1d4ed8', '#9333ea', '#be123c', '#b45309', '#334155'];
  const MAX_PDF = 60;

  /* ---------- Hojas ---------- */
  const PAPELES = {
    rayado: 'Rayada', cuadricula: 'Cuadrícula', puntos: 'Puntos', blanco: 'Blanca',
    soap: 'Ronda (SOAP)', sbar: 'Entrega de turno (SBAR)', pendientes: 'Pendientes', cornell: 'Estudio (Cornell)',
  };
  const BANDAS = {
    soap: [['S', 'Subjetivo: qué refiere'], ['O', 'Objetivo: signos vitales, examen, laboratorios'], ['A', 'Análisis: problemas y diagnósticos'], ['P', 'Plan: tratamiento, estudios, controles']],
    sbar: [['S', 'Situación: qué pasa ahora'], ['B', 'Antecedentes: motivo de ingreso, historia, alergias'], ['A', 'Evaluación: qué creo que tiene, gravedad'], ['R', 'Recomendación: qué falta y qué vigilar']],
  };

  function dibujaPapel(c, id, alto) {
    c.fillStyle = '#fff';
    c.fillRect(0, 0, W, alto);
    const raya = (x1, y1, x2, y2, color = '#cbd5e1', w = 1) => { c.strokeStyle = color; c.lineWidth = w; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke(); };
    const letra = (t, x, y, s, color = '#0f766e', peso = 700) => { c.fillStyle = color; c.font = `${peso} ${s}px ${FUENTE}`; c.textBaseline = 'alphabetic'; c.fillText(t, x, y); };
    if (id === 'rayado') {
      for (let y = 96; y < alto - 30; y += 32) raya(0, y, W, y, '#dbe4ee');
      raya(72, 0, 72, alto, '#fca5a5');
    } else if (id === 'cuadricula') {
      for (let y = 28; y < alto; y += 28) raya(0, y, W, y, '#e2e8f0');
      for (let x = 28; x < W; x += 28) raya(x, 0, x, alto, '#e2e8f0');
    } else if (id === 'puntos') {
      c.fillStyle = '#94a3b8';
      for (let y = 28; y < alto; y += 28) for (let x = 28; x < W; x += 28) c.fillRect(x - 1, y - 1, 2, 2);
    } else if (BANDAS[id]) {
      letra('Cama:', 40, 56, 16); letra('Iniciales:', 230, 56, 16); letra('Fecha y hora:', 460, 56, 16);
      const h = (alto - 110) / 4;
      BANDAS[id].forEach(([l, t], i) => {
        const y = 80 + i * h;
        raya(40, y, W - 40, y, '#0f766e', 1.5);
        letra(l, 40, y + 38, 34); letra(t, 80, y + 24, 13, '#475569', 500);
      });
    } else if (id === 'pendientes') {
      letra('Pendientes del turno', 40, 54, 24); letra('Cama', 90, 92, 13, '#475569'); letra('Qué falta', 170, 92, 13, '#475569'); letra('Hora', W - 110, 92, 13, '#475569');
      raya(40, 100, W - 40, 100, '#0f766e', 1.5);
      for (let y = 144; y < alto - 30; y += 44) {
        raya(40, y, W - 40, y);
        c.strokeStyle = '#64748b'; c.lineWidth = 1.5; c.strokeRect(48, y - 32, 20, 20);
      }
      raya(155, 100, 155, alto - 40, '#e2e8f0'); raya(W - 125, 100, W - 125, alto - 40, '#e2e8f0');
    } else if (id === 'cornell') {
      const pie = alto - 210;
      letra('Tema:', 40, 52, 18);
      raya(40, 72, W - 40, 72, '#0f766e', 1.5); raya(240, 72, 240, pie, '#0f766e', 1.5); raya(40, pie, W - 40, pie, '#0f766e', 1.5);
      letra('Preguntas y claves', 40, 94, 13, '#475569', 500); letra('Apuntes', 256, 94, 13, '#475569', 500); letra('Resumen con tus palabras', 40, pie + 24, 13, '#475569', 500);
      for (let y = 134; y < pie - 10; y += 32) raya(256, y, W - 40, y, '#e2e8f0');
    }
  }

  /* ---------- Sellos clínicos (dibujados en una caja de 100 × 100) ---------- */
  const SELLOS = {
    torax: { t: 'Pulmones', d: 'M50 4V28L42 38M50 28L58 38M38 20C20 28 9 60 11 88C24 93 37 85 42 78C45 60 45 33 38 20ZM62 20C80 28 91 60 89 88C76 93 63 85 58 78C55 60 55 33 62 20Z' },
    abdomen: { t: 'Abdomen', d: 'M20 4C9 35 9 65 24 96M80 4C91 35 91 65 76 96M38 6V94M62 6V94M13 36H87M14 66H86M47 51a3 3 0 1 0 6 0a3 3 0 1 0 -6 0' },
    reflejos: { t: 'Muñeco de reflejos', d: 'M42 13a8 8 0 1 0 16 0a8 8 0 1 0 -16 0M50 21V56M50 30L24 44M50 30L76 44M50 56L36 76V97H29M50 56L64 76V97H71' },
    hemograma: { t: 'Hemograma', d: 'M30 50H70M10 12L30 50L10 88M90 12L70 50L90 88', l: [[3, 52, 'Leu'], [45, 30, 'Hb'], [43, 76, 'Hto'], [80, 52, 'Plaq']] },
    quimica: { t: 'Química', d: 'M2 50H78M27 14V86M53 14V86M78 50L96 16M78 50L96 84', l: [[8, 24, 'Na'], [8, 84, 'K'], [34, 24, 'Cl'], [31, 84, 'HCO₃'], [59, 24, 'BUN'], [59, 84, 'Cr'], [87, 53, 'Glu']] },
    casilla: { t: 'Casilla', d: 'M12 12H88V88H12Z' },
    visto: { t: 'Hecho', d: 'M12 55L38 82L90 18' },
    alerta: { t: 'Alerta', d: 'M50 8L95 90H5ZM50 36V62M50 74V77' },
  };
  const FORMAS = { linea: ['Línea', 'fa-minus'], flecha: ['Flecha', 'fa-arrow-right-long'], rect: ['Rectángulo', 'fa-square'], elipse: ['Círculo', 'fa-circle'] };

  /* ---------- Geometría de cada elemento ----------
     p lápiz · h resaltador {c,w,d:[x,y,presión…]} · f forma {f,c,w,x,y,x2,y2}
     t texto {x,y,w,s,c,t} · i imagen {x,y,w,h,src} · s sello {s,c,x,y,w} */
  const medidor = document.createElement('canvas').getContext('2d');
  const lineasDe = new WeakMap();
  function lineas(it) {
    if (lineasDe.has(it)) return lineasDe.get(it);
    medidor.font = `${it.s}px ${FUENTE}`;
    const sale = [];
    for (const parrafo of it.t.split('\n')) {
      let l = '';
      for (let palabra of parrafo.split(' ')) {
        const junto = l ? `${l} ${palabra}` : palabra;
        if (medidor.measureText(junto).width <= it.w) { l = junto; continue; }
        if (l) sale.push(l);
        // una palabra más ancha que la caja se parte por letras
        while (palabra.length > 1 && medidor.measureText(palabra).width > it.w) {
          let n = palabra.length - 1;
          while (n > 1 && medidor.measureText(palabra.slice(0, n)).width > it.w) n--;
          sale.push(palabra.slice(0, n));
          palabra = palabra.slice(n);
        }
        l = palabra;
      }
      sale.push(l);
    }
    sale.ancho = Math.max(it.s, ...sale.map((l) => medidor.measureText(l).width));
    lineasDe.set(it, sale);
    return sale;
  }

  function puntos(it) {
    if (it.d) { const r = []; for (let i = 0; i < it.d.length; i += 3) r.push([it.d[i], it.d[i + 1]]); return r; }
    const { x, y, x2, y2 } = it;
    if (it.f === 'rect') return [[x, y], [x2, y], [x2, y2], [x, y2], [x, y]];
    if (it.f === 'elipse') return Array.from({ length: 33 }, (_, i) => { const a = i / 32 * 2 * Math.PI; return [(x + x2) / 2 + Math.cos(a) * (x2 - x) / 2, (y + y2) / 2 + Math.sin(a) * (y2 - y) / 2]; });
    return [[x, y], [x2, y2]];
  }

  function caja(it) {
    if (it.k === 't') { const l = lineas(it); return [it.x, it.y, it.x + l.ancho, it.y + l.length * it.s * 1.35]; }
    if (it.k === 'i') return [it.x, it.y, it.x + it.w, it.y + it.h];
    if (it.k === 's') return [it.x, it.y, it.x + it.w, it.y + it.w];
    const m = it.w / 2, r = [Infinity, Infinity, -Infinity, -Infinity];
    for (const [x, y] of puntos(it)) { r[0] = Math.min(r[0], x - m); r[1] = Math.min(r[1], y - m); r[2] = Math.max(r[2], x + m); r[3] = Math.max(r[3], y + m); }
    return r;
  }
  const cajaDe = (its) => its.map(caja).reduce((a, b) => [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[2], b[2]), Math.max(a[3], b[3])]);

  function toca(it, x, y, r) {
    if (it.k === 't' || it.k === 'i' || it.k === 's') { const b = caja(it); return x >= b[0] && x <= b[2] && y >= b[1] && y <= b[3]; }
    const max = r + it.w / 2, ps = puntos(it);
    if (ps.length === 1) return Math.hypot(x - ps[0][0], y - ps[0][1]) <= max;
    return ps.some(([x2, y2], i) => {
      if (!i) return false;
      const [x1, y1] = ps[i - 1], dx = x2 - x1, dy = y2 - y1;
      const t = Math.max(0, Math.min(1, ((x - x1) * dx + (y - y1) * dy) / (dx * dx + dy * dy || 1)));
      return Math.hypot(x - x1 - t * dx, y - y1 - t * dy) <= max;
    });
  }

  // Los elementos nunca se modifican: mover o escalar crea otro (así deshacer solo guarda la lista)
  function escalar(it, f, ox, oy, dx = 0, dy = 0) {
    const X = (x) => ox + (x - ox) * f + dx, Y = (y) => oy + (y - oy) * f + dy;
    if (it.d) return { ...it, w: it.w * f, d: it.d.map((v, i) => (i % 3 === 0 ? X(v) : i % 3 === 1 ? Y(v) : v)) };
    const n = { ...it, x: X(it.x), y: Y(it.y) };
    if (it.k === 'f') return { ...n, x2: X(it.x2), y2: Y(it.y2) };
    n.w = it.w * f;
    if (it.k === 't') n.s = it.s * f;
    if (it.k === 'i') n.h = it.h * f;
    return n;
  }
  const mover = (it, dx, dy) => escalar(it, 1, 0, 0, dx, dy);
  // Al arrastrar siempre queda un trozo dentro de la hoja: nada se puede perder fuera
  const tope = (b, dx, dy, alto) => [Math.max(40 - b[2], Math.min(W - 40 - b[0], dx)), Math.max(40 - b[3], Math.min(alto - 40 - b[1], dy))];

  function dentro([x, y], poli) {
    let si = false;
    for (let i = 0, j = poli.length - 1; i < poli.length; j = i++) {
      const [xi, yi] = poli[i], [xj, yj] = poli[j];
      if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) si = !si;
    }
    return si;
  }

  /* ---------- Dibujo ---------- */
  const fotos = new Map();
  function foto(src, listo) {
    let f = fotos.get(src);
    if (!f) {
      f = { img: new Image() };
      f.lista = new Promise((ok) => { f.img.onload = () => { f.ok = true; ok(); }; f.img.onerror = () => ok(); });
      f.img.src = src;
      fotos.set(src, f);
    }
    if (!f.ok && listo) f.lista.then(() => f.ok && listo());
    return f;
  }

  function dibujaTrazo(c, it) {
    const d = it.d, n = d.length / 3;
    c.strokeStyle = c.fillStyle = it.c;
    if (n === 1) { c.beginPath(); c.arc(d[0], d[1], it.w / 2, 0, 7); c.fill(); return; }
    const medio = (i) => [(d[i * 3] + d[i * 3 + 3]) / 2, (d[i * 3 + 1] + d[i * 3 + 4]) / 2];
    const pareja = it.k === 'h' || d.every((v, i) => i % 3 !== 2 || v === d[2]);
    c.lineWidth = it.w;
    c.beginPath(); c.moveTo(d[0], d[1]);
    let [ax, ay] = [d[0], d[1]];
    for (let i = 1; i < n; i++) {
      const [mx, my] = i < n - 1 ? medio(i) : [d[i * 3], d[i * 3 + 1]];
      if (!pareja) { c.beginPath(); c.moveTo(ax, ay); c.lineWidth = it.w * (0.35 + 1.3 * d[i * 3 + 2]); }
      c.quadraticCurveTo(d[i * 3], d[i * 3 + 1], mx, my);
      if (!pareja) c.stroke();
      [ax, ay] = [mx, my];
    }
    if (pareja) c.stroke();
  }

  function dibujaItem(c, it, listo) {
    c.save();
    c.lineCap = c.lineJoin = 'round';
    if (it.k === 'p') dibujaTrazo(c, it);
    else if (it.k === 'h') { c.globalAlpha = 0.45; c.globalCompositeOperation = 'multiply'; dibujaTrazo(c, it); }
    else if (it.k === 'f') {
      c.strokeStyle = it.c; c.lineWidth = it.w;
      c.beginPath(); puntos(it).forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
      if (it.f === 'flecha') {
        const a = Math.atan2(it.y2 - it.y, it.x2 - it.x), l = 8 + it.w * 3;
        for (const g of [-0.5, 0.5]) { c.moveTo(it.x2, it.y2); c.lineTo(it.x2 - l * Math.cos(a + g), it.y2 - l * Math.sin(a + g)); }
      }
      c.stroke();
    } else if (it.k === 't') {
      c.fillStyle = it.c; c.font = `${it.s}px ${FUENTE}`; c.textBaseline = 'middle';
      lineas(it).forEach((l, i) => c.fillText(l, it.x, it.y + (i + 0.5) * it.s * 1.35));
    } else if (it.k === 'i') {
      const f = foto(it.src, listo);
      if (f.ok) c.drawImage(f.img, it.x, it.y, it.w, it.h);
    } else if (it.k === 's') {
      const s = SELLOS[it.s];
      c.translate(it.x, it.y); c.scale(it.w / 100, it.w / 100);
      c.strokeStyle = it.c; c.lineWidth = it.w < 80 ? 6 : 1.6;
      c.stroke(new Path2D(s.d));
      c.fillStyle = '#64748b'; c.font = `7px ${FUENTE}`; c.textBaseline = 'alphabetic';
      (s.l || []).forEach(([x, y, t]) => c.fillText(t, x, y));
    }
    c.restore();
  }

  function dibujaPagina(c, pag, k, listo, sin) {
    c.setTransform(k, 0, 0, k, 0, 0);
    dibujaPapel(c, pag.papel, pag.alto);
    if (pag.fondo) { const f = foto(pag.fondo, listo); if (f.ok) c.drawImage(f.img, 0, 0, W, pag.alto); }
    for (const it of pag.items) if (!sin || !sin.includes(it)) dibujaItem(c, it, listo);
  }

  async function lienzo(pag, ancho) {
    await Promise.all([pag.fondo, ...pag.items.map((i) => i.src)].filter(Boolean).map((s) => foto(s).lista));
    const cv = document.createElement('canvas');
    cv.width = ancho; cv.height = Math.round(ancho * pag.alto / W);
    dibujaPagina(cv.getContext('2d'), pag, ancho / W);
    return cv;
  }

  /* ---------- PDF: una imagen JPEG por hoja ---------- */
  function armaPdf(hojas, titulo) {
    const enc = new TextEncoder(), partes = [], pos = [];
    let largo = 0;
    const pon = (x) => { const b = typeof x === 'string' ? enc.encode(x) : x; partes.push(b); largo += b.length; };
    const obj = (n, cuerpo, datos) => {
      pos[n] = largo;
      pon(`${n} 0 obj\n${cuerpo}\n`);
      if (datos) { pon('stream\n'); pon(datos); pon('\nendstream\n'); }
      pon('endobj\n');
    };
    const hex = 'FEFF' + [...Array(titulo.length).keys()].map((i) => titulo.charCodeAt(i).toString(16).padStart(4, '0')).join('');
    pon('%PDF-1.4\n%\u00e2\u00e3\n');
    obj(1, '<< /Type /Catalog /Pages 2 0 R >>');
    obj(2, `<< /Type /Pages /Count ${hojas.length} /Kids [${hojas.map((_, i) => `${4 + i * 3} 0 R`).join(' ')}] >>`);
    obj(3, `<< /Title <${hex}> /Producer (ADROOSIS) >>`);
    hojas.forEach((h, i) => {
      const n = 4 + i * 3, a = 595.28, b = (a * h.alto / h.ancho).toFixed(2), dib = enc.encode(`q ${a} 0 0 ${b} 0 0 cm /I Do Q`);
      obj(n, `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${a} ${b}] /Resources << /XObject << /I ${n + 1} 0 R >> >> /Contents ${n + 2} 0 R >>`);
      obj(n + 1, `<< /Type /XObject /Subtype /Image /Width ${h.ancho} /Height ${h.alto} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${h.jpg.length} >>`, h.jpg);
      obj(n + 2, `<< /Length ${dib.length} >>`, dib);
    });
    const xref = largo;
    pon(`xref\n0 ${pos.length}\n0000000000 65535 f \n${pos.slice(1).map((p) => `${String(p).padStart(10, '0')} 00000 n \n`).join('')}`);
    pon(`trailer\n<< /Size ${pos.length} /Root 1 0 R /Info 3 0 R >>\nstartxref\n${xref}\n%%EOF`);
    const todo = new Uint8Array(largo);
    let p = 0;
    for (const b of partes) { todo.set(b, p); p += b.length; }
    return todo;
  }
  const blobDe = (cv, calidad) => new Promise((ok, no) => cv.toBlob((b) => (b ? ok(b) : no(new Error('sin imagen'))), 'image/jpeg', calidad));
  async function pdfDe(nota) {
    const hojas = [];
    for (const pag of nota.paginas) {
      const cv = await lienzo(pag, 1588);
      hojas.push({ ancho: cv.width, alto: cv.height, jpg: new Uint8Array(await (await blobDe(cv, 0.88)).arrayBuffer()) });
    }
    return new Blob([armaPdf(hojas, nota.titulo)], { type: 'application/pdf' });
  }

  /* ---------- Archivo editable: lo que llega de fuera se revisa campo por campo ---------- */
  const hoja = (papel, alto = ALTO) => ({ papel, alto, items: [] });
  const nueva = (titulo, papel, color) => ({ id: Date.now().toString(36) + Math.random().toString(36).slice(2, 8), titulo, color, creada: Date.now(), editada: Date.now(), paginas: [hoja(papel)] });
  const num = (v, a, b) => (Number.isFinite(v) ? Math.max(a, Math.min(b, v)) : null);
  const esColor = (c) => typeof c === 'string' && /^#[0-9a-f]{6}$/i.test(c);
  const esFoto = (s) => typeof s === 'string' && /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(s);
  function limpiaItem(o) {
    if (!o || typeof o !== 'object') return null;
    const n = (v, a = -5000, b = 5000) => num(v, a, b), it = { k: o.k };
    if (o.k !== 'i') { if (!esColor(o.c)) return null; it.c = o.c; }
    it.w = n(o.w, 0.2, 3000);
    if (o.k === 'p' || o.k === 'h') {
      if (!Array.isArray(o.d) || !o.d.length || o.d.length % 3 || o.d.length > 150000) return null;
      it.d = o.d.map((v, i) => (i % 3 === 2 ? n(v, 0, 1) : n(v)));
      return it.w === null || it.d.includes(null) ? null : it;
    }
    it.x = n(o.x); it.y = n(o.y);
    if (o.k === 'f' && Object.hasOwn(FORMAS, o.f)) Object.assign(it, { f: o.f, x2: n(o.x2), y2: n(o.y2) });
    else if (o.k === 't' && typeof o.t === 'string') Object.assign(it, { t: o.t.slice(0, 20000), s: n(o.s, 4, 400) });
    else if (o.k === 'i' && esFoto(o.src)) Object.assign(it, { src: o.src, h: n(o.h, 1, 5000) });
    else if (o.k === 's' && Object.hasOwn(SELLOS, o.s)) it.s = o.s;
    else return null;
    return Object.values(it).includes(null) ? null : it;
  }
  function limpia(o) {
    if (!o || o.app !== 'adroosis-notas' || !Array.isArray(o.paginas) || !o.paginas.length) return null;
    const n = nueva((typeof o.titulo === 'string' && o.titulo.trim().slice(0, 120)) || 'Nota importada', 'blanco', PORTADAS.includes(o.color) ? o.color : PORTADAS[0]);
    n.paginas = o.paginas.slice(0, 300).map((p) => {
      p = p || {};
      const h = hoja(Object.hasOwn(PAPELES, p.papel) ? p.papel : 'blanco', num(p.alto, 200, 3000) || ALTO);
      if (esFoto(p.fondo)) h.fondo = p.fondo;
      h.items = (Array.isArray(p.items) ? p.items : []).map(limpiaItem).filter(Boolean);
      return h;
    });
    return n;
  }

  /* Copia de todo: notas, favoritos y avances. El examen neurológico no va: puede tener datos de un paciente. */
  const CLAVES = /^adroosis_(favs|orden_modulos|estudio_repaso|simulador_[\w-]+)$/;
  // Une lo que llega con lo que ya hay aquí sin perder nada de ninguno de los dos
  function une(clave, aqui, llega) {
    const textos = (v) => (Array.isArray(v) ? v.filter((x) => typeof x === 'string' && x.length < 200) : []);
    if (clave === 'adroosis_favs') return [...new Set([...textos(aqui), ...textos(llega)])];
    if (clave === 'adroosis_orden_modulos') return textos(aqui).length ? aqui : textos(llega);
    if (clave !== 'adroosis_estudio_repaso') return Math.max(Number(aqui) || 0, num(llega, 0, 100) || 0);
    const r = { ...aqui };
    for (const [k, v] of Object.entries(llega || {})) {
      if (!/^[\w-]+:\d+$/.test(k) || !v || !Number.isInteger(v.caja) || v.caja < 0 || v.caja > 5 || !Number.isFinite(v.vence)) continue;
      if (!r[k] || v.caja > r[k].caja) r[k] = { caja: v.caja, vence: v.vence };
    }
    return r;
  }

  window.NOTAS = { une, CLAVES, limpia, armaPdf, toca, caja, escalar, mover, tope, dentro, lineas, nueva, PAPELES, SELLOS };

  /* ---------- Guardado en el dispositivo ---------- */
  let base;
  function abreBase() {
    base = base || new Promise((ok, no) => {
      const r = indexedDB.open('adroosis-notas', 1);
      r.onupgradeneeded = () => { r.result.createObjectStore('notas', { keyPath: 'id' }); r.result.createObjectStore('indice', { keyPath: 'id' }); };
      r.onsuccess = () => ok(r.result);
      r.onerror = () => { base = null; no(r.error); };
    });
    return base;
  }
  async function enBase(modo, fn) {
    const t = (await abreBase()).transaction(['notas', 'indice'], modo);
    const pedido = fn(t.objectStore('notas'), t.objectStore('indice'));
    return new Promise((ok, no) => { t.oncomplete = () => ok(pedido && pedido.result); t.onerror = t.onabort = () => no(t.error); });
  }
  async function guarda(nota) {
    const mini = (await lienzo(nota.paginas[0], 260)).toDataURL('image/jpeg', 0.7);
    const { paginas, ...ficha } = nota;
    await enBase('readwrite', (n, i) => { n.put(nota); i.put({ ...ficha, hojas: paginas.length, mini }); });
  }

  /* ---------- Pantalla ---------- */
  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
  const ico = (i) => `<i class="fa-solid ${i}" aria-hidden="true"></i>`;
  const boton = (accion, icono, texto) => `<button type="button" data-a="${accion}" class="nt-b" title="${texto}" aria-label="${texto}">${ico(icono)}</button>`;
  const dialogo = (clase, titulo, html) => {
    const d = document.createElement('dialog');
    d.className = clase;
    d.setAttribute('aria-label', titulo);
    d.innerHTML = html;
    document.body.append(d);
    return d;
  };
  const cabeza = (t) => `<header><h2>${t}</h2><button type="button" data-a="cerrar" class="nt-b" aria-label="Cerrar">${ico('fa-xmark')}</button></header>`;
  const refs = (e) => Object.fromEntries([...e.querySelectorAll('[data-r]')].map((x) => [x.dataset.r, x]));

  const TOOLS = {
    lapiz: ['fa-pen', 'Lápiz'], marcador: ['fa-highlighter', 'Resaltador'], borrador: ['fa-eraser', 'Borrador'], lazo: ['fa-arrow-pointer', 'Seleccionar y mover'],
    texto: ['fa-font', 'Texto'], forma: ['fa-shapes', 'Formas'], sello: ['fa-stamp', 'Sellos clínicos'], imagen: ['fa-image', 'Imagen'], hoja: ['fa-hand', 'Mover la hoja y zoom'],
  };
  const raiz = document.getElementById('notas-raiz');
  const editor = dialogo('nt-editor', 'Editor de notas', `
    <header class="nt-top">
      ${boton('salir', 'fa-chevron-left', 'Volver a mis notas')}
      <input data-r="titulo" maxlength="120" aria-label="Título de la nota" autocomplete="off">
      <span data-r="estado" role="status"></span>
      ${boton('deshacer', 'fa-rotate-left', 'Deshacer')}${boton('rehacer', 'fa-rotate-right', 'Rehacer')}
      <button type="button" data-a="enviar" class="nt-enviar" aria-label="Enviar o descargar PDF">${ico('fa-paper-plane')} <span>Enviar o PDF</span></button>
    </header>
    <div class="nt-mesa" data-r="mesa"><div class="nt-papel" data-r="papel"><canvas data-r="fijo"></canvas><canvas data-r="vivo"></canvas></div></div>
    <div class="nt-barra" data-r="barra" role="toolbar" aria-label="Lo seleccionado" hidden></div>
    <div class="nt-dice" data-r="dice" role="status" hidden></div>
    <div class="nt-paginas">${boton('antes', 'fa-chevron-left', 'Hoja anterior')}<button type="button" data-a="hojas" data-r="pagina" class="nt-b" title="Ver todas las hojas"></button>${boton('despues', 'fa-chevron-right', 'Hoja siguiente')}${boton('mas', 'fa-plus', 'Añadir hoja')}</div>
    <footer class="nt-pie"><div class="nt-opciones no-scrollbar" data-r="opciones"></div>
      <div class="nt-tools no-scrollbar" role="toolbar" aria-label="Herramientas">${Object.entries(TOOLS).map(([k, [i, t]]) => `<button type="button" data-tool="${k}" class="nt-b" title="${t}" aria-label="${t}">${ico(i)}</button>`).join('')}</div></footer>`);
  const R = refs(editor);
  const dlgNueva = dialogo('nt-dlg', 'Nueva nota', `${cabeza('Nueva nota')}<form><label>Título<input name="titulo" maxlength="120" placeholder="Ej.: Ronda de la mañana" autocomplete="off"></label>
    <fieldset><legend>Tipo de hoja</legend><div class="nt-papeles">${Object.entries(PAPELES).map(([k, t], i) => `<label><input type="radio" name="papel" value="${k}" ${i ? '' : 'checked'}><canvas data-papel="${k}" width="240" height="340"></canvas><span>${t}</span></label>`).join('')}</div></fieldset>
    <fieldset><legend>Color</legend><div class="nt-portadas">${PORTADAS.map((c, i) => `<label style="--c:${c}"><input type="radio" name="color" value="${c}" ${i ? '' : 'checked'} aria-label="Color ${i + 1}"></label>`).join('')}</div></fieldset>
    <button class="nt-ok">Crear nota</button></form>`);
  const dlgTexto = dialogo('nt-dlg', 'Escribir texto', `${cabeza('Escribir texto')}<form><textarea aria-label="Texto" maxlength="20000" rows="7" placeholder="Escribe o dicta con el micrófono del teclado…"></textarea><button class="nt-ok">Listo</button></form>`);
  const dlgEnviar = dialogo('nt-dlg', 'Enviar o descargar', `${cabeza('Enviar o descargar')}<div class="nt-salidas"></div><p class="nt-aviso">Antes de enviar, revisa que no lleve nombres ni documentos de pacientes.</p>`);
  const dlgHojas = dialogo('nt-dlg', 'Hojas de la nota', `${cabeza('Hojas')}<div class="nt-hojas"></div>`);
  const ventanas = [dlgNueva, dlgTexto, dlgEnviar, dlgHojas];
  for (const d of ventanas) d.addEventListener('click', (e) => { if (e.target === d || e.target.closest('[data-a="cerrar"]')) d.close(); });
  const archivo = document.createElement('input');
  archivo.type = 'file';

  let N = null, pi = 0, sel = [], hist = [], fut = [], accion = null, zoom = 1, esca = 1, filtro = '';
  let reloj = 0, sucio = false, fallo = false, guardando = Promise.resolve();
  let tool = 'lapiz', forma = 'flecha', sello = 'torax', dedo = true;
  try { dedo = localStorage.getItem('adroosis_notas_dedo') !== 'no'; } catch (e) { /* sin almacenamiento: queda en sí */ }
  function ponDedo(v) { dedo = v; try { localStorage.setItem('adroosis_notas_dedo', v ? 'si' : 'no'); } catch (e) { /* solo dura esta sesión */ } }
  const tinta = { lapiz: TINTAS[0], marcador: MARCAS[0], texto: TINTAS[0], forma: TINTAS[2], sello: TINTAS[0] };
  const grosor = { lapiz: 3, marcador: 20, borrador: 14, texto: 26, forma: 3 };
  const GRUESOS = { lapiz: [1.5, 3, 6], marcador: [12, 20, 32], borrador: [6, 14, 30], texto: [18, 26, 40], forma: [1.5, 3, 6] };
  const pag = () => N.paginas[pi];

  /* ---------- Lista de notas ---------- */
  const fecha = (t) => new Date(t).toLocaleDateString('es-CO', { day: 'numeric', month: 'short', year: 'numeric' });
  raiz.innerHTML = `${location.hostname.endsWith('.github.io') ? '<p class="nt-aviso"><b>ADROOSIS se muda a adroosis.com.</b> Para llevar tus notas y favoritos: toca «Copia de todo», guarda el archivo y luego, en adroosis.com, entra a Notas y ábrelo con «Abrir archivo».</p>' : ''}
    <div class="nt-inicio">
      <button type="button" data-a="nueva">${ico('fa-pen-to-square')}<b>Nueva nota</b><small>Hoja en blanco, ronda, turno o estudio</small></button>
      <button type="button" data-a="pasadas">${ico('fa-clock-rotate-left')}<b>Notas pasadas</b><small data-r="cuantas">Las que guardaste aquí</small></button>
      <button type="button" data-a="abrir">${ico('fa-folder-open')}<b>Abrir archivo</b><small>PDF, foto, texto o copia de ADROOSIS</small></button>
      <button type="button" data-a="todo">${ico('fa-box-archive')}<b>Copia de todo</b><small>Lleva notas, favoritos y avances a otro equipo</small></button>
    </div>
    <p class="nt-aviso" role="status" data-r="aviso"></p>
    <div data-r="pasadas" tabindex="-1"><div class="nt-cab"><h3>Mis notas</h3><input type="search" data-r="busca" placeholder="Buscar por título" aria-label="Buscar nota por título"></div><div class="nt-lista" data-r="lista"></div></div>
    <p class="nt-aviso">${ico('fa-lock')} Las notas se guardan solo en este dispositivo. Si borras los datos del navegador se pierden: guarda cada tanto una «Copia de todo». No escribas nombres ni documentos de pacientes.</p>`;
  const L = refs(raiz);
  const avisa = (t) => { L.aviso.textContent = t; };

  async function lista() {
    let fichas;
    try { fichas = await enBase('readonly', (n, i) => i.getAll()); } catch (e) { avisa('Este navegador no deja guardar notas (¿modo privado?). Puedes escribir, pero descarga el PDF antes de salir.'); return; }
    L.cuantas.textContent = fichas.length === 1 ? '1 nota guardada' : `${fichas.length} notas guardadas`;
    const ver = fichas.filter((f) => f.titulo.toLowerCase().includes(filtro)).sort((a, b) => b.editada - a.editada);
    L.lista.innerHTML = ver.map((f) => `<article style="--c:${esColor(f.color) ? f.color : PORTADAS[0]}"><button type="button" data-id="${esc(f.id)}" class="nt-nota"><img src="${esc(f.mini)}" alt="" loading="lazy"><b>${esc(f.titulo)}</b><small>${fecha(f.editada)} · ${f.hojas} ${f.hojas === 1 ? 'hoja' : 'hojas'}</small></button>
      <button type="button" data-copia="${esc(f.id)}" class="nt-b" aria-label="Duplicar ${esc(f.titulo)}" title="Duplicar">${ico('fa-copy')}</button><button type="button" data-borra="${esc(f.id)}" class="nt-b" aria-label="Eliminar ${esc(f.titulo)}" title="Eliminar">${ico('fa-trash-can')}</button></article>`).join('')
      || `<p class="nt-vacio">${fichas.length ? 'Ninguna nota tiene ese título.' : 'Aún no tienes notas. Toca «Nueva nota» para empezar.'}</p>`;
  }
  window.notasAbrir = lista;

  raiz.addEventListener('click', async (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.id) {
      const n = await enBase('readonly', (s) => s.get(b.dataset.id)).catch(() => null);
      if (n) abre(n); else avisa('No pude abrir esa nota.');
    } else if (b.dataset.copia) {
      const n = await enBase('readonly', (s) => s.get(b.dataset.copia)).catch(() => null);
      if (n) await guarda({ ...n, id: nueva('', 'blanco', '').id, titulo: `${n.titulo} (copia)`.slice(0, 120), creada: Date.now(), editada: Date.now() }).catch(() => avisa('No pude duplicarla: puede faltar espacio.'));
      lista();
    } else if (b.dataset.borra) {
      const t = b.closest('article').querySelector('b').textContent;
      if (!confirm(`¿Eliminar «${t}»? No se puede recuperar.`)) return;
      await enBase('readwrite', (n, i) => { n.delete(b.dataset.borra); i.delete(b.dataset.borra); }).catch(() => avisa('No pude eliminarla.'));
      lista();
    } else if (b.dataset.a === 'nueva') {
      dlgNueva.querySelector('form').reset();
      dlgNueva.querySelectorAll('canvas').forEach((cv) => { const c = cv.getContext('2d'); c.setTransform(cv.width / W, 0, 0, cv.width / W, 0, 0); dibujaPapel(c, cv.dataset.papel, ALTO); });
      dlgNueva.showModal();
    } else if (b.dataset.a === 'pasadas') { L.pasadas.scrollIntoView({ behavior: 'smooth' }); L.pasadas.focus({ preventScroll: true }); }
    else if (b.dataset.a === 'abrir') pideArchivo('.pdf,.txt,.adroosis,.json,image/*,application/pdf,text/plain,application/json', abreArchivo);
    else if (b.dataset.a === 'todo') abreCopia();
  });
  L.busca.addEventListener('input', () => { filtro = L.busca.value.trim().toLowerCase(); lista(); });
  dlgNueva.querySelector('form').addEventListener('submit', (e) => {
    e.preventDefault();
    const d = new FormData(e.target);
    dlgNueva.close();
    abre(nueva(d.get('titulo').trim() || `Nota del ${fecha(Date.now())}`, d.get('papel'), d.get('color')), true);
  });

  /* ---------- Abrir archivos ---------- */
  function pideArchivo(tipos, fn) {
    archivo.accept = tipos; archivo.value = '';
    archivo.onchange = () => { if (archivo.files[0]) fn(archivo.files[0]); };
    archivo.click();
  }
  async function leeFoto(f) {
    const url = URL.createObjectURL(f), img = new Image();
    try {
      img.src = url;
      await img.decode();
      const r = Math.min(1, 1600 / Math.max(img.naturalWidth, img.naturalHeight)), cv = document.createElement('canvas');
      cv.width = Math.max(1, Math.round(img.naturalWidth * r)); cv.height = Math.max(1, Math.round(img.naturalHeight * r));
      const c = cv.getContext('2d');
      c.fillStyle = '#fff'; c.fillRect(0, 0, cv.width, cv.height); c.drawImage(img, 0, 0, cv.width, cv.height);
      return { src: cv.toDataURL('image/jpeg', 0.82), w: cv.width, h: cv.height };
    } finally { URL.revokeObjectURL(url); }
  }
  const altoPara = (w, h) => Math.max(200, Math.min(3000, W * h / w));
  async function leePdf(f, n) {
    const pdfjs = await import(new URL('./vendor/pdfjs/pdf.min.mjs', document.baseURI).href);
    pdfjs.GlobalWorkerOptions.workerSrc = new URL('./vendor/pdfjs/pdf.worker.min.mjs', document.baseURI).href;
    const doc = await pdfjs.getDocument({ data: await f.arrayBuffer(), isEvalSupported: false }).promise;
    n.paginas = [];
    const total = Math.min(doc.numPages, MAX_PDF), quedan = doc.numPages - total;
    for (let i = 1; i <= total; i++) {
      avisa(`Abriendo hoja ${i} de ${total}…`);
      const p = await doc.getPage(i), v1 = p.getViewport({ scale: 1 }), v = p.getViewport({ scale: 1400 / Math.max(v1.width, v1.height) });
      const cv = document.createElement('canvas');
      cv.width = Math.round(v.width); cv.height = Math.round(v.height);
      await p.render({ canvasContext: cv.getContext('2d'), canvas: cv, viewport: v }).promise;
      const h = hoja('blanco', altoPara(cv.width, cv.height));
      h.fondo = cv.toDataURL('image/jpeg', 0.82);
      n.paginas.push(h);
    }
    await doc.loadingTask.destroy();
    return quedan;
  }
  async function abreArchivo(f) {
    const nombre = f.name.replace(/\.[^.]+$/, '').slice(0, 120) || 'Archivo';
    let n = nueva(nombre, 'blanco', PORTADAS[1]), quedan = 0;
    avisa('Abriendo el archivo…');
    try {
      if (/\.pdf$/i.test(f.name) || f.type === 'application/pdf') quedan = await leePdf(f, n);
      else if (/^image\//.test(f.type)) {
        const i = await leeFoto(f);
        n.paginas = [hoja('blanco', altoPara(i.w, i.h))];
        n.paginas[0].fondo = i.src;
      } else if (/\.txt$/i.test(f.name) || f.type === 'text/plain') {
        const t = { k: 't', x: 60, y: 60, w: W - 120, s: 18, c: TINTAS[0], t: (await f.text()).replace(/\r/g, '').replace(/\t/g, '    ').slice(0, 200000) };
        const ls = lineas(t), caben = Math.floor((ALTO - 120) / (18 * 1.35));
        n.paginas = [];
        for (let i = 0; i < ls.length && n.paginas.length < 300; i += caben) { const h = hoja('blanco'); h.items = [{ ...t, t: ls.slice(i, i + caben).join('\n') }]; n.paginas.push(h); }
      } else {
        const d = JSON.parse(await f.text());
        if (d && d.app === 'adroosis-todo' && Array.isArray(d.notas)) { await traeTodo(d); return; }
        n = limpia(d);
        if (!n) throw new Error('formato');
      }
      avisa(quedan > 0 ? `El PDF es largo: abrí las primeras ${MAX_PDF} hojas y quedaron ${quedan} por fuera.` : '');
      abre(n, true);
    } catch (e) {
      avisa(e.name === 'PasswordException' ? 'Ese PDF tiene contraseña: quítasela y vuelve a intentarlo.'
        : /imported module|importing a module|error loading dynamically/i.test(e.message) ? 'Para abrir el primer PDF tras instalar o actualizar la app necesitas internet. Conéctate e inténtalo de nuevo.'
          : 'No pude abrir ese archivo. Sirven PDF, fotos (JPG, PNG), texto (.txt) y copias de ADROOSIS (.adroosis).');
    }
  }

  /* ---------- Copia de todo ---------- */
  const lee = (k) => { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } };
  const piezas = (n) => n.paginas.reduce((t, p) => t + 1 + (p.fondo ? 1 : 0) + (p.items || []).length, 0);
  const cuantas = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`;
  async function traeTodo(d) {
    let nuevas = 0, repetidas = 0, incompletas = 0, sinEspacio = false;
    for (const x of d.notas) {
      const n = limpia({ ...x, app: 'adroosis-notas' });
      if (!n) { incompletas++; continue; }
      const cruda = { paginas: x.paginas.map((p) => p || {}) };
      n.editada = num(x.editada, 0, Date.now()) || n.editada;
      n.creada = num(x.creada, 0, Date.now()) || n.editada;
      if (/^[a-z0-9-]{6,200}$/.test(x.id)) n.id = x.id;
      const busca = (id) => enBase('readonly', (s) => s.get(id));
      let ya = await busca(n.id);
      // La misma nota con otros cambios: se dejan las dos
      if (ya && ya.editada !== n.editada) { n.id += '-' + n.editada.toString(36); ya = await busca(n.id); }
      if (ya) { repetidas++; continue; }
      try { await guarda(n); } catch (e) { sinEspacio = true; break; }
      nuevas++;
      if (piezas(n) !== piezas(cruda)) incompletas++;
    }
    for (const [k, v] of Object.entries(d.local || {})) {
      if (CLAVES.test(k)) try { localStorage.setItem(k, JSON.stringify(une(k, lee(k), v))); } catch (e) { sinEspacio = true; }
    }
    alert(`${cuantas(nuevas, 'nota nueva', 'notas nuevas')} de ${d.notas.length}${repetidas ? `; ${cuantas(repetidas, 'ya estaba aquí', 'ya estaban aquí')}` : ''}. También se unieron tus favoritos y avances.`
      + (incompletas ? `\n\nOjo: ${cuantas(incompletas, 'nota no llegó completa', 'notas no llegaron completas')}. Conserva las originales.` : '')
      + (sinEspacio ? '\n\nFaltó espacio en este dispositivo y no entró todo. Libera espacio y abre el archivo otra vez.' : ''));
    location.reload(); // favoritos y avances se leen al cargar la página
  }
  async function abreCopia() {
    const zona = dlgEnviar.querySelector('.nt-salidas');
    zona.onclick = null;
    zona.innerHTML = '<p role="status">Preparando la copia…</p>';
    dlgEnviar.showModal();
    try {
      const local = {}, partes = [];
      for (const k of Object.keys(localStorage)) if (CLAVES.test(k) && lee(k) !== null) local[k] = lee(k);
      // Una nota a la vez: con muchas fotos no caben todas juntas en la memoria de un celular
      for (const id of await enBase('readonly', (n) => n.getAllKeys())) partes.push((partes.length ? ',' : '') + JSON.stringify(await enBase('readonly', (n) => n.get(id))));
      const f = new File([`{"app":"adroosis-todo","local":${JSON.stringify(local)},"notas":[`, ...partes, ']}'], `ADROOSIS-copia-${new Date().toLocaleDateString('sv-SE')}.json`, { type: 'application/json' });
      const puede = !!(navigator.canShare && navigator.canShare({ files: [f] }));
      zona.innerHTML = `<p>${cuantas(partes.length, 'nota', 'notas')} y ${cuantas((local.adroosis_favs || []).length, 'favorito', 'favoritos')} · ${(f.size / 1048576).toFixed(1)} MB. Aquí no se borra nada.</p>
        ${puede ? `<button type="button" data-s="envia">${ico('fa-paper-plane')}<span><b>Guardar o enviar</b><small>En iPhone o iPad elige «Guardar en Archivos»</small></span></button>` : ''}
        <button type="button" data-s="baja">${ico('fa-download')}<span><b>Descargar la copia</b><small>Queda en Descargas</small></span></button>
        <p>En el otro equipo: Notas → «Abrir archivo» y elige esta copia.</p>`;
      zona.onclick = async (e) => {
        const b = e.target.closest('[data-s]');
        if (!b) return;
        if (b.dataset.s === 'baja') baja(f, f.name);
        else try { await navigator.share({ files: [f] }); } catch (x) { if (x.name !== 'AbortError') baja(f, f.name); }
      };
    } catch (e) { zona.innerHTML = '<p role="alert">No pude preparar la copia. Tus notas siguen aquí; cierra la app, ábrela e inténtalo de nuevo.</p>'; }
  }

  /* ---------- Editor ---------- */
  function abre(n, guardarYa) {
    R.dice.hidden = true; N = n; pi = 0; sel = []; hist = []; fut = []; zoom = 1; accion = null; sucio = fallo = false;
    R.titulo.value = N.titulo; R.estado.textContent = '';
    editor.showModal();
    history.pushState({ nota: 1 }, '');
    if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
    elige('lapiz');
    ajusta();
    if (guardarYa) pronto();
    try { if (!localStorage.getItem('adroosis_notas_truco')) { dice('Mantén pulsado algo que añadiste para moverlo, cambiarlo o eliminarlo.'); localStorage.setItem('adroosis_notas_truco', '1'); } } catch (e) { /* sin almacenamiento no hay truco */ }
  }
  // El botón «atrás» del celular cierra primero la ventana de encima y luego el cuaderno
  window.addEventListener('popstate', async () => {
    if (!N) return;
    const encima = ventanas.find((d) => d.open);
    if (encima) { encima.close(); history.pushState({ nota: 1 }, ''); return; }
    await ahora();
    N = null; accion = null;
    editor.close();
    fotos.clear();
    lista();
  });
  editor.addEventListener('cancel', (e) => { if (e.target !== editor) return; e.preventDefault(); if (sel.length) { sel = []; opciones(); pintaVivo(); } else history.back(); });

  function pronto() { sucio = true; R.estado.textContent = 'Guardando…'; clearTimeout(reloj); reloj = setTimeout(ahora, 700); }
  function ahora() {
    clearTimeout(reloj);
    if (!N || !sucio) return guardando;
    const n = N;
    sucio = false;
    n.editada = Date.now();
    guardando = guardando.then(() => guarda(n)).then(() => { if (N === n && !sucio) R.estado.textContent = 'Guardado'; }, () => {
      R.estado.textContent = 'Sin guardar';
      if (!fallo) alert('No se pudo guardar en este dispositivo (sin espacio o modo privado). Descarga el PDF o una copia editable antes de salir.');
      fallo = true;
    });
    return guardando;
  }
  document.addEventListener('visibilitychange', () => { if (document.hidden) ahora(); });

  function cambiaHojas(paginas, i = pi) {
    hist.push([N.paginas, pi]);
    if (hist.length > 100) hist.shift();
    fut = [];
    ponHojas(paginas, i);
  }
  function ponHojas(paginas, i) {
    const otra = i !== pi || paginas[i].alto !== pag().alto;
    N.paginas = paginas; pi = i;
    if (R.dice.querySelector('button')) R.dice.hidden = true; // su «Deshacer» era para el cambio anterior
    if (otra) R.mesa.scrollTop = 0;
    if (otra) ajusta(); else { botones(); pinta(); }
    pronto(); opciones();
  }
  const cambiaHoja = (que) => cambiaHojas(N.paginas.map((p, i) => (i === pi ? { ...p, ...que } : p)));
  const cambia = (items) => cambiaHoja({ items });
  const reemplaza = (nuevos) => { const viejos = sel; sel = nuevos; cambia(pag().items.map((i) => (viejos.includes(i) ? nuevos[viejos.indexOf(i)] : i))); };
  function rehaz(de, a) {
    const h = de.pop();
    if (!h) return;
    a.push([N.paginas, pi]);
    sel = [];
    ponHojas(...h);
  }

  let relojDice = 0;
  function dice(texto, deshacer) {
    R.dice.innerHTML = `<span>${texto}</span>${deshacer ? '<button type="button" data-a="deshacer">Deshacer</button>' : ''}`;
    R.dice.hidden = false;
    clearTimeout(relojDice);
    relojDice = setTimeout(() => { R.dice.hidden = true; }, 5000);
  }

  function botones() {
    R.pagina.textContent = `${pi + 1} / ${N.paginas.length}`;
    R.pagina.setAttribute('aria-label', `Hoja ${pi + 1} de ${N.paginas.length}. Ver todas`);
    editor.querySelector('.nt-top [data-a="deshacer"]').disabled = !hist.length;
    editor.querySelector('[data-a="rehacer"]').disabled = !fut.length;
    editor.querySelector('[data-a="antes"]').disabled = !pi;
    editor.querySelector('[data-a="despues"]').disabled = pi === N.paginas.length - 1;
  }
  function ajusta() {
    const cw = R.mesa.clientWidth - 16, ch = R.mesa.clientHeight;
    const cx = (R.mesa.scrollLeft + cw / 2) / (R.papel.clientWidth || 1), cy = (R.mesa.scrollTop + ch / 2) / (R.papel.clientHeight || 1);
    esca = Math.min(1.25, cw / W) * zoom;
    R.papel.style.width = `${W * esca}px`;
    R.papel.style.height = `${pag().alto * esca}px`;
    if (zoom > 1) { R.mesa.scrollLeft = cx * W * esca - cw / 2; R.mesa.scrollTop = cy * pag().alto * esca - ch / 2; }
    const k = Math.min(esca * (window.devicePixelRatio || 1), 3000 / Math.max(W, pag().alto));
    const an = Math.round(W * k), al = Math.round(pag().alto * k);
    if (R.fijo.width !== an || R.fijo.height !== al) for (const cv of [R.fijo, R.vivo]) { cv.width = an; cv.height = al; }
    botones();
    pinta();
  }
  const escalaPx = () => R.fijo.width / W;
  let cola = 0, colaVivo = 0;
  function pinta() {
    cancelAnimationFrame(cola);
    cola = requestAnimationFrame(() => { if (N) { dibujaPagina(R.fijo.getContext('2d'), pag(), escalaPx(), pinta, accion && accion.sin); dibujaVivo(); } });
  }
  function pintaVivo() { cancelAnimationFrame(colaVivo); colaVivo = requestAnimationFrame(() => { if (N) dibujaVivo(); }); }
  function dibujaVivo() {
    const c = R.vivo.getContext('2d'), k = escalaPx(), its = (accion && accion.its) || sel;
    c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, R.vivo.width, R.vivo.height);
    c.setTransform(k, 0, 0, k, 0, 0);
    if (accion && accion.it) dibujaItem(c, accion.it);
    if (accion && accion.its) accion.its.forEach((i) => dibujaItem(c, i));
    c.strokeStyle = c.fillStyle = '#0f766e'; c.lineWidth = 1.5 / esca; c.setLineDash([6 / esca, 4 / esca]);
    if (accion && accion.lazo) { c.beginPath(); accion.lazo.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.stroke(); }
    if (accion && accion.en) { c.beginPath(); c.arc(...accion.en, grosor.borrador / 2 / Math.min(1, esca), 0, 7); c.stroke(); }
    if (its.length) {
      const m = marco(its);
      c.strokeRect(m[0], m[1], m[2] - m[0], m[3] - m[1]);
      for (const [x, y] of Object.values(asas(its))) { c.beginPath(); c.arc(x, y, 8 / esca, 0, 7); c.fill(); }
    }
    c.setLineDash([]);
    barra();
  }
  const marco = (its) => { const b = cajaDe(its), p = 8 / esca; return [b[0] - p, b[1] - p, b[2] + p, b[3] + p]; };
  const esTexto = (its) => its.length === 1 && its[0].k === 't';
  function asas(its) {
    const m = marco(its), a = { tam: [m[2], m[3]] };
    if (esTexto(its)) a.ancho = [m[2] + 16 / esca, (m[1] + m[3]) / 2];
    return a;
  }
  // Barra flotante junto a lo seleccionado
  let barraDe = null;
  function barra() {
    R.barra.hidden = !N || !sel.length || !!accion || !!pinza;
    if (R.barra.hidden) return;
    if (barraDe !== sel) {
      barraDe = sel;
      const uno = sel.length === 1 && sel[0].k;
      R.barra.innerHTML = `${uno === 't' ? boton('editar', 'fa-pen', 'Editar texto') : ''}${uno === 'i' ? boton('girar', 'fa-rotate-right', 'Girar imagen') : ''}${boton('fondo', 'fa-layer-group', 'Enviar detrás')}${boton('duplicar', 'fa-copy', 'Duplicar')}${boton('quitar', 'fa-trash-can', 'Eliminar')}`;
    }
    const m = marco(sel), h = R.papel.getBoundingClientRect(), v = R.mesa.getBoundingClientRect(), al = R.barra.offsetHeight, an = R.barra.offsetWidth;
    let y = h.top + m[1] * esca - al - 8;
    if (y < v.top + 4) y = h.top + m[3] * esca + 18;
    R.barra.style.top = `${Math.max(v.top + 4, Math.min(v.bottom - al - 66, y))}px`;
    R.barra.style.left = `${Math.max(v.left + 4, Math.min(v.right - an - 4, h.left + (m[0] + m[2]) / 2 * esca - an / 2))}px`;
  }
  R.mesa.addEventListener('scroll', () => { if (N) barra(); });

  let ultima = 'lapiz'; // a lo que vuelve el borrador con dos toques
  function elige(t) {
    if (t === 'imagen') { pideArchivo('image/*', ponFoto); return; }
    tool = t; sel = [];
    if (t === 'lapiz' || t === 'marcador' || t === 'forma') ultima = t;
    editor.querySelectorAll('[data-tool]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.tool === t));
    R.mesa.dataset.tool = t;
    opciones(); pinta();
  }
  function opciones() {
    const deSel = sel.length > 0, con = sel.find((i) => i.c && i.k !== 'h'), actual = con ? con.c : tinta[tool];
    const col = (cs) => cs.map((c, i) => `<button type="button" data-c="${c}" class="nt-color" style="--c:${c}" aria-label="Color ${i + 1}" aria-pressed="${actual === c}"></button>`).join('');
    const gr = (t = tool) => GRUESOS[t].map((g, i) => `<button type="button" data-g="${g}" class="nt-grueso" aria-label="${['Pequeño', 'Mediano', 'Grande'][i]}" aria-pressed="${(deSel && t === 'texto' ? sel[0].s : grosor[t]) === g}"><i style="--g:${[5, 10, 16][i]}px"></i></button>`).join('');
    const chip = (at, v, html, on) => `<button type="button" data-${at}="${v}" class="nt-chip"${on === undefined ? '' : ` aria-pressed="${on}"`}>${html}</button>`;
    let h = '';
    if (tool === 'lapiz' || tool === 'texto') h = col(TINTAS) + gr();
    if (tool === 'marcador') h = col(MARCAS) + gr();
    if (tool === 'borrador') h = `${gr()}${chip('a', 'vaciar', `${ico('fa-broom')} Vaciar hoja`)}<span>Arrastra para borrar trazos; toca un texto, foto o sello para quitarlo</span>`;
    if (tool === 'forma') h = Object.entries(FORMAS).map(([k, [t, i]]) => chip('forma', k, `${ico(i)} ${t}`, forma === k)).join('') + col(TINTAS) + gr();
    if (tool === 'sello') h = Object.entries(SELLOS).map(([k, s]) => chip('sello', k, `<svg viewBox="0 0 100 100" aria-hidden="true"><path d="${s.d}"/></svg> ${s.t}`, sello === k)).join('') + col(TINTAS);
    if (tool === 'lazo') h = '<span>Toca algo, o enciérralo con un lazo, para moverlo</span>';
    if (deSel && tool !== 'sello') h = `${con ? col(TINTAS) : ''}${sel.every((i) => i.k === 't') ? gr('texto') : ''}${con ? '' : '<span>Arrastra para mover; el punto de la esquina cambia el tamaño</span>'}`;
    if (tool === 'hoja') h = `${chip('a', 'alejar', `${ico('fa-magnifying-glass-minus')} Alejar`)}${chip('a', 'acercar', `${ico('fa-magnifying-glass-plus')} Acercar`)}<label>Hoja <select>${Object.entries(PAPELES).map(([k, t]) => `<option value="${k}" ${pag().papel === k ? 'selected' : ''}>${t}</option>`).join('')}</select></label>${chip('a', 'dedo', `${ico('fa-hand-pointer')} Dibujar con el dedo`, dedo)}`;
    R.opciones.innerHTML = h;
  }
  R.opciones.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b || b.dataset.a) return;
    const d = b.dataset, x = R.opciones.scrollLeft;
    if (!sel.length || tool === 'texto' || tool === 'sello') {
      if (d.c) tinta[tool] = d.c;
      if (d.g) grosor[tool] = +d.g;
    }
    if (sel.length && d.c) reemplaza(sel.map((i) => (i.c && i.k !== 'h' ? { ...i, c: d.c } : i)));
    if (sel.length && d.g) reemplaza(sel.map((i) => ({ ...i, s: +d.g })));
    if (d.forma) forma = d.forma;
    if (d.sello) sello = d.sello;
    opciones();
    R.opciones.scrollLeft = x;
  });
  R.opciones.addEventListener('change', (e) => cambiaHoja({ papel: e.target.value }));

  async function ponFoto(f) {
    let i;
    try { i = await leeFoto(f); } catch (e) { alert('No pude leer esa imagen. Prueba con JPG o PNG.'); return; }
    if (!N) return;
    // cae en el centro de lo que se está viendo
    const h = R.papel.getBoundingClientRect(), v = R.mesa.getBoundingClientRect(), alto = pag().alto;
    const w = Math.min(420 / zoom, (alto - 80) * i.w / i.h), al = w * i.h / i.w;
    const x = ((v.left + v.right) / 2 - h.left) / esca - w / 2, y = ((v.top + v.bottom) / 2 - h.top) / esca - al / 2;
    const it = { k: 'i', x: Math.max(0, Math.min(W - w, x)), y: Math.max(0, Math.min(alto - al, y)), w, h: al, src: i.src };
    elige('lazo'); sel = [it];
    cambia([...pag().items, it]);
  }
  async function gira() {
    const it = sel[0], f = foto(it.src);
    await f.lista;
    if (!f.ok || sel[0] !== it) return;
    const cv = document.createElement('canvas'), { naturalWidth: a, naturalHeight: b } = f.img;
    cv.width = b; cv.height = a;
    const c = cv.getContext('2d');
    c.translate(b, 0); c.rotate(Math.PI / 2); c.drawImage(f.img, 0, 0);
    const src = cv.toDataURL('image/jpeg', 0.9), e = Math.min(1, W / it.h, pag().alto / it.w);
    await foto(src).lista;
    if (sel[0] === it) reemplaza([{ ...it, src, x: it.x + (it.w - it.h * e) / 2, y: it.y + (it.h - it.w * e) / 2, w: it.h * e, h: it.w * e }]);
  }
  function escribe(it, x, y) {
    const area = dlgTexto.querySelector('textarea');
    area.value = it ? it.t : '';
    dlgTexto.querySelector('form').onsubmit = (e) => {
      e.preventDefault();
      dlgTexto.close();
      const t = area.value.trimEnd();
      if (!N || (it ? it.t === t : !t)) return;
      const izq = Math.max(10, Math.min(x, W - 240));
      const n = it ? { ...it, t } : { k: 't', x: izq, y, w: W - 40 - izq, s: grosor.texto, c: tinta.texto, t };
      sel = t ? [n] : [];
      cambia(it ? pag().items.flatMap((i) => (i === it ? sel : [i])) : [...pag().items, n]);
    };
    dlgTexto.showModal(); area.focus();
  }

  /* ---------- Dedos, lápiz y ratón. Con un lápiz digital, el dedo pasa a mover la hoja ---------- */
  const dedos = new Map();
  let pinza = null;
  const encima = (x, y, ks) => [...pag().items].reverse().find((i) => ks.includes(i.k) && toca(i, x, y, 8 / esca));
  // Si el toque cae en lo ya seleccionado: cambiar tamaño, ancho del texto o mover
  function agarra(x, y) {
    if (!sel.length) return null;
    const m = marco(sel), b = cajaDe(sel), lejos = ([ax, ay]) => Math.hypot(x - ax, y - ay) * esca;
    const [asa] = Object.entries(asas(sel)).map(([k, p]) => [k, lejos(p)]).filter((a) => a[1] < 20).sort((p, q) => p[1] - q[1]);
    if (asa) return { sin: sel, its: sel, [asa[0]]: b, desde: [x, y] };
    return x > m[0] && x < m[2] && y > m[1] && y < m[3] ? { sin: sel, its: sel, caja: b, desde: [x, y], ya: true } : null;
  }
  const toma = (it, x, y) => { sel = [it]; return { sin: sel, its: sel, caja: caja(it), desde: [x, y] }; };
  const lugar = (e) => { const r = R.papel.getBoundingClientRect(); return [(e.clientX - r.left) / esca, (e.clientY - r.top) / esca]; };
  const r1 = (v) => Math.round(v * 10) / 10;
  const punto = (e) => { const [x, y] = lugar(e); return [r1(x), r1(y), e.pointerType === 'pen' && e.pressure ? Math.round(e.pressure * 100) / 100 : 0.5]; };

  R.mesa.addEventListener('pointerdown', (e) => {
    if (e.button > 0 || (e.pointerType === 'mouse' && e.target === R.mesa && !agarra(...lugar(e))) || (accion && accion.lapiz)) return;
    e.preventDefault();
    R.mesa.setPointerCapture(e.pointerId);
    dedos.set(e.pointerId, [e.clientX, e.clientY]);
    const lapiz = e.pointerType === 'pen';
    if (lapiz) {
      if (accion || pinza) { accion = pinza = null; pinta(); }
      if (dedo) { ponDedo(false); opciones(); }
    } else if (dedos.size === 2) {
      accion = null; pinta();
      const [a, b] = [...dedos.values()];
      pinza = { d: Math.hypot(a[0] - b[0], a[1] - b[1]) || 1, z: zoom };
      return;
    } else if (dedos.size > 2) return;
    const [x, y] = lugar(e), habia = sel, it0 = tool === 'texto' ? encima(x, y, 't') : tool === 'lazo' ? encima(x, y, 'phftis') : null;
    accion = tool === 'hoja' ? null : agarra(x, y);
    if (!accion && it0) accion = toma(it0, x, y);
    if (!accion) {
      if (sel.length) sel = [];
      if (tool === 'hoja' || (e.pointerType === 'touch' && !dedo && tool !== 'lazo' && tool !== 'texto')) accion = { mano: true };
      else if (tool === 'lapiz' || tool === 'marcador') accion = { it: { k: tool === 'lapiz' ? 'p' : 'h', c: tinta[tool], w: grosor[tool], d: punto(e) } };
      else if (tool === 'borrador') accion = { borra: true, sin: [], en: [x, y], toque: [x, y] };
      else if (tool === 'forma') accion = { it: { k: 'f', f: forma, c: tinta.forma, w: grosor.forma, x: r1(x), y: r1(y), x2: r1(x), y2: r1(y) } };
      else if (tool === 'lazo') accion = { lazo: [[x, y]] };
      else accion = tool === 'texto' && habia.length ? {} : { toque: [x, y] };
    }
    Object.assign(accion, { id: e.pointerId, lapiz, x0: e.clientX, y0: e.clientY, t0: e.timeStamp });
    if (accion.it || accion.mano) {
      const esta = accion, it = encima(x, y, 'phftis');
      if (it) esta.largo = setTimeout(() => {
        if (accion !== esta) return;
        accion = Object.assign(toma(it, x, y), { id: esta.id, lapiz, x0: esta.x0, y0: esta.y0 });
        if (navigator.vibrate) navigator.vibrate(15);
        opciones(); pinta();
      }, 500);
    }
    if (accion.borra) borra(x, y);
    if (sel !== habia) opciones();
    if (accion.its) pinta(); else pintaVivo();
  });
  R.mesa.addEventListener('contextmenu', (e) => e.preventDefault());

  function borra(x, y) {
    const r = grosor.borrador / 2 / Math.min(1, esca);
    const caen = pag().items.filter((i) => 'phf'.includes(i.k) && !accion.sin.includes(i) && toca(i, x, y, r));
    if (caen.length) { accion.sin = [...accion.sin, ...caen]; pinta(); }
  }

  R.mesa.addEventListener('pointermove', (e) => {
    if (!dedos.has(e.pointerId)) return;
    const antes = dedos.get(e.pointerId);
    dedos.set(e.pointerId, [e.clientX, e.clientY]);
    if (pinza && dedos.size === 2) {
      const [a, b] = [...dedos.values()], z = Math.max(1, Math.min(5, pinza.z * Math.hypot(a[0] - b[0], a[1] - b[1]) / pinza.d));
      const hoja0 = R.papel.getBoundingClientRect(), f = z / zoom;
      zoom = z; esca *= f;
      R.papel.style.width = `${W * esca}px`; R.papel.style.height = `${pag().alto * esca}px`;
      R.mesa.scrollLeft += ((a[0] + b[0]) / 2 - hoja0.left) * (f - 1) - (e.clientX - antes[0]) / 2;
      R.mesa.scrollTop += ((a[1] + b[1]) / 2 - hoja0.top) * (f - 1) - (e.clientY - antes[1]) / 2;
      return;
    }
    if (!accion || accion.id !== e.pointerId) return;
    if (!accion.movio) {
      if (Math.hypot(e.clientX - accion.x0, e.clientY - accion.y0) > 5) { accion.movio = true; clearTimeout(accion.largo); } else if (accion.its) return;
    }
    if (accion.mano) { R.mesa.scrollLeft -= e.clientX - antes[0]; R.mesa.scrollTop -= e.clientY - antes[1]; return; }
    const [x, y] = lugar(e);
    if (accion.it && accion.it.d) {
      const d = accion.it.d, juntos = e.getCoalescedEvents ? e.getCoalescedEvents() : [];
      for (const m of (juntos.length ? juntos : [e])) {
        const p = punto(m);
        if (Math.hypot(p[0] - d[d.length - 3], p[1] - d[d.length - 2]) >= 1) d.push(...p);
      }
    } else if (accion.it) Object.assign(accion.it, { x2: r1(x), y2: r1(y) });
    else if (accion.borra) { accion.en = [x, y]; if (accion.movio) borra(x, y); }
    else if (accion.its) {
      const dx = x - accion.desde[0], dy = y - accion.desde[1];
      if (accion.tam) {
        const b = accion.tam, w = b[2] - b[0], h = b[3] - b[1], f = Math.max(16 / Math.max(w, h), Math.min(10, 1 + (dx * w + dy * h) / (w * w + h * h)));
        accion.its = sel.map((i) => escalar(i, f, b[0], b[1]));
      } else if (accion.ancho) accion.its = [{ ...sel[0], w: Math.max(sel[0].s * 2, Math.min(W, accion.ancho[2] - accion.ancho[0] + dx)) }];
      else { const d = tope(accion.caja, dx, dy, pag().alto); accion.its = sel.map((i) => mover(i, ...d)); }
    }
    else if (accion.lazo) accion.lazo.push([x, y]);
    pintaVivo();
  });

  /* Dos toques rápidos en la hoja, con la punta del lápiz o con un dedo de la otra mano, cambian
     entre lápiz y borrador. El doble toque en el cuerpo del Apple Pencil no llega a las páginas web. */
  let previo = null, finLapiz = -1e9;
  function dobleToque(e, a) {
    const antes = previo, t = e.timeStamp, palma = !a.lapiz && (t - finLapiz < 500 || e.width > 45);
    previo = null;
    if (a.movio || t - a.t0 > 250 || palma || !(a.lapiz || a.mano) || !['lapiz', 'marcador', 'borrador', 'forma'].includes(tool)) return false;
    const cerca = antes && antes.lapiz === a.lapiz && t - antes.t < (a.lapiz ? 300 : 400) && Math.hypot(e.clientX - antes.x, e.clientY - antes.y) < (a.lapiz ? 10 : 40);
    if (!cerca) { previo = { t, x: e.clientX, y: e.clientY, lapiz: a.lapiz, ultimo: hist.at(-1) }; return false; }
    if (hist.at(-1) !== antes.ultimo) { rehaz(hist, fut); fut.pop(); botones(); } // quita lo que hizo el primer toque
    elige(tool === 'borrador' ? ultima : 'borrador');
    dice(TOOLS[tool][1]);
    return true;
  }
  function suelta(e, anulado) {
    if (!dedos.delete(e.pointerId)) return;
    if (pinza) { if (!dedos.size) { pinza = null; ajusta(); } return; }
    const a = accion;
    if (!a || a.id !== e.pointerId) return;
    accion = null;
    clearTimeout(a.largo);
    if (!anulado && dobleToque(e, a)) return;
    if (a.mano) { barra(); return; }
    if (anulado) { pinta(); return; }
    if (a.it) {
      if (a.it.k === 'f' && Math.hypot(a.it.x2 - a.it.x, a.it.y2 - a.it.y) < 4) pintaVivo();
      else cambia([...pag().items, a.it]);
    } else if (a.borra) {
      const it = !a.movio && !a.sin.length && encima(...a.toque, 'tis'), fuera = it ? [it] : a.sin;
      if (fuera.length) cambia(pag().items.filter((i) => !fuera.includes(i))); else pintaVivo();
      if (it) dice('Eliminado', true);
    }
    else if (a.its) {
      if (a.its !== a.sin) reemplaza(a.its);
      else {
        pinta();
        if (a.ya && tool === 'sello') ponSello(...a.desde);
        else if (a.ya && esTexto(sel)) escribe(sel[0]);
      }
    } else if (a.lazo) {
      sel = pag().items.filter((i) => { const b = caja(i); return dentro([(b[0] + b[2]) / 2, (b[1] + b[3]) / 2], a.lazo); });
      opciones(); pintaVivo();
    } else if (a.toque && tool === 'texto') {
      escribe(null, ...a.toque);
    } else if (a.toque) ponSello(...a.toque);
    else pintaVivo();
  }
  function ponSello(x, y) {
    const g = { casilla: 30, visto: 36, alerta: 60 }[sello] || 220;
    sel = [{ k: 's', s: sello, c: tinta.sello, x: r1(x - g / 2), y: r1(y - g / 2), w: g }];
    cambia([...pag().items, ...sel]);
  }
  R.mesa.addEventListener('pointerup', (e) => {
    suelta(e);
    if (e.pointerType !== 'pen') return;
    finLapiz = e.timeStamp;
    try { if (!localStorage.getItem('adroosis_notas_truco2')) { dice('Toca dos veces la hoja, con la punta del lápiz o con un dedo, para cambiar entre lápiz y borrador.'); localStorage.setItem('adroosis_notas_truco2', '1'); } } catch (x) { /* sin almacenamiento no hay truco */ }
  });
  // En iPad, «Escribir a mano» se come trazos rápidos si la página no frena este evento
  R.mesa.addEventListener('touchmove', (e) => e.preventDefault(), { passive: false });
  R.mesa.addEventListener('pointercancel', (e) => suelta(e, true));
  const acerca = (f) => { zoom = Math.max(1, Math.min(5, zoom * f)); ajusta(); };
  R.mesa.addEventListener('wheel', (e) => { if (e.ctrlKey) { e.preventDefault(); acerca(e.deltaY < 0 ? 1.15 : 1 / 1.15); } }, { passive: false });
  const irA = (i) => { pi = Math.max(0, Math.min(N.paginas.length - 1, i)); sel = []; R.mesa.scrollTop = 0; ajusta(); opciones(); };

  const HACER = {
    salir: () => history.back(),
    deshacer: () => rehaz(hist, fut), rehacer: () => rehaz(fut, hist),
    antes: () => irA(pi - 1), despues: () => irA(pi + 1),
    mas: () => { sel = []; cambiaHojas([...N.paginas.slice(0, pi + 1), hoja(pag().papel), ...N.paginas.slice(pi + 1)], pi + 1); },
    hojas: () => { pintaHojas(); dlgHojas.showModal(); },
    vaciar: () => { if (pag().items.length) { cambia([]); dice('Hoja vacía', true); } },
    editar: () => escribe(sel[0]), girar: gira,
    fondo: () => { cambia([...sel, ...pag().items.filter((i) => !sel.includes(i))]); dice('Quedó detrás de lo demás', true); },
    duplicar: () => { const q = sel; sel = q.map((i) => mover(i, 24, 24)); cambia([...pag().items, ...sel]); },
    quitar: () => { const q = sel; sel = []; cambia(pag().items.filter((i) => !q.includes(i))); dice(q.length > 1 ? `${q.length} cosas eliminadas` : 'Eliminado', true); },
    acercar: () => acerca(1.3), alejar: () => acerca(1 / 1.3),
    dedo: () => { ponDedo(!dedo); opciones(); },
    enviar: abreEnviar,
  };
  editor.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.tool) elige(b.dataset.tool);
    if (HACER[b.dataset.a]) HACER[b.dataset.a]();
  });
  /* Panel de hojas: ir, mover, duplicar y eliminar */
  const minis = new WeakMap();
  async function pintaHojas() {
    const zona = dlgHojas.querySelector('.nt-hojas'), total = N.paginas.length, b = (q, i, ic, t, no) => `<button type="button" data-h="${q}" data-i="${i}" class="nt-b" aria-label="${t} hoja ${i + 1}" title="${t}"${no ? ' disabled' : ''}>${ico(ic)}</button>`;
    zona.innerHTML = N.paginas.map((p, i) => `<div${i === pi ? ' aria-current="true"' : ''}><button type="button" data-h="ir" data-i="${i}" aria-label="Ir a la hoja ${i + 1}"><img alt="" style="aspect-ratio:${W}/${p.alto}"><b>${i + 1}</b></button><div>${b('izq', i, 'fa-arrow-left', 'Adelantar', !i)}${b('der', i, 'fa-arrow-right', 'Atrasar', i === total - 1)}${b('copia', i, 'fa-copy', 'Duplicar')}${b('quita', i, 'fa-trash-can', 'Eliminar')}</div></div>`).join('');
    const imgs = zona.querySelectorAll('img');
    for (const [i, p] of [...N.paginas].entries()) {
      if (!minis.has(p)) minis.set(p, (await lienzo(p, 240)).toDataURL('image/jpeg', 0.7));
      imgs[i].src = minis.get(p);
    }
  }
  dlgHojas.addEventListener('click', (e) => {
    const b = e.target.closest('[data-h]');
    if (!b) return;
    const i = +b.dataset.i, ps = [...N.paginas], q = b.dataset.h;
    sel = [];
    if (q === 'ir') { dlgHojas.close(); irA(i); return; }
    if (q === 'copia') { ps.splice(i + 1, 0, { ...ps[i] }); cambiaHojas(ps, i + 1); }
    if (q === 'izq' || q === 'der') { const j = q === 'izq' ? i - 1 : i + 1; [ps[i], ps[j]] = [ps[j], ps[i]]; cambiaHojas(ps, j); }
    if (q === 'quita') {
      ps.splice(i, 1);
      cambiaHojas(ps.length ? ps : [hoja(pag().papel)], Math.max(0, Math.min(ps.length - 1, i < pi ? pi - 1 : pi)));
      dlgHojas.close();
      dice('Hoja eliminada', true);
      return;
    }
    pintaHojas();
  });

  const libre = (e) => N && !ventanas.some((d) => d.open) && !e.target.matches('input, select');
  document.addEventListener('paste', (e) => {
    if (!libre(e)) return;
    const f = [...e.clipboardData.files].find((x) => /^image\//.test(x.type)), t = e.clipboardData.getData('text/plain').trim().slice(0, 20000);
    if (f) ponFoto(f);
    else if (t) { elige('texto'); sel = [{ k: 't', x: 80, y: 100, w: W - 120, s: grosor.texto, c: tinta.texto, t }]; cambia([...pag().items, ...sel]); }
  });
  document.addEventListener('keydown', (e) => {
    if (!libre(e)) return;
    const paso = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    if (paso && sel.length) { e.preventDefault(); const g = e.shiftKey ? 20 : 4, d = tope(cajaDe(sel), paso[0] * g, paso[1] * g, pag().alto); reemplaza(sel.map((i) => mover(i, ...d))); return; }
    const k = e.key.toLowerCase();
    if ((e.ctrlKey || e.metaKey) && (k === 'z' || k === 'y')) { e.preventDefault(); HACER[k === 'y' || e.shiftKey ? 'rehacer' : 'deshacer'](); }
    if ((k === 'delete' || k === 'backspace') && sel.length) { e.preventDefault(); HACER.quitar(); }
  });
  R.titulo.addEventListener('input', () => { N.titulo = R.titulo.value.trim() || 'Sin título'; pronto(); });
  window.addEventListener('resize', () => { if (N) ajusta(); });

  /* ---------- Enviar y descargar. El PDF se arma al abrir la ventana: iPhone exige que el envío salga justo del toque ---------- */
  function baja(blob, nombre) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = nombre;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 60000);
  }
  async function abreEnviar() {
    const n = N, zona = dlgEnviar.querySelector('.nt-salidas');
    const nombre = n.titulo.replace(/[\\/:*?"<>|\u0000-\u001f]/g, ' ').replace(/\s+/g, ' ').trim() || 'Nota';
    zona.innerHTML = '<p role="status">Preparando el PDF…</p>';
    dlgEnviar.showModal();
    try {
      const pdf = new File([await pdfDe(n)], `${nombre}.pdf`, { type: 'application/pdf' });
      const img = new File([await blobDe(await lienzo(n.paginas[pi], 1588), 0.9)], `${nombre} - hoja ${pi + 1}.jpg`, { type: 'image/jpeg' });
      const puede = !!(navigator.canShare && navigator.canShare({ files: [pdf] }));
      const fila = (a, i, t, s) => `<button type="button" data-s="${a}">${ico(i)}<span><b>${t}</b><small>${s}</small></span></button>`;
      zona.innerHTML = `${puede ? fila('envia', 'fa-paper-plane', 'Enviar PDF', 'WhatsApp, correo o la app que elijas') : ''}${fila('pdf', 'fa-file-pdf', 'Descargar PDF', `${n.paginas.length} ${n.paginas.length === 1 ? 'hoja' : 'hojas'} · ${(pdf.size / 1048576).toFixed(1)} MB`)}
        ${fila('img', 'fa-image', 'Descargar esta hoja como imagen', 'JPG')}${fila('copia', 'fa-box-archive', 'Guardar copia editable', 'Para seguir en otro equipo con «Abrir archivo»')}
        ${puede ? '' : '<p>Este navegador no deja enviar directo: descarga el PDF y adjúntalo.</p>'}`;
      zona.onclick = async (e) => {
        const b = e.target.closest('[data-s]');
        if (!b) return;
        if (b.dataset.s === 'pdf') baja(pdf, pdf.name);
        if (b.dataset.s === 'img') baja(img, img.name);
        if (b.dataset.s === 'copia') baja(new Blob([JSON.stringify({ app: 'adroosis-notas', titulo: n.titulo, color: n.color, paginas: n.paginas })], { type: 'application/json' }), `${nombre}.adroosis`);
        if (b.dataset.s === 'envia') { try { await navigator.share({ files: [pdf], title: n.titulo }); } catch (x) { if (x.name !== 'AbortError') baja(pdf, pdf.name); } }
      };
    } catch (e) { zona.innerHTML = '<p role="alert">No pude preparar el PDF. Si la nota es muy larga, elimina algunas hojas e inténtalo de nuevo.</p>'; }
  }
})();
