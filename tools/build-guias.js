#!/usr/bin/env node
/*
 * build-guias.js
 * Genera la biblioteca estática de guías clínicas de Adroosis a partir de
 * js/data.js (tríadas y semiología) y del vademécum ya verificado de la app.
 *
 * Uso:  node tools/build-guias.js
 *
 * Salida:
 *   guias/index.html
 *   guias/triadas/index.html + una página por tríada
 *   guias/vademecum/index.html + una página por medicamento
 *   guias/semiologia/index.html + una página por síndrome
 *   guias/algoritmos/ y guias/calculadoras/ (lista en tools/guias-publicas.js)
 *   sitemap.xml
 */

const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.resolve(__dirname, '..');
const SITE = 'https://adroosis.github.io/ADROOSIS';
const TODAY = new Date().toLocaleDateString('sv-SE');
const FECHA = '%%FECHA%%'; // write() pone la fecha: hoy si la página cambió, la anterior si no
const AUTOR = 'Equipo Adroosis';
const OUT = path.join(ROOT, 'guias');

/* ---------------------------------------------------------------- datos */

const ctx = { window: {}, document: {}, console };
vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(ROOT, 'js', 'data.js'), 'utf8'), ctx, { timeout: 15000 });

function read(name) {
  try {
    return vm.runInContext(name, ctx);
  } catch (error) {
    console.warn('No se pudo leer', name, error.message);
    return [];
  }
}

const triadsRaw = read('triadsDatabase');
const drugsRaw = require('./vademecum')();
const semioRaw = read('semiologiaData');
const app = require('./app-datos');
const PUBLICOS = require('./guias-publicas');

/* ------------------------------------------------------------- utilidades */

