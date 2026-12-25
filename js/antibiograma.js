/* =========================================================
   ADROOSIS | Antibiograma: leer el texto del laboratorio y decidir
   Solo lógica, sin pantalla (la pantalla está en js/infecto.js).
   Fuentes: EUCAST v16.1 (cortes) y fenotipos esperados v1.2; IDSA 2026 (resistencia) y 2025 (ITU complicada);
   OMS AWaRe; JAMA 2025, doi 10.1001/jama.2025.4288 (S. aureus en sangre). Revisión: tools/check-antibiograma.js
   ========================================================= */
(function () {
  'use strict';

  /* id: [nombre, cómo aparece en los informes (sin tildes, minúsculas), familia, nombre en el vademécum] */
  const FARMACOS = {
    sam: ['Ampicilina/sulbactam', 'ampicil\\w*[\\s/+-]*(?:y\\s+)?sulbactam\\w*|\\bsam\\b', 'bl'],
    amc: ['Amoxicilina/clavulanato', 'amoxicil\\w*[\\s/+-]*(?:y\\s+)?(?:acido\\s+|ac\\.?\\s*)?clavul\\w*|amoxiclav|\\bamc\\b', 'bl', 'Amoxicilina / Ácido clavulánico'],
    tzp: ['Piperacilina/tazobactam', 'piperacil\\w*[\\s/+-]*(?:y\\s+)?tazob\\w*|pip[\\s/-]*tazo?\\w*|\\btzp\\b', 'bl', 'Piperacilina / Tazobactam'],
    cza: ['Ceftazidima/avibactam', 'ceftazidim\\w*[\\s/+-]*(?:y\\s+)?avibact\\w*', 'bl'],
    ctl: ['Ceftolozano/tazobactam', 'ceftoloz\\w*(?:[\\s/+-]*tazob\\w*)?', 'bl'],
    mvb: ['Meropenem/vaborbactam', 'meropenem[\\s/+-]*vaborb\\w*', 'carb'],
    imr: ['Imipenem/relebactam', 'imipenem[\\s/+-]*relebact\\w*', 'carb'],
    sxt: ['TMP/SMX', 'trimet\\w*[\\s/+-]*(?:y\\s+)?sulfa\\w*|tmp[\\s/-]*smx|co-?trimoxaz\\w*|\\bsxt\\b', 'sulfa', 'Trimetoprim / Sulfametoxazol (TMP/SMX)'],
    amp: ['Ampicilina', 'ampicil\\w*', 'bl', 'Amoxicilina'],
    amx: ['Amoxicilina', 'amoxicil\\w*', 'bl', 'Amoxicilina'],
    pen: ['Penicilina', 'benzilpenicil\\w*|bencilpenicil\\w*|penicil\\w*(?:\\s+g\\b)?', 'bl'],
    oxa: ['Oxacilina', 'oxacil\\w*|meticil\\w*', 'bl'],
    cef: ['Cefalotina', 'cefalot\\w*', 'bl'],
    czo: ['Cefazolina', 'cefazol\\w*', 'bl', 'Cefazolina'],
    lex: ['Cefalexina', 'cefalex\\w*', 'bl', 'Cefalexina'],
    cxm: ['Cefuroxima', 'cefurox\\w*(?:\\s+axetil\\w*)?', 'bl'],
    fox: ['Cefoxitina', 'cefoxit\\w*', 'bl'],
    cfx: ['Cefixima', 'cefixim\\w*', 'bl'],
    cro: ['Ceftriaxona / cefotaxima', 'ceftriax\\w*|cefotax\\w*', 'bl', 'Ceftriaxona'],
    caz: ['Ceftazidima', 'ceftazid\\w*', 'bl'],
    fep: ['Cefepime', 'cefepim\\w*', 'bl'],
    cpt: ['Ceftarolina', 'ceftarol\\w*', 'bl'],
    cfd: ['Cefiderocol', 'cefideroc\\w*', 'bl'],
    azt: ['Aztreonam', 'aztreon\\w*', 'mono'],
    ert: ['Ertapenem', 'ertapen\\w*', 'carb'],
    imi: ['Imipenem', 'imipen\\w*(?:[\\s/+-]*cilast\\w*)?', 'carb'],
    mer: ['Meropenem', 'meropen\\w*', 'carb', 'Meropenem'],
    cip: ['Ciprofloxacino', 'ciproflox\\w*', 'fq', 'Ciprofloxacino'],
    lev: ['Levofloxacino', 'levoflox\\w*', 'fq'],
    mox: ['Moxifloxacino', 'moxiflox\\w*', 'fq'],
    ami: ['Amikacina', 'amikac\\w*|amicac\\w*', 'ag'],
    hlg: ['Gentamicina de alta carga (sinergia)', 'gentamic\\w*[^\\n\\d]{0,12}(?:alto nivel|alta carga|sinerg\\w*|high)\\w*', 'ag'],
    gen: ['Gentamicina', 'gentamic\\w*', 'ag', 'Gentamicina'],
    tob: ['Tobramicina', 'tobram\\w*', 'ag'],
    nit: ['Nitrofurantoína', 'nitrofur\\w*', 'uri', 'Nitrofurantoína'],
    fos: ['Fosfomicina', 'fosfom\\w*', 'uri'],
    col: ['Colistina', 'colist\\w*|polim[iy]x\\w*(?:\\s+b\\b)?', 'otro'],
    tig: ['Tigeciclina', 'tigec\\w*', 'tet'],
    dox: ['Doxiciclina', 'dox[iy]c\\w*', 'tet'],
    min: ['Minociclina', 'minoc\\w*', 'tet'],
    tet: ['Tetraciclina', 'tetrac\\w*', 'tet'],
    van: ['Vancomicina', 'vancom\\w*', 'otro', 'Vancomicina'],
    tei: ['Teicoplanina', 'teicopl\\w*', 'otro'],
    lzd: ['Linezolid', 'linezol\\w*', 'otro'],
    dap: ['Daptomicina', 'daptom\\w*', 'otro'],
    cli: ['Clindamicina', 'clindam\\w*', 'otro'],
    ery: ['Eritromicina', 'er[iy]trom\\w*', 'otro'],
    rif: ['Rifampicina', 'rifamp\\w*', 'otro']
  };

  /* fam: tabla de cortes. esp: resistencia esperada en la especie (EUCAST v1.2): si sale S, hay que dudar. panel: lo que se marca a mano */
  const GERMENES = {
    ecoli: { n: 'Escherichia coli', fam: 'ent', re: 'escherichia\\s+coli|\\be\\.?\\s*coli\\b', esp: [], panel: 'amp amc sam czo lex cxm cro caz fep tzp ert mer ami gen cip lev sxt nit fos' },
    klebsiella: { n: 'Klebsiella pneumoniae / oxytoca', fam: 'ent', re: '(?:klebsiella|\\bk\\.)\\s*(?:pneumoniae|oxytoca|variicola)|klebsiella\\s+sp', esp: ['amp', 'amx'], panel: 'amc sam czo cxm cro caz fep tzp ert mer ami gen cip lev sxt nit' },
    proteus: { n: 'Proteus mirabilis', fam: 'ent', re: '(?:proteus|\\bp\\.)\\s*mirabilis', esp: ['nit', 'col', 'tet', 'dox', 'min', 'tig'], panel: 'amp amc sam czo cxm cro caz fep tzp ert mer ami gen cip lev sxt' },
    enterobacter: { n: 'Enterobacter cloacae / K. aerogenes / C. freundii', fam: 'ent', re: 'enterobacter\\s+(?:cloacae|aerogenes|sp)\\w*|klebsiella\\s+aerogenes|citrobacter\\s+freundii', esp: ['amp', 'amx', 'amc', 'sam', 'czo', 'cef', 'lex', 'fox'], panel: 'cro caz fep tzp ert mer ami gen cip lev sxt nit' },
    serratia: { n: 'Serratia marcescens', fam: 'ent', re: 'serratia\\s*\\w*', esp: ['amp', 'amx', 'amc', 'sam', 'czo', 'cef', 'lex', 'fox', 'cxm', 'col', 'nit'], panel: 'cro caz fep tzp ert mer ami gen cip lev sxt' },
    morganella: { n: 'Morganella / Providencia', fam: 'ent', re: 'morganella\\s*\\w*|providencia\\s*\\w*', esp: ['amp', 'amx', 'amc', 'czo', 'cef', 'lex', 'col', 'nit'], panel: 'cro caz fep tzp ert mer ami gen cip lev sxt' },
    paeruginosa: { n: 'Pseudomonas aeruginosa', fam: 'pse', re: 'pseudomonas\\s+aeruginosa|\\bp\\.\\s*aeruginosa', esp: ['amp', 'amx', 'amc', 'sam', 'czo', 'cef', 'lex', 'fox', 'cxm', 'cro', 'ert', 'sxt', 'tet', 'dox', 'min', 'tig'], panel: 'caz fep tzp azt imi mer cip lev ami tob cza ctl col' },
    acinetobacter: { n: 'Acinetobacter baumannii', fam: 'acb', re: 'acinetobacter\\s*\\w*', esp: ['amp', 'amx', 'amc', 'czo', 'cef', 'lex', 'fox', 'cxm', 'azt', 'ert', 'fos', 'tet', 'dox'], panel: 'sam imi mer cip lev ami gen tob sxt min tig col' },
    steno: { n: 'Stenotrophomonas maltophilia', fam: 'ste', re: 'stenotrophomonas\\s*\\w*', esp: ['amp', 'amx', 'amc', 'sam', 'tzp', 'cro', 'azt', 'ert', 'imi', 'mer', 'ami', 'gen', 'tob'], panel: 'sxt lev min cfd' },
    saureus: { n: 'Staphylococcus aureus', fam: 'sta', re: '(?:staphylococcus|estafilococo|\\bs\\.|staph\\.?)\\s*aureus|estafilococo\\s+dorado', esp: ['caz', 'azt', 'col'], panel: 'oxa fox van cli ery sxt dox lzd dap cip lev gen rif' },
    sepidermidis: { n: 'Estafilococo coagulasa negativo (S. epidermidis y otros)', fam: 'sta', re: '(?:staphylococcus|\\bs\\.)\\s*(?:epidermidis|haemolyticus|hominis|capitis|lugdunensis|saprophyticus|warneri|coagulas\\w*)|estafilococo\\s+coagulasa\\s+negativ\\w*', esp: ['caz', 'azt', 'col'], panel: 'oxa fox van cli ery sxt dox lzd cip lev gen rif nit' },
    efaecalis: { n: 'Enterococcus faecalis', fam: 'entc', re: '(?:enterococcus|\\be\\.)\\s*faecalis', esp: ['cro', 'fep', 'czo', 'cef', 'lex', 'cxm', 'cfx', 'caz', 'fox', 'cli', 'sxt', 'azt', 'col'], panel: 'amp van lzd hlg nit cip lev' },
    efaecium: { n: 'Enterococcus faecium', fam: 'entc', re: '(?:enterococcus|\\be\\.)\\s*faecium', esp: ['cro', 'fep', 'czo', 'cef', 'lex', 'cxm', 'cfx', 'caz', 'fox', 'sxt', 'azt', 'col'], panel: 'amp van lzd hlg' },
    spneumoniae: { n: 'Streptococcus pneumoniae', fam: 'spn', re: '(?:streptococcus|\\bs\\.)\\s*pneumoniae|neumococo', esp: ['ami', 'gen', 'tob', 'azt', 'col'], panel: 'pen amx cro van lev ery cli dox sxt lzd' }
  };
  const SIN_GUIA = 'salmonella|shigella|streptococcus\\s+(?:agalactiae|pyogenes|viridans|mitis)|citrobacter\\s+koseri|proteus\\s+(?:vulgaris|penneri)|burkholderia|haemophilus|neisseria|corynebacterium|candida|listeria|campylobacter|aeromonas';

  const SITIOS = {
    cistitis: 'Orina: cistitis', pielo: 'Orina: pielonefritis o ITU complicada', bacteriemia: 'Sangre (bacteriemia)', abdominal: 'Abdomen', pulmonar: 'Pulmón',
    piel: 'Piel y partes blandas', hueso: 'Hueso y articulación', snc: 'Meningitis / SNC', otro: 'Otro o sin definir'
  };
  const MUESTRAS = [['snc', 'liquido cefalorraquideo|\\blcr\\b'], ['bacteriemia', 'hemocultivo|\\bsangre\\b'], ['pielo', 'urocultivo|\\borina\\b'], ['pulmonar', 'esputo|aspirado (?:oro)?traqueal|lavado (?:bronco)?alveolar|secrecion (?:oro)?traqueal|liquido pleural'],
    ['hueso', 'liquido (?:sinovial|articular)|\\bhueso\\b|biopsia osea'], ['abdominal', 'liquido (?:peritoneal|ascitico|abdominal)|\\bbilis\\b'], ['piel', 'secrecion|herida|absceso|ulcera|tejido blando']];

  /* ---------- Cortes de CMI (mg/L): [S ≤, R >, extras]. S ≤ 0,001 = nunca «S» simple: sirve con dosis alta ----------
     men: en meningitis · cis: en cistitis · solo: gérmenes con corte · soloCis: corte válido solo en cistitis */
  const CORTES = {
    ent: {
      amp: [8, 8], amx: [8, 8], sam: [8, 8], amc: [8, 8, { cis: [32, 32] }], tzp: [8, 8], czo: [.001, 4, { solo: ['ecoli', 'klebsiella'] }], lex: [16, 16, { soloCis: 1 }], cxm: [.001, 8, { cis: [8, 8], solo: ['ecoli', 'klebsiella', 'proteus'] }],
      cro: [1, 2, { men: [1, 1] }], caz: [1, 4], cza: [8, 8], fep: [1, 4], azt: [1, 4], ert: [.5, .5], imi: [2, 4], mer: [2, 8, { men: [2, 2] }], mvb: [8, 8], cip: [.25, .5, { men: [.125, .125] }], lev: [.5, 1], ami: [8, 8], gen: [2, 2], tob: [2, 2],
      sxt: [.5, .5], nit: [64, 64, { soloCis: 1, solo: ['ecoli'] }], fos: [8, 8, { soloCis: 1, solo: ['ecoli'] }], tig: [.5, .5, { solo: ['ecoli'] }], col: [2, 2]
    },
    pse: { tzp: [.001, 16], caz: [.001, 8], fep: [.001, 8], cza: [8, 8], azt: [.001, 16], imi: [.001, 4], mer: [2, 8, { men: [2, 2] }], cip: [.001, .5], lev: [.001, 2], ami: [16, 16], tob: [2, 2], col: [4, 4] },
    acb: { imi: [2, 4], mer: [2, 8, { men: [2, 2] }], cip: [.001, 1], lev: [.5, 1], ami: [8, 8], gen: [4, 4], tob: [4, 4], sxt: [.5, .5], col: [2, 2] },
    ste: { sxt: [.001, 2] },
    sta: { van: [2, 2, { cons: [4, 4] }], cli: [.25, .25], ery: [1, 1], sxt: [.5, .5], dox: [1, 1], min: [.5, .5], lzd: [4, 4], dap: [1, 1, { solo: ['saureus'] }], cip: [.001, 2], lev: [.001, 1], mox: [.25, .25], gen: [2, 2], rif: [.06, .06], cpt: [1, 2, { solo: ['saureus'] }], oxa: [2, 2, { cons: [.25, .25] }] },
    entc: { amp: [4, 4], van: [4, 4], lzd: [4, 4], nit: [64, 64, { soloCis: 1, solo: ['efaecalis'] }], cip: [4, 4, { soloCis: 1 }], lev: [4, 4, { soloCis: 1 }] },
    spn: { pen: [.06, 1, { men: [.06, .06] }], amx: [.5, 1, { men: [.06, .06] }], amp: [.5, 1, { men: [.06, .06] }], cro: [.5, 2, { men: [.5, .5] }], van: [2, 2], lev: [.001, 2], mox: [.5, .5], ery: [.25, .25], cli: [.5, .5], dox: [1, 1], lzd: [2, 2], sxt: [1, 1], mer: [2, 2, { men: [.25, .25] }] }
  };

  function corte(germen, id, sitio) {
    const c = CORTES[GERMENES[germen].fam][id];
    if (!c) return null;
    const x = c[2] || {};
    if (x.solo && !x.solo.includes(germen)) return null;
    if (x.soloCis && sitio !== 'cistitis') return null;
    const [s, r] = (sitio === 'snc' && x.men) || (sitio === 'cistitis' && x.cis) || (germen === 'sepidermidis' && x.cons) || c;
    return { s, r };
  }

  /* CMI → categoría. alta = útil solo con dosis alta (la «I» de EUCAST). Si el signo (≤, >) no permite decidir, null */
  function interpreta(mic, op, c) {
    if (!c || !(mic >= 0)) return null;
    if (op === '>' ? mic >= c.r : mic > c.r) return op === '<=' ? null : { cat: 'R' };
    if (op === '>' || op === '>=') return null;
    if (mic <= c.s) return { cat: 'S' };
    if (op === '<=' && c.s > .001) return null;
    return { cat: 'I', alta: true };
  }

  /* ---------- Lector del informe ---------- */
  const plano = (t) => String(t).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
    .replace(/[≤⩽]/g, '<=').replace(/[≥⩾]/g, '>=').replace(/=</g, '<=').replace(/=>/g, '>=').replace(/(\d),(\d)/g, '$1.$2').replace(/agar\s+sangre/g, ' ').replace(/[^\S\n]*\|[^\S\n]*|[^\S\n]+/g, ' ');
  const RE_FARMACO = new RegExp(Object.keys(FARMACOS).map((k) => `(?<${k}>${FARMACOS[k][1]})`).join('|'), 'g');
  const reCat = () => /(?:^|[^a-z0-9])(sdd|sensibles?|susceptibles?|resistentes?|intermedi[oa]s?|s|i|r)(?![a-z0-9]|\s*[=:]\s*(?:sens|resi|inte|susc))/g;
  const cat1 = (t) => (/^sdd/.test(t) ? 'SDD' : /^s/.test(t) ? 'S' : /^i/.test(t) ? 'I' : 'R');
  /* Las CMI son diluciones dobles; TMP/SMX puede venir sumado (20 = 1/19). Así se descartan halos, códigos y numerales */
  const DILUCIONES = [.002, .004, .008, .015, .016, .03, .06, .12, .125, .25, .5, 1, 2, 4, 8, 16, 32, 64, 128, 256, 512, 1024];
  const esCMI = (n, id) => DILUCIONES.includes(n) || (id === 'sxt' && [10, 20, 40, 80, 160, 320].includes(n));

  function valores(seg, id) {
    const s = seg.replace(/\n\s*\d+\s*[.)]\s*$/, ' '), mics = []; // «2. » del siguiente renglón numerado
    for (const m of s.matchAll(/(<=|>=|<|>|=)?\s*(\d+(?:\.\d+)?)(?:\s*\/\s*\d+(?:\.\d+)?)?\s*(mm\b|(?:ug|mcg|μg|µg)\b(?!\s*\/))?/g)) {
      let n = +m[2];
      if (m[3] || !esCMI(n, id)) continue;
      if (id === 'sxt' && n >= 10) n /= 20;
      mics.push({ mic: n, op: m[1] === '<' ? '<=' : m[1] === '=' ? '' : m[1] || '' });
    }
    return { mics, cats: [...s.matchAll(reCat())].map((m) => cat1(m[1])) };
  }

  function leer(texto) {
    let t = plano(texto);
    const r = { germen: null, germenTexto: '', sitio: null, res: {}, avisos: [], sinValor: [] };
    const sacar = (que) => {
      const m = t.match(new RegExp(`(?:${que})\\)?[^a-z0-9+]{0,8}(no detectad\\w*|neg\\w*|pos\\w*|detectad\\w*|\\+|-)`));
      if (!m) return null;
      t = t.replace(m[0], '\n');
      return /^(pos|detect|\+)/.test(m[1]);
    };
    r.blee = sacar('blee|esbl|betalactamasas? de espectro (?:extendido|ampliado)');
    r.dtest = sacar('resistencia inducible(?: a (?:la )?clindamicina)?|clindamicina inducible|inducible clindamycin resistance|d-?test');
    const fox = sacar('(?:tamizaje|screen\\w*|cribado|prueba) (?:de |con )?cefoxit\\w*|cefoxit\\w* (?:screen\\w*|tamizaje)');
    if (fox !== null) r.res.fox = { cat: fox ? 'R' : 'S' };

    // Germen: si hay dos aislamientos se lee solo el primero
    const hallados = [];
    for (const g in GERMENES) { const m = t.match(new RegExp(GERMENES[g].re)); if (m) hallados.push([m.index, g, m[0]]); }
    hallados.sort((a, b) => a[0] - b[0]);
    const otro = t.match(new RegExp(SIN_GUIA));
    if (otro && (!hallados.length || otro.index < hallados[0][0])) { r.germenTexto = otro[0]; hallados.length = 0; }
    if (hallados.length) {
      [, r.germen, r.germenTexto] = hallados[0];
      const sig = hallados[1];
      if (sig) {
        const antes = t.slice(0, sig[0]), corta = antes.search(RE_FARMACO) >= 0;
        if (corta) t = antes;
        r.avisos.push(corta ? `El texto trae más de un germen. Leí solo el primero (${GERMENES[r.germen].n}); pega el otro por separado.` : 'El texto nombra más de un germen antes de los resultados. Pega uno a la vez y revisa a cuál pertenece cada valor.');
      }
    }
    const mu = MUESTRAS.find((m) => new RegExp(m[1]).test(t));
    if (mu) r.sitio = mu[0];

    const ms = [...t.matchAll(RE_FARMACO)].map((m) => ({ id: Object.keys(m.groups).find((k) => m.groups[k]), i: m.index, f: m.index + m[0].length }));
    if (!ms.length) return r;
    // Si un fármaco (o ceftriaxona y cefotaxima) sale dos veces, manda la R
    const pon = (id, v) => { const p = r.res[id]; if (!p || (v.cat && p.cat !== 'R' && (!p.cat || v.cat === 'R'))) r.res[id] = v; };
    const fin = () => { r.sinValor = [...new Set(ms.map((m) => m.id))].filter((id) => !r.res[id]).map((id) => FARMACOS[id][0]); return r; };
    const leeTodo = (txt) => ms.map((m, k) => valores(txt.slice(m.f, ms[k + 1] ? ms[k + 1].i : m.f + 60), m.id));

    // «Sensible a: …  Resistente a: …»: los fármacos no traen categoría propia, manda el encabezado
    const cab = [...t.matchAll(/(sensible|susceptible|resistente|intermedi[oa])s?(?:\s+a\b|\s*:)/g)];
    if (cab.length && cab[0].index < ms[0].i) {
      let sin = t; cab.forEach((c) => { sin = sin.slice(0, c.index) + ' '.repeat(c[0].length) + sin.slice(c.index + c[0].length); });
      const v = leeTodo(sin);
      if (v.every((x) => !x.cats.length)) {
        ms.forEach((m, k) => pon(m.id, Object.assign({}, v[k].mics[0], { cat: cat1(cab.filter((x) => x.index < m.i).pop()[1]) })));
        return fin();
      }
    }
    const v = leeTodo(t), conValor = v.filter((x) => x.mics.length || x.cats.length).length;
    if (ms.length > 2 && conValor * 2 < ms.length) {
      // Texto por columnas: primero todos los nombres y luego todos los valores. Solo se empareja si las cuentas cuadran
      const todo = valores(t.slice(ms[ms.length - 1].f), 'sxt'), n = ms.length, cats = todo.cats.length === n, mics = todo.mics.length === n && !ms.some((m) => m.id === 'sxt');
      if (conValor <= 1 && (cats || mics)) {
        ms.forEach((m, k) => pon(m.id, Object.assign({}, mics ? todo.mics[k] : {}, cats ? { cat: todo.cats[k] } : {})));
        r.avisos.push('El texto venía por columnas y emparejé cada fármaco con su valor por orden. Compáralo renglón por renglón con el informe.');
      } else r.avisos.push('No pude saber qué valor es de cada fármaco. Márcalos a mano.');
      return fin();
    }
    ms.forEach((m, k) => { const x = v[k]; if (x.mics.length || x.cats.length) pon(m.id, Object.assign({}, x.mics[0], x.cats[0] ? { cat: x.cats[0] } : {})); });
    return fin();
  }

  /* ---------- Qué sirve, por germen y sitio, en orden de preferencia ----------
     [id, vía, dosis de adulto con función renal normal, nota] */
  const CRO2 = ['cro', 'IV', '2 g c/24h'], MER = ['mer', 'IV', '1 a 2 g c/8h, pasar en 3 h'], IMI = ['imi', 'IV', '500 mg c/6h'], ERT = ['ert', 'IV', '1 g c/24h'], FEP = ['fep', 'IV', '2 g c/8h, pasar en 3 h'], TZP = ['tzp', 'IV', '4,5 g c/6h'],
    CIP = ['cip', 'VO', '750 mg c/12h'], LEV = ['lev', 'VO', '750 mg c/24h'], SXTA = ['sxt', 'VO', '8 a 15 mg/kg/día de TMP, repartido c/8 a 12h'], ESTABLE = 'Si está estable y tolera la vía oral',
    AGU = [['ami', 'IV', '15 mg/kg', 'Una sola dosis'], ['gen', 'IV', '5 mg/kg', 'Una sola dosis']], AG = [['ami', 'IV', '15 mg/kg c/24h', 'Vigila la creatinina'], ['gen', 'IV', '5 mg/kg c/24h', 'Vigila la creatinina']],
    NIT = ['nit', 'VO', '100 mg c/12h (liberación modificada) o 50 mg c/6h', '5 días. Solo cistitis'], SXT = ['sxt', 'VO', '160/800 mg c/12h', '3 días en cistitis'], FOS = ['fos', 'VO', '3 g', 'Una sola dosis'],
    CIS_FQ = [['cip', 'VO', '500 mg c/12h', 'Resérvalo para cuando no haya otra'], ['lev', 'VO', '750 mg c/24h', 'Resérvalo para cuando no haya otra']],
    PIELO_VO = [['sxt', 'VO', '160/800 mg c/12h', ESTABLE], ['cip', 'VO', '500 a 750 mg c/12h', ESTABLE], [...LEV, ESTABLE]], METRO = 'Suma metronidazol 500 mg c/8h',
    CZA = ['cza', 'IV', '2,5 g c/8h, pasar en 3 h'], MERM = ['mer', 'IV', '2 g c/8h'];

  const ENT = {
    normal: {
      cistitis: [NIT, SXT, FOS, ['amp', 'VO', 'Amoxicilina 500 mg c/8h'], ['amc', 'VO', '500/125 mg c/8h', '3 a 5 días'], ['lex', 'VO', '500 mg c/8 a 12h'], ['cxm', 'VO', '250 mg c/12h'], ...AGU, ...CIS_FQ],
      pielo: [['cro', 'IV', '1 g c/24h'], ...AG, ['cip', 'VO', '500 mg c/12h', ESTABLE], [...LEV, ESTABLE], ['sxt', 'VO', '160/800 mg c/12h', ESTABLE], FEP, TZP, ERT],
      invasiva: [CRO2, ['czo', 'IV', '2 g c/8h'], ['amp', 'IV', '2 g c/6h'], FEP, TZP, CIP, LEV, ERT, MER],
      abdominal: [[...CRO2, METRO], TZP, ['amc', 'IV', '1,2 g c/8h'], ['cip', 'VO', '500 mg c/12h', METRO], ERT, ['mer', 'IV', '1 g c/8h']],
      pulmonar: [CRO2, ['amc', 'IV', '1,2 g c/8h'], TZP, FEP, LEV, MER],
      piel: [['amc', 'VO', '500/125 mg c/8h'], CRO2, CIP, TZP, ERT],
      hueso: [CRO2, CIP, FEP, MER],
      snc: [['cro', 'IV', '2 g c/12h'], MERM]
    },
    blee: { cistitis: [NIT, SXT, ...AGU, FOS, ...CIS_FQ, ERT], pielo: [...PIELO_VO, ERT, MER, IMI, ...AG], invasiva: [ERT, MER, IMI], snc: [MERM] },
    ampc: { cistitis: [NIT, SXT, ...AGU, ...CIS_FQ, FEP], pielo: [...PIELO_VO, FEP, ERT, MER, IMI, ...AG], invasiva: [FEP, ERT, MER, IMI], snc: [MERM, ['fep', 'IV', '2 g c/8h']] },
    cre: { cistitis: [...AGU, NIT, SXT, ...CIS_FQ], pielo: [...PIELO_VO, CZA, ...AG], invasiva: [[...CZA, 'Si es KPC u OXA-48']], snc: [] }
  };
  const PSE = [FEP, ['caz', 'IV', '2 g c/8h, pasar en 3 h'], ['tzp', 'IV', '4,5 g c/6h, pasar en 3 h'], ['mer', 'IV', '2 g c/8h, pasar en 3 h'], ['imi', 'IV', '1 g c/6 a 8h'], ['azt', 'IV', '2 g c/6h'], ['ctl', 'IV', '3 g c/8h, pasar en 3 h'], CZA],
    PSE_CIS = [['ami', 'IV', '15 mg/kg', 'Una sola dosis'], ['cip', 'VO', '500 mg c/12h'], ['lev', 'VO', '750 mg c/24h']];
  const VAN = ['van', 'IV', 'Carga 20 a 35 mg/kg (máximo 3 g) y luego 15 a 20 mg/kg c/12h', 'Ajusta con niveles'], LZD = ['lzd', 'VO', '600 mg c/12h (VO o IV)'], DAP = ['dap', 'IV', '6 a 10 mg/kg c/24h'];
  const STA_PIEL = [['cli', 'VO', '600 mg c/8h'], ['sxt', 'VO', '160/800 mg c/12h'], ['dox', 'VO', '100 mg c/12h'], LZD, VAN], STA_CIS = [SXT, [...NIT.slice(0, 3), 'Validada en S. saprophyticus'], VAN];
  const STA = {
    sasm: {
      cistitis: STA_CIS, piel: [['oxa', 'VO', 'Cefalexina 500 mg c/8h, o dicloxacilina 500 mg c/6h', 'Si es grave: cefazolina 2 g IV c/8h'], ...STA_PIEL], hueso: [['oxa', 'IV', 'Oxacilina 2 g c/6h, o cefazolina 2 g c/8h'], ['cli', 'IV', '600 mg c/8h (IV o VO)'], VAN],
      snc: [['oxa', 'IV', 'Oxacilina 2 g c/4h'], VAN], invasiva: [['oxa', 'IV', 'Cefazolina 2 g c/8h, u oxacilina 2 g c/4h', 'Mejor que vancomicina'], VAN, DAP]
    },
    sarm: { cistitis: STA_CIS, piel: STA_PIEL, hueso: [VAN, ['cli', 'IV', '600 mg c/8h (IV o VO)'], DAP, LZD], pulmonar: [VAN, LZD], snc: [VAN, LZD], invasiva: [VAN, DAP, LZD] }
  };
  const VAN12 = ['van', 'IV', '15 a 20 mg/kg c/12h', 'Ajusta con niveles'];
  const ENTC = { cistitis: [['amp', 'VO', 'Amoxicilina 500 mg c/8h'], NIT, ['cip', 'VO', '500 mg c/12h', 'Solo en cistitis'], LZD], snc: [['amp', 'IV', '2 g c/4h'], VAN12, LZD], invasiva: [['amp', 'IV', '2 g c/6h', 'En endocarditis o meningitis: 2 g c/4h'], VAN12, LZD] };
  const SPN = {
    snc: [['cro', 'IV', '2 g c/12h'], ['pen', 'IV', '4 millones UI c/4h']], invasiva: [CRO2, ['pen', 'IV', '2 millones UI c/4h'], LEV, VAN12, LZD],
    pulmonar: [['pen', 'VO', 'Amoxicilina 1 g c/8h'], ['amx', 'VO', '1 g c/8h'], CRO2, ['dox', 'VO', '100 mg c/12h'], LEV, LZD]
  };

  /* ---------- Decisión ---------- */
  function analiza({ germen, sitio = 'otro', res = {}, blee = null, dtest = null, pac = {} }) {
    const G = GERMENES[germen], fam = G.fam, out = { germen: G.n, sitio, titulo: '', tono: 'ok', explica: '', primera: null, otras: [], oral: [], evita: [], paciente: [], revisa: [], haz: [], remite: [], dura: '', faltan: [], filas: [] };
    const E = {};
    for (const id of Object.keys(res)) {
      const x = res[id], c = corte(germen, id, sitio), calc = x.mic != null ? interpreta(x.mic, x.op, c) : null, esperada = G.esp.includes(id);
      // Manda la categoría del laboratorio; la CMI sola se lee con EUCAST
      let cat = x.cat === 'SDD' ? 'I' : x.cat || (calc && calc.cat) || null, alta = x.cat ? x.cat === 'SDD' || (x.cat === 'I' && fam === 'pse') : !!(calc && calc.alta);
      if (esperada && cat && cat !== 'R') { out.revisa.push(`${FARMACOS[id][0]} salió ${x.cat || cat}, pero esta especie suele ser resistente. No lo uses y pide al laboratorio que confirme el germen y el resultado.`); cat = 'R'; alta = false; }
      E[id] = { cat, alta };
      out.filas.push({ id, n: FARMACOS[id][0], mic: x.mic, op: x.op || '', lab: x.cat || '', cat, alta, esperada, corte: c, eucast: calc && calc.cat });
    }
    if (!out.filas.some((f) => f.cat)) return null;
    const cat = (id) => (E[id] && E[id].cat) || null, R = (id) => cat(id) === 'R', S = (id) => cat(id) === 'S', sirve = (id) => S(id) || (cat(id) === 'I' && E[id].alta);
    const orina = sitio === 'cistitis' || sitio === 'pielo', inv = !orina, snc = sitio === 'snc', grave = pac.grave || snc;
    const evitar = {}, no = (ids, por) => ids.split(' ').forEach((id) => { evitar[id] = evitar[id] || por; }), deInv = (P) => P[sitio] || P.invasiva, di = (titulo, tono, explica) => Object.assign(out, { titulo, tono, explica });
    let lista = [];

    if (fam === 'ent') {
      const imiCuenta = !['proteus', 'morganella', 'serratia'].includes(germen) || R('mer') || R('ert');
      const cre = R('mer') || R('ert') || R('mvb') || (R('imi') && imiCuenta), ampc = germen === 'enterobacter', cro = res.cro || {};
      const c3 = R('cro') || R('caz') || (cro.mic >= 4 && cro.op !== '<=') || (cat('cro') === 'I' && cro.mic == null);
      if (R('imi') && !imiCuenta) out.revisa.push('Imipenem resistente aislado: en Proteus, Morganella, Providencia y Serratia puede ser propio de la especie. Guíate por meropenem y ertapenem.');
      if (cre) {
        const soloErt = R('ert') && sirve('mer') && !R('imi');
        di('Resistente a carbapenémicos', 'mal', soloErt ? 'Ertapenem no sirve pero meropenem sí. Puede no haber carbapenemasa: pide la prueba.' : 'Puede producir una carbapenemasa (KPC, NDM u OXA-48). El tipo decide el tratamiento.');
        lista = [...(soloErt && inv ? [['mer', 'IV', '2 g c/8h, pasar en 3 h', 'Solo si la prueba de carbapenemasa es negativa']] : []), ...deInv(ENT.cre)];
        no('tzp cro caz fep amc sam ert', 'Con resistencia a carbapenémicos no es confiable');
        no('tig', 'Llega poco a sangre y orina'); no('col', 'Tóxica y menos eficaz: solo con infectología');
        out.haz.push('Aísla de contacto.', 'Pide el tipo de carbapenemasa y la sensibilidad a ceftazidima/avibactam.');
        out.remite.push('Enterobacteria resistente a carbapenémicos: consulta con infectología hoy. KPC: ceftazidima/avibactam o meropenem/vaborbactam. OXA-48: ceftazidima/avibactam. NDM: aztreonam/avibactam o cefiderocol.');
      } else if (ampc) {
        di(blee ? 'AmpC y BLEE' : 'Puede volverse resistente en pleno tratamiento (AmpC)', 'ojo', 'Esta especie enciende una enzima que destruye las cefalosporinas de tercera generación. Aunque salga sensible a ceftriaxona, puede fallar.');
        lista = deInv(ENT.ampc);
        no('cro caz cfx cxm', 'AmpC: puede fallar aunque salga S'); no('tzp', 'Poco confiable en infección seria por AmpC');
        if (blee) no('fep', 'Con BLEE no es confiable aunque salga S');
        if (res.fep && res.fep.mic > 8) no('fep', 'La CMI es mayor de 8');
      } else if (blee || c3) {
        const otra = blee === false || germen === 'serratia' || germen === 'morganella';
        di(blee ? 'Productor de BLEE' : otra ? 'Resistente a cefalosporinas de tercera generación' : 'Probable BLEE', 'ojo', otra && !blee ? 'Puede haber otro mecanismo, como AmpC. En infección seria se trata igual que la BLEE: con un carbapenémico.' : 'Destruye penicilinas y cefalosporinas. Pip/tazo y cefepime pueden fallar aunque salgan sensibles.');
        lista = deInv(ENT.blee);
        if (blee && S('cro')) out.revisa.push('El informe dice BLEE positivo y ceftriaxona S. Pide que lo confirmen y mientras tanto trátalo como BLEE.');
        no('cro caz cfx cxm czo lex cef azt', 'La BLEE la destruye'); no('fep', 'En BLEE puede fallar aunque salga S'); no('amc sam amp amx', 'En BLEE no es confiable aunque salga S'); no('tzp', 'En BLEE falla más en infección seria');
      } else {
        const probado = cat('cro') || cat('caz');
        di(probado ? 'Sin resistencia preocupante' : 'Falta saber si produce BLEE', probado ? 'ok' : 'ojo', probado ? 'Es sensible a cefalosporinas de tercera generación. Usa el de espectro más corto que sirva para el sitio.' : 'El informe no trae ceftriaxona ni ceftazidima. Pídelas antes de confiar en un betalactámico.');
        lista = deInv(ENT.normal);
      }
      if (grave && !cre && sitio === 'pielo') lista = [CRO2, FEP, MER, IMI, ERT, ...AG];
      if (grave && !cre && inv && !snc && (blee || c3) && !ampc) lista = [MER, IMI, ERT];
      if (sitio !== 'cistitis') no('nit fos', 'Solo alcanza la vejiga: no sirve en pielonefritis ni fuera de la orina');
      else if (germen !== 'ecoli') no('fos', 'La vía oral solo está validada en E. coli');
      if (inv) { no('ami gen tob', 'Sola no basta fuera de la orina: úsala acompañada'); if (!snc) out.oral = [CIP, LEV, SXTA]; }
      if (sitio !== 'cistitis') no('lex', 'Vía oral de poca llegada: solo cistitis');
    } else if (fam === 'pse') {
      const bl = ['tzp', 'caz', 'fep', 'azt', 'mer', 'imi'].filter(cat), dtr = bl.length >= 3 && [...bl, ...['cip', 'lev'].filter(cat)].every((id) => !sirve(id));
      if (dtr) di('Pseudomonas de tratamiento difícil', 'mal', 'No responde a ningún betalactámico habitual ni a quinolonas.');
      else if (!bl.length) di('Pseudomonas: faltan betalactámicos', 'ojo', 'Pide ceftazidima, cefepime, piperacilina/tazobactam y meropenem: son la base del tratamiento.');
      else if (bl.some(R)) di('Pseudomonas con resistencia parcial', 'ojo', 'Quedan opciones clásicas. Van a dosis alta y en infusión de 3 horas.');
      else di('Pseudomonas sensible a lo habitual', 'ok', 'Prefiere un betalactámico clásico a dosis alta antes que un carbapenémico. Una «I» de EUCAST aquí significa «sirve a dosis alta», no resistencia.');
      lista = sitio === 'cistitis' ? [...PSE_CIS, ...PSE] : sitio === 'pielo' && !grave ? [[...CIP, ESTABLE], [...LEV, ESTABLE], ...PSE, AG[0]] : PSE;
      if (dtr) { out.haz.push('Aísla de contacto y pide sensibilidad a ceftolozano/tazobactam y ceftazidima/avibactam.'); out.remite.push('Pseudomonas de tratamiento difícil: consulta con infectología. Opciones: ceftolozano/tazobactam, ceftazidima/avibactam o imipenem/relebactam.'); }
      no('gen', 'EUCAST no tiene corte para Pseudomonas'); if (inv) no('col ami tob', 'No como fármaco único fuera de la orina');
      if (inv && !snc) out.oral = [CIP, LEV];
    } else if (fam === 'acb') {
      const crab = R('mer') || R('imi');
      if (crab) di('Acinetobacter resistente a carbapenémicos', 'mal', 'Muy difícil de tratar. Muchas veces solo coloniza: confirma que haya infección antes de tratar.');
      else di(cat('mer') || cat('imi') ? 'Acinetobacter sensible a carbapenémicos' : 'Acinetobacter: faltan carbapenémicos', 'ojo', 'Confirma que sea infección y no colonización, sobre todo en esputo y heridas.');
      if (!crab) lista = [['mer', 'IV', '2 g c/8h, pasar en 3 h'], IMI, CIP, LEV];
      else { out.haz.push('Aísla de contacto.'); out.remite.push('Consulta con infectología. Se prefiere sulbactam/durlobactam con un carbapenémico. Si no hay, el puente es ampicilina/sulbactam a dosis alta (9 g IV c/8h, en 4 h) combinada con otro fármaco activo.'); }
      no('ami gen tob col tig min sam sxt', 'No como fármaco único en infección seria');
    } else if (fam === 'ste') {
      di('Stenotrophomonas', 'mal', 'Resiste a carbapenémicos por naturaleza y muchas veces solo coloniza. En infección seria se trata con dos fármacos.');
      lista = [['sxt', 'IV', '8 a 15 mg/kg/día de TMP, repartido c/8 a 12h', 'Combinado con otro activo'], ['lev', 'IV', '750 mg c/24h', 'Combinado con otro activo'], ['min', 'IV', '200 mg c/12h', 'Combinado con otro activo']];
      out.remite.push('Stenotrophomonas en infección seria: define la combinación con infectología. Se prefiere cefiderocol si lo hay.');
    } else if (fam === 'sta') {
      const cons = germen === 'sepidermidis', visto = cat('oxa') || cat('fox'), mr = R('oxa') || R('fox'), nm = cons ? 'Estafilococo coagulasa negativo' : 'S. aureus';
      if (!visto) di(`${nm}: falta oxacilina o cefoxitina`, 'ojo', 'Sin ese dato no se sabe si sirven los betalactámicos. Trátalo como resistente a meticilina hasta tenerlo.');
      else if (mr) di(`${nm} resistente a meticilina${cons ? '' : ' (SARM)'}`, 'ojo', 'No sirven oxacilina, cefazolina, cefalexina, ceftriaxona, amoxicilina/clavulanato ni carbapenémicos, aunque el informe diga S.');
      else di(`${nm} sensible a meticilina${cons ? '' : ' (SASM)'}`, 'ok', 'Si es sensible a oxacilina o cefoxitina, también sirven cefazolina, cefalexina y dicloxacilina. Son mejores que la vancomicina.');
      if (cat('oxa') && cat('fox') && R('oxa') !== R('fox')) out.revisa.push('Oxacilina y cefoxitina no coinciden. Trátalo como resistente a meticilina y pide que lo confirmen.');
      if (mr) no('oxa czo cef lex cxm cro fep amc sam tzp imi mer ert amp pen amx', 'Resistente a meticilina: ningún betalactámico habitual sirve');
      else if (visto && !cat('oxa')) E.oxa = { cat: 'S' };
      lista = deInv(STA[visto && !mr ? 'sasm' : 'sarm']);
      if (sitio === 'piel' && grave) lista = STA[visto && !mr ? 'sasm' : 'sarm'].invasiva;
      if (dtest || (dtest === null && R('ery') && S('cli'))) no('cli', dtest ? 'Prueba D positiva: se vuelve resistente' : 'Eritromicina R y clindamicina S: pide la prueba D antes de usarla');
      if (sitio === 'pulmonar') { no('dap', 'No sirve en neumonía'); }
      if (snc) no('dap cli dox sxt', 'No es tratamiento de elección en sistema nervioso');
      if (sitio === 'bacteriemia' || (inv && grave)) no('cli sxt dox', 'No es primera línea en bacteriemia ni en infección grave');
      no('rif', 'Nunca sola: aparece resistencia'); no('fox', 'Es una prueba, no un tratamiento'); no('gen cip lev mox ery', 'No como fármaco único');
      if (R('van')) out.revisa.push('Vancomicina resistente es muy raro en estafilococo: pide confirmación urgente.');
      if (sitio === 'bacteriemia' && !cons) {
        out.haz.push('Repite hemocultivos cada 24 a 48 horas hasta que salgan negativos.', 'Ecocardiograma a todos.', 'Retira el catéter u otro foco cuanto antes.', 'Examina columna, articulaciones, corazón y piel: busca otros focos.');
        out.remite.push('S. aureus en sangre: consulta siempre con infectología. Mejora el desenlace.');
      } else if (sitio === 'bacteriemia') out.haz.push('¿Creció en una sola toma? Se considera contaminante: repite hemocultivos antes de tratar. El mismo germen en dos tomas distintas es creíble.');
      if (!cons && orina) out.haz.push('S. aureus en orina puede venir de la sangre: toma hemocultivos.');
    } else if (fam === 'entc') {
      if (R('van')) di('Enterococo resistente a vancomicina', 'mal', 'Las cefalosporinas nunca cubren enterococo. Suele quedar linezolid.');
      else if (S('amp')) di('Enterococo sensible a ampicilina', 'ok', 'La ampicilina es la mejor opción. Las cefalosporinas nunca cubren enterococo.');
      else di(cat('amp') ? 'Enterococo resistente a ampicilina' : 'Enterococo: falta ampicilina', 'ojo', 'Mientras tanto queda vancomicina. Las cefalosporinas nunca cubren enterococo.');
      lista = deInv(ENTC);
      if (germen === 'efaecium') no('nit', 'Sin corte validado en E. faecium');
      if (sitio !== 'cistitis') no('nit fos cip lev', 'Solo sirve en cistitis');
      no('gen hlg', 'Solo acompaña a ampicilina o vancomicina (sinergia)');
      if (R('van')) { out.haz.push('Aísla de contacto.'); if (sitio !== 'cistitis') out.remite.push('Enterococo resistente a vancomicina en infección seria: consulta con infectología.'); }
      if (sitio === 'bacteriemia') out.haz.push('Repite hemocultivos. Busca endocarditis si hay soplo, prótesis o siguen positivos.');
    } else {
      const penBaja = cat('pen') && !S('pen');
      if (R('cro') || (snc && cat('cro') === 'I')) di('Neumococo resistente a ceftriaxona', 'mal', 'En meningitis la ceftriaxona sola no basta.');
      else if (penBaja) di('Neumococo con sensibilidad reducida a penicilina', 'ojo', snc ? 'En meningitis no uses penicilina ni ampicilina.' : 'Fuera del sistema nervioso la ceftriaxona suele seguir sirviendo.');
      else di(cat('pen') || cat('cro') ? 'Neumococo sensible' : 'Neumococo: faltan penicilina y ceftriaxona', cat('pen') || cat('cro') ? 'ok' : 'ojo', 'Penicilina, amoxicilina o ceftriaxona son la base del tratamiento.');
      lista = deInv(SPN);
      if (penBaja) { lista = lista.filter((l) => l[0] !== 'pen'); no('pen', 'Sensibilidad reducida'); }
      if (snc) { no('ery cli dox sxt lev', 'No es tratamiento de meningitis'); if (cat('cro') && !S('cro')) out.remite.push('Meningitis con neumococo resistente a ceftriaxona: suma vancomicina a la ceftriaxona y remite.'); }
      no('ery', 'No como fármaco único');
    }
    if (grave && sitio !== 'cistitis') lista = lista.filter((l) => l[1] !== 'VO' || l[0] === 'lzd');

    /* Paciente */
    const veto = (id) => {
      const f = FARMACOS[id][2];
      if (pac.alergia && f === 'bl') return 'Alergia grave a betalactámicos';
      if (pac.embarazo && f === 'fq') return 'Embarazo: evita quinolonas';
      if (pac.embarazo && f === 'ag') return 'Embarazo: evita aminoglucósidos';
      if (pac.embarazo && f === 'tet') return 'Embarazo: evita tetraciclinas';
      if (pac.renal && id === 'nit') return 'Función renal baja: contraindicada';
      if (pac.renal && (f === 'ag' || id === 'col')) return 'Función renal baja: daña el riñón';
      return null;
    };
    const cuidado = (id) => [pac.embarazo && id === 'sxt' && 'Embarazo: evítalo en el primer trimestre y cerca del parto', pac.embarazo && id === 'nit' && 'Embarazo: evítala desde la semana 38',
      pac.alergia && FARMACOS[id][2] === 'carb' && 'Alergia grave a betalactámicos: consúltalo antes y vigila la primera dosis', pac.renal && !['cro', 'lzd', 'cli', 'dox'].includes(id) && 'Ajusta la dosis a la función renal', cat(id) === 'I' && E[id].alta && 'Solo con dosis alta'].filter(Boolean);
    const opcion = ([id, via, dosis, nota]) => ({ id, via, dosis, n: FARMACOS[id][0], notas: [nota, ...cuidado(id)].filter(Boolean), vad: FARMACOS[id][3] || null });
    const vistos = new Set(), buenas = [], dudosas = [];
    lista.forEach((l) => {
      const id = l[0];
      if (vistos.has(id) || evitar[id]) return;
      vistos.add(id);
      const v = veto(id);
      if (!cat(id)) { if (!v) out.faltan.push(FARMACOS[id][0]); return; }
      if (R(id)) return;
      if (v) { out.paciente.push([FARMACOS[id][0], v]); return; }
      if (pac.vo && l[1] !== 'VO') return;
      (sirve(id) ? buenas : dudosas).push(opcion(l));
    });
    dudosas.forEach((o) => o.notas.unshift('Salió I: solo si no hay otra, a dosis alta'));
    [out.primera = null, ...out.otras] = [...buenas, ...dudosas];
    out.oral = out.oral.filter((l) => sirve(l[0]) && !veto(l[0]) && !evitar[l[0]]).map(opcion);
    for (const id in evitar) if (res[id] && cat(id) && !R(id)) out.evita.push([FARMACOS[id][0], evitar[id]]);
    if (!out.primera) out.remite.push(pac.vo ? 'Ninguna opción oral del informe sirve en este caso: necesita tratamiento IV.' : 'Nada de lo informado sirve como primera opción aquí. Pide al laboratorio que amplíe el panel y consulta con infectología.');

    /* Duración y pasos comunes */
    const DURA = {
      cistitis: 'Depende del fármaco: nitrofurantoína 5 días, TMP/SMX 3, amoxicilina/clavulanato 3 a 5, fosfomicina 1 dosis. En embarazo suelen ser 5 días y en hombres 7.',
      pielo: '7 días (5 a 7 con quinolona), contados desde el primer antibiótico que sí le servía. En hombres con posible prostatitis, 10 a 14.',
      snc: fam === 'spn' ? '10 a 14 días.' : 'La define infectología.', hueso: '4 a 6 semanas.', abdominal: '5 días después de controlar el foco.', pulmonar: '5 días si es de la comunidad y está estable; 7 si es hospitalaria.', piel: '5 días; más si no mejora.',
      bacteriemia: germen === 'saureus' ? 'Mínimo 14 días, y solo si no es complicada. Si lo es, 4 a 6 semanas.' : fam === 'ent' || fam === 'pse' ? '7 días si el foco es urinario, está controlado y mejora. En otros focos, según el foco.' : 'Según el foco y la respuesta.'
    };
    out.dura = DURA[sitio] || 'Según el foco y la respuesta.';
    if (orina) out.haz.push('Sin síntomas urinarios no se trata, salvo embarazo o cirugía urológica.');
    if (sitio === 'abdominal') out.haz.push('Drena u opera el foco: sin eso el antibiótico falla.');
    if (sitio === 'piel') out.haz.push('Si hay absceso, drénalo.');
    if (sitio === 'hueso') out.haz.push('Artritis séptica: drenaje articular urgente.');
    if (sitio === 'bacteriemia' && fam !== 'sta') out.haz.push('Busca y controla el foco: vía urinaria, abdomen, catéter.');
    if (snc) out.remite.push('Infección del sistema nervioso: remite sin retrasar el antibiótico.');
    if (pac.grave) out.remite.push('Paciente grave: estabiliza y remite a un nivel con UCI.');
    out.filas.sort((a, b) => a.n.localeCompare(b.n, 'es'));
    return out;
  }

  window.ABG = { FARMACOS, GERMENES, SITIOS, corte, interpreta, leer, analiza };
})();
