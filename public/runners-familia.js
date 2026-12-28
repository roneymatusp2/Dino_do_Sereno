/* Playable gouache family runners for Dino do Sereno.
 * Exposes window.SerenoFamilyRunners so ANY of the 28 identified family members
 * can run, change lanes, jump and land along the trail with age-adapted locomotion
 * (toddler, kid, adult, elder), grounded feet at y = 0, 60Hz/120Hz-safe landing
 * cushion, 100% freeze at t === 0 or Minimal Motion, and instant Canvas fallback
 * before WebP decodes.
 * drawPortrait shows the face (home, picker, album); drawRunner shows the same person
 * from behind, facing where the trail goes, after a quick half-turn at the start. */
(() => {
  'use strict';

  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

  // plant: how long both feet stay near the ground between steps (0 = never, 1 = always)
  const GAIT_PROFILES = {
    toddler: {
      cadence: 9.2,
      plant: 0.30,
      bounceY: 5.2,
      rockAngle: 0.072,
      squashX: 0.036,
      squashY: 0.040,
      bankScale: 0.075,
      dustScale: 0.72,
      defaultHeight: 0.78
    },
    kid: {
      cadence: 8.4,
      plant: 0.32,
      bounceY: 6.2,
      rockAngle: 0.052,
      squashX: 0.032,
      squashY: 0.036,
      bankScale: 0.088,
      dustScale: 0.86,
      defaultHeight: 0.86
    },
    adult: {
      cadence: 7.7,
      plant: 0.36,
      bounceY: 4.5,
      rockAngle: 0.036,
      squashX: 0.026,
      squashY: 0.030,
      bankScale: 0.092,
      dustScale: 0.96,
      defaultHeight: 1.00
    },
    elder: {
      cadence: 6.5,
      plant: 0.50,
      bounceY: 2.6,
      rockAngle: 0.024,
      squashX: 0.018,
      squashY: 0.020,
      bankScale: 0.064,
      dustScale: 0.65,
      defaultHeight: 0.96
    }
  };

  // Fallback registry mirroring the 28 canonical family members in public/roster.js
  // (used only if SerenoRoster is not yet loaded or an alias is passed).
  const FALLBACK_FAMILY = {
    'mamae':        { name: 'Mamãe',           portrait: 'assets/familia/rubia-retrato.webp',          body: 'assets/familia/rubia-corpo.webp',          gait: 'adult',   heightScale: 0.99, accent: '#efb5c0' },
    'sereno':       { name: 'Sereno',          portrait: 'assets/familia/sereno-retrato.webp',         body: 'assets/familia/sereno-corpo.webp',         gait: 'toddler', heightScale: 0.78, accent: '#75a8a3' },
    'papai':        { name: 'Papai',           portrait: 'assets/familia/roney-retrato.webp',          body: 'assets/familia/roney-corpo.webp',          gait: 'adult',   heightScale: 1.02, accent: '#5a7f9c' },
    'vovo-erasmo':  { name: 'Vovô Erasmo',     portrait: 'assets/familia/vovo-lago-retrato.webp',      body: 'assets/familia/vovo-lago-corpo.webp',      gait: 'elder',   heightScale: 0.99, accent: '#738d9f' },
    'vovo-wania':   { name: 'Vovó Wania',      portrait: 'assets/familia/vovo-12-retrato.webp',        body: 'assets/familia/vovo-12-corpo.webp',        gait: 'elder',   heightScale: 0.95, accent: '#d8b795' },
    'vovo-humberto':{ name: 'Vovô Humberto',   portrait: 'assets/familia/humberto-retrato.webp',       body: 'assets/familia/humberto-corpo.webp',       gait: 'elder',   heightScale: 0.99, accent: '#cfd8d0' },
    'vovo-ines':    { name: 'Vovó Inês',       portrait: 'assets/familia/vovo-ines-retrato.webp',      body: 'assets/familia/vovo-ines-corpo.webp',      gait: 'elder',   heightScale: 0.95, accent: '#d998a1' },
    'bisa':         { name: 'Bisa',            portrait: 'assets/familia/bisa-retrato.webp',           body: 'assets/familia/bisa-corpo.webp',           gait: 'elder',   heightScale: 0.93, accent: '#d4c3aa' },
    'dindo-rodolfo':{ name: 'Dindo Rodolfo',   portrait: 'assets/familia/rodolfo-retrato.webp',        body: 'assets/familia/rodolfo-corpo.webp',        gait: 'adult',   heightScale: 1.01, accent: '#627a92' },
    'dinda-daiane': { name: 'Dinda Daiane',    portrait: 'assets/familia/daiane-retrato.webp',         body: 'assets/familia/daiane-corpo.webp',         gait: 'adult',   heightScale: 0.98, accent: '#7c8a62' },
    'tia-wanessa':  { name: 'Tia Wanessa',     portrait: 'assets/familia/tia-wanessa-retrato.webp',    body: 'assets/familia/tia-wanessa-corpo.webp',    gait: 'adult',   heightScale: 0.98, accent: '#997cb0' },
    'tia-nika':     { name: 'Tia Nika',        portrait: 'assets/familia/tia-veronica-retrato.webp',   body: 'assets/familia/tia-veronica-corpo.webp',   gait: 'adult',   heightScale: 0.98, accent: '#e2b144' },
    'tio-ulisses':  { name: 'Tio Ulisses',     portrait: 'assets/familia-novos/tio-ulisses-retrato.webp', body: 'assets/familia-novos/tio-ulisses-corpo.webp', gait: 'adult', heightScale: 1.01, accent: '#5f7e8d' },
    'til-ilde':     { name: 'Til Ilde',        portrait: 'assets/familia/til-ilde-retrato.webp',       body: 'assets/familia/til-ilde-corpo.webp',       gait: 'elder',   heightScale: 0.98, accent: '#b7895c' },
    'tia-lela':     { name: 'Tia Lela',        portrait: 'assets/familia-novos/tia-lela-retrato.webp', body: 'assets/familia-novos/tia-lela-corpo.webp', gait: 'adult',   heightScale: 0.97, accent: '#c97e8e' },
    'tio-bruno':    { name: 'Tio Bruno',       portrait: 'assets/familia/tio-bruno-retrato.webp',      body: 'assets/familia/tio-bruno-corpo.webp',      gait: 'adult',   heightScale: 1.01, accent: '#567385' },
    'tia-paula':    { name: 'Tia Paula',       portrait: 'assets/familia/tia-paula-retrato.webp',      body: 'assets/familia/tia-paula-corpo.webp',      gait: 'adult',   heightScale: 0.98, accent: '#d88b76' },
    'tio-lucas':    { name: 'Tio Lucas',       portrait: 'assets/familia/lucas-retrato.webp',          body: 'assets/familia-jogavel/tio-lucas-solo-corpo.webp', gait: 'adult', heightScale: 1.00, accent: '#dfe0d5' },
    'tio-fabio':    { name: 'Tio Fábio',       portrait: 'assets/familia-novos/tio-fabio-retrato.webp', body: 'assets/familia-novos/tio-fabio-corpo.webp', gait: 'adult',  heightScale: 1.01, accent: '#79b597' },
    'tia-aline':    { name: 'Tia Aline',       portrait: 'assets/familia-novos/tia-aline-retrato.webp', body: 'assets/familia-novos/tia-aline-corpo.webp', gait: 'adult',  heightScale: 0.98, accent: '#e3b06b' },
    'tio-ari':      { name: 'Tio Ari',         portrait: 'assets/familia-novos/tio-ari-retrato.webp',  body: 'assets/familia-novos/tio-ari-corpo.webp',  gait: 'adult',   heightScale: 1.00, accent: '#6d879b' },
    'primo-mario':  { name: 'Primo Mário',     portrait: 'assets/familia/mario-retrato.webp',          body: 'assets/familia/mario-corpo.webp',          gait: 'adult',   heightScale: 0.99, accent: '#e6639e' },
    'belinha':      { name: 'Belinha',         portrait: 'assets/familia-novos/belinha-retrato.webp',  body: 'assets/familia-novos/belinha-corpo.webp',  gait: 'kid',     heightScale: 0.87, accent: '#e592a5' },
    'prima-bia':    { name: 'Prima Bia',       portrait: 'assets/familia-novos/prima-bia-retrato.webp', body: 'assets/familia-novos/prima-bia-corpo.webp', gait: 'kid',    heightScale: 0.87, accent: '#8ca9d8' },
    'prima-valentina':{ name: 'Prima Valentina', portrait: 'assets/familia-novos/valentina-retrato.webp', body: 'assets/familia-novos/valentina-corpo.webp', gait: 'kid', heightScale: 0.85, accent: '#c397db' },
    'prima-isabela':{ name: 'Prima Isabela',   portrait: 'assets/familia-novos/isabela-retrato.webp',  body: 'assets/familia-novos/isabela-corpo.webp',  gait: 'kid',     heightScale: 0.85, accent: '#eb88a8' },
    'julia':        { name: 'Júlia',           portrait: 'assets/familia-jogavel/julia-retrato.webp',  body: 'assets/familia-jogavel/julia-corpo.webp',  gait: 'adult',   heightScale: 0.99, accent: '#758c63' },
    'cora':         { name: 'Cora',            portrait: 'assets/familia-jogavel/cora-retrato.webp',   body: 'assets/familia-jogavel/cora-corpo.webp',   gait: 'toddler', heightScale: 0.77, accent: '#e25c5c' }
  };

  const ALIASES = {
    'rubia': 'mamae', 'rúbia': 'mamae', 'mamãe': 'mamae',
    'roney': 'papai',
    'vovo-lago': 'vovo-erasmo', 'erasmo': 'vovo-erasmo',
    'vovo-12': 'vovo-wania', 'wania': 'vovo-wania',
    'humberto': 'vovo-humberto',
    'rodolfo': 'dindo-rodolfo',
    'daiane': 'dinda-daiane',
    'tia-veronica': 'tia-nika', 'veronica': 'tia-nika', 'nika': 'tia-nika',
    'lucas': 'tio-lucas',
    'mario': 'primo-mario', 'mário': 'primo-mario',
    'valentina': 'prima-valentina',
    'isabela': 'prima-isabela',
    'júlia': 'julia'
  };

  // Na trilha a pessoa é vista de costas, indo para onde a trilha vai, como os dinossauros.
  // Cada folha (assets/familia-costas/<id>.webp) traz as poses lado a lado, todas na mesma escala: em pé (apoio),
  // um passo (passada), o outro passo (outra), os dois pés perto do chão entre os passos (meio) e o pulo.
  // alto: altura da pessoa em pé; cada pose: [x, largura, eixo do corpo, linha do chão], em pixels da folha.
  const BACKS = {
    'mamae':           { alto: 455, apoio: [0, 157, 78.2, 516], passada: [157, 167, 82.2, 516.2], outra: [324, 179, 89.7, 516.4], meio: [503, 170, 84.7, 516.5], pulo: [673, 281, 141.5, 516.1] },
    'sereno':          { alto: 355, apoio: [0, 160, 80.2, 361], passada: [160, 164, 81.6, 361.5], outra: [324, 171, 85, 361.3], meio: [495, 161, 78.6, 361.1], pulo: [656, 225, 114.5, 361.1] },
    'papai':           { alto: 470, apoio: [0, 170, 84.4, 559], passada: [170, 192, 97.8, 559.2], outra: [362, 195, 96.9, 559], meio: [557, 201, 100.4, 559.6], pulo: [758, 313, 155.8, 559.4] },
    'vovo-erasmo':     { alto: 464, apoio: [0, 172, 86, 506], passada: [172, 191, 86.4, 505.9], outra: [363, 201, 103.8, 506.5], meio: [564, 196, 97, 506.1], pulo: [760, 285, 141.5, 506.3] },
    'vovo-wania':      { alto: 441, apoio: [0, 149, 73.2, 526], passada: [149, 157, 75.3, 525.6], outra: [306, 161, 78.8, 525.7], meio: [467, 158, 75.5, 525.8], pulo: [625, 281, 136.6, 525.8] },
    'vovo-humberto':   { alto: 464, apoio: [0, 168, 83, 546], passada: [168, 196, 98.3, 546.2], outra: [364, 197, 99.1, 546.4], meio: [561, 191, 91.9, 545.9], pulo: [752, 311, 154.3, 546.3] },
    'vovo-ines':       { alto: 437, apoio: [0, 148, 72.8, 524.4], passada: [148, 161, 80.6, 524.9], outra: [309, 162, 80.2, 524.3], meio: [471, 161, 80, 525], pulo: [632, 271, 134.6, 524.7] },
    'bisa':            { alto: 428, apoio: [0, 145, 73.5, 485], passada: [145, 169, 83, 484.9], outra: [314, 155, 76.4, 484.2], meio: [469, 166, 82.1, 484.3], pulo: [635, 263, 131, 484.6] },
    'dindo-rodolfo':   { alto: 464, apoio: [0, 173, 85.9, 525], passada: [173, 208, 102.5, 525.3], outra: [381, 204, 102.3, 525.5], meio: [585, 206, 102.6, 525.1], pulo: [791, 295, 146.9, 525.3] },
    'dinda-daiane':    { alto: 446, apoio: [0, 160, 79.4, 518], passada: [160, 156, 78.6, 518.1], outra: [316, 159, 79.5, 517.8], meio: [475, 158, 79.1, 517.5], pulo: [633, 295, 146.7, 517.9] },
    'tia-wanessa':     { alto: 446, apoio: [0, 152, 75.1, 502], passada: [152, 166, 78, 502.3], outra: [318, 168, 85.3, 502.4], meio: [486, 176, 82.1, 502.3], pulo: [662, 266, 131.5, 501.9] },
    'tia-nika':        { alto: 446, apoio: [0, 155, 74.6, 536.4], passada: [155, 165, 77, 535.5], outra: [320, 168, 84.3, 535.6], meio: [488, 167, 80.6, 535.7], pulo: [655, 281, 137.3, 535.9] },
    'tio-ulisses':     { alto: 469, apoio: [0, 179, 88.2, 517], passada: [179, 194, 96.8, 517.1], outra: [373, 207, 102.3, 517.3], meio: [580, 207, 99.4, 517.3], pulo: [787, 299, 149.3, 517.4] },
    'til-ilde':        { alto: 464, apoio: [0, 196, 98.5, 522], passada: [196, 239, 115.3, 522.1], outra: [435, 233, 120.3, 522], meio: [668, 217, 107.9, 522.3], pulo: [885, 318, 159.1, 522.3] },
    'tia-lela':        { alto: 437, apoio: [0, 165, 82.9, 508.4], passada: [165, 190, 93.3, 508.3], outra: [355, 195, 98.4, 508.9], meio: [550, 194, 95.4, 508.3], pulo: [744, 292, 146.1, 508.7] },
    'tio-bruno':       { alto: 469, apoio: [0, 172, 86.3, 574], passada: [172, 186, 91.1, 574], outra: [358, 191, 97.8, 574.2], meio: [549, 191, 95.5, 574.7], pulo: [740, 317, 158.3, 574.4] },
    'tia-paula':       { alto: 437, apoio: [0, 143, 70.6, 523], passada: [143, 156, 75.9, 522.3], outra: [299, 147, 69.1, 522.5], meio: [446, 144, 71.4, 522.4], pulo: [590, 272, 134.2, 522.7] },
    'tio-lucas':       { alto: 469, apoio: [0, 166, 82.7, 553], passada: [166, 183, 89.4, 553.8], outra: [349, 187, 95.7, 553.2], meio: [536, 187, 92.7, 553.1], pulo: [723, 303, 151, 553.4] },
    'tio-fabio':       { alto: 470, apoio: [0, 169, 83.9, 567.4], passada: [169, 197, 95.8, 567.3], outra: [366, 188, 96.4, 567.6], meio: [554, 199, 98.7, 567.1], pulo: [753, 311, 155.4, 567.4] },
    'tia-aline':       { alto: 450, apoio: [0, 154, 76.7, 535], passada: [154, 188, 84.8, 535.2], outra: [342, 191, 104, 535.4], meio: [533, 170, 76.4, 535.3], pulo: [703, 290, 143.2, 535] },
    'tio-ari':         { alto: 464, apoio: [0, 173, 85.6, 535], passada: [173, 196, 96.4, 535.5], outra: [369, 193, 94.7, 534.9], meio: [562, 196, 94.9, 535.1], pulo: [758, 300, 149.7, 535.3] },
    'primo-mario':     { alto: 460, apoio: [0, 186, 101.7, 554], passada: [186, 187, 99.2, 553.9], outra: [373, 193, 100.1, 554.4], meio: [566, 192, 100.3, 554.1], pulo: [758, 298, 152.6, 554.2] },
    'belinha':         { alto: 382, apoio: [0, 121, 60.1, 407], passada: [121, 142, 73, 406.6], outra: [263, 137, 67.2, 406.9], meio: [400, 135, 67.3, 406.6], pulo: [535, 205, 101.2, 406.6] },
    'prima-bia':       { alto: 437, apoio: [0, 156, 79.5, 524], passada: [156, 184, 91.6, 523.5], outra: [340, 174, 85.5, 524.1], meio: [514, 175, 88.6, 523.6], pulo: [689, 285, 140, 523.7] },
    'prima-valentina': { alto: 355, apoio: [0, 119, 59.3, 386], passada: [119, 143, 72.8, 386.1], outra: [262, 139, 67.7, 386.4], meio: [401, 143, 70, 385.8], pulo: [544, 205, 101.8, 386.1] },
    'prima-isabela':   { alto: 391, apoio: [0, 131, 64.9, 438], passada: [131, 161, 80.6, 438], outra: [292, 159, 76.8, 438.1], meio: [451, 166, 82, 438.2], pulo: [617, 249, 124.2, 437.8] },
    'julia':           { alto: 450, apoio: [0, 142, 68.3, 509], passada: [142, 157, 75.8, 509.2], outra: [299, 163, 83.9, 508.8], meio: [462, 165, 82.6, 508.8], pulo: [627, 279, 141.5, 509] },
    'cora':            { alto: 346, apoio: [0, 154, 75.9, 355], passada: [154, 159, 80.5, 355], outra: [313, 159, 82.4, 354.9], meio: [472, 155, 78.8, 355.3], pulo: [627, 237, 118, 354.9] }
  };
  const backPath = id => 'assets/familia-costas/' + id + '.webp';

  const BASE_PORTRAIT_H = 132;
  const BASE_RUNNER_H = 128;
  const BODY_SHARE = 356 / 380;   // quanto da altura da imagem de frente é a pessoa, da cabeça aos pés
  const TURN_TIME = 0.5;          // meia-volta da saída, em segundos
  const FOOT_ANCHOR = 0.965;
  const SETTLE_DUR = 0.135;

  const localImages = new Map();
  const jumpTracker = new Map();

  function getRosterEntry(id) {
    if (typeof id !== 'string' || !id) return null;
    const roster = (typeof window !== 'undefined' && window.SerenoRoster)
      || (typeof globalThis !== 'undefined' && globalThis.SerenoRoster)
      || null;
    if (roster) {
      if (typeof roster.get === 'function') {
        const found = roster.get(id);
        if (found && found.category === 'family') return found;
      }
      if (typeof roster.getById === 'function') {
        const found = roster.getById(id);
        if (found && found.category === 'family') return found;
      }
      if (Array.isArray(roster.family)) {
        const found = roster.family.find(item => item && item.id === id);
        if (found) return found;
      }
    }
    const lower = id.toLowerCase();
    const canon = ALIASES[lower] || lower;
    if (roster && Array.isArray(roster.family)) {
      const found = roster.family.find(item => item && item.id === canon);
      if (found) return found;
    }
    const fb = FALLBACK_FAMILY[canon];
    return fb ? { id: canon, category: 'family', ...fb } : null;
  }

  function has(id) {
    return Boolean(getRosterEntry(id));
  }

  function getProfile(id) {
    const entry = getRosterEntry(id);
    const gaitName = (entry && GAIT_PROFILES[entry.gait]) ? entry.gait : 'adult';
    const gait = GAIT_PROFILES[gaitName];
    const heightScale = (entry && typeof entry.heightScale === 'number' && entry.heightScale > 0)
      ? entry.heightScale
      : gait.defaultHeight;
    return { id: entry ? entry.id : String(id || ''), gaitName, gait, heightScale, entry };
  }

  function loadLocal(path) {
    if (typeof Image === 'undefined') return null;
    let rec = localImages.get(path);
    if (!rec) {
      const img = new Image();
      rec = { img, ready: false, failed: false };
      img.onload = () => { rec.ready = true; };
      img.onerror = () => { rec.failed = true; };
      img.src = path;
      localImages.set(path, rec);
    }
    return rec.ready && rec.img.naturalWidth > 0 ? rec.img : null;
  }

  function getSprite(path) {
    if (!path) return null;
    const loader = typeof window !== 'undefined' ? window.SerenoAssets : null;
    if (loader && typeof loader.get === 'function') {
      const img = loader.get(path);
      if (img && img.complete && img.naturalWidth > 0) return img;
      if (typeof loader.preload === 'function') loader.preload([path]);
      return null;
    }
    return loadLocal(path);
  }

  function preload(id) {
    const paths = new Set();
    if (id) {
      const entry = getRosterEntry(id);
      if (entry) {
        if (entry.portrait) paths.add(entry.portrait);
        if (entry.body) paths.add(entry.body);
        if (BACKS[entry.id]) paths.add(backPath(entry.id));
      }
    } else {
      const roster = typeof window !== 'undefined' ? window.SerenoRoster : null;
      const list = (roster && Array.isArray(roster.family) && roster.family.length)
        ? roster.family
        : Object.values(FALLBACK_FAMILY);
      for (const item of list) {
        if (item.portrait) paths.add(item.portrait);
        if (item.body) paths.add(item.body);
      }
    }
    const arr = Array.from(paths);
    if (!arr.length) return Promise.resolve([]);
    const loader = typeof window !== 'undefined' ? window.SerenoAssets : null;
    if (loader && typeof loader.preload === 'function') {
      return Promise.resolve(loader.preload(arr));
    }
    for (const p of arr) loadLocal(p);
    return Promise.resolve(arr);
  }

  function resetTracker(id) {
    if (id) jumpTracker.delete(id);
    else jumpTracker.clear();
  }

  /* Pure deterministic locomotion kinematics (60Hz & 120Hz safe).
   * Feet remain anchored at local y = 0 on contact and landing settle;
   * frozen cleanly when time === 0 or opts.minimal === true. */
  function computeState(id, t = 0, jump = 0, laneVel = 0, opts = null) {
    const profile = getProfile(id);
    const g = profile.gait;
    const minimal = Boolean(opts && opts.minimal);
    const air = clamp(Number(jump) || 0, 0, 1);
    const time = Math.max(0, Number(t) || 0);
    const vel = clamp(Number(laneVel) || 0, -1.6, 1.6);

    const key = profile.id || 'default';
    let tr = jumpTracker.get(key);
    if (!tr) {
      tr = { lastAir: 0, wasAirborne: false, falling: false, landStart: -1, landUntil: 0, lastT: 0, turnAt: 0 };
      jumpTracker.set(key, tr);
    }

    if (time === 0 || time < tr.lastT - 0.2) {
      tr.landStart = -1;
      tr.landUntil = 0;
      tr.wasAirborne = false;
      tr.falling = false;
      tr.lastAir = 0;
      tr.turnAt = 0;
    }

    if (minimal || time === 0) {
      tr.lastAir = air;
      tr.lastT = time;
      return {
        bounceY: 0,
        angle: 0,
        sx: 1,
        sy: 1,
        phase: 0,
        air,
        landing: 0,
        dust: []
      };
    }

    const phase = time * g.cadence;
    const bank = vel * g.bankScale;

    if (air > 0.001) {
      const delta = air - tr.lastAir;
      if (delta < -0.0015) tr.falling = true;
      else if (delta > 0.0015) tr.falling = false;
      if (air > 0.01) tr.wasAirborne = true;
      tr.lastAir = air;
      tr.lastT = time;

      if (air >= 0.48) {
        // Joyful mid-air peak: gentle tuck and soft readable pose
        return {
          bounceY: 0,
          angle: bank * 0.72 + Math.sin(phase * 0.45) * 0.022,
          sx: 1.022,
          sy: 0.982,
          phase,
          air,
          landing: 0,
          dust: []
        };
      }
      if (!tr.falling) {
        // Eager upward takeoff stretch anchored at feet
        const spring = Math.sin((air / 0.48) * Math.PI);
        return {
          bounceY: 0,
          angle: bank * 0.65,
          sx: 1 - spring * 0.042,
          sy: 1 + spring * 0.060,
          phase,
          air,
          landing: 0,
          dust: []
        };
      }
      // Smooth descent ready for feet-first landing
      return {
        bounceY: 0,
        angle: bank * 0.55,
        sx: 0.992,
        sy: 1.012,
        phase,
        air,
        landing: 0,
        dust: []
      };
    }

    // Touchdown detection (60Hz & 120Hz safe via wasAirborne!)
    if (tr.wasAirborne) {
      tr.landStart = time;
      tr.landUntil = time + SETTLE_DUR;
    }
    tr.wasAirborne = false;
    tr.lastAir = 0;
    tr.falling = false;
    tr.lastT = time;

    // Brief cushioned landing settle pinned strictly at y = 0
    if (time < tr.landUntil && tr.landStart >= 0) {
      const p = clamp((time - tr.landStart) / SETTLE_DUR, 0, 1);
      const cushion = Math.sin(p * Math.PI);
      const landDust = [
        { x: -16 - p * 14, y: -3 - p * 6, r: (4.8 - p * 2.5) * g.dustScale, alpha: (1 - p) * 0.42 },
        { x:  16 + p * 14, y: -3 - p * 6, r: (4.8 - p * 2.5) * g.dustScale, alpha: (1 - p) * 0.42 }
      ];
      return {
        bounceY: 0,
        angle: bank * 0.5,
        sx: 1 + cushion * 0.056,
        sy: 1 - cushion * 0.066,
        phase,
        air: 0,
        landing: cushion,
        dust: landDust
      };
    }

    // Active running / toddling / brisk-walking stride
    const sSin = Math.sin(phase);
    const stepArc = Math.abs(sSin);
    const bounceY = -stepArc * g.bounceY;
    const contact = (1 - stepArc) * (1 - stepArc);
    const sx = 1 + contact * g.squashX;
    const sy = 1 - contact * g.squashY;
    const angle = bank - sSin * g.rockAngle; // lean over the foot that carries the weight

    // Alternating left & right trail dust puffs emitted on each footstrike
    const halfCycle = (phase / Math.PI) % 2;
    const dust = [];
    for (let stepIdx = 0; stepIdx < 2; stepIdx++) {
      const localP = (halfCycle - stepIdx + 2) % 2;
      if (localP < 0.72) {
        const u = localP / 0.72;
        const side = stepIdx === 0 ? -1 : 1;
        dust.push({
          x: side * (10 + u * 8) - vel * 5,
          y: -2.5 - u * 7.5,
          r: (3.6 + u * 2.2) * g.dustScale * (1 - u * 0.35),
          alpha: Math.sin(u * Math.PI) * 0.36
        });
      }
    }

    return { bounceY, angle, sx, sy, phase, air: 0, landing: 0, dust };
  }

  function drawDust(ctx, dust) {
    if (!dust || !dust.length) return;
    ctx.save();
    for (const d of dust) {
      if (!(d.alpha > 0.01) || !(d.r > 0.2)) continue;
      ctx.globalAlpha = d.alpha;
      ctx.fillStyle = '#e7d7ad';
      ctx.beginPath();
      ctx.ellipse(d.x, d.y, d.r * 1.25, d.r * 0.85, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawFallbackSilhouette(ctx, profile, targetH, closeup) {
    const tint = (profile.entry && Array.isArray(profile.entry.tint)) ? profile.entry.tint : null;
    const accent = (tint && tint[0]) || (profile.entry && profile.entry.accent) || '#7aa995';
    const hair = (tint && tint[1]) || '#523c31';
    const skin = (tint && tint[2]) || '#f0c29c';
    const ink = '#3c342f';
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = ink;
    ctx.lineWidth = 2.4;

    if (closeup) {
      const r = targetH * 0.34;
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.ellipse(0, -targetH * 0.16, r * 1.25, r * 0.72, 0, Math.PI, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = hair;
      ctx.beginPath();
      ctx.arc(0, -targetH * 0.60, r * 0.90, Math.PI, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = skin;
      ctx.beginPath();
      ctx.arc(0, -targetH * 0.56, r * 0.80, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#4a3a33';
      ctx.beginPath();
      ctx.arc(-r * 0.28, -targetH * 0.58, 2.2, 0, Math.PI * 2);
      ctx.arc(r * 0.28, -targetH * 0.58, 2.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(0, -targetH * 0.50, r * 0.24, 0.15 * Math.PI, 0.85 * Math.PI);
      ctx.stroke();
    } else {
      const h = targetH;
      // Legs anchored at y = 0
      ctx.fillStyle = '#536877';
      ctx.beginPath();
      ctx.roundRect(-h * 0.14, -h * 0.34, h * 0.11, h * 0.34, 5);
      ctx.roundRect(h * 0.03, -h * 0.34, h * 0.11, h * 0.34, 5);
      ctx.fill();
      ctx.stroke();
      // Torso
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.roundRect(-h * 0.19, -h * 0.68, h * 0.38, h * 0.38, 12);
      ctx.fill();
      ctx.stroke();
      // Hair crown + Head
      ctx.fillStyle = hair;
      ctx.beginPath();
      ctx.arc(0, -h * 0.85, h * 0.175, Math.PI, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = skin;
      ctx.beginPath();
      ctx.arc(0, -h * 0.82, h * 0.155, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#4a3a33';
      ctx.beginPath();
      ctx.arc(-h * 0.05, -h * 0.83, 2, 0, Math.PI * 2);
      ctx.arc(h * 0.05, -h * 0.83, 2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawPortrait(ctx, x, y, s = 1, id = 'mamae', t = 0, opts = null) {
    const profile = getProfile(id);
    if (!profile.entry) return false;
    const time = Math.max(0, Number(t) || 0);
    const minimal = Boolean(opts && opts.minimal);
    const closeup = Boolean(opts && (opts.closeup || opts.bust || opts.mode === 'bust' || opts.mode === 'closeup'));
    const img = closeup
      ? (getSprite(profile.entry.portrait) || getSprite(profile.entry.fallbackPortrait))
      : (getSprite(profile.entry.body) || getSprite(profile.entry.fallbackBody) || getSprite(profile.entry.portrait));

    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';

    if (closeup) {
      const sz = (opts && typeof opts.size === 'number') ? opts.size : 116;
      const offsetY = (opts && typeof opts.offsetY === 'number') ? opts.offsetY : sz * 0.95;
      const breath = (!minimal && time > 0) ? Math.sin(time * 2.2) : 0;
      const nod = (!minimal && time > 0) ? Math.sin(time * 1.1) * 0.015 : 0;
      ctx.rotate(nod);
      ctx.scale(1 - breath * 0.010, 1 + breath * 0.014);
      if (img) {
        const w = sz * (img.naturalWidth / img.naturalHeight);
        ctx.drawImage(img, -w * 0.5, -offsetY, w, sz);
      } else {
        drawFallbackSilhouette(ctx, profile, sz, true);
      }
      ctx.restore();
      return true;
    }

    const bodyH = BASE_PORTRAIT_H * profile.heightScale;
    const breath = (!minimal && time > 0) ? Math.sin(time * 2.3) : 0;
    const sway = (!minimal && time > 0) ? Math.sin(time * 1.35) * 0.018 : 0;
    ctx.rotate(sway); // Feet stay strictly pinned at (0, 0)
    ctx.scale(1 - breath * 0.010, 1 + breath * 0.015);
    if (img) {
      const w = bodyH * (img.naturalWidth / img.naturalHeight);
      ctx.drawImage(img, -w * 0.5, -bodyH * FOOT_ANCHOR, w, bodyH);
    } else {
      drawFallbackSilhouette(ctx, profile, bodyH, false);
    }
    ctx.restore();
    return true;
  }

  function drawBack(ctx, img, sheet, st, tall, plant) {
    const swing = Math.sin(st.phase);
    // No Movimento mínimo a pessoa fica em pé e só muda de pose para pular
    const pose = st.air > 0.3 ? sheet.pulo
      : !st.phase ? sheet.apoio
        : st.landing > 0 || st.air <= 0.001 && Math.abs(swing) < plant ? sheet.meio
          : swing > 0 ? sheet.passada : sheet.outra;
    const [sx, sw, axis, ground] = pose;
    const k = tall / sheet.alto, h = img.naturalHeight;
    ctx.drawImage(img, sx, 0, sw, h, -axis * k, -ground * k, sw * k, h * k);
  }

  function drawRunner(ctx, x, y, s = 1, id = 'mamae', t = 0, jump = 0, laneVel = 0, opts = null) {
    const profile = getProfile(id);
    if (!profile.entry) return false;

    let vel = 0;
    let options = opts || null;
    if (laneVel && typeof laneVel === 'object') {
      options = laneVel;
      vel = Number(options.laneVel) || 0;
    } else {
      vel = Number(laneVel) || 0;
    }

    const st = computeState(profile.id, t, jump, vel, options);
    const bodyH = BASE_RUNNER_H * profile.heightScale;
    const front = getSprite(profile.entry.body) || getSprite(profile.entry.fallbackBody);
    const sheet = BACKS[profile.id];
    const back = sheet ? getSprite(backPath(profile.id)) : null;

    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';

    // Optional ground shadow when called standalone (game.js normally draws shadow on ground y)
    if (options && options.drawShadow) {
      ctx.fillStyle = 'rgba(75,65,41,.22)';
      ctx.beginPath();
      ctx.ellipse(0, -1, 26 * profile.heightScale * (1 - 0.2 * st.air), 5.5 * (1 - 0.2 * st.air), 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Soft alternating trail dust puffs behind the feet
    drawDust(ctx, st.dust);

    // Subtle joyous jump shimmer near the shoes at mid-air peak
    if (st.air >= 0.45 && !(options && options.minimal)) {
      ctx.save();
      ctx.globalAlpha = (1 - Math.abs(st.air - 0.72) * 1.4) * 0.45;
      ctx.strokeStyle = '#fff3be';
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.arc(0, -8, 18 * profile.heightScale, Math.PI * 0.15, Math.PI * 0.85);
      ctx.stroke();
      ctx.restore();
    }

    ctx.translate(0, st.bounceY);
    ctx.rotate(st.angle);
    ctx.scale(st.sx, st.sy);

    // Na saída, quem olhava para nós na abertura dá meia-volta e segue pela trilha.
    // Se a imagem de costas ainda não chegou, a meia-volta espera por ela.
    const time = Math.max(0, Number(t) || 0), tr = jumpTracker.get(profile.id);
    if (!back) tr.turnAt = time;
    const turn = !front || options && options.minimal ? 1 : clamp((time - tr.turnAt) / TURN_TIME, 0, 1);
    if (back && turn < 1) ctx.scale(Math.max(0.04, Math.abs(Math.cos(turn * Math.PI))), 1);
    if (back && turn >= 0.5) {
      drawBack(ctx, back, sheet, st, bodyH * BODY_SHARE, profile.gait.plant);
    } else if (front) {
      const w = bodyH * (front.naturalWidth / front.naturalHeight);
      ctx.drawImage(front, -w * 0.5, -bodyH * FOOT_ANCHOR, w, bodyH);
    } else {
      drawFallbackSilhouette(ctx, profile, bodyH, false);
    }

    ctx.restore();
    return true;
  }

  const api = {
    drawPortrait,
    drawRunner,
    preload,
    has,
    getProfile,
    computeState,
    resetTracker,
    gaits: GAIT_PROFILES
  };

  if (typeof window !== 'undefined') {
    window.SerenoFamilyRunners = api;
  }
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
})();