function esc(value) {
  return String(value == null ? '' : value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function txt(value) {
  return esc(String(value == null ? '' : value).replace(/\s+/g, ' ').trim());
}

function stripNumber(value) {
  return String(value == null ? '' : value).replace(/^\s*\d+[.)]\s*/, '');
}

function plain(value) {
  return String(value == null ? '' : value)
    .replace(/<[^>]*>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function truncate(value, max) {
  const text = plain(value);
  if (text.length <= max) return text;
  const cut = text.slice(0, max - 1);
  const space = cut.lastIndexOf(' ');
  return (space > max * 0.6 ? cut.slice(0, space) : cut).replace(/[,;:.\s]+$/, '') + '…';
}

function slugify(value) {
  const slug = String(value)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .replace(/-{2,}/g, '-');
  return slug || 'tema';
}

function dedupe(list, key) {
  const seen = new Set();
  return list.filter((item) => {
    const id = item && item[key];
    if (id == null || seen.has(id)) return false;
    seen.add(id);
    return true;
  });
}

function assignSlugs(list, baseName) {
  const used = new Set();
  return list.map((item) => {
    let base = slugify(baseName(item)) || 'tema';
    let candidate = base;
    let i = 2;
    while (used.has(candidate)) candidate = base + '-' + i++;
    used.add(candidate);
    return { item, slug: candidate };
  });
}

function jsonLd(value) {
  return JSON.stringify(value).replace(/</g, '\\u003c');
}

function breadcrumbLd(extra) {
  const items = [
    { name: 'Inicio', url: SITE + '/' },
    { name: 'Guías clínicas', url: SITE + '/guias/' },
    ...extra,
  ];
  return {
    '@type': 'BreadcrumbList',
    itemListElement: items.map((entry, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: entry.name,
      item: entry.url,
    })),
  };
}

/* --------------------------------------------------------------- etiquetas */

const TRIAD_CATS = {
  cardio: 'Cardiovascular',
  gastro: 'Gastrointestinal',
  neuro: 'Neurológico',
  endo: 'Endocrino y metabolismo',
  psiq: 'Psiquiatría',
  genetica: 'Genética',
  urgencias: 'Urgencias',
};

const SEMIO_CATS = {
  cardio: 'Cardiovascular',
  neuro: 'Neurológico',
  gastro: 'Gastrointestinal',
  infecto: 'Infeccioso',
  urgencias: 'Urgencias',
  respiratorio: 'Respiratorio',
  renal: 'Renal',
  msk: 'Musculoesquelético',
  general: 'General',
  psiq: 'Psiquiatría',
  gineco: 'Ginecología',
  uro: 'Urología',
  orl: 'Otorrinolaringología',
  oftalmo: 'Oftalmología',
  endo: 'Endocrino',
  trauma: 'Trauma',
  pediatria: 'Pediatría',
  neonato: 'Neonatología',
  toxico: 'Toxicología',
};

/* ---------------------------------------------------------------- plantilla */

function layout(opts) {
  const title = esc(opts.title) + ' · Adroosis';
  const description = esc(opts.description);
  return `<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title}</title>
<meta name="description" content="${description}">
<meta name="author" content="${AUTOR}">
<meta name="robots" content="index,follow,max-image-preview:large">
<meta name="theme-color" content="#123B32">
<link rel="canonical" href="${opts.canonical}">
<link rel="icon" href="${opts.rel}/favicon.ico" sizes="any">
<link rel="icon" type="image/png" sizes="48x48" href="${opts.rel}/favicon-48.png">
<link rel="apple-touch-icon" href="${opts.rel}/apple-touch-icon.png">
<meta property="og:type" content="article">
<meta property="og:site_name" content="Adroosis">
<meta property="og:locale" content="es_CO">
<meta property="og:title" content="${esc(opts.title)}">
<meta property="og:description" content="${description}">
<meta property="og:url" content="${opts.canonical}">
<meta property="og:image" content="${SITE}/icon-512.png">
<meta name="twitter:card" content="summary">
<meta name="twitter:title" content="${esc(opts.title)}">
<meta name="twitter:description" content="${description}">
<link rel="stylesheet" href="${opts.cssHref}">
<script type="application/ld+json">${jsonLd(opts.jsonld)}</script>
</head>
<body>
<header class="top">
  <div class="wrap bar">
    <a class="brand" href="${opts.rel}/index.html"><img src="${opts.rel}/icon-192.png" alt="" width="30" height="30"><span>Adro<b>osis</b></span></a>
    <nav class="topnav" aria-label="Navegación principal">
      <a href="${opts.rel}/guias/">Guías clínicas</a>
      <a href="${opts.rel}/guias/triadas/">Tríadas</a>
      <a href="${opts.rel}/guias/vademecum/">Vademécum</a>
      <a href="${opts.rel}/guias/semiologia/">Semiología</a>
      <a href="${opts.rel}/guias/algoritmos/">Algoritmos</a>
      <a href="${opts.rel}/guias/calculadoras/">Calculadoras</a>
      <a class="app" href="${opts.rel}/index.html">Abrir app</a>
    </nav>
  </div>
</header>
<div class="wrap">${opts.crumbs}</div>
<main class="wrap">
${opts.body}
</main>
<footer class="site-footer">
  <div class="wrap">
    <p>Elaborado por ${AUTOR}${opts.fechada ? ` · Actualizado el <time datetime="${FECHA}">${FECHA}</time>` : ''}</p>
    <p><strong>Aviso:</strong> material educativo de repaso para estudiantes y profesionales de la salud. No sustituye las guías clínicas vigentes, el juicio clínico ni la valoración individual del paciente.</p>
    <div class="links">
      <a href="${opts.rel}/index.html">Adroosis</a>
      <a href="${opts.rel}/guias/">Guías clínicas</a>
      <a href="${opts.rel}/guias/triadas/">Tríadas clínicas</a>
      <a href="${opts.rel}/guias/vademecum/">Vademécum</a>
      <a href="${opts.rel}/guias/semiologia/">Semiología</a>
      <a href="${opts.rel}/guias/algoritmos/">Algoritmos</a>
      <a href="${opts.rel}/guias/calculadoras/">Calculadoras</a>
    </div>
  </div>
</footer>
</body>
</html>
`;
}

function crumbs(rel, section, sectionName, current) {
  return `<nav class="crumbs" aria-label="Ruta de navegación"><a href="${rel}/index.html">Inicio</a> › <a href="${rel}/guias/">Guías clínicas</a> › <a href="${rel}/guias/${section}/">${sectionName}</a> › <span>${esc(current)}</span></nav>`;
}

/* ------------------------------------------------------------------ datos */

const triads = dedupe(triadsRaw, 'id');
const drugs = dedupe(drugsRaw, 'name');
const semios = dedupe(semioRaw, 'id').map((item) => ({
  ...item,
  cleanTitle: String(item.title || '').replace(/^\s*\d+\.\s*/, '').trim(),
}));

const triadPages = assignSlugs(triads, (item) => item.name);
const drugPages = assignSlugs(drugs, (item) => item.name);
const semioPages = assignSlugs(semios, (item) => item.cleanTitle);

/* --------------------------------------------------------------- escritura */

const previas = new Map();
const fechas = new Map();

function cleanDir(dir) {
  if (fs.existsSync(dir)) {
    for (const f of fs.readdirSync(dir)) previas.set(path.join(dir, f), fs.readFileSync(path.join(dir, f), 'utf8').replace(/\r\n/g, '\n'));
  }
  if (fs.existsSync(dir)) fs.rmSync(dir, { recursive: true, force: true });
  fs.mkdirSync(dir, { recursive: true });
}

// El menú y el pie cambian en todas las páginas a la vez: solo cuenta el contenido.
const contenido = (h) => h.slice(h.indexOf('<main'), h.indexOf('</main>'));

function write(file, content) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const antes = previas.get(file) || '';
  const fecha = (antes.match(/"dateModified":"([\d-]+)"/) || [])[1];
  const final = fecha && contenido(content) === contenido(antes) ? fecha : TODAY;
  fechas.set(file, final);
  fs.writeFileSync(file, content.split(FECHA).join(final), 'utf8');
}

/* ------------------------------------------------------------- tríadas */

const triadUrl = (slug) => `${SITE}/guias/triadas/${slug}.html`;

function triadPage(item, slug) {
  const category = TRIAD_CATS[item.category] || 'Clínica';
  const canonical = triadUrl(slug);
  const title = `${item.name}: componentes y significado clínico`;
  const description = truncate(
    `${item.name}: componentes, patología asociada (${item.entity}) y perla clínica. Guía rápida de semiología para estudiantes y profesionales.`,
    155
  );
  const items = (item.items || []).map((row) => `<li>${txt(stripNumber(row))}</li>`).join('\n');
  const related = triadPages
    .filter((entry) => entry.slug !== slug && entry.item.category === item.category)
    .slice(0, 6)
    .map(
      (entry) =>
        `<li><a href="./${entry.slug}.html"><strong>${txt(entry.item.name)}</strong><span>${txt(entry.item.entity)}</span></a></li>`
    )
    .join('\n');

  const body = `
<article class="page">
  <div class="meta"><span class="chip brand">${esc(category)}</span><span class="chip">Tríada clínica</span></div>
  <h1>${esc(item.name)}: componentes y significado clínico</h1>
  <p class="lead">La <strong>${esc(item.name)}</strong> reúne los signos clásicos de <strong>${esc(item.entity)}</strong>. Reconocerla orienta la sospecha diagnóstica y ayuda a priorizar la evaluación del paciente.</p>

  <div class="callout"><strong>Perla clínica:</strong> ${txt(item.pearl)}</div>

  <h2>Componentes</h2>
  <ol>
${items}
  </ol>

  <h2>¿Qué significa?</h2>
  <p>La presencia de estos elementos orienta a <strong>${esc(item.entity)}</strong>. No es un diagnóstico automático: su valor depende del contexto clínico, de los hallazgos del examen y de los estudios dirigidos.</p>

  <h2>Cuándo sospecharla</h2>
  <p>Sospecha esta tríada cuando el paciente presenta uno o varios de sus componentes, sobre todo si el cuadro es compatible con ${esc(item.entity)}. La tríada puede aparecer de forma incompleta.</p>

  <div class="callout warn"><strong>Seguridad clínica:</strong> si existe deterioro hemodinámico, compromiso de la vía aérea, alteración del estado de conciencia o riesgo vital, la valoración debe ser urgente, con independencia de que la tríada esté completa.</div>

  <h2>Preguntas frecuentes</h2>
  <div class="faq">
    <h3>¿Cuáles son los componentes de esta tríada?</h3>
    <ol>${items}</ol>
    <h3>¿Con qué patología se relaciona?</h3>
    <p>Con <strong>${esc(item.entity)}</strong>.</p>
    <h3>¿Hace falta tener la tríada completa para sospechar el cuadro?</h3>
    <p>No. Muchos pacientes se presentan de forma incompleta y la ausencia de un componente no descarta la entidad. Integra el contexto clínico, el examen físico y los estudios disponibles.</p>
  </div>

  <h2>Más tríadas de ${esc(category)}</h2>
  <ul class="card-list">
${related}
  </ul>

  <p style="margin-top:22px">
    <a class="cta" href="../../index.html?abrir=triadas&amp;q=${encodeURIComponent(item.name)}">Abrir en la app</a>
    <a class="cta ghost" href="./">Todas las tríadas</a>
  </p>
</article>`;

  const page = layout({
    title,
    description,
    canonical,
    rel: '../..',
    cssHref: '../guia.css',
    fechada: true,
    crumbs: crumbs('../..', 'triadas', 'Tríadas clínicas', item.name),
    body,
    jsonld: {
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': 'MedicalWebPage',
          name: title,
          headline: title,
          description,
          url: canonical,
          inLanguage: 'es',
          about: { '@type': 'MedicalCondition', name: item.entity },
          isPartOf: { '@type': 'WebSite', name: 'Adroosis', url: SITE + '/' },
          author: { '@type': 'Organization', name: AUTOR, url: SITE + '/' },
          publisher: { '@type': 'Organization', name: 'Adroosis', url: SITE + '/' },
          dateModified: FECHA,
        },
        breadcrumbLd([
          { name: 'Tríadas clínicas', url: SITE + '/guias/triadas/' },
          { name: item.name, url: canonical },
        ]),
      ],
    },
  });

  return { slug, canonical, page, file: path.join(OUT, new URL(canonical).pathname.split('/guias/')[1]) };
}

