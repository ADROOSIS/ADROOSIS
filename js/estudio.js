/* =========================================================
   ADROOSIS | Módulo Estudio (Biblioteca médica por áreas)
   Galería offline de hojas de repaso con áreas, buscador,
   filtros por especialidad y visor con zoom.
   Depende de js/estudio-data.js
   ========================================================= */
(function () {
  'use strict';

  var AREAS = window.ESTUDIO_AREAS || [];
  var DATA = window.ESTUDIO_DATA || [];
  var CATS = window.ESTUDIO_CATS || [];
  var META = window.ESTUDIO_META || {};
  var state = {
    area: (AREAS[0] && AREAS[0].id) || 'interna',
    cat: 'todas',
    q: '',
    list: [],
    idx: -1,
    zoom: 1
  };
  var lb = null;

  function norm(s) {
    return String(s == null ? '' : s)
      .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      .toLowerCase().trim();
  }

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
    });
  }

  function areaInfo(id) {
    for (var i = 0; i < AREAS.length; i++) if (AREAS[i].id === id) return AREAS[i];
    return { id: id || 'otros', label: 'Otra área', icon: 'fa-folder-open', color: '#0d9488', folder: '', desc: '' };
  }

  function catInfo(id) {
    for (var i = 0; i < CATS.length; i++) if (CATS[i].id === id) return CATS[i];
    return { id: id || 'otros', label: 'Otros', icon: 'fa-folder-open' };
  }

  function areaItems(id) {
    return DATA.filter(function (d) { return d.area === id; });
  }

  function areaCount(id) {
    return areaItems(id).length;
  }

  function activeAreas() {
    return AREAS.filter(function (a) { return areaCount(a.id) > 0; }).length;
  }

  function filtered() {
    var q = norm(state.q);
    return DATA.filter(function (d) {
      if (d.area !== state.area) return false;
      if (state.cat !== 'todas' && d.cat !== state.cat) return false;
      if (!q) return true;
      return norm([d.title, d.tags, catInfo(d.cat).label, areaInfo(d.area).label].join(' ')).indexOf(q) !== -1;
    });
  }

  function setCount(n) {
    var count = document.getElementById('estudio-count');
    if (count) count.textContent = n + (n === 1 ? ' tema' : ' temas');
  }

  function renderAreas() {
    var box = document.getElementById('estudio-areas');
    if (!box) return;
    box.innerHTML = AREAS.map(function (a) {
      var n = areaCount(a.id);
      var active = state.area === a.id;
      var soon = n === 0;
      return '<button type="button" onclick="estudioSetArea(\'' + a.id + '\')" class="estudio-area' +
          (active ? ' is-active' : '') + (soon ? ' is-soon' : '') + '" style="--area:' + esc(a.color || '#0d9488') + '" aria-pressed="' + active + '">' +
          '<span class="estudio-area-ico"><i class="fa-solid ' + (a.icon || 'fa-folder-open') + '"></i></span>' +
          '<span class="estudio-area-txt">' +
            '<span class="estudio-area-name">' + esc(a.label) + '</span>' +
            '<span class="estudio-area-desc">' + esc(a.desc || '') + '</span>' +
          '</span>' +
          '<span class="estudio-area-n">' + (soon ? 'Pronto' : n) + '</span>' +
        '</button>';
    }).join('');
  }

  function renderCats() {
    var box = document.getElementById('estudio-cats');
    if (!box) return;
    var items = areaItems(state.area);
    box.innerHTML = CATS.map(function (c) {
      var n = c.id === 'todas' ? items.length : items.filter(function (d) { return d.cat === c.id; }).length;
      if (!n && c.id !== 'todas') return '';
      var active = state.cat === c.id;
      return '<button type="button" onclick="estudioSetCat(\'' + c.id + '\')" class="estudio-cat' + (active ? ' is-active' : '') + '" aria-pressed="' + active + '">' +
        '<i class="fa-solid ' + c.icon + '"></i><span>' + esc(c.label) + '</span><span class="estudio-cat-n">' + n + '</span></button>';
    }).join('');
  }

  function showAreaSoon() {
    var a = areaInfo(state.area);
    var box = document.getElementById('estudio-area-empty');
    if (box) box.classList.remove('hidden');
    var ico = document.getElementById('estudio-area-empty-ico');
    if (ico) ico.className = 'fa-solid ' + (a.icon || 'fa-folder-open') + ' text-xl';
    var name = document.getElementById('estudio-area-empty-name');
    if (name) name.textContent = a.label + ' · Próximamente';
    var desc = document.getElementById('estudio-area-empty-desc');
    if (desc) desc.textContent = (a.desc ? a.desc + '. ' : '') + 'Aún no hay hojas disponibles en esta área.';
    var path = document.getElementById('estudio-area-empty-path');
    if (path) path.textContent = 'Estudio/' + (a.folder || a.label);
    var tools = document.getElementById('estudio-tools');
    if (tools) tools.classList.add('hidden');
  }

  function renderGrid() {
    var grid = document.getElementById('estudio-grid');
    if (!grid) return;
    var items = areaItems(state.area);

    if (!items.length) {
      state.list = [];
      grid.innerHTML = '';
      setCount(0);
      var maybeEmpty = document.getElementById('estudio-empty');
      if (maybeEmpty) maybeEmpty.classList.add('hidden');
      showAreaSoon();
      return;
    }

    var tools = document.getElementById('estudio-tools');
    if (tools) tools.classList.remove('hidden');
    var soonBox = document.getElementById('estudio-area-empty');
    if (soonBox) soonBox.classList.add('hidden');

    state.list = filtered();
    setCount(state.list.length);

    if (!state.list.length) {
      grid.innerHTML = '';
      var empty = document.getElementById('estudio-empty');
      if (empty) empty.classList.remove('hidden');
      return;
    }
    var emptyEl = document.getElementById('estudio-empty');
    if (emptyEl) emptyEl.classList.add('hidden');

    grid.innerHTML = state.list.map(function (d) {
      var c = catInfo(d.cat);
      return '<button type="button" class="estudio-card group" onclick="estudioOpen(\'' + d.slug + '\')" aria-label="Abrir ' + esc(d.title) + '">' +
        '<span class="estudio-thumb">' +
          '<img src="' + esc(d.thumb) + '" alt="Vista previa de ' + esc(d.title) + '" loading="lazy" decoding="async" ' +
            'onerror="this.onerror=null;this.src=\'' + esc(d.view) + '\'">' +
          '<span class="estudio-chip"><i class="fa-solid ' + c.icon + '"></i> ' + esc(c.label) + '</span>' +
          '<span class="estudio-zoom-hint"><i class="fa-solid fa-magnifying-glass-plus"></i></span>' +
        '</span>' +
        '<span class="estudio-card-body">' +
          '<span class="estudio-card-title">' + esc(d.title) + '</span>' +
          '<span class="estudio-card-sub">Hoja de repaso · tocar para ampliar</span>' +
        '</span>' +
      '</button>';
    }).join('');
  }

  function renderStats() {
    var temas = document.getElementById('estudio-stat-temas');
    if (temas) temas.textContent = DATA.length;
    var areas = document.getElementById('estudio-stat-areas');
    if (areas) areas.textContent = activeAreas();
    var totalAreas = document.getElementById('estudio-stat-areas-total');
    if (totalAreas) totalAreas.textContent = AREAS.length;
    var esp = document.getElementById('estudio-stat-especialidades');
    if (esp) esp.textContent = DATA.reduce(function (acc, d) {
      if (d.cat && d.cat !== 'todas' && acc.indexOf(d.cat) === -1) acc.push(d.cat);
      return acc;
    }, []).length;
  }

  function render() {
    if (!DATA.length) {
      var grid = document.getElementById('estudio-grid');
      if (grid) grid.innerHTML = '<p class="text-sm text-slate-500 col-span-full">No se encontraron hojas de estudio. Revisa la carpeta <code>Estudio/</code>.</p>';
      return;
    }
    renderStats();
    renderAreas();
    renderCats();
    renderGrid();
  }

  window.estudioSetArea = function (id) {
    if (!id || id === state.area) return;
    state.area = id;
    state.cat = 'todas';
    state.q = '';
    var search = document.getElementById('estudio-search');
    if (search) search.value = '';
    render();
  };

  window.estudioSetCat = function (id) {
    state.cat = id || 'todas';
    render();
    var box = document.getElementById('estudio-cats');
    if (box) box.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  };

  window.estudioSearch = function (q) {
    state.q = q || '';
    render();
  };

  window.renderEstudio = render;

  /* ------------------------- Visor ------------------------- */

  function ensureLightbox() {
    if (lb) return;
    lb = document.createElement('div');
    lb.id = 'estudio-lightbox';
    lb.className = 'estudio-lb hidden';
    lb.setAttribute('role', 'dialog');
    lb.setAttribute('aria-modal', 'true');
    lb.setAttribute('aria-label', 'Visor de hoja de estudio');
    lb.innerHTML =
      '<div class="estudio-lb-top">' +
        '<div class="estudio-lb-head">' +
          '<p id="estudio-lb-cat" class="estudio-lb-cat"></p>' +
          '<h3 id="estudio-lb-title" class="estudio-lb-title"></h3>' +
        '</div>' +
        '<div class="estudio-lb-actions">' +
          '<a id="estudio-lb-open" class="estudio-lb-open" target="_blank" rel="noopener"><i class="fa-solid fa-up-right-from-square"></i><span>Abrir imagen</span></a>' +
          '<button type="button" class="estudio-lb-close" onclick="estudioClose()" aria-label="Cerrar visor"><i class="fa-solid fa-xmark"></i></button>' +
        '</div>' +
      '</div>' +
      '<button type="button" class="estudio-lb-nav prev" onclick="estudioPrev()" aria-label="Anterior"><i class="fa-solid fa-chevron-left"></i></button>' +
      '<button type="button" class="estudio-lb-nav next" onclick="estudioNext()" aria-label="Siguiente"><i class="fa-solid fa-chevron-right"></i></button>' +
      '<div id="estudio-lb-scroll" class="estudio-lb-scroll">' +
        '<img id="estudio-lb-img" class="estudio-lb-img" alt="" onclick="estudioToggleZoom()">' +
      '</div>' +
      '<div class="estudio-lb-bottom">' +
        '<span id="estudio-lb-counter" class="estudio-lb-counter"></span>' +
        '<div class="estudio-zoom" role="group" aria-label="Zoom">' +
          '<button type="button" onclick="estudioZoom(-1)" aria-label="Alejar"><i class="fa-solid fa-minus"></i></button>' +
          '<button type="button" id="estudio-zoom-label" onclick="estudioResetZoom()" aria-label="Restablecer zoom">100%</button>' +
          '<button type="button" onclick="estudioZoom(1)" aria-label="Acercar"><i class="fa-solid fa-plus"></i></button>' +
        '</div>' +
        '<span class="estudio-lb-hint"><i class="fa-solid fa-hand-pointer"></i> Desliza o usa ← →</span>' +
      '</div>';
    document.body.appendChild(lb);

    var scroller = document.getElementById('estudio-lb-scroll');
    var sx = 0, sy = 0, st = 0;
    scroller.addEventListener('touchstart', function (e) {
      if (state.zoom > 1 || e.touches.length !== 1) { st = 0; return; }
      sx = e.touches[0].clientX; sy = e.touches[0].clientY; st = Date.now();
    }, { passive: true });
    scroller.addEventListener('touchend', function (e) {
      if (state.zoom > 1 || !e.changedTouches.length) return;
      var dx = e.changedTouches[0].clientX - sx;
      var dy = e.changedTouches[0].clientY - sy;
      if (Date.now() - st > 900) return;
      if (Math.abs(dx) > 70 && Math.abs(dx) > Math.abs(dy) * 1.5) {
        if (dx < 0) window.estudioNext(); else window.estudioPrev();
      }
    }, { passive: true });
  }

  function current() {
    return state.list[state.idx] || null;
  }

  function preload(i) {
    var d = state.list[i];
    if (!d) return;
    var im = new Image();
    im.src = d.view;
  }

  function paint() {
    var d = current();
    if (!d) return;
    var a = areaInfo(d.area);
    var c = catInfo(d.cat);
    var img = document.getElementById('estudio-lb-img');
    var cat = document.getElementById('estudio-lb-cat');
    var title = document.getElementById('estudio-lb-title');
    var open = document.getElementById('estudio-lb-open');
    var counter = document.getElementById('estudio-lb-counter');
    if (cat) cat.innerHTML = '<i class="fa-solid ' + a.icon + '"></i> ' + esc(a.label) + ' · <i class="fa-solid ' + c.icon + '"></i> ' + esc(c.label);
    if (title) title.textContent = d.title;
    if (open) open.href = d.view;
    if (counter) counter.textContent = (state.idx + 1) + ' / ' + state.list.length;
    if (img) {
      img.alt = 'Hoja de estudio: ' + d.title;
      img.src = d.view;
      img.style.width = (state.zoom * 100) + '%';
      img.style.cursor = state.zoom > 1 ? 'zoom-out' : 'zoom-in';
    }
    var zl = document.getElementById('estudio-zoom-label');
    if (zl) zl.textContent = Math.round(state.zoom * 100) + '%';
    var scroller = document.getElementById('estudio-lb-scroll');
    if (scroller) scroller.scrollTo({ top: 0, left: 0 });
    preload(state.idx + 1);
    preload(state.idx - 1);
  }

  window.estudioOpen = function (slug) {
    ensureLightbox();
    var i = -1, k;
    for (k = 0; k < state.list.length; k++) if (state.list[k].slug === slug) { i = k; break; }
    if (i < 0) {
      var item = null;
      for (k = 0; k < DATA.length; k++) if (DATA[k].slug === slug) { item = DATA[k]; break; }
      if (!item) return;
      state.area = item.area;
      state.cat = 'todas';
      state.q = '';
      var search = document.getElementById('estudio-search');
      if (search) search.value = '';
      renderAreas();
      renderCats();
      renderGrid();
      state.list = filtered();
      for (k = 0; k < state.list.length; k++) if (state.list[k].slug === slug) { i = k; break; }
    }
    if (i < 0) return;
    state.idx = i;
    state.zoom = 1;
    lb.classList.remove('hidden');
    document.body.style.overflow = 'hidden';
    paint();
  };

  window.estudioClose = function () {
    if (!lb) return;
    lb.classList.add('hidden');
    document.body.style.overflow = '';
    var img = document.getElementById('estudio-lb-img');
    if (img) img.src = '';
  };

  window.estudioPrev = function () {
    if (!state.list.length) return;
    state.idx = (state.idx - 1 + state.list.length) % state.list.length;
    state.zoom = 1;
    paint();
  };

  window.estudioNext = function () {
    if (!state.list.length) return;
    state.idx = (state.idx + 1) % state.list.length;
    state.zoom = 1;
    paint();
  };

  var ZOOMS = [1, 1.5, 2, 3];

  window.estudioZoom = function (dir) {
    var i = ZOOMS.indexOf(state.zoom);
    if (i < 0) i = 0;
    i = Math.max(0, Math.min(ZOOMS.length - 1, i + dir));
    state.zoom = ZOOMS[i];
    var img = document.getElementById('estudio-lb-img');
    if (img) {
      img.style.width = (state.zoom * 100) + '%';
      img.style.cursor = state.zoom > 1 ? 'zoom-out' : 'zoom-in';
    }
    var zl = document.getElementById('estudio-zoom-label');
    if (zl) zl.textContent = Math.round(state.zoom * 100) + '%';
  };

  window.estudioResetZoom = function () {
    state.zoom = 1;
    var img = document.getElementById('estudio-lb-img');
    if (img) { img.style.width = '100%'; img.style.cursor = 'zoom-in'; }
    var zl = document.getElementById('estudio-zoom-label');
    if (zl) zl.textContent = '100%';
  };

  window.estudioToggleZoom = function () {
    if (state.zoom > 1) window.estudioResetZoom();
    else window.estudioZoom(1);
  };

  document.addEventListener('keydown', function (e) {
    if (!lb || lb.classList.contains('hidden')) return;
    if (e.key === 'Escape') { e.preventDefault(); window.estudioClose(); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); window.estudioPrev(); }
    else if (e.key === 'ArrowRight') { e.preventDefault(); window.estudioNext(); }
    else if (e.key === '+' || e.key === '=') { e.preventDefault(); window.estudioZoom(1); }
    else if (e.key === '-') { e.preventDefault(); window.estudioZoom(-1); }
  });
})();
