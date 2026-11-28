/* Playable gouache dinosaurs for Dino do Sereno.
 * Exposes window.SerenoDinos with 4 distinct species, fixed y = 0 foot anchoring,
 * smooth stride & jump poses (idle, run, takeoff, air, landing), and instant Canvas fallback. */
(() => {
  'use strict';

  const LIST = [
    { id: 'mascote', name: 'Dinossaurinho', desc: 'O mascote da trilha' },
    { id: 'triceratopo', name: 'Tricerátopo', desc: 'Gola larga e três chifres' },
    { id: 'estegossauro', name: 'Estegossauro', desc: 'Placas nas costas' },
    { id: 'diplodoco', name: 'Diplodoco', desc: 'Pescoço bem comprido' }
  ];

  const BY_ID = new Map(LIST.map(item => [item.id, item]));
  const DEFAULT_ID = 'mascote';

  // Species whose WebP sprite assets exist in public/assets/dinos/.
  // All 4 playable gouache species finalized and active!
  const SPRITE_SPECIES = new Set(['mascote', 'triceratopo', 'estegossauro', 'diplodoco']);

  const PORTRAIT_SPEC = { w: 384, h: 384, ax: 192, ay: 348, ppu: 2.4 };
  const RUNNER_SPEC = { cell: 256, cols: 4, rows: 3, ax: 128, ay: 224, ppu: 1.6 };

  const localImages = new Map();
  const jumpTracker = new Map();

  function normalizeId(id) {
    return typeof id === 'string' && BY_ID.has(id) ? id : DEFAULT_ID;
  }

  function isValid(id) {
    return typeof id === 'string' && BY_ID.has(id);
  }

  function get(id) {
    return BY_ID.get(normalizeId(id));
  }

  function assetPaths(id) {
    const key = normalizeId(id);
    if (!SPRITE_SPECIES.has(key)) return [];
    return [
      `assets/dinos/${key}-portrait.webp`,
      `assets/dinos/${key}-runner.webp`
    ];
  }

  function loadLocal(path) {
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

  function preload(id) {
    const targets = id ? [normalizeId(id)] : LIST.map(d => d.id);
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

  /* Resolve runner sprite frame index (0..11) from (id, t, jump, opts):
   *   0     : idle (resting / Minimal Motion grounded)
   *   1..8  : 8-frame running stride with fixed y=0 foot contact
   *   9     : takeoff (rising from ground)
   *   10    : air (mid-air peak)
   *   11    : landing (descending / brief cushioned touch-down)
   */
  function pickRunnerFrame(id, t, jump, opts) {
    if (opts && typeof opts.frame === 'number') {
      return Math.max(0, Math.min(11, Math.floor(opts.frame)));
    }
    if (opts && typeof opts.pose === 'string') {
      if (opts.pose === 'idle') return 0;
      if (opts.pose === 'takeoff') return 9;
      if (opts.pose === 'air') return 10;
      if (opts.pose === 'landing') return 11;
    }

    const air = Math.max(0, Math.min(1, Number(jump) || 0));
    const time = Math.max(0, Number(t) || 0);
    let tr = jumpTracker.get(id);
    if (!tr) {
      tr = { lastAir: 0, falling: false, landUntil: 0, lastT: 0 };
      jumpTracker.set(id, tr);
    }

    // Reset landing settle if time restarted
    if (time < tr.lastT - 0.2) tr.landUntil = 0;

    if (air > 0.001) {
      const delta = air - tr.lastAir;
      if (delta < -0.002) tr.falling = true;
      else if (delta > 0.002) tr.falling = false;
      tr.lastAir = air;
      tr.lastT = time;
      if (air >= 0.56) return 10; // mid-air tuck
      return tr.falling ? 11 : 9; // descending -> landing, rising -> takeoff
    }

    // Just touched down from a jump -> brief cushioned landing frame on ground!
    if (tr.lastAir > 0.05 && time > 0) {
      tr.landUntil = time + 0.095;
    }
    tr.lastAir = 0;
    tr.falling = false;
    tr.lastT = time;

    if (time === 0) return 0; // Minimal motion or static idle
    if (time < tr.landUntil) return 11; // Cushioned landing contact on y=0
    return 1 + (Math.floor(time * 11.2) % 8);
  }

  /* Instant fallback vector-gouache renderer (guarantees playable frame 1
   * before WebP decodes and provides recognizable species silhouettes). */
  const FALLBACK_PALETTES = {
    mascote: { body: '#63d2b0', shade: '#3a9b86', accent: '#c993db', belly: '#dcf5ce', ink: '#25483f' },
    triceratopo: { body: '#e08e55', shade: '#b56333', accent: '#f6d28b', belly: '#fae5bd', ink: '#4a3126' },
    estegossauro: { body: '#8db55b', shade: '#5c823b', accent: '#e78758', belly: '#e9f0c2', ink: '#2f4527' },
    diplodoco: { body: '#78a8dc', shade: '#4c79ad', accent: '#c9b3e8', belly: '#dfeffa', ink: '#2b3e59' }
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
      ctx.roundRect(side * 15 - 10, -32 - lift, 20, 32, 9);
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
      // Wide scalloped frill + 3 horns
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
      // Diamond dorsal plates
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
      // Graceful curved long neck (angled gently right in runner to keep center lane clear!)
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
      // Mascote head + 3 lilac crests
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

  function drawPortrait(ctx, x, y, s = 1, id = DEFAULT_ID, t = 0) {
    const key = normalizeId(id);
    const time = Math.max(0, Number(t) || 0);
    const path = SPRITE_SPECIES.has(key) ? `assets/dinos/${key}-portrait.webp` : null;
    const img = path ? getSprite(path) : null;

    if (!img) {
      drawFallback(ctx, x, y, s, key, time, 0, false);
      return;
    }

    const { w, h, ax, ay, ppu } = PORTRAIT_SPEC;
    const breath = time > 0 ? Math.sin(time * 2.5) : 0;
    const sx = 1 - breath * 0.011;
    const sy = 1 + breath * 0.016;

    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s * sx, s * sy); // Feet stay mathematically anchored at (0, 0)!
    ctx.drawImage(img, -ax / ppu, -ay / ppu, w / ppu, h / ppu);
    ctx.restore();
  }

  function drawRunner(ctx, x, y, s = 1, id = DEFAULT_ID, t = 0, jump = 0, opts = null) {
    const key = normalizeId(id);
    const path = SPRITE_SPECIES.has(key) ? `assets/dinos/${key}-runner.webp` : null;
    const img = path ? getSprite(path) : null;

    if (!img) {
      drawFallback(ctx, x, y, s, key, t, jump, true);
      return;
    }

    const frame = pickRunnerFrame(key, t, jump, opts);
    const { cell, cols, ax, ay, ppu } = RUNNER_SPEC;
    const col = frame % cols;
    const row = Math.floor(frame / cols);

    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    ctx.drawImage(
      img,
      col * cell, row * cell, cell, cell,
      -ax / ppu, -ay / ppu, cell / ppu, cell / ppu
    );
    ctx.restore();
  }

  window.SerenoDinos = {
    defaultId: DEFAULT_ID,
    list: LIST.map(item => ({ ...item })),
    isValid,
    get,
    preload,
    drawPortrait,
    drawRunner
  };
})();