cleanDir(path.join(OUT, 'triadas'));
const triadFiles = triadPages.map(({ item, slug }) => {
  const result = triadPage(item, slug);
  write(path.join(OUT, 'triadas', slug + '.html'), result.page);
  return result;
});

/* ------------------------------------------------------------ vademécum */

const drugUrl = (slug) => `${SITE}/guias/vademecum/${slug}.html`;

function listBlock(value) {
  if (Array.isArray(value)) {
    if (!value.length) return '<p class="nota">Sin datos registrados.</p>';
    return `<ul>${value.map((row) => `<li>${txt(row)}</li>`).join('')}</ul>`;
  }
  if (!value) return '<p class="nota">Sin datos registrados.</p>';
  return `<p>${txt(value)}</p>`;
}

function fuenteHtml(item) {
  const nota = item.nota ? ` ${txt(item.nota)}` : '';
  if (!item.verificado) {
    return `<div class="callout warn"><strong>Pendiente de verificar:</strong> confirma la dosis con la ficha técnica antes de usarla.${nota}</div>`;
  }
  return `<p class="nota">Fuente: <a href="${esc(item.fuente.url)}" rel="noopener">${txt(item.fuente.t)}</a> · revisado ${txt(item.revisado)}. Alcance de la revisión: ${txt(item.alcance)}${nota}</p>`;
}

function drugPage(item, slug) {
  const canonical = drugUrl(slug);
  const title = `${item.name}: dosis, indicaciones y precauciones`;
  const description = truncate(
    `Dosis en adultos y niños, ajuste renal, indicaciones, presentación y precauciones de ${item.name}. Guía rápida de farmacología.`,
    155
  );
  const related = drugPages
    .filter((entry) => entry.slug !== slug && entry.item.group === item.group)
    .slice(0, 6)
    .map(
      (entry) =>
        `<li><a href="./${entry.slug}.html"><strong>${txt(entry.item.name)}</strong><span>${txt(entry.item.group)}</span></a></li>`
    )
    .join('\n');

  const risk = item.altoRiesgo
    ? '<span class="chip risk">Alto riesgo</span>'
    : '';

  const body = `
<article class="page">
  <div class="meta"><span class="chip brand">${esc(item.group || 'Farmacología')}</span>${risk}<span class="chip">Medicamento</span></div>
  <h1>${esc(item.name)}: dosis, indicaciones y precauciones</h1>
  <p class="lead">${txt(item.descripcion || item.name + ' pertenece al grupo ' + (item.group || 'farmacológico') + '.')}</p>

  ${item.altoRiesgo ? '<div class="callout danger"><strong>Medicamento de alto riesgo:</strong> requiere verificación independiente de la dosis, la vía y la velocidad de administración, además de los protocolos institucionales.</div>' : ''}

  <h2>Indicaciones</h2>
  ${listBlock(item.indicaciones)}

  <h2>Dosis</h2>
  <table>
    <tbody>
      <tr><th>Adultos</th><td>${txt(item.adult) || 'Sin datos registrados.'}</td></tr>
      <tr><th>Pediatría</th><td>${txt(item.ped) || 'Sin datos registrados.'}</td></tr>
      <tr><th>Ajuste renal</th><td>${txt(item.renal) || 'Sin datos registrados.'}</td></tr>
      <tr><th>Presentación</th><td>${txt(item.presentacion) || 'Sin datos registrados.'}</td></tr>
      <tr><th>Embarazo y lactancia</th><td>${txt(item.embarazo) || 'Sin datos registrados.'}</td></tr>
    </tbody>
  </table>

  ${fuenteHtml(item)}

  <h2>Interacciones</h2>
  ${listBlock(item.interacciones)}

  <h2>Advertencias</h2>
  <div class="callout warn"><strong>Precaución:</strong> ${txt(item.warning) || 'Revisa la ficha técnica y ajusta según el contexto clínico del paciente.'}</div>

  <h2>Preguntas frecuentes</h2>
  <div class="faq">
    <h3>¿Cuál es la dosis en adultos?</h3>
    <p>${txt(item.adult) || 'Consulta la ficha técnica y los protocolos locales.'}</p>
    <h3>¿Requiere ajuste en insuficiencia renal?</h3>
    <p>${txt(item.renal) || 'Consulta la ficha técnica y los protocolos locales.'}</p>
    <h3>¿Qué precauciones deben tenerse en cuenta?</h3>
    <p>${txt(item.warning) || 'Verifica alergias, interacciones y contraindicaciones antes de administrar.'}</p>
  </div>

  <h2>Otros medicamentos del grupo ${esc(item.group || 'farmacológico')}</h2>
  <ul class="card-list">
${related}
  </ul>

  <p style="margin-top:22px">
    <a class="cta" href="../../index.html?abrir=farmaco&amp;q=${encodeURIComponent(item.name)}">Abrir en la app</a>
    <a class="cta ghost" href="./">Todo el vademécum</a>
  </p>
</article>`;

  const page = layout({
    title,
    description,
    canonical,
    rel: '../..',
    cssHref: '../guia.css',
    fechada: true,
    crumbs: crumbs('../..', 'vademecum', 'Vademécum', item.name),
    body,
    jsonld: {
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': 'MedicalWebPage',
          name: title,
          headline: title,
          description,
          url: canonical,
          inLanguage: 'es',
          about: { '@type': 'Drug', name: item.name },
          isPartOf: { '@type': 'WebSite', name: 'Adroosis', url: SITE + '/' },
          author: { '@type': 'Organization', name: AUTOR, url: SITE + '/' },
          publisher: { '@type': 'Organization', name: 'Adroosis', url: SITE + '/' },
          dateModified: FECHA,
        },
        breadcrumbLd([
          { name: 'Vademécum', url: SITE + '/guias/vademecum/' },
          { name: item.name, url: canonical },
        ]),
      ],
    },
  });

  return { slug, canonical, page, file: path.join(OUT, new URL(canonical).pathname.split('/guias/')[1]) };
}

