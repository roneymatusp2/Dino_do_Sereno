/* Small, hand-drawn inhabitants of the valley. Sprite coordinates end at the feet. */
(() => {
  'use strict';

  const STORAGE_KEY = 'dinoEspecie';
  const PLAYER_STORAGE_KEY = 'serenoPersonagem';
  const DEFAULT_DINO = 'mascote';
  const ROBO_ID = 'robo-aspirador';
  const FALLBACK_DINOS = [
    { id: 'mascote', name: 'Dinossaurinho', desc: 'O mascote da trilha' },
    { id: 'triceratopo', name: 'Tricerátopo', desc: 'Gola larga e três chifres' },
    { id: 'estegossauro', name: 'Estegossauro', desc: 'Placas nas costas' },
    { id: 'diplodoco', name: 'Diplodoco', desc: 'Pescoço bem comprido' }
  ];
  const CAT_NAMES = new Set(['Gatinhos', 'Brásca', 'Tom', 'Montana', 'Nebraska', 'Carona', 'TomColo']);

  const outlines = new Map();
  const ink = '#25483f';
  const purpleInk = '#51445c';

  function getDinoList() {
    const list = window.SerenoDinos?.list;
    return Array.isArray(list) && list.length ? list : FALLBACK_DINOS;
  }

  function isDinoValid(id) {
    if (typeof id !== 'string' || !id) return false;
    if (typeof window.SerenoDinos?.isValid === 'function') {
      return Boolean(window.SerenoDinos.isValid(id));
    }
    return getDinoList().some(item => item.id === id);
  }

  function defaultDinoId() {
    const id = window.SerenoDinos?.defaultId;
    return typeof id === 'string' && id ? id : DEFAULT_DINO;
  }

  function resolveDinoId(id) {
    return isDinoValid(id) ? id : defaultDinoId();
  }

  let selectedDino = defaultDinoId();
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) selectedDino = resolveDinoId(saved);
  } catch (_) {}

  function getSelectedDino() {
    selectedDino = resolveDinoId(selectedDino);
    return selectedDino;
  }

  function setSelectedDino(id) {
    selectedDino = resolveDinoId(id);
    try {
      localStorage.setItem(STORAGE_KEY, selectedDino);
      localStorage.setItem(PLAYER_STORAGE_KEY, selectedDino);
    } catch (_) {}
    selectedPlayerId = selectedDino;
    if (typeof window.SerenoDinos?.preload === 'function') {
      try { window.SerenoDinos.preload(selectedDino); } catch (_) {}
    }
    return selectedDino;
  }

  function lookupRosterEntry(id) {
    if (!id || typeof id !== 'string') return null;
    const roster = window.SerenoRoster;
    if (roster) {
      if (typeof roster.getById === 'function') {
        const found = roster.getById(id);
        if (found) return found;
      }
      if (typeof roster.get === 'function') {
        const found = roster.get(id);
        if (found) return found;
      }
      const pools = [
        ...(Array.isArray(roster.dinos) ? roster.dinos : []),
        ...(Array.isArray(roster.family) ? roster.family : []),
        ...(Array.isArray(roster.robo) ? roster.robo : (roster.robo ? [roster.robo] : []))
      ];
      const match = pools.find(item => item && item.id === id);
      if (match) return match;
    }
    if (id === ROBO_ID) {
      return { id: ROBO_ID, category: 'robo', name: 'Robô aspirador', portrait: 'assets/gatos/aspirador.webp' };
    }
    const dinoMatch = getDinoList().find(item => item.id === id);
    if (dinoMatch) return { ...dinoMatch, category: 'dinos' };
    return null;
  }

  function resolvePlayerEntry(raw) {
    let candidateId = null;
    if (typeof raw === 'string') {
      const trimmed = raw.trim();
      if (trimmed.startsWith('{')) {
        try {
          const parsed = JSON.parse(trimmed);
          if (parsed && typeof parsed.id === 'string') candidateId = parsed.id;
        } catch (_) {}
      } else {
        candidateId = trimmed;
      }
    } else if (raw && typeof raw === 'object' && typeof raw.id === 'string') {
      candidateId = raw.id;
    }
    const found = lookupRosterEntry(candidateId);
    if (found) return found;
    const fallbackId = resolveDinoId(candidateId);
    return lookupRosterEntry(fallbackId) || { id: DEFAULT_DINO, category: 'dinos', name: 'Dinossaurinho' };
  }

  let selectedPlayerId = null;
  function initSelectedPlayer() {
    if (selectedPlayerId) return selectedPlayerId;
    if (window.SerenoRoster && typeof window.SerenoRoster.loadChoice === 'function') {
      selectedPlayerId = window.SerenoRoster.loadChoice();
      return selectedPlayerId;
    }
    let saved = null;
    try { saved = localStorage.getItem(PLAYER_STORAGE_KEY); } catch (_) {}
    if (saved) {
      const resolved = resolvePlayerEntry(saved);
      selectedPlayerId = resolved.id;
      return selectedPlayerId;
    }
    // Migrate legacy dinoEspecie save transparently on first open.
    let legacy = null;
    try { legacy = localStorage.getItem(STORAGE_KEY); } catch (_) {}
    const migrated = resolveDinoId(legacy || selectedDino);
    selectedPlayerId = migrated;
    if (legacy) {
      try { localStorage.setItem(PLAYER_STORAGE_KEY, migrated); } catch (_) {}
    }
    return selectedPlayerId;
  }

  function getSelectedPlayer() {
    initSelectedPlayer();
    const entry = resolvePlayerEntry(selectedPlayerId);
    selectedPlayerId = entry.id;
    if (entry.category === 'dinos') selectedDino = entry.id;
    return entry;
  }

  function setSelectedPlayer(idOrEntry) {
    const entry = resolvePlayerEntry(idOrEntry);
    selectedPlayerId = entry.id;
    if (window.SerenoRoster && typeof window.SerenoRoster.saveChoice === 'function') {
      window.SerenoRoster.saveChoice(entry.id);
    } else {
      try {
        localStorage.setItem(PLAYER_STORAGE_KEY, entry.id);
        if (entry.category === 'dinos') {
          localStorage.setItem(STORAGE_KEY, entry.id);
        }
      } catch (_) {}
    }
    if (entry.category === 'dinos') {
      selectedDino = entry.id;
      try { window.SerenoDinos?.preload?.(entry.id); } catch (_) {}
    } else if (entry.category === 'family') {
      const preloadPaths = [entry.portrait, entry.body].filter(Boolean);
      if (preloadPaths.length) {
        try { window.SerenoAssets?.preload?.(preloadPaths); } catch (_) {}
      }
    } else if (entry.category === 'robo') {
      try { window.SerenoRobo?.preload?.(); } catch (_) {}
      try { window.SerenoAssets?.preload?.(['assets/gatos/aspirador.webp']); } catch (_) {}
    }
    return entry;
  }

  function playablePortrait(ctx, x, y, scale = 1, time = 0, playerOrId) {
    const entry = playerOrId ? resolvePlayerEntry(playerOrId) : getSelectedPlayer();
    if (entry.category === 'robo') {
      if (window.SerenoRobo && typeof window.SerenoRobo.drawPortrait === 'function') {
        const handled = window.SerenoRobo.drawPortrait(ctx, x, y, scale, time);
        if (handled !== false) return;
      }
      ctx.save(); ctx.translate(x, y); ctx.scale(scale * 1.4, scale * 1.4); vacuum(ctx, time); ctx.restore();
      return;
    }
    if (entry.category === 'family') {
      if (window.SerenoFamilyRunners && typeof window.SerenoFamilyRunners.drawPortrait === 'function') {
        const handled = window.SerenoFamilyRunners.drawPortrait(ctx, x, y, scale, entry.id, time);
        if (handled !== false) return;
      }
      if (entry.body) {
        const img = window.SerenoAssets?.get?.(entry.body);
        if (img && img.naturalWidth > 0) {
          const targetH = 122 * scale * (entry.heightScale || 1);
          const targetW = targetH * (img.naturalWidth / img.naturalHeight);
          ctx.drawImage(img, x - targetW * 0.5, y - targetH, targetW, targetH);
          return;
        }
      }
      family(ctx, x, y, scale, entry.id === 'mamae' ? 'Rúbia' : entry.id === 'papai' ? 'Roney' : 'Sereno', time);
      return;
    }
    dino(ctx, x, y, scale, time, 0, entry.id);
  }

  function playableRunner(ctx, x, y, scale = 1, time = 0, jump = 0, playerOrId, extra) {
    const entry = playerOrId ? resolvePlayerEntry(playerOrId) : getSelectedPlayer();
    const laneVel = Number(extra?.laneVel) || 0;
    if (entry.category === 'robo') {
      if (window.SerenoRobo && typeof window.SerenoRobo.drawRunner === 'function') {
        const handled = window.SerenoRobo.drawRunner(ctx, x, y, scale, time, jump, extra || {});
        if (handled !== false) return;
      }
      ctx.save(); ctx.translate(x, y); ctx.scale(scale * 1.35, scale * 1.35); vacuum(ctx, time); ctx.restore();
      return;
    }
    if (entry.category === 'family') {
      if (window.SerenoFamilyRunners && typeof window.SerenoFamilyRunners.drawRunner === 'function') {
        const handled = window.SerenoFamilyRunners.drawRunner(ctx, x, y, scale, entry.id, time, jump, laneVel, extra);
        if (handled !== false) return;
      }
      playablePortrait(ctx, x, y, scale, time, entry);
      return;
    }
    runner(ctx, x, y, scale, time, jump, entry.id, extra);
  }

  function shape(ctx, path, fill, stroke, weight = 2) {
    let contour = outlines.get(path);
    if (!contour) {
      contour = new Path2D(path);
      outlines.set(path, contour);
    }
    if (fill) { ctx.fillStyle = fill; ctx.fill(contour); }
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = weight;
      ctx.stroke(contour);
    }
  }

  function oval(ctx, x, y, rx, ry, fill, stroke, width = 2) {
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.lineWidth = width; ctx.strokeStyle = stroke; ctx.stroke(); }
  }

  function grad(ctx, top, bottom, a, b) {
    const g = ctx.createLinearGradient(0, top, 0, bottom);
    g.addColorStop(0, a);
    g.addColorStop(1, b);
    return g;
  }

  function place(ctx, x, y, scale) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
  }

  function foot(ctx, x, lift, angle, far) {
    ctx.save();
    ctx.translate(x, -16 - lift);
    ctx.rotate(angle);
    shape(ctx, 'M-10 -6 Q-4 -14 8 -8 Q13 -5 11 3 L13 10 Q14 16 6 16 L-6 16 Q-13 15 -12 7 Z',
      far ? '#359987' : '#62c9ac', ink, 2.4);
    shape(ctx, 'M-8 9 Q1 12 10 8 L11 12 Q4 16 -7 13 Z', '#2d8e7d');
    ctx.restore();
  }

  function fallbackDino(ctx, x, y, scale = 1, time = 0, jump = 0) {
    place(ctx, x, y, scale);
    const pace = time * 5.2;
    const air = Math.max(0, Math.min(1, jump || 0));
    const walking = 1 - air;
    const stride = Math.sin(pace) * walking;
    const bob = (Math.cos(2 * pace) + 1) * walking * .5;
    ctx.translate(0, -bob);
    foot(ctx, -16, Math.max(0, stride * 7) + air * 4, -.12 - .12 * stride, true);
    foot(ctx, 14, Math.max(0, -stride * 7) + air * 2, .12 - .12 * stride, false);

    // The far arm, lean neck and offset muzzle keep the running pose readable from behind.
    shape(ctx, 'M-17 -56 Q-32 -57 -34 -48 Q-34 -41 -28 -42 L-17 -48 Z', '#48ae97', ink, 2.5);
    shape(ctx, 'M7 -69 Q-4 -64 -17 -61 Q-27 -57 -31 -44 Q-38 -28 -25 -18 Q-11 -5 9 -12 Q29 -17 31 -39 Q33 -53 24 -61 L27 -74 Z',
      grad(ctx, -69, -10, '#76ddbf', '#48ac95'), ink, 3);
    shape(ctx, 'M20 -55 Q30 -56 34 -47 Q35 -44 31 -42 Q29 -40 25 -43 L18 -48 Z', '#68ccb0', ink, 2);
    shape(ctx, 'M-24 -35 Q-23 -24 -15 -20 Q-8 -17 -3 -17', null, '#88d8b5', 3);
    oval(ctx, -14, -43, 3.5, 2.5, '#47ab95');
    oval(ctx, -21, -37, 2, 1.6, '#47ab95');
    oval(ctx, 19, -32, 2.8, 2, '#39977f');

    ctx.save();
    ctx.translate(-10, -24);
    ctx.rotate(Math.sin(pace * .53) * .11);
    shape(ctx, 'M10 -7 Q-2 -4 -9 6 Q-22 18 -38 11 Q-42 10 -42 8 Q-37 25 -19 24 Q-2 23 12 12 Q19 6 17 1 Z',
      grad(ctx, -10, 26, '#6dd7b5', '#369b87'), ink, 2.5);
    shape(ctx, 'M-35 16 Q-24 22 -14 17', null, '#9ae5c4', 2);
    shape(ctx, 'M-25 13 Q-25 5 -21 4 Q-18 6 -17 11 Z', '#c29adc', purpleInk, 1.3);
    ctx.restore();

    shape(ctx, 'M-7 -59 Q-15 -68 -18 -63 Q-22 -55 -15 -49 Z', '#bd8ace', purpleInk, 1.8);
    shape(ctx, 'M-14 -48 Q-25 -55 -25 -48 Q-26 -41 -20 -37 Z', '#c398d9', purpleInk, 1.8);
    shape(ctx, 'M-18 -36 Q-29 -41 -29 -36 Q-29 -29 -23 -26 Z', '#ddb5df', purpleInk, 1.6);

    ctx.save();
    ctx.translate(Math.sin(pace * .5) * 1.1, 0);
    shape(ctx, 'M-20 -90 Q-29 -96 -26 -101 Q-20 -108 -10 -105 Q-11 -116 -5 -117 Q0 -117 5 -111 Q8 -118 13 -116 Q19 -113 18 -103 L17 -93 Z',
      '#cc9dda', purpleInk, 2.4);
    shape(ctx, 'M-18 -103 Q-9 -110 4 -108 Q18 -108 25 -98 Q28 -94 29 -88 Q36 -88 40 -83 Q44 -76 39 -70 Q34 -65 23 -65 Q18 -58 9 -58 Q0 -57 -10 -61 Q-20 -64 -24 -74 Q-32 -84 -27 -95 Q-25 -100 -18 -103 Z',
      grad(ctx, -108, -59, '#80dfbf', '#51b49e'), ink, 3);
    shape(ctx, 'M-22 -97 Q-15 -103 -7 -103', null, '#b1edce', 3.5);
    shape(ctx, 'M19 -71 Q31 -69 38 -75 Q38 -68 29 -66 Q24 -66 19 -68 Z', '#a9e4bd');
    shape(ctx, 'M25 -70 Q33 -69 38 -73', null, ink, 1.7);
    oval(ctx, 18.5, -86, 5.1, 6.2, '#fff5d7', ink, 1.5);
    oval(ctx, 20, -86, 2.3, 3.8, '#263c38');
    oval(ctx, 20.8, -87.6, 1, 1.3, '#fffdf4');
    oval(ctx, 36.2, -80.1, 1.6, 1.3, ink);
    oval(ctx, 14, -75.6, 3.9, 2.2, '#f7ac91');
    oval(ctx, -14, -85, 2.5, 2, '#4ba993');
    oval(ctx, -19, -80, 1.7, 1.6, '#4ba993');
    ctx.restore();
    ctx.restore();
  }

  // From the trail camera, the soles and spine face the player and the nose
  // only just rounds the far cheek. A separate pose preserves the mascot portrait.
  function fallbackRunner(ctx, x, y, scale = 1, time = 0, jump = 0) {
    place(ctx, x, y, scale);
    const air = Math.min(1, Math.max(0, jump || 0));
    const step = Math.sin(time * 6.1) * (1 - air);
    const bob = (1 + Math.cos(time * 12.2)) * .46 * (1 - air);
    ctx.translate(step * .40, -bob);

    for (const side of [-1, 1]) {
      const lift = Math.max(0, step * side) * 9 + air * 4;
      ctx.save();
      ctx.translate(side * 15, -16 - lift);
      ctx.rotate(side * (.115 + lift * .018));
      shape(ctx, 'M-10 -10 Q-7 -16 4 -15 Q13 -14 14 -3 Q15 7 11 14 Q8 19 -1 18 Q-12 17 -13 11 Q-14 5 -10 -10 Z',
        grad(ctx, -18, 18, '#49b49b', '#459a89'), ink, 2.6);
      oval(ctx, 0, 10, 10, 6.5, '#94ceac', '#447969', 1.55);
      oval(ctx, -4, 10, 2.4, 1.8, '#6daf95'); oval(ctx, 3, 11, 2.1, 1.7, '#6daf95');
      ctx.restore();
    }

    for (const side of [-1, 1]) {
      ctx.save(); ctx.scale(side, 1); ctx.translate(0, step * side * 2.2);
      shape(ctx, 'M19 -57 Q31 -56 34 -45 Q37 -39 31 -37 Q27 -35 24 -40 L16 -47 Z',
        '#55baa1', ink, 2.2);
      shape(ctx, 'M29 -43 Q30 -40 32 -40', null, '#a4dbc2', 1.7);
      ctx.restore();
    }

    shape(ctx, 'M-13 -70 Q-15 -60 -23 -54 Q-34 -44 -32 -30 Q-31 -17 -21 -13 Q-10 -8 1 -11 Q16 -8 26 -17 Q36 -26 31 -40 Q29 -50 23 -55 Q14 -61 16 -72 Z',
      grad(ctx, -69, -8, '#81daba', '#46b49a'), ink, 3);
    shape(ctx, 'M-25 -43 Q-33 -29 -22 -20 Q-17 -17 -14 -18 M26 -41 Q32 -28 22 -20', null, '#98dcbb', 2.6);
    oval(ctx, -16, -47, 3.1, 2.1, '#47ac96'); oval(ctx, -22, -41, 1.9, 1.5, '#47ac96');
    oval(ctx, 17, -47, 2.6, 2, '#4eab97'); oval(ctx, 23, -42, 1.7, 1.3, '#4eab97');

    ctx.save(); ctx.translate(0, -24); ctx.rotate(Math.sin(time * 3.05) * .115 - .04);
    shape(ctx, 'M-6 -6 Q-12 1 -18 9 Q-27 20 -38 17 Q-42 16 -43 12 Q-44 19 -37 24 Q-24 33 -8 22 Q1 16 7 7 Q10 -2 7 -6',
      grad(ctx, -8, 28, '#64c9a8', '#3c9f87'), ink, 2.5);
    shape(ctx, 'M-36 21 Q-26 26 -17 18', null, '#a6dcb9', 2);
    shape(ctx, 'M-22 15 Q-22 8 -19 6 Q-16 7 -15 11 Z', '#c79bd7', purpleInk, 1.4);
    ctx.restore();

    [[-4, -25, .74], [-1, -35, .91], [1, -46, 1.03], [1, -57, 1.05]].forEach(([px, py, ps]) => {
      ctx.save(); ctx.translate(px, py); ctx.scale(ps, ps);
      shape(ctx, 'M-5 3 Q-6 -2 -1 -10 Q2 -13 4 -9 L7 -1 Q7 3 2 4 Z', '#c293d2', purpleInk, 1.6);
      shape(ctx, 'M-1 0 L1 -7', null, '#e5bde4', 1.4); ctx.restore();
    });

    ctx.save(); ctx.translate(step * .9, 0); ctx.rotate(.045 + step * .023);
    shape(ctx, 'M18 -98 Q27 -102 32 -95 Q37 -91 36 -85 Q37 -80 31 -78 L18 -79 Z',
      '#78d5b6', ink, 2.5);
    oval(ctx, 32, -92, 1.4, 1, '#487f70');
    shape(ctx, 'M-10 -104 Q-15 -112 -11 -115 Q-7 -118 -3 -112 Q-2 -121 3 -121 Q8 -122 11 -110 Q16 -114 17 -109 L18 -101 Z',
      '#c89ad7', purpleInk, 2);
    shape(ctx, 'M-30 -87 Q-31 -99 -20 -105 Q-12 -111 2 -110 Q17 -111 25 -102 Q31 -96 30 -85 Q31 -79 26 -73 Q20 -66 10 -64 Q-4 -60 -17 -66 Q-28 -69 -32 -77 Q-34 -82 -30 -87 Z',
      grad(ctx, -109, -63, '#90e5c1', '#5fbfa5'), ink, 3);
    shape(ctx, 'M-23 -96 Q-18 -103 -10 -104', null, '#b5efcf', 3.1);
    shape(ctx, 'M-22 -73 Q-12 -65 2 -66 Q14 -67 19 -71', null, '#71c6a7', 2.8);
    shape(ctx, 'M25 -94 Q27 -90 25 -86', null, '#447f71', 1.65);
    oval(ctx, 26, -82, 2.4, 1.8, '#efa995');
    oval(ctx, -14, -88, 2.2, 1.65, '#76c8aa'); oval(ctx, -20, -85, 1.35, 1.2, '#76c8aa');
    ctx.restore();
    ctx.restore();
  }

  function dino(ctx, x, y, scale = 1, time = 0, jump = 0, speciesId) {
    const id = resolveDinoId(speciesId || getSelectedDino());
    if (window.SerenoDinos && typeof window.SerenoDinos.drawPortrait === 'function') {
      const handled = window.SerenoDinos.drawPortrait(ctx, x, y, scale, id, time);
      if (handled !== false) return;
    }
    fallbackDino(ctx, x, y, scale, time, jump);
  }

  function runner(ctx, x, y, scale = 1, time = 0, jump = 0, speciesId, opts) {
    const id = resolveDinoId(speciesId || getSelectedDino());
    if (window.SerenoDinos && typeof window.SerenoDinos.drawRunner === 'function') {
      const handled = window.SerenoDinos.drawRunner(ctx, x, y, scale, id, time, jump, opts);
      if (handled !== false) return;
    }
    fallbackRunner(ctx, x, y, scale, time, jump);
  }

  const people = {
    Roney: {skin:'#c88961', hair:'#413c3b', shirt:'#ed9854', pant:'#3d6174', style:'curly'},
    'Rúbia': {skin:'#d49a77', hair:'#5c443c', shirt:'#b8a4d8', pant:'#456a72', style:'long'},
    Sereno: {skin:'#d8a17f', hair:'#5a453a', shirt:'#ffc96c', pant:'#468e8a', style:'little'},
    grandfather: {skin:'#bf906e',hair:'#c1bbb1',shirt:'#97c8b2',pant:'#516571',style:'short'},
    grandmother: {skin:'#ce9d7d',hair:'#dad1be',shirt:'#edabac',pant:'#636a82',style:'bun'}
  };

  function person(ctx, x, y, size, who, time) {
    const p = people[who];
    place(ctx, x, y, size);
    ctx.rotate(Math.sin(time * 2) * .025);
    const dark = '#4c4e4b';
    if (p.style === 'long') {
      shape(ctx, 'M-16 -80 Q-25 -76 -23 -60 Q-20 -49 -25 -37 Q-17 -33 -10 -41 L12 -40 Q24 -37 23 -47 Q17 -56 19 -70 Q20 -89 0 -91 Z', p.hair, dark);
    }
    shape(ctx, 'M-14 -36 Q-17 -22 -14 -7 L-5 -6 L0 -24 L5 -7 L14 -7 Q18 -22 12 -37 Z', p.pant, dark);
    shape(ctx, 'M-15 -9 Q-23 -7 -22 -3 Q-21 1 -6 -1 L-5 -8 Z M5 -8 L6 -1 Q22 1 22 -3 Q21 -7 14 -9 Z', '#f5ddba', dark);
    shape(ctx, 'M-6 -65 Q-18 -62 -21 -54 L-29 -43 Q-33 -36 -27 -34 Q-23 -33 -18 -39 L-12 -45 L-16 -31 Q-2 -25 16 -32 L12 -51 L18 -49 L22 -56 Q15 -64 6 -65 Z', p.shirt, dark);
    oval(ctx,-26,-38,4.3,4.8,p.skin,dark,1.5);
    ctx.save();
    ctx.translate(18,-55);
    ctx.rotate(Math.sin(time * 4) * .24);
    shape(ctx,'M-3 3 Q2 7 7 1 L13 -10 Q17 -14 15 -17 Q14 -19 12 -16 Q11 -23 8 -21 Q5 -21 4 -15 L0 -7 Z',p.skin,dark,1.8);
    ctx.restore();
    oval(ctx, -1, -67, 5.5, 5.5, p.skin, dark, 1);
    oval(ctx, 1, -77, 16.5, 16, p.skin,dark);
    oval(ctx, -14.3,-74.5,3.1,4,p.skin);
    if (p.style === 'curly' || p.style === 'little') {
      shape(ctx,'M-16 -75 Q-21 -77 -18 -83 Q-21 -89 -15 -92 Q-14 -98 -6 -96 Q-1 -102 4 -96 Q11 -98 14 -93 Q21 -92 18 -84 Q15 -80 12 -83 Q11 -90 6 -86 Q2 -82 0 -86 Q-7 -83 -11 -85 L-13 -76 Z',p.hair,dark,1.6);
    } else {
      if (p.style === 'bun') oval(ctx,-12,-92,8,7,p.hair,dark,1.8);
      shape(ctx,'M-16 -73 Q-23 -82 -15 -91 Q-8 -101 6 -96 Q20 -94 19 -83 Q15 -78 14 -84 Q5 -85 -1 -91 Q-6 -83 -13 -82 Z',p.hair,dark,1.8);
    }
    oval(ctx,-5.5,-76.2,1.65,2.1,'#3e3936');
    oval(ctx,7.4,-76.2,1.65,2.1,'#3e3936');
    oval(ctx,-10,-71,2.8,1.7,'#e79c82');
    oval(ctx,11,-71,2.6,1.6,'#e79c82');
    shape(ctx,'M-3 -69 Q1 -65 6 -69',null,'#785447',1.5);
    if (p.style==='little') {
      shape(ctx,'M-9 -58 L-5 -49 L7 -49 L10 -58 M-8 -49 L-10 -34 Q0 -30 10 -34 L8 -49 Z',p.pant,dark,1.5);
      oval(ctx,0,-42,2.4,2.4,'#f8d487');
    } else {
      shape(ctx,'M-6 -62 Q0 -53 6 -62',null,'#fff1cf',2.5);
    }
    if (who === 'grandfather') {
      shape(ctx,'M-19 -88 Q-17 -102 -3 -103 Q10 -105 17 -92 L19 -88 Q7 -92 -18 -85 Z','#fff8e8',dark,1.7);
      shape(ctx,'M-18 -87 Q-2 -92 14 -90 Q22 -89 24 -87 Q24 -85 16 -85 Q4 -87 -17 -84 Z','#e6e7d7',dark,1.25);
      shape(ctx,'M-2 -97 L0 -99 L1 -95 L4 -97',null,'#cb5a4e',1.7);
      shape(ctx,'M-14 -72 Q-11 -71 -9 -67 Q-6 -65 -3 -66 Q-1 -69 3 -67 Q6 -64 10 -68 L14 -73 Q15 -64 9 -61 Q2 -56 -7 -61 Q-14 -64 -14 -72 Z','#e9e4d8','#8d8174',.8);
      shape(ctx,'M-6 -69 Q-2 -74 1 -71 Q5 -74 9 -69 Q4 -68 1 -70 Q-1 -68 -6 -69 Z','#efeadf','#a99e8e',.75);
      shape(ctx,'M-14 -79 L-13 -73 Q-12 -71 -5 -72 Q-2 -72 -2 -75 L-2 -79 Z M3 -79 L3 -75 Q3 -72 6 -72 Q13 -71 14 -75 L14 -79 Z M-2 -77 Q0 -79 3 -77 M-15 -79 L-17 -81',null,'#343a3b',2.1);
      shape(ctx,'M-15 -43 Q0 -40 14 -43 L17 -21 Q5 -17 -15 -20 Z','#b28151','#785b41',1.5);
      shape(ctx,'M-16 -44 Q1 -41 15 -44 L15 -40 Q0 -37 -16 -40 Z','#e7c091','#785b41',1.2);
      shape(ctx,'M-6 -34 L7 -34 L6 -28 Q1 -25 -5 -29 Z','#cb9c6c','#8c694a',1.1);
      shape(ctx,'M13 -42 Q21 -43 21 -39 L17 -38 L21 -33',null,'#996b49',1.5);
    }
    ctx.restore();
  }

  const catCoats = {
    Tom: {body:'#373a3d',head:'#343638',chest:'#fff4df',eye:'#c6d976',line:'#343739',ear:'#cb928e'},
    Montana: {body:'#baaa8b',head:'#c9b796',chest:'#f3dec2',eye:'#95bd83',line:'#685f52',ear:'#d99f92'},
    Nebraska: {body:'#393737',head:'#353433',chest:'#b57949',eye:'#a7c97e',line:'#392f31',ear:'#a97169'}
  };

  function petEyes(ctx,colour,t) {
    const blink = Math.cos(t*.82)>.998 && Math.sin(t*.82)>0;
    for(const side of [-1,1]){
      ctx.save();ctx.scale(side,1);
      if(blink)shape(ctx,'M3 -40 Q8 -37 14 -41',null,'#323b35',1.9);
      else {
        shape(ctx,'M3 -40 Q9 -46 15 -41 Q12 -33 5 -36 Q3 -37 3 -40 Z',colour,'#48473e',1.2);
        oval(ctx,8.9,-39.4,1.65,3.05,'#283931');
        oval(ctx,9.9,-41,1.0,1.0,'#fff7d7');
      }
      ctx.restore();
    }
  }

  function petHead(ctx,who,time) {
    const c=catCoats[who];
    const dark=c.line;
    shape(ctx,'M-17 -41 L-19 -60 Q-18 -62 -15 -60 L-6 -53 Q0 -55 7 -53 L17 -61 Q20 -62 20 -57 L19 -41 Q22 -38 19 -33 L22 -32 Q18 -25 10 -22 Q1 -18 -8 -21 Q-16 -23 -21 -30 L-18 -31 Q-23 -35 -17 -41 Z',c.head,dark,2.15);
    shape(ctx,'M-16 -56 L-15 -46 L-9 -51 Z M16 -56 L10 -51 L16 -47 Z',c.ear);
    if(who==='Montana') {
      shape(ctx,'M-12 -50 L-7 -46 L-4 -44 L-5 -51 L-1 -46 L2 -52 L5 -45 L10 -51 L8 -43 L2 -44 L0 -47 L-2 -43 L-7 -44 Z','#796d5d');
      shape(ctx,'M-3 -52 Q0 -55 4 -52 L1 -48 Z','#dba373');
      shape(ctx,'M-18 -40 L-11 -36 L-18 -37 Z M-18 -35 L-9 -32 L-17 -32 Z M18 -40 L11 -36 L18 -37 Z M17 -35 L10 -32 L17 -32 Z','#786c5f');
      shape(ctx,'M-17 -33 Q-13 -30 -7 -34 Q-4 -37 0 -34 Q6 -37 9 -33 Q13 -29 18 -32 Q14 -24 8 -23 Q0 -19 -8 -23 Q-14 -26 -17 -33 Z','#edddc2');
    } else if(who==='Nebraska') {
      shape(ctx,'M-15 -49 L-10 -51 L-9 -47 L-4 -45 L-6 -41 L-9 -43 L-13 -43 L-13 -46 Z','#ae7648');
      shape(ctx,'M1 -51 L5 -52 L4 -47 L7 -46 L4 -43 L5 -39 L2 -35 L-1 -33 L-3 -36 L0 -40 L-1 -44 L2 -47 Z','#dd9d59');
      shape(ctx,'M11 -37 L16 -39 L18 -35 L15 -32 L18 -31 L13 -27 L11 -28 L9 -26 L7 -29 L11 -32 Z','#cc9156');
      shape(ctx,'M-13 -32 L-9 -32 L-7 -28 L-3 -27 L-4 -24 L-8 -24 L-11 -27 Z','#a36f46');
      shape(ctx,'M-4 -30 Q-2 -32 0 -30 Q4 -33 6 -30 Q7 -26 2 -25 Q-3 -25 -4 -30 Z','#b18c67');
    } else {
      shape(ctx,'M-18 -35 Q-14 -34 -11 -34 Q-7 -36 -4 -34 Q-3 -32 0 -32 Q4 -34 8 -33 Q13 -31 18 -34 Q16 -26 10 -24 Q2 -19 -8 -22 Q-15 -25 -18 -35 Z','#fff5e5');
      shape(ctx,'M-10 -31 Q-6 -33 -2 -31 L0 -29 Q-5 -28 -10 -29 Z','#39393a');
    }
    petEyes(ctx,c.eye,time);
    shape(ctx,'M-3 -33 Q0 -34 3 -33 Q3 -31 0 -29 Q-3 -31 -3 -33 Z',who==='Tom'?'#262a2c':'#a57370',dark,.8);
    shape(ctx,'M0 -29 L0 -27 M0 -27 Q-2 -25 -4 -26 M0 -27 Q2 -25 4 -26',null,'#695952',.95);
    shape(ctx,'M-13 -30 L-23 -32 M-13 -28 L-23 -27 M13 -30 L23 -32 M13 -28 L23 -27',null, who==='Nebraska'?'#c9ad90':'#8c8176',.9);
  }

  function seatedPet(ctx,x,y,size,who,time) {
    const c=catCoats[who];
    place(ctx,x,y,size);
    shape(ctx,'M-12 -3 Q-28 -1 -30 -13 Q-30 -19 -25 -19 Q-21 -18 -22 -14 Q-23 -8 -16 -10 Z',c.body,c.line,2);
    shape(ctx,'M-10 -30 Q-17 -23 -17 -13 Q-21 -6 -17 -3 Q-12 1 -4 -1 Q5 0 15 -2 Q21 -4 17 -12 L13 -27 Z',c.body,c.line,2.2);
    if(who==='Nebraska') {
      shape(ctx,'M-8 -26 L-1 -27 L1 -25 L6 -27 L8 -22 L5 -20 L6 -16 L1 -14 L-3 -17 L-5 -15 L-8 -20 L-12 -21 Z',c.chest);
      shape(ctx,'M10 -16 L14 -18 L16 -15 L14 -12 L16 -10 L12 -8 L9 -11 Z','#ba8252');
    } else {
      shape(ctx,'M-8 -28 Q-6 -22 0 -22 Q5 -26 11 -26 L7 -18 L4 -12 L1 -13 L-1 -9 L-5 -16 L-7 -15 Z',c.chest);
    }
    if(who==='Montana') {
      shape(ctx,'M-16 -21 L-7 -20 L-15 -17 Z M-17 -15 L-8 -14 L-16 -11 Z M11 -20 L16 -22 L16 -19 L11 -17 Z','#807560');
    }
    shape(ctx,'M-9 -10 Q-11 -7 -10 -2 M5 -10 Q3 -5 4 -2',null,c.line,1.4);
    oval(ctx,-7,-2.3,5.1,2.8,who==='Tom'?c.chest:c.body,c.line,1.2);
    oval(ctx,7,-2.2,5.2,2.7,who==='Tom'?c.chest:c.body,c.line,1.2);
    ctx.save();ctx.rotate(Math.sin(time*1.7)*.032);petHead(ctx,who,time);ctx.restore();
    ctx.restore();
  }

  function tomWalking(ctx,x,y,size,time) {
    const c=catCoats.Tom;
    place(ctx,x,y,size);
    ctx.save();ctx.translate(-20,-22);ctx.rotate(Math.sin(time*2.4)*.12);
    shape(ctx,'M4 3 Q-11 3 -10 -10 Q-10 -24 -19 -26 Q-27 -27 -25 -32 Q-21 -37 -14 -32 Q-3 -27 -3 -13 Q-3 -7 3 -6',c.body,c.line,2);
    ctx.restore();
    const swing=Math.sin(time*5)*2.7;
    for(const [ax,ay] of [[-11,2],[9,1],[-17,0],[17,0]]) {
      ctx.save();ctx.translate(ax,-1-ay);ctx.rotate((ax%2===0?1:-1)*swing*.035);
      shape(ctx,'M-4 -21 L4 -19 L3 -3 Q1 2 -4 -1 L-5 -5 Z',c.body,c.line,1.7);
      oval(ctx,-1,-2,5,3.3,c.chest,c.line,1.1);ctx.restore();
    }
    oval(ctx,-3,-21,24,12.7,c.body,c.line,2.1);
    shape(ctx,'M7 -30 Q13 -27 19 -30 L20 -15 L14 -8 L12 -14 L9 -13 L7 -20 Z',c.chest);
    ctx.save();ctx.translate(14,-3+Math.cos(time*5)*.6);ctx.scale(.89,.89);petHead(ctx,'Tom',time);ctx.restore();ctx.restore();
  }

  function vacuum(ctx,time) {
    ctx.save();ctx.translate(8,-1 + Math.sin(time*2.5)*.45);
    oval(ctx,0,-2,39,6,'rgba(41,53,47,.18)');
    shape(ctx,'M-40 -17 Q-39 -27 0 -27 Q37 -27 41 -17 L41 -12 Q37 -2 0 -1 Q-35 -1 -40 -10 Z','#343a40','#2b3136',2.3);
    oval(ctx,0,-17,40,11,'#51595d','#30373b',2);
    shape(ctx,'M-35 -17 Q-25 -24 -4 -25 M-30 -8 Q-11 -2 14 -6',null,'#7e8988',1.45);
    shape(ctx,'M22 -8 L33 -11',null,'#32373c',2.5);
    oval(ctx,25,-8,1.6,1,'#9bd2c0');
    ctx.restore();
  }

  function groupOfCats(ctx,time) {
    vacuum(ctx,time);
    ctx.save();ctx.translate(0,Math.sin(time*2.5)*.45);
    seatedPet(ctx,-4,-19,.67,'Montana',time);
    seatedPet(ctx,23,-19,.69,'Nebraska',time+.5);
    shape(ctx,'M2 -14 L2 -18 Q11 -24 21 -18 L21 -14 Q13 -10 2 -14 Z','#464e53','#292f34',1);
    oval(ctx,11.5,-18,9.5,3.2,'#78817d','#454d50',1);
    oval(ctx,11.5,-18,5.2,1.6,'#4a5152');ctx.restore();
    tomWalking(ctx,-40,0,.69,time);
  }

  function bbq(ctx,x,y,scale=1,time=0) {
    place(ctx,x,y,scale);
    const mortar='#ddbaa0';
    shape(ctx,'M-15 -25 L15 -25 L15 -1 L-15 -1 Z','#b76f52','#83543e',1.5);
    shape(ctx,'M-15 -25 L-20 -28 L-20 -4 L-15 -1 Z','#a2634d','#83543e',1);
    shape(ctx,'M-15 -18 L15 -18 M-15 -11 L15 -11 M-15 -5 L15 -5 M-6 -25 L-6 -18 M6 -25 L6 -18 M0 -18 L0 -11 M-8 -11 L-8 -5 M8 -11 L8 -5 M0 -5 L0 -1',null,mortar,1);
    shape(ctx,'M-20 -28 L9 -30 L16 -25 L-15 -23 Z','#484845','#795540',1.25);
    shape(ctx,'M-14 -27 L9 -28 M-12 -25 L12 -26',null,'#b6aaa0',.9);
    shape(ctx,'M-10 -27 Q-13 -31 -9 -32 L-5 -31 Q-3 -28 -6 -27 Z M1 -27 Q-2 -30 1 -31 L6 -30 L7 -28 Z','#ba6645','#87553f',.9);
    ctx.save();ctx.translate(0,Math.sin(time*2)*.7);
    shape(ctx,'M-8 -35 Q-12 -38 -8 -41 Q-5 -44 -8 -46 M3 -34 Q0 -37 3 -40',null,'rgba(111,117,104,.5)',1.25);ctx.restore();ctx.restore();
  }

  function family(ctx, x, y, scale = 1, who = 'Roney', time = 0, opts) {
    if (CAT_NAMES.has(who) && window.SerenoCatsProps && typeof window.SerenoCatsProps.drawCat === 'function') {
      const handled = window.SerenoCatsProps.drawCat(ctx, x, y, scale, who, time, opts);
      if (handled !== false) return;
    }
    place(ctx, x, y, scale);
    if (who === 'Avós') {
      person(ctx, -20, 0, .85, 'grandfather', time);
      person(ctx, 20, 0, .83, 'grandmother', time + .5);
      bbq(ctx, -44, 1, .79, time);
    } else if (who === 'Gatinhos' || who === 'Brásca') {
      groupOfCats(ctx, time);
    } else if (who === 'Carona') {
      tomWalking(ctx, 6, 0, 1.21, time);
      seatedPet(ctx, -10, -32, .80, 'Nebraska', time);
    } else if (who === 'Tom' || who === 'TomColo') {
      tomWalking(ctx, 0, 0, 1.33, time);
    } else if (who === 'Montana' || who === 'Nebraska') {
      seatedPet(ctx, 0, 0, 1.43, who, time);
    } else if (people[who]) {
      person(ctx, 0, 0, who === 'Sereno' ? .79 : 1.02, who, time);
    }
    ctx.restore();
  }

  function palm(ctx,time) {
    shape(ctx,'M-9 0 Q-5 -51 10 -104 Q17 -130 11 -152 L22 -156 Q31 -125 20 -90 Q8 -49 7 0 Z',
      grad(ctx,-155,0,'#d99f65','#986846'),'#735d43',2.5);
    shape(ctx,'M-1 -36 L10 -39 M2 -49 L14 -53 M8 -69 L19 -72 M12 -86 L23 -91 M17 -104 L26 -109 M18 -121 L26 -125',null,'#865f47',2.3);
    ctx.save();
    ctx.translate(15,-147);
    ctx.rotate(Math.sin(time*1.3)*.022);
    const frond='M0 1 Q19 -37 46 -32 Q75 -33 91 -12 Q68 -20 64 -15 L58 -19 L52 -14 L48 -17 L40 -10 L37 -14 L28 -7 L25 -11 L17 -4 L13 -7 Z';
    [[-2.86,.88,'#347e69'],[-2.36,.73,'#53a27e'],[-.54,.75,'#6db68b'],[-.1,.85,'#4b9c77'],[.40,.85,'#4f9a74'],[2.98,1,'#5caa7d'],[.91,.68,'#72b785']].forEach(([r,s,col])=>{
      ctx.save();ctx.rotate(r);ctx.scale(s,s);shape(ctx,frond,col,'#387956',1.8);
      shape(ctx,'M4 -2 Q30 -28 65 -24',null,'#85bf8b',1.9);ctx.restore();
    });
    oval(ctx,1,2,6,7,'#ba7752','#725f46',1.7);
    oval(ctx,9,1,5,6,'#d49962','#725f46',1.7);
    ctx.restore();
  }

  function prop(ctx, x, y, scale = 1, kind = 'rock', time = 0) {
    if (window.SerenoCatsProps && typeof window.SerenoCatsProps.drawProp === 'function') {
      const handled = window.SerenoCatsProps.drawProp(ctx, x, y, scale, kind, time);
      if (handled !== false) return;
    }
    place(ctx, x, y, scale);
    switch(kind) {
      case 'rock':
        shape(ctx,'M-40 -6 L-32 -24 L-17 -35 L6 -39 L26 -30 L39 -12 L36 -4 L14 0 L-19 0 Z','#9a9b91','#66695e',2.7);
        shape(ctx,'M-37 -12 L-29 -26 L-13 -36 L7 -38 L15 -31 L1 -22 L-20 -21 Z','#c2beab');
        shape(ctx,'M1 -22 L15 -31 L27 -29 L37 -13 L21 -17 L13 -10 Z','#aaa89a');
        shape(ctx,'M-30 -26 L-20 -34 L-4 -38 L4 -36 L6 -32 L-1 -30 L-7 -26 L-15 -27 L-18 -24 Z','#85a86e');
        break;
      case 'log':
        shape(ctx,'M-34 -25 Q-31 -34 -25 -35 L31 -27 L30 -3 L-29 -8 Q-38 -10 -34 -25 Z','#ae794c','#74573c',2.5);
        shape(ctx,'M-29 -29 L17 -23 M-24 -18 L-4 -15 M1 -15 L18 -12',null,'#d49d66',2.1);
        oval(ctx,28,-15,10,13,'#e8ba80','#755941',2.5);oval(ctx,28,-15,5.5,7.5,'#d69c63','#a37550',1.6);
        shape(ctx,'M-8 -30 L-12 -39 L-7 -41 L2 -28 Z','#ab784c','#775a40',1.8);
        break;
      case 'leaf':
        ctx.rotate(Math.sin(time*3)*.075);
        shape(ctx,'M0 -1 Q-24 -8 -21 -26 Q-17 -39 4 -40 Q14 -41 20 -49 Q22 -24 15 -14 Q10 -5 0 -1 Z',
          grad(ctx,-48,0,'#e8d768','#91b85d'),'#718744',2.4);
        shape(ctx,'M-5 0 Q-2 -19 14 -37 M1 -17 L-7 -24 M5 -24 L13 -26',null,'#71904c',2);
        break;
      case 'flower':
        shape(ctx,'M0 0 Q-2 -12 2 -24',null,'#55916b',2.6);
        shape(ctx,'M-1 -6 Q-11 -16 -14 -10 Q-13 -3 -1 -4 M0 -12 Q12 -22 13 -16 Q12 -10 0 -10','#75a973');
        for(let i=0;i<5;i++){ctx.save();ctx.translate(2,-25);ctx.rotate(i*Math.PI*2/5);oval(ctx,0,-6.7,4.8,7.5,'#f2a59f');ctx.restore();}
        oval(ctx,2,-25,4.6,4.6,'#f8d476');
        break;
      case 'palm': palm(ctx,time);break;
      case 'fern':
        ctx.rotate(Math.sin(time*1.7)*.025);
        for(const [r,h,colour] of [[-.98,.87,'#4f9274'],[-.60,.86,'#76aa7d'],[-.25,1.04,'#52977a'],[.15,.92,'#83ba86'],[.56,1.06,'#60a27d'],[.9,.77,'#85b687']]){
          ctx.save();ctx.rotate(r);ctx.scale(h,h);
          shape(ctx,'M0 0 Q-8 -7 -12 -13 L-6 -11 L-13 -21 L-6 -17 L-10 -29 L-5 -25 L-6 -36 L-2 -32 L0 -47 L4 -32 L6 -37 L7 -25 L12 -29 L9 -18 L14 -21 L8 -10 L11 -12 Q6 -3 0 0 Z',colour,'#508769',1.1);
          shape(ctx,'M0 -1 L0 -31',null,'#68a27b',1);ctx.restore();
        }
        break;
      case 'crystal':
        shape(ctx,'M-15 -3 L-19 -19 L-10 -27 L-4 -20 L0 -38 L9 -50 L17 -38 L12 -9 L18 -19 L24 -17 L23 -4 L10 0 Z','#a693c5','#706c91',2);
        shape(ctx,'M0 -36 L9 -48 L7 -10 L1 -1 Z','#d9c4e6');shape(ctx,'M-18 -18 L-10 -25 L-7 -6 Z','#c8b2d8');
        break;
      case 'sign':
        shape(ctx,'M-5 0 L-4 -54 L5 -54 L5 0 Z','#b17d51','#795c41',2);
        shape(ctx,'M-31 -61 L20 -61 L36 -49 L20 -38 L-31 -38 Z','#e5bc80','#856950',2);
        shape(ctx,'M-14 -50 L15 -50 M9 -55 L16 -50 L9 -45',null,'#9a6a48',3.3);
        break;
    }
    ctx.restore();
  }

  window.DinoArt = {
    dino,
    runner,
    playablePortrait,
    playableRunner,
    family,
    prop,
    bbq,
    getSelectedDino,
    setSelectedDino,
    getSelectedPlayer,
    setSelectedPlayer,
    resolvePlayerEntry,
    getDinoList,
    resolveDinoId
  };
})();
