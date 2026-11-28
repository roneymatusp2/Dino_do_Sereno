/* Playable gouache dinosaurs for Dino do Sereno.
 * Exposes window.SerenoDinos with 4 distinct species, full window.SerenoRoster
 * compatibility, fixed y = 0 foot anchoring matching family & robot runners,
 * smooth run -> takeoff -> air -> landing -> settle transitions (60Hz & 120Hz safe),
 * pause-safe state machine, natural storybook portrait eye-blinks when t > 0,
 * 100% frozen in Minimal Motion (t === 0), and instant Canvas fallback. */
(() => {
  'use strict';

  const LIST = [
    {
      id: 'mascote',
      category: 'dinos',
      name: 'Dinossaurinho',
      desc: 'O mascote da trilha',
      portrait: 'assets/dinos/mascote-portrait.webp',
      body: 'assets/dinos/mascote-runner.webp',
      runner: 'assets/dinos/mascote-runner.webp',
      gait: 'dino',
      heightScale: 1,
      anchorY: 0,
      sceneNames: []
    },
    {
      id: 'triceratopo',
      category: 'dinos',
      name: 'Tricerátopo',
      desc: 'Gola larga e três chifres',
      portrait: 'assets/dinos/triceratopo-portrait.webp',
      body: 'assets/dinos/triceratopo-runner.webp',
      runner: 'assets/dinos/triceratopo-runner.webp',
      gait: 'dino',
      heightScale: 1,
      anchorY: 0,
      sceneNames: []
    },
    {
      id: 'estegossauro',
      category: 'dinos',
      name: 'Estegossauro',
      desc: 'Placas nas costas',
      portrait: 'assets/dinos/estegossauro-portrait.webp',
      body: 'assets/dinos/estegossauro-runner.webp',
      runner: 'assets/dinos/estegossauro-runner.webp',
      gait: 'dino',
      heightScale: 1,
      anchorY: 0,
      sceneNames: []
    },
    {
      id: 'diplodoco',
      category: 'dinos',
      name: 'Diplodoco',
      desc: 'Pescoço bem comprido',
      portrait: 'assets/dinos/diplodoco-portrait.webp',
      body: 'assets/dinos/diplodoco-runner.webp',
      runner: 'assets/dinos/diplodoco-runner.webp',
      gait: 'dino',
      heightScale: 1,
      anchorY: 0,
      sceneNames: []
    }
  ];

  const BY_ID = new Map(LIST.map(item => [item.id, item]));
  const DEFAULT_ID = 'mascote';

  // All 4 playable gouache species finalized and active!
  const SPRITE_SPECIES = new Set(['mascote', 'triceratopo', 'estegossauro', 'diplodoco']);

  const PORTRAIT_SPEC = { w: 384, h: 384, ax: 192, ay: 348, ppu: 2.4 };
  const RUNNER_SPEC = { cell: 256, cols: 4, rows: 3, ax: 128, ay: 224, ppu: 1.6 };

  // Calibrated eye geometry (in local portrait coordinates, origin at feet y = 0)
  // and gouache eyelid palette sampled directly from each finalized *-portrait.webp.
  const PORTRAIT_EYES = {
    mascote:      { x: 19.6, y: -87.4, rx: 6.8, ry: 7.4, tilt: -0.08, top: '#86d6b9', bot: '#63c1a0', ink: '#2c4f45', phase: 0.4 },
    triceratopo:  { x: 42.6, y: -59.8, rx: 5.8, ry: 6.2, tilt: -0.06, top: '#eea95f', bot: '#dc904a', ink: '#4c3326', phase: 1.5 },
    estegossauro: { x: 53.4, y: -49.8, rx: 5.0, ry: 5.3, tilt: -0.06, top: '#9eb85b', bot: '#85a34b', ink: '#44432b', phase: 2.6 },
    diplodoco:    { x: 55.2, y: -94.4, rx: 5.2, ry: 5.4, tilt: -0.05, top: '#a2bae4', bot: '#88a4d6', ink: '#3a4a68', phase: 3.3 }
  };

  const localImages = new Map();
  const jumpTracker = new Map();

  function extractId(idOrEntry) {
    if (idOrEntry && typeof idOrEntry === 'object' && typeof idOrEntry.id === 'string') {
      return idOrEntry.id;
    }
    return idOrEntry;
  }

  function normalizeId(idOrEntry) {
    const raw = extractId(idOrEntry);
    return typeof raw === 'string' && BY_ID.has(raw) ? raw : DEFAULT_ID;
  }

  function isValid(id) {
    return typeof id === 'string' && BY_ID.has(id);
  }

  function cloneEntry(item) {
    return { ...item, sceneNames: item.sceneNames.slice() };
  }

  function get(idOrEntry) {
    return cloneEntry(BY_ID.get(normalizeId(idOrEntry)));
  }

  function assetPaths(idOrEntry) {
    const key = normalizeId(idOrEntry);
    if (!SPRITE_SPECIES.has(key)) return [];
    const entry = BY_ID.get(key);
    return [entry.portrait, entry.runner];
  }

  function loadLocal(path) {
    if (typeof Image !== 'function') return null;
    let entry = localImages.get(path);
    if (!entry) {
      const img = new Image();
      entry = { img, ready: false, failed: false };
      img.onload = () => { entry.ready = true; };
      img.onerror = () => { entry.failed = true; };
      img.src = path;
      localImages.set(path, entry);
    }
    return entry.ready && entry.img.naturalWidth > 0 ? entry.img : null;
  }

  function getSprite(path) {
    const loader = window.SerenoAssets;
    if (loader && typeof loader.get === 'function') {
      const img = loader.get(path);
      if (img && img.complete && img.naturalWidth > 0) return img;
      if (typeof loader.preload === 'function') loader.preload([path]);
      return null;
    }
    return loadLocal(path);
  }

  function preload(idOrEntry) {
    const targets = idOrEntry ? [normalizeId(idOrEntry)] : LIST.map(d => d.id);
    const paths = [];
    for (const tid of targets) {
      for (const p of assetPaths(tid)) paths.push(p);
    }
    if (!paths.length) return Promise.resolve();
    const loader = window.SerenoAssets;
    if (loader && typeof loader.preload === 'function') {
      return Promise.resolve(loader.preload(paths));
    }
    for (const p of paths) loadLocal(p);
    return Promise.resolve();
  }

  function resetState(idOrEntry) {
    if (idOrEntry) jumpTracker.delete(normalizeId(idOrEntry));
    else jumpTracker.clear();
  }

  /* Natural periodic storybook eye-blink in [0, 1] when t > 0; strictly 0 when t === 0. */
  function computeBlink(t, phase) {
    if (!(t > 0)) return 0;
    const period = 3.85;
    const cycle = (t + phase) % period;
    const dur = 0.17;
    if (cycle < dur) {
      return Math.sin((cycle / dur) * Math.PI);
    }
    // Gentle occasional happy double-blink every 3rd cycle
    const cycleIdx = Math.floor((t + phase) / period);
    if (cycleIdx % 3 === 1 && cycle >= 0.25 && cycle < 0.25 + dur) {
      return Math.sin(((cycle - 0.25) / dur) * Math.PI);
    }
    return 0;
  }

  /* Soft gouache-matched eyelid blink clipped strictly inside the portrait eye oval. */
  function drawPortraitBlink(ctx, key, blink) {
    if (!(blink > 0.04)) return;
    const e = PORTRAIT_EYES[key];
    if (!e) return;

    ctx.save();
    ctx.translate(e.x, e.y);
    ctx.rotate(e.tilt);

    // Clip to slightly generous eye aperture so eyelid covers the full sclera/outline cleanly
    ctx.beginPath();
    ctx.ellipse(0, 0, e.rx * 1.12, e.ry * 1.12, 0, 0, Math.PI * 2);
    ctx.clip();

    const lidBottom = -e.ry * 1.15 + blink * (e.ry * 2.55);
    const grad = ctx.createLinearGradient(0, -e.ry, 0, e.ry);
    grad.addColorStop(0, e.top);
    grad.addColorStop(1, e.bot);

    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(-e.rx * 1.35, -e.ry * 1.35);
    ctx.lineTo(e.rx * 1.35, -e.ry * 1.35);
    ctx.lineTo(e.rx * 1.35, lidBottom);
    const smileArch = blink > 0.55 ? (blink - 0.55) * e.ry * 0.45 : -e.ry * 0.12;
    ctx.quadraticCurveTo(0, lidBottom - smileArch, -e.rx * 1.35, lidBottom);
    ctx.closePath();
    ctx.fill();

    // Soft hand-painted closed-eyelid lash line in species' exact ink color
    ctx.strokeStyle = e.ink;
    ctx.lineWidth = Math.max(1.3, e.rx * 0.28);
    ctx.lineCap = 'round';
    ctx.beginPath();
    const lashY = Math.min(e.ry * 0.18, lidBottom - 0.45);
    const lashArch = blink > 0.62 ? (blink - 0.62) * e.ry * 1.15 : -e.ry * 0.10;
    ctx.moveTo(-e.rx * 0.76, lashY);
    ctx.quadraticCurveTo(0, lashY - lashArch, e.rx * 0.76, lashY);
    ctx.stroke();

    ctx.restore();
  }

  /* Resolve runner sprite frame index (0..11) + subtle anchored elasticity from (id, t, jump, opts):
   *   0     : idle (resting / Minimal Motion grounded)
   *   1..8  : 8-frame running stride with fixed y=0 foot contact
   *   9     : takeoff (rising from ground)
   *   10    : air (mid-air peak)
   *   11    : landing (descending approach + brief cushioned ground settle on y=0)
   * Safe for 60Hz, 120Hz ProMotion iPads, pause freeze (identical t & jump), and run restarts.
   * Accepts opts as null/undefined, number (laneVel from unified runner dispatch), or object.
   */
  function pickRunnerState(id, t, jump, opts) {
    const optObj = (opts && typeof opts === 'object') ? opts : null;
    if (optObj && typeof optObj.frame === 'number') {
      return { frame: Math.max(0, Math.min(11, Math.floor(optObj.frame))), sx: 1, sy: 1 };
    }
    if (optObj && typeof optObj.pose === 'string') {
      if (optObj.pose === 'idle') return { frame: 0, sx: 1, sy: 1 };
      if (optObj.pose === 'takeoff') return { frame: 9, sx: 1, sy: 1 };
      if (optObj.pose === 'air') return { frame: 10, sx: 1, sy: 1 };
      if (optObj.pose === 'landing') return { frame: 11, sx: 1, sy: 1 };
    }

    const air = Math.max(0, Math.min(1, Number(jump) || 0));
    const time = Math.max(0, Number(t) || 0);
    const minimal = Boolean(optObj && optObj.minimal) || time === 0;
    let tr = jumpTracker.get(id);
    if (!tr) {
      tr = { lastAir: 0, wasAirborne: false, falling: false, landStart: -1, landUntil: 0, lastT: 0 };
      jumpTracker.set(id, tr);
    }

    // Reset landing/air state cleanly on any new run or time rewind (even early jumps at t < 0.2s)
    if (time < tr.lastT - 0.01 || (time === 0 && air <= 0.001)) {
      tr.landUntil = 0;
      tr.landStart = -1;
      tr.wasAirborne = false;
      tr.falling = false;
      tr.lastAir = 0;
    }

    if (air > 0.001) {
      const delta = air - tr.lastAir;
      if (delta < -0.0015) tr.falling = true;
      else if (delta > 0.0015) tr.falling = false;
      if (air > 0.01) tr.wasAirborne = true;
      tr.lastAir = air;
      tr.lastT = time;

      if (air >= 0.48) {
        return { frame: 10, sx: 1, sy: 1 }; // mid-air tuck
      }
      if (!tr.falling) {
        // Eager upward takeoff launch (subtle stretch only when motion is active)
        const spring = !minimal ? Math.sin((air / 0.48) * Math.PI) : 0;
        return { frame: 9, sx: 1 - spring * 0.024, sy: 1 + spring * 0.034 };
      }
      // Descending approach right above the ground shadow -> feet extending to land
      return { frame: 11, sx: 1, sy: 1 };
    }

    // Just touched down from a jump -> brief cushioned landing settle strictly on y = 0!
    const SETTLE_DUR = 0.125;
    if (tr.wasAirborne && !minimal) {
      tr.landStart = time;
      tr.landUntil = time + SETTLE_DUR;
    }
    tr.wasAirborne = false;
    tr.lastAir = 0;
    tr.falling = false;
    tr.lastT = time;

    if (minimal) {
      return { frame: 0, sx: 1, sy: 1 }; // Minimal motion or static idle
    }
    if (time < tr.landUntil && tr.landStart >= 0) {
      // Smooth anchored landing cushion (feet stay mathematically pinned to y = 0!)
      const p = Math.max(0, Math.min(1, (time - tr.landStart) / SETTLE_DUR));
      const cushion = Math.sin(p * Math.PI);
      return {
        frame: 11,
        sx: 1 + cushion * 0.036,
        sy: 1 - cushion * 0.048
      };
    }
    return { frame: 1 + (Math.floor(time * 11.2) % 8), sx: 1, sy: 1 };
  }

  /* Instant fallback vector-gouache renderer (guarantees playable frame 1
   * before WebP decodes and provides color-matched recognizable silhouettes). */
  const FALLBACK_PALETTES = {
    mascote: { body: '#6ecba9', shade: '#469e87', accent: '#c6afd5', belly: '#e5efd6', ink: '#33594f' },
    triceratopo: { body: '#e39952', shade: '#ba6c35', accent: '#f8ecd0', belly: '#f1e4c4', ink: '#4d3427' },
    estegossauro: { body: '#88a74e', shade: '#617d38', accent: '#e3a241', belly: '#f0e4c2', ink: '#46452d' },
    diplodoco: { body: '#8ca9dc', shade: '#6884ba', accent: '#f5e8bc', belly: '#f7e8be', ink: '#3b4b6b' }
  };

  function drawFallback(ctx, x, y, s, id, t, jump, isRunner) {
    const pal = FALLBACK_PALETTES[id] || FALLBACK_PALETTES.mascote;
    const air = Math.max(0, Math.min(1, Number(jump) || 0));
    const step = isRunner && t > 0 ? Math.sin(t * 6.5) * (1 - air) : 0;

    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = pal.ink;
    ctx.lineWidth = 2.6;

    // Grounded legs anchored strictly at y = 0!
    for (const side of [-1, 1]) {
      const lift = isRunner ? (Math.max(0, step * side) * 11 + air * 9) : 0;
      ctx.fillStyle = side < 0 ? pal.shade : pal.body;
      ctx.beginPath();
      if (typeof ctx.roundRect === 'function') {
        ctx.roundRect(side * 15 - 10, -32 - lift, 20, 32, 9);
      } else {
        ctx.rect(side * 15 - 10, -32 - lift, 20, 32);
      }
      ctx.fill();
      ctx.stroke();
    }

    // Plump body
    ctx.fillStyle = pal.body;
    ctx.beginPath();
    ctx.ellipse(0, -40, 28, 28, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Species silhouette cues
    if (id === 'triceratopo') {
      ctx.fillStyle = pal.accent;
      ctx.beginPath();
      ctx.ellipse(isRunner ? 0 : 8, -82, 34, 24, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = pal.body;
      ctx.beginPath();
      ctx.ellipse(isRunner ? 2 : 20, -76, 20, 16, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (id === 'estegossauro') {
      ctx.fillStyle = pal.accent;
      for (const [px, py, r] of [[-18, -68, 12], [-4, -84, 15], [12, -78, 13]]) {
        ctx.beginPath();
        ctx.moveTo(px, py - r); ctx.lineTo(px + r * 0.7, py); ctx.lineTo(px, py + r * 0.6); ctx.lineTo(px - r * 0.7, py);
        ctx.closePath(); ctx.fill(); ctx.stroke();
      }
      ctx.fillStyle = pal.body;
      ctx.beginPath();
      ctx.ellipse(isRunner ? 4 : 26, -64, 15, 12, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (id === 'diplodoco') {
      ctx.strokeStyle = pal.ink;
      ctx.lineWidth = 17;
      ctx.beginPath();
      ctx.moveTo(4, -52);
      ctx.quadraticCurveTo(isRunner ? 24 : 28, -82, isRunner ? 18 : 26, -108);
      ctx.stroke();
      ctx.strokeStyle = pal.body;
      ctx.lineWidth = 12;
      ctx.stroke();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = pal.ink;
      ctx.fillStyle = pal.body;
      ctx.beginPath();
      ctx.ellipse(isRunner ? 20 : 34, -109, 13, 9, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else {
      ctx.fillStyle = pal.accent;
      for (const [cx, cy] of [[-10, -108], [2, -114], [13, -108]]) {
        ctx.beginPath(); ctx.arc(cx, cy, 8, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      }
      ctx.fillStyle = pal.body;
      ctx.beginPath();
      ctx.ellipse(isRunner ? 0 : 8, -84, 26, 22, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawPortrait(ctx, x, y, s = 1, id = DEFAULT_ID, t = 0, opts = null) {
    // Defensive guard if a fallback caller accidentally swaps (t, id)
    if (typeof id === 'number' && (typeof t === 'string' || (t && typeof t === 'object' && typeof t.id === 'string'))) {
      const tmp = id; id = t; t = tmp;
    }
    const key = normalizeId(id);
    const optObj = (opts && typeof opts === 'object') ? opts : null;
    const time = (optObj && optObj.minimal) ? 0 : Math.max(0, Number(t) || 0);
    const path = SPRITE_SPECIES.has(key) ? BY_ID.get(key).portrait : null;
    const img = path ? getSprite(path) : null;

    if (!img) {
      drawFallback(ctx, x, y, s, key, time, 0, false);
      return;
    }

    const { w, h, ax, ay, ppu } = PORTRAIT_SPEC;
    const breath = time > 0 ? Math.sin(time * 2.4) : 0;
    const sway = time > 0 ? Math.sin(time * 1.15) * 0.012 : 0;
    const sx = 1 - breath * 0.011;
    const sy = 1 + breath * 0.016;
    const eyeSpec = PORTRAIT_EYES[key];
    const blink = (optObj && typeof optObj.blink === 'number')
      ? Math.max(0, Math.min(1, optObj.blink))
      : computeBlink(time, eyeSpec ? eyeSpec.phase : 0);

    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(sway); // Feet stay mathematically anchored at (0, 0)!
    ctx.scale(s * sx, s * sy);
    ctx.drawImage(img, -ax / ppu, -ay / ppu, w / ppu, h / ppu);
    if (blink > 0.04) drawPortraitBlink(ctx, key, blink);
    ctx.restore();
  }

  function drawRunner(ctx, x, y, s = 1, id = DEFAULT_ID, t = 0, jump = 0, opts = null) {
    const key = normalizeId(id);
    const path = SPRITE_SPECIES.has(key) ? BY_ID.get(key).runner : null;
    const img = path ? getSprite(path) : null;

    if (!img) {
      drawFallback(ctx, x, y, s, key, t, jump, true);
      return;
    }

    const state = pickRunnerState(key, t, jump, opts);
    const { cell, cols, ax, ay, ppu } = RUNNER_SPEC;
    const col = state.frame % cols;
    const row = Math.floor(state.frame / cols);

    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s * state.sx, s * state.sy); // Feet stay mathematically anchored at (0, 0)!
    ctx.drawImage(
      img,
      col * cell, row * cell, cell, cell,
      -ax / ppu, -ay / ppu, cell / ppu, cell / ppu
    );
    ctx.restore();
  }

  window.SerenoDinos = {
    defaultId: DEFAULT_ID,
    list: LIST.map(cloneEntry),
    isValid,
    get,
    getAssets: assetPaths,
    preload,
    resetState,
    drawPortrait,
    drawRunner
  };
})();