cleanDir(path.join(OUT, 'vademecum'));
const drugFiles = drugPages.map(({ item, slug }) => {
  const result = drugPage(item, slug);
  write(path.join(OUT, 'vademecum', slug + '.html'), result.page);
  return result;
});

/* ------------------------------------------------------------ semiología */

const semioUrl = (slug) => `${SITE}/guias/semiologia/${slug}.html`;

function semioPage(item, slug) {
  const canonical = semioUrl(slug);
  const category = SEMIO_CATS[item.cat] || 'General';
  const title = `${item.cleanTitle}: semiología y banderas rojas`;
  const description = truncate(
    `${item.cleanTitle}: qué explorar, hallazgos clave y banderas rojas. ${item.desc}`,
    155
  );
  const related = semioPages
    .filter((entry) => entry.slug !== slug && entry.item.cat === item.cat)
    .slice(0, 6)
    .map(
      (entry) =>
        `<li><a href="./${entry.slug}.html"><strong>${txt(entry.item.cleanTitle)}</strong><span>${txt(entry.item.desc)}</span></a></li>`
    )
    .join('\n');

  const calcLabel = String(item.calcLabel || '').replace(/^Calcular\s+/i, '').trim();
  const calcQuery = calcLabel.split('/')[0].trim();
  const calc = item.calcId
    ? `<h2>Calculadora relacionada</h2>
  <p>${txt(item.calcLabel)}.</p>
  <p><a class="cta ghost" href="../../index.html?abrir=calculadoras&amp;q=${encodeURIComponent(calcQuery)}">Abrir ${txt(item.calcLabel)}</a></p>`
    : '';

  const body = `
<article class="page">
  <div class="meta"><span class="chip brand">${esc(category)}</span><span class="chip">Semiología</span></div>
  <h1>${esc(item.cleanTitle)}: semiología y banderas rojas</h1>
  <p class="lead">${txt(item.desc)}</p>

  <h2>Qué explorar (ALICIA / Semiología)</h2>
  <p>${txt(item.alicia)}</p>

  <h2>Banderas rojas</h2>
  <div class="callout danger"><strong>Red flags:</strong> ${txt(item.redFlags)}</div>

  ${calc}

  <h2>Preguntas frecuentes</h2>
  <div class="faq">
    <h3>¿Qué hallazgos debo buscar en la anamnesis y el examen?</h3>
    <p>${txt(item.alicia)}</p>
    <h3>¿Cuáles son las banderas rojas?</h3>
    <p>${txt(item.redFlags)}</p>
    <h3>¿Cuándo buscar atención urgente?</h3>
    <p>Ante banderas rojas, inestabilidad hemodinámica o deterioro rápido del paciente, la evaluación debe ser urgente e inmediata.</p>
  </div>

  <h2>Más temas de ${esc(category)}</h2>
  <ul class="card-list">
${related}
  </ul>

  <p style="margin-top:22px">
    <a class="cta" href="../../index.html?abrir=semiologia&amp;q=${encodeURIComponent(item.cleanTitle)}">Abrir en la app</a>
    <a class="cta ghost" href="./">Todos los temas</a>
  </p>
</article>`;

  const page = layout({
    title,
    description,
    canonical,
    rel: '../..',
    cssHref: '../guia.css',
    fechada: true,
    crumbs: crumbs('../..', 'semiologia', 'Semiología', item.cleanTitle),
    body,
    jsonld: {
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': 'MedicalWebPage',
          name: title,
          headline: title,
          description,
          url: canonical,
          inLanguage: 'es',
          about: { '@type': 'MedicalCondition', name: item.cleanTitle },
          isPartOf: { '@type': 'WebSite', name: 'Adroosis', url: SITE + '/' },
          author: { '@type': 'Organization', name: AUTOR, url: SITE + '/' },
          publisher: { '@type': 'Organization', name: 'Adroosis', url: SITE + '/' },
          dateModified: FECHA,
        },
        breadcrumbLd([
          { name: 'Semiología', url: SITE + '/guias/semiologia/' },
          { name: item.cleanTitle, url: canonical },
        ]),
      ],
    },
  });

  return { slug, canonical, page, file: path.join(OUT, new URL(canonical).pathname.split('/guias/')[1]) };
}

cleanDir(path.join(OUT, 'semiologia'));
const semioFiles = semioPages.map(({ item, slug }) => {
  const result = semioPage(item, slug);
  write(path.join(OUT, 'semiologia', slug + '.html'), result.page);
  return result;
});

/* ------------------------------------------------------- índices de sección */

function groupBy(list, keyFn) {
  const groups = new Map();
  for (const entry of list) {
    const key = keyFn(entry.item) || 'otros';
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(entry);
  }
  return groups;
}

function indexPage(config) {
  const { folder, sectionName, title, description, intro, groups, countLabel } = config;
  const toc = [...groups.keys()]
    .map((key) => `<a href="#${slugify(key)}">${esc(config.labelFor(key))}</a>`)
    .join('');
  const sections = [...groups.entries()]
    .map(([key, entries]) => {
      const items = entries
        .map((entry) => config.itemHtml(entry))
        .join('\n');
      return `<h2 class="section" id="${slugify(key)}">${esc(config.labelFor(key))}</h2>
<ul class="card-list">
${items}
</ul>`;
    })
    .join('\n');

  const body = `
<article class="page">
  <div class="meta"><span class="chip brand">Biblioteca clínica</span><span class="chip">${esc(countLabel)}</span></div>
  <h1>${esc(title)}</h1>
  <p class="lead">${intro}</p>
  <div class="toc">${toc}</div>
  ${sections}
  <p style="margin-top:24px"><a class="cta ghost" href="../../guias/">Todas las guías</a> <a class="cta" href="../../index.html">Abrir la app</a></p>
</article>`;

  const canonical = `${SITE}/guias/${folder}/`;
  return layout({
    title,
    description,
    canonical,
    rel: '../..',
    cssHref: '../guia.css',
    crumbs: `<nav class="crumbs" aria-label="Ruta de navegación"><a href="../../index.html">Inicio</a> › <a href="../../guias/">Guías clínicas</a> › <span>${esc(sectionName)}</span></nav>`,
    body,
    jsonld: {
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': 'CollectionPage',
          name: title,
          description,
          url: canonical,
          inLanguage: 'es',
          isPartOf: { '@type': 'WebSite', name: 'Adroosis', url: SITE + '/' },
        },
        breadcrumbLd([{ name: sectionName, url: canonical }]),
      ],
    },
  });
}

const triadIndex = indexPage({
  folder: 'triadas',
  sectionName: 'Tríadas clínicas',
  title: `Tríadas clínicas: ${triadPages.length} síndromes clásicos para repasar`,
  description: `Listado completo de ${triadPages.length} tríadas y síndromes clásicos de la medicina, con componentes, patología asociada y perlas clínicas.`,
  intro: `Las tríadas clínicas son conjuntos de tres (o más) hallazgos que orientan rápidamente hacia un diagnóstico. Esta biblioteca reúne <strong>${triadPages.length} tríadas y síndromes clásicos</strong> agrupados por especialidad, con sus componentes y su significado clínico.`,
  countLabel: `${triadPages.length} tríadas`,
  groups: groupBy(triadPages, (item) => item.category),
  labelFor: (key) => TRIAD_CATS[key] || 'Otras',
  itemHtml: (entry) =>
    `<li><a href="./${entry.slug}.html"><strong>${txt(entry.item.name)}</strong><span>${txt(entry.item.entity)}</span></a></li>`,
});
write(path.join(OUT, 'triadas', 'index.html'), triadIndex);

const drugIndex = indexPage({
  folder: 'vademecum',
  sectionName: 'Vademécum',
  title: `Vademécum: ${drugPages.length} medicamentos con dosis y precauciones`,
  description: `Dosis en adultos y niños, ajuste renal, indicaciones, presentación, embarazo e interacciones de ${drugPages.length} medicamentos de uso frecuente.`,
  intro: `Fichas de consulta rápida de <strong>${drugPages.length} medicamentos</strong> organizadas por grupo farmacológico. Cada ficha resume indicaciones, dosis, ajuste renal, presentación, embarazo, interacciones y advertencias.`,
  countLabel: `${drugPages.length} medicamentos`,
  groups: groupBy(drugPages, (item) => item.group),
  labelFor: (key) => key || 'Otros',
  itemHtml: (entry) =>
    `<li><a href="./${entry.slug}.html"><strong>${txt(entry.item.name)}</strong><span>${txt((entry.item.indicaciones || [])[0] || entry.item.group || '')}</span></a></li>`,
});
write(path.join(OUT, 'vademecum', 'index.html'), drugIndex);

const semioIndex = indexPage({
  folder: 'semiologia',
  sectionName: 'Semiología',
  title: `Semiología: ${semioPages.length} síndromes y hallazgos clínicos`,
  description: `Guía de semiología clínica: ${semioPages.length} síndromes con qué explorar (ALICIA), hallazgos clave y banderas rojas.`,
  intro: `Guía de semiología para la evaluación inicial del paciente: <strong>${semioPages.length} síndromes y motivos de consulta</strong> con los aspectos que conviene explorar, las banderas rojas y las calculadoras relacionadas.`,
  countLabel: `${semioPages.length} temas`,
  groups: groupBy(semioPages, (item) => item.cat),
  labelFor: (key) => SEMIO_CATS[key] || 'General',
  itemHtml: (entry) =>
    `<li><a href="./${entry.slug}.html"><strong>${txt(entry.item.cleanTitle)}</strong><span>${txt(entry.item.desc)}</span></a></li>`,
});
write(path.join(OUT, 'semiologia', 'index.html'), semioIndex);

/* ------------------------------------------------------------ algoritmos */

const POB = { adulto: 'Adulto', pediatrico: 'Niño', gestante: 'Gestante' };
const EJEMPLO_KG = { adulto: 70, pediatrico: 20, gestante: 70 };

// Sepsis y preeclampsia usan en la app el motor en vivo, con otra estructura.
function desdeVivo(v) {
  const nodos = {};
  for (const n of v.nodes) {
    nodos[n.id] = {
      tipo: n.tipo, tono: n.crit ? 'crit' : n.tono, corto: n.title, t: '', det: n.bullets,
      opts: n.opts && n.opts.map((o) => ({ t: o.label, to: o.to })),
      dosis: n.dose && [{ n: n.dose.label, f: () => n.dose.text }],
    };
  }
  return { ...v, nodos, notas: Object.values(v.notes || {}) };
}

const algoPages = assignSlugs(
  PUBLICOS.ALGORITMOS.map((id) => {
    if (app.vivos[id]) return desdeVivo(app.vivos[id]);
    return app.algoritmos.find((a) => a.id === id);
  }),
  (item) => item.titulo
);

const rico = (v) => txt(v).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');

function dosisHtml(d, pobs) {
  const filas = pobs.map((p) => {
    const kg = EJEMPLO_KG[p];
    const general = d.f(NaN, p);
    const texto = d.f(kg, p).replace(/^(\S+) - \1 /, '$1 ');
    const etiqueta = general === texto ? POB[p] : `${POB[p]}, ejemplo de ${kg} kg`;
    return `<li><strong>${etiqueta}:</strong> ${txt(texto)}</li>`;
  });
  return `<div class="callout"><strong>${txt(d.n)}</strong><ul>${filas.join('')}</ul>${d.nota ? `<p class="nota">${txt(d.nota)}</p>` : ''}</div>`;
}

function pasoHtml(id, n, num, alg) {
  const listas = Array.isArray(n.det) ? [['', n.det]] : Object.entries(n.det || {}).map(([p, l]) => [POB[p], l]);
  const det = listas.map(([p, l]) => `${p ? `<h4>${p}</h4>` : ''}<ul>${l.map((x) => `<li>${rico(x)}</li>`).join('')}</ul>`).join('');
  const farmacos = (n.links || []).map((l) => drugPages.find((d) => d.item.name === l.drug)).filter(Boolean);
  const sigue = n.opts || (n.sig ? [{ t: 'Continúa', to: n.sig }] : []);
  return `<section id="${id}">
  <h3>${num}. ${txt(n.corto)}</h3>
  ${n.t ? `<p><strong>${txt(n.t)}</strong></p>` : ''}
  ${det}
  ${(n.dosis || []).map((d) => dosisHtml(d, alg.pob)).join('\n')}
  ${farmacos.length ? `<p>Ficha completa: ${farmacos.map((d) => `<a href="../vademecum/${d.slug}.html">${txt(d.item.name)}</a>`).join(' · ')}</p>` : ''}
  ${sigue.length ? `<ul class="card-list">${sigue.map((o) => `<li><a href="#${o.to}"><strong>${txt(o.t)}</strong><span>${alg.nodos[o.to].orden}. ${txt(alg.nodos[o.to].corto)}</span></a></li>`).join('')}</ul>` : ''}
</section>`;
}

/* Página de algoritmo o calculadora: mismos metadatos que el resto de las guías. */
function paginaGuia({ carpeta, seccion, slug, nombre, title, description, body }) {
  const canonical = `${SITE}/guias/${carpeta}/${slug}.html`;
  const file = path.join(OUT, carpeta, slug + '.html');
  write(file, layout({
    title, description, canonical, rel: '../..', cssHref: '../guia.css', fechada: true,
    crumbs: crumbs('../..', carpeta, seccion, nombre),
    body,
    jsonld: {
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': 'MedicalWebPage', name: title, headline: title, description, url: canonical, inLanguage: 'es',
          isPartOf: { '@type': 'WebSite', name: 'Adroosis', url: SITE + '/' },
          author: { '@type': 'Organization', name: AUTOR, url: SITE + '/' },
          publisher: { '@type': 'Organization', name: 'Adroosis', url: SITE + '/' },
          dateModified: FECHA,
        },
        breadcrumbLd([
          { name: seccion, url: `${SITE}/guias/${carpeta}/` },
          { name: nombre, url: canonical },
        ]),
      ],
    },
  }));
  return { canonical, file };
}

cleanDir(path.join(OUT, 'algoritmos'));
const algoFiles = algoPages.map(({ item, slug }) => {
  const pasos = Object.entries(item.nodos);
  pasos.forEach(([, n], i) => { n.orden = i + 1; });
  return paginaGuia({
    carpeta: 'algoritmos', seccion: 'Algoritmos', slug, nombre: item.titulo,
    title: `${item.titulo}: algoritmo paso a paso`,
    description: truncate(`${item.titulo}: algoritmo de manejo con decisiones, conductas y dosis. ${item.alcance}`, 155),
    body: `
<article class="page">
  <div class="meta"><span class="chip brand">${esc(item.area)}</span>${item.pob.map((p) => `<span class="chip">${POB[p]}</span>`).join('')}</div>
  <h1>${esc(item.titulo)}: algoritmo paso a paso</h1>
  <p class="lead">Algoritmo de ${pasos.length} pasos para la consulta y la urgencia. En la app se recorre de forma interactiva${item.peso ? ' y calcula las dosis según el peso' : ''}, también sin conexión.</p>
  <p><a class="cta" href="../../index.html?abrir=algoritmos&amp;q=${item.id}">Abrir el algoritmo en la app</a></p>

  <h2>Pasos del algoritmo</h2>
  ${pasos.map(([id, n]) => pasoHtml(id, n, n.orden, item)).join('\n')}
  ${(item.notas || []).length ? `<h2>Notas</h2>${item.notas.map((n) => `<h3>${txt(n.title)}</h3><p>${rico(n.body)}</p>`).join('')}` : ''}

  <h2>Fuente y alcance</h2>
  <p class="nota">Fuente: <a href="${esc(item.fuente.url)}" rel="noopener">${txt(item.fuente.t)}</a> · revisado ${txt(item.revisado)}. Alcance de la revisión: ${txt(item.alcance)}</p>
  <div class="callout warn"><strong>Seguridad clínica:</strong> confirma las dosis antes de administrar. Este algoritmo no sustituye el protocolo de tu institución ni el juicio clínico.</div>

  <p style="margin-top:22px"><a class="cta ghost" href="./">Todos los algoritmos</a></p>
</article>`,
  });
});

const algoIndexTitle = `Algoritmos de urgencias: ${algoPages.length} guías paso a paso`;
write(path.join(OUT, 'algoritmos', 'index.html'), indexPage({
  folder: 'algoritmos',
  sectionName: 'Algoritmos',
  title: algoIndexTitle,
  description: truncate(`Algoritmos de manejo con decisiones y dosis: ${algoPages.map((e) => e.item.titulo.split(/ [(y]/)[0].toLowerCase()).join(', ')}.`, 155),
  intro: `<strong>${algoPages.length} algoritmos</strong> de urgencias para internos y médicos rurales, con decisiones, conductas, dosis y fuente.`,
  countLabel: `${algoPages.length} algoritmos`,
  groups: groupBy(algoPages, (item) => item.area),
  labelFor: (key) => key,
  itemHtml: (entry) => `<li><a href="./${entry.slug}.html"><strong>${txt(entry.item.titulo)}</strong><span>${txt(entry.item.fuente.t)}</span></a></li>`,
}));

/* ---------------------------------------------------------- calculadoras */

const CALC_CATS = { neuro: 'Neurológico', urgencias: 'Urgencias', cardio: 'Cardiovascular', gastro: 'Gastrointestinal', metabolico: 'Metabólico' };
const calcPages = Object.entries(PUBLICOS.CALCULADORAS).map(([id, cfg]) => ({
  slug: cfg.slug,
  item: { ...app.calculadoras.find((c) => c.id === id), ...cfg },
}));

/* Agrupa los resultados de la app por interpretación: rango de puntaje, texto propio y texto común. */
function interpretacion(calc) {
  const grupos = new Map();
  for (const lineas of app.ejecutar(calc, calc.fijos)) {
    const utiles = lineas.filter((l) => !/^(Componentes:|Resultados$|CHA₂DS₂-VASc:)/.test(l));
    const m = utiles[0].match(/: (-?\d+)(?: ?\/ ?\d+)?/);
    const resto = utiles.map((l, i) => (i ? l : l.replace(/^.*?: -?\d+(?: ?\/ ?\d+)?(?: puntos)?(?: — )?/, ''))).filter(Boolean);
    const g = grupos.get(resto.join('|')) || { resto, min: Infinity, max: -Infinity };
    if (m) { g.min = Math.min(g.min, m[1]); g.max = Math.max(g.max, m[1]); }
    grupos.set(resto.join('|'), g);
  }
  const filas = [...grupos.values()].sort((a, b) => a.min - b.min);
  const comunes = filas[0].resto.filter((l) => filas.every((f) => f.resto.includes(l)));
  return { filas: filas.map((f) => ({ ...f, resto: f.resto.filter((l) => !comunes.includes(l)) })), comunes };
}

const rango = (f) => (f.min === f.max ? String(f.min) : `${f.min} a ${f.max}`).replace(/-/g, '−');

cleanDir(path.join(OUT, 'calculadoras'));
const calcFiles = calcPages.map(({ item, slug }) => {
  const { filas, comunes } = interpretacion(item);
  const conPuntos = Number.isFinite(filas[0].min);
  const criterios = app.criterios(item).map((c) => `<li>${c.ops ? `<strong>${txt(c.t)}:</strong> ${c.ops.map(txt).join(' · ')}` : txt(c.t)}</li>`)
    .concat((item.extra || []).map((x) => `<li>${txt(x)}</li>`));
  const related = calcPages.filter((e) => e.slug !== slug && e.item.cat === item.cat).slice(0, 6)
    .map((e) => `<li><a href="./${e.slug}.html"><strong>${txt(e.item.titulo)}</strong><span>${txt(e.item.desc)}</span></a></li>`);
  return paginaGuia({
    carpeta: 'calculadoras', seccion: 'Calculadoras', slug, nombre: item.titulo,
    title: `${item.titulo}: calculadora, criterios e interpretación`,
    description: truncate(`${item.titulo}: criterios, puntaje e interpretación. ${item.desc} Calculadora gratis que funciona sin conexión.`, 155),
    body: `
<article class="page">
  <div class="meta"><span class="chip brand">${esc(CALC_CATS[item.cat])}</span><span class="chip">Calculadora</span></div>
  <h1>${esc(item.titulo)}: criterios e interpretación</h1>
  <p class="lead">${txt(item.desc)}</p>
  <p><a class="cta" href="../../index.html?abrir=calculadoras&amp;q=${item.id}">Calcular en la app</a></p>

  <h2>Criterios</h2>
  <ul>${criterios.join('')}</ul>

  <h2>${item.tabla || 'Interpretación'}</h2>
  <table>
    <tbody>
${filas.map((f) => conPuntos
    ? `<tr><th>${rango(f)}${f.min === f.max && Math.abs(f.min) === 1 ? ' punto' : ' puntos'}</th><td>${f.resto.map(txt).join('<br>')}</td></tr>`
    : `<tr><td>${f.resto.map(txt).join('<br>')}</td></tr>`).join('\n')}
    </tbody>
  </table>
  ${item.nota ? `<p>${txt(item.nota)}</p>` : ''}
  ${comunes.length ? `<div class="callout">${comunes.map((l) => `<p>${txt(l)}</p>`).join('')}</div>` : ''}

  <h2>Fuente</h2>
  <p class="nota">Referencia: <a href="${esc(item.ref.url)}" rel="noopener">${txt(item.ref.t)}</a>. Las conductas se adaptan al contexto: sigue la guía vigente y el protocolo de tu institución.</p>

  ${related.length ? `<h2>Calculadoras relacionadas</h2><ul class="card-list">${related.join('')}</ul>` : ''}
  <p style="margin-top:22px"><a class="cta ghost" href="./">Todas las calculadoras</a></p>
</article>`,
  });
});

write(path.join(OUT, 'calculadoras', 'index.html'), indexPage({
  folder: 'calculadoras',
  sectionName: 'Calculadoras',
  title: `Calculadoras y escalas médicas: ${calcPages.length} guías de uso`,
  description: 'Glasgow, Apgar, CURB-65, CHA₂DS₂-VASc, Child-Pugh, Alvarado, Wells, FINDRISC y más: criterios, puntaje e interpretación, con calculadora gratis.',
  intro: `Criterios, puntaje e interpretación de <strong>${calcPages.length} escalas clínicas</strong>. La app incluye ${app.calculadoras.length} calculadoras y funciona sin conexión.`,
  countLabel: `${calcPages.length} calculadoras`,
  groups: groupBy(calcPages, (item) => item.cat),
  labelFor: (key) => CALC_CATS[key],
  itemHtml: (entry) => `<li><a href="./${entry.slug}.html"><strong>${txt(entry.item.titulo)}</strong><span>${txt(entry.item.desc)}</span></a></li>`,
}));

/* ------------------------------------------------------------------- hub */

const TOTAL = [triadPages, drugPages, semioPages, algoPages, calcPages].reduce((n, l) => n + l.length, 0);

const hubBody = `
<article class="page">
  <div class="meta"><span class="chip brand">Biblioteca clínica</span><span class="chip">${TOTAL} guías</span></div>
  <h1>Guías clínicas de Adroosis</h1>
  <p class="lead">Una biblioteca de consulta rápida construida a partir del contenido de la app: tríadas clásicas, fichas de medicamentos, semiología con banderas rojas, algoritmos de urgencias y calculadoras. Cada guía tiene su propia página y enlaza directamente con la herramienta interactiva.</p>

  <div class="cards">
    <div class="card">
      <span class="count">${triadPages.length} guías</span>
      <h3>Tríadas clínicas</h3>
      <p>Componentes, patología asociada y perlas de las tríadas y síndromes clásicos.</p>
      <a class="cta ghost" href="./triadas/">Explorar tríadas</a>
    </div>
    <div class="card">
      <span class="count">${drugPages.length} guías</span>
      <h3>Vademécum</h3>
      <p>Dosis en adultos y niños, ajuste renal, indicaciones, embarazo e interacciones.</p>
      <a class="cta ghost" href="./vademecum/">Explorar vademécum</a>
    </div>
    <div class="card">
      <span class="count">${semioPages.length} guías</span>
      <h3>Semiología</h3>
      <p>Qué explorar en cada síndrome, hallazgos clave y banderas rojas.</p>
      <a class="cta ghost" href="./semiologia/">Explorar semiología</a>
    </div>
    <div class="card">
      <span class="count">${algoPages.length} guías</span>
      <h3>Algoritmos</h3>
      <p>Urgencias paso a paso: decisiones, conductas y dosis con su fuente.</p>
      <a class="cta ghost" href="./algoritmos/">Explorar algoritmos</a>
    </div>
    <div class="card">
      <span class="count">${calcPages.length} guías</span>
      <h3>Calculadoras</h3>
      <p>Criterios, puntaje e interpretación de las escalas más usadas.</p>
      <a class="cta ghost" href="./calculadoras/">Explorar calculadoras</a>
    </div>
  </div>

  <h2>Cómo usar estas guías</h2>
  <ul>
    <li>Cada página resume un tema y enlaza al módulo correspondiente dentro de la app.</li>
    <li>El botón «Abrir en la app» lleva directamente al módulo con el tema buscado.</li>
    <li>Las fichas son material de repaso: confirma siempre con las guías clínicas vigentes y los protocolos de tu institución.</li>
  </ul>

  <h2>Módulos interactivos de Adroosis</h2>
  <ul class="card-list">
    <li><a href="../index.html?abrir=triadas"><strong>Tríadas clínicas</strong><span>Explorador con búsqueda y filtros por especialidad</span></a></li>
    <li><a href="../index.html?abrir=farmaco"><strong>Vademécum</strong><span>Busca por medicamento, indicación, grupo o presentación</span></a></li>
    <li><a href="../index.html?abrir=semiologia"><strong>Semiología</strong><span>Síndromes clínicos y banderas rojas</span></a></li>
    <li><a href="../index.html?abrir=calculadoras"><strong>Calculadoras y escalas</strong><span>Glasgow, CURB-65, KDIGO, SOFA y más</span></a></li>
    <li><a href="../index.html?abrir=algoritmos"><strong>Algoritmos de urgencias</strong><span>Sepsis, anafilaxia, preeclampsia, paro y otros</span></a></li>
    <li><a href="../index.html?abrir=estudio"><strong>Biblioteca de estudio</strong><span>Hojas de repaso de Medicina Interna</span></a></li>
  </ul>

  <p class="nota">Las fichas de medicamentos indican su fuente o avisan si la dosis está pendiente de verificar. Material educativo; no sustituye el juicio clínico.</p>
</article>`;

const hub = layout({
  title: 'Guías clínicas: vademécum, algoritmos, calculadoras y semiología',
  description: `Biblioteca de ${TOTAL} guías clínicas: fichas de medicamentos con dosis, algoritmos de urgencias, calculadoras, tríadas y semiología.`,
  canonical: `${SITE}/guias/`,
  rel: '..',
  cssHref: './guia.css',
  crumbs: '<nav class="crumbs" aria-label="Ruta de navegación"><a href="../index.html">Inicio</a> › <span>Guías clínicas</span></nav>',
  body: hubBody,
  jsonld: {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'CollectionPage',
        name: 'Guías clínicas de Adroosis',
        url: `${SITE}/guias/`,
        inLanguage: 'es',
        isPartOf: { '@type': 'WebSite', name: 'Adroosis', url: SITE + '/' },
      },
      breadcrumbLd([]),
    ],
  },
});
write(path.join(OUT, 'index.html'), hub);

/* ---------------------------------------------------------------- sitemap */

const urls = [
  { loc: `${SITE}/`, priority: '1.0' },
  { loc: `${SITE}/guias/`, priority: '0.9' },
  { loc: `${SITE}/guias/triadas/`, priority: '0.8' },
  { loc: `${SITE}/guias/vademecum/`, priority: '0.8' },
  { loc: `${SITE}/guias/semiologia/`, priority: '0.8' },
  { loc: `${SITE}/guias/algoritmos/`, priority: '0.8' },
  { loc: `${SITE}/guias/calculadoras/`, priority: '0.8' },
  ...algoFiles.map((row) => ({ loc: row.canonical, priority: '0.7', fecha: fechas.get(row.file) })),
  ...calcFiles.map((row) => ({ loc: row.canonical, priority: '0.7', fecha: fechas.get(row.file) })),
  ...triadFiles.map((row) => ({ loc: row.canonical, priority: '0.6', fecha: fechas.get(row.file) })),
  ...drugFiles.map((row) => ({ loc: row.canonical, priority: '0.6', fecha: fechas.get(row.file) })),
  ...semioFiles.map((row) => ({ loc: row.canonical, priority: '0.6', fecha: fechas.get(row.file) })),
];

const ultima = [...fechas].filter(([f]) => path.basename(f) !== 'index.html').map(([, d]) => d).sort().pop();

const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls
  .map(
    (entry) =>
      `  <url>\n    <loc>${entry.loc}</loc>\n    <lastmod>${entry.fecha || ultima}</lastmod>\n    <priority>${entry.priority}</priority>\n  </url>`
  )
  .join('\n')}
</urlset>
`;
write(path.join(ROOT, 'sitemap.xml'), sitemap);

/* ------------------------------------------------------------------ resumen */

console.log('Guías generadas:');
console.log('  tríadas:', triadFiles.length);
console.log('  vademécum:', drugFiles.length);
console.log('  semiología:', semioFiles.length);
console.log('  algoritmos:', algoFiles.length);
console.log('  calculadoras:', calcFiles.length);
console.log('  total páginas:', TOTAL + 6);
console.log('  sitemap URLs:', urls.length);
