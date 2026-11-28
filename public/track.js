/* Illustrated gouache forest trail & horizon — rich storybook depth without dizziness.
 * Preserves window.dinoTrackPoint(w, h, z, lane) geometry/projection identically,
 * keeps camera, horizon, and margins stationary, and freezes all animation in Minimal Motion.
 */
(() => {
  'use strict';

  const TAU = Math.PI * 2;
  const mod = (n, span) => ((n % span) + span) % span;
  const lerp = (a, b, n) => a + (b - a) * n;

  const SCENARIO_ASSETS = [
    'assets/cenario/palmeira.webp',
    'assets/cenario/arvore-copa.webp',
    'assets/cenario/samambaia.webp',
    'assets/cenario/arbusto-flor.webp',
    'assets/cenario/flor.webp'
  ];

  const cache = { width: 0, height: 0, ratio: 0, canvas: null, art: null, assetVer: -1 };
  let assetVersion = 0;

  if (window.SerenoAssets && typeof window.SerenoAssets.onReady === 'function') {
    window.SerenoAssets.onReady(path => {
      if (SCENARIO_ASSETS.includes(path)) assetVersion++;
    });
  }
  if (window.SerenoAssets && typeof window.SerenoAssets.preload === 'function') {
    window.SerenoAssets.preload(SCENARIO_ASSETS);
  }

  // PRESERVED IDENTICALLY: projection & 3-lane track geometry
  function project(w, h, z, lane) {
    const depth = Math.max(0, z);
    const grow = 0.13 * depth + 0.87 * Math.pow(depth, 1.58);
    const hzn = h * 0.305;
    const y = hzn + (h * 0.85 - hzn) * Math.pow(depth, 1.62);
    const breadth = Math.min(w * 0.46, h * 0.70);
    const half = lerp(Math.min(w * 0.019, h * 0.025), breadth, grow);
    const x = w * 0.5 + Math.sin(Math.min(1, depth) * Math.PI) * Math.min(w, h) * 0.025;
    return {
      x: x + lane * half * (2 / 3),
      y,
      scale: Math.min(w * 0.00215, h * 0.00188) * (0.046 + grow * 0.954)
    };
  }

  function makeRng(seed) {
    let s = seed >>> 0;
    return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
  }

  function ellipse(c, x, y, rx, ry, fill, angle = 0) {
    if (rx <= 0 || ry <= 0) return;
    c.fillStyle = fill;
    c.beginPath();
    c.ellipse(x, y, rx, ry, angle, 0, TAU);
    c.fill();
  }

  function path(c, color, points) {
    c.fillStyle = color;
    c.beginPath();
    c.moveTo(points[0][0], points[0][1]);
    for (let i = 1; i < points.length; i++) c.lineTo(points[i][0], points[i][1]);
    c.closePath();
    c.fill();
  }

  // Soft gouache storybook cloud with sunlit warm cream crown & subtle peach-cream underside
  function cloud(c, x, y, width) {
    c.save();
    c.translate(x, y);
    c.scale(width, width);
    c.beginPath();
    c.moveTo(-0.49, 0.04);
    c.bezierCurveTo(-0.53, -0.014, -0.44, -0.07, -0.35, -0.061);
    c.bezierCurveTo(-0.33, -0.17, -0.21, -0.22, -0.12, -0.165);
    c.bezierCurveTo(-0.04, -0.34, 0.16, -0.29, 0.19, -0.13);
    c.bezierCurveTo(0.29, -0.19, 0.39, -0.10, 0.37, -0.055);
    c.bezierCurveTo(0.47, -0.08, 0.54, 0.002, 0.47, 0.034);
    c.bezierCurveTo(0.27, 0.10, -0.26, 0.09, -0.49, 0.04);
    const g = c.createLinearGradient(0, -0.28, 0, 0.10);
    g.addColorStop(0, '#fffbe0');
    g.addColorStop(0.62, '#fdf0c4');
    g.addColorStop(1, '#f7d8a8');
    c.fillStyle = g;
    c.fill();
    c.strokeStyle = 'rgba(255, 252, 232, 0.55)';
    c.lineWidth = 0.012;
    c.stroke();
    c.restore();
  }

  function ridgeline(c, w, h, points, top, bottom) {
    const g = c.createLinearGradient(0, h * 0.10, 0, h * 0.38);
    g.addColorStop(0, top);
    g.addColorStop(1, bottom);
    const vertices = points.map(([x, y]) => [x * w, y * h]);
    vertices.push([1.03 * w, h * 0.45], [-0.03 * w, h * 0.45]);
    path(c, g, vertices);
  }

  function distantPalm(c, x, y, s, ink) {
    c.save();
    c.translate(x, y);
    c.scale(s, s);
    c.fillStyle = ink;
    c.beginPath();
    c.moveTo(-2.2, 0);
    c.quadraticCurveTo(-1, -21, 5, -47);
    c.quadraticCurveTo(8, -21, 2.7, 0);
    c.closePath();
    c.fill();
    for (let i = 0; i < 7; i++) {
      const dir = i % 2 === 0 ? 1 : -1;
      const reach = (14 + 11 * Math.cos(i * 1.7)) * dir;
      const dy = -18 + 7 * Math.sin(i * 2);
      c.beginPath();
      c.moveTo(5, -44);
      c.quadraticCurveTo(5 + reach * 0.7, -47 + dy, 5 + reach, -39 + dy * 0.13);
      c.quadraticCurveTo(5 + reach * 0.65, -46 + dy * 0.6, 5, -44);
      c.fill();
    }
    c.restore();
  }

  // Layered painterly gouache canopy mounds along the valley banks
  function grove(c, x, y, s, shade, mid, sun) {
    c.save();
    c.translate(x, y);
    c.scale(s, s);
    const body = new Path2D(
      'M-86 2 C-86 -12 -76 -21 -60 -19 C-62 -36 -45 -47 -28 -36 ' +
      'C-21 -64 6 -66 20 -45 C39 -60 62 -46 58 -30 C74 -34 82 -24 76 -14 ' +
      'C94 -12 95 -2 86 4 C42 12 -46 12 -86 2 Z'
    );
    const g = c.createLinearGradient(-40, -64, 48, 12);
    g.addColorStop(0, mid);
    g.addColorStop(1, shade);
    c.fillStyle = g;
    c.fill(body);

    // Warm sunlit top-left gouache crowns
    c.fillStyle = sun;
    c.beginPath();
    c.moveTo(-56, -19); c.bezierCurveTo(-56, -36, -42, -41, -28, -33);
    c.bezierCurveTo(-26, -44, -18, -53, -8, -53);
    c.bezierCurveTo(-15, -46, -15, -38, -16, -35);
    c.bezierCurveTo(-36, -37, -48, -27, -56, -19);
    c.fill();

    c.beginPath();
    c.moveTo(25, -42);
    c.quadraticCurveTo(46, -54, 54, -31);
    c.quadraticCurveTo(40, -44, 25, -42);
    c.fill();

    // Soft leaf dabs for storybook texture
    ellipse(c, -18, -32, 6.2, 2.5, sun, -0.45);
    ellipse(c, -6, -36, 4.8, 2.1, '#d4e89c', 0.35);
    ellipse(c, 32, -20, 5.5, 2.3, sun, -0.4);
    ellipse(c, -40, -14, 5.0, 2.2, '#b9da8e', -0.25);

    c.strokeStyle = 'rgba(38, 76, 61, 0.34)';
    c.lineWidth = 1.8;
    c.stroke(body);
    c.restore();
  }

  function forest(c, w, h) {
    const m = Math.min(w, h);
    const rng = makeRng(2026);

    // 1. Warm storybook gouache sky gradient
    const sky = c.createLinearGradient(0, 0, 0, h * 0.42);
    sky.addColorStop(0, '#78cfd2');
    sky.addColorStop(0.50, '#b8e3d0');
    sky.addColorStop(0.84, '#ebdfb4');
    sky.addColorStop(1, '#f8d5a2');
    c.fillStyle = sky;
    c.fillRect(0, 0, w, h * 0.46);

    // Warm morning sun + velvety concentric halo (top-right-center, harmonious with warm upper-left key glow)
    const sx = w * 0.68, sy = h * 0.155, sr = m * 0.064;
    const glow = c.createRadialGradient(sx, sy, sr * 0.45, sx, sy, sr * 3.8);
    glow.addColorStop(0, 'rgba(255, 240, 174, 0.78)');
    glow.addColorStop(0.42, 'rgba(255, 232, 152, 0.28)');
    glow.addColorStop(1, 'rgba(255, 232, 152, 0)');
    c.fillStyle = glow;
    c.fillRect(sx - sr * 3.8, sy - sr * 3.8, sr * 7.6, sr * 7.6);
    ellipse(c, sx, sy, sr, sr, '#fff2ba');
    ellipse(c, sx - sr * 0.14, sy - sr * 0.14, sr * 0.72, sr * 0.72, '#fff9d8');

    // Storybook clouds
    cloud(c, w * 0.20, h * 0.120, m * 0.29);
    cloud(c, w * 0.52, h * 0.072, m * 0.145);
    cloud(c, w * 0.86, h * 0.108, m * 0.23);
    cloud(c, w * 0.37, h * 0.194, m * 0.12);

    // 2. Layered atmospheric misty mountain mesas
    ridgeline(c, w, h, [[-.02, .255], [.06, .209], [.13, .222], [.24, .139], [.27, .134], [.35, .208], [.405, .186], [.51, .248], [.64, .178], [.69, .153], [.72, .167], [.81, .221], [.9, .159], [1.03, .24]], '#a1cabe', '#b6d5b8');
    ridgeline(c, w, h, [[-.04, .255], [.09, .185], [.16, .242], [.234, .217], [.301, .185], [.358, .176], [.379, .186], [.423, .232], [.5, .268], [.62, .215], [.657, .193], [.704, .187], [.728, .219], [.784, .227], [.92, .169], [1.025, .235]], '#74b6aa', '#9cc8a8');

    // Warm sunlit facets on mesas
    path(c, '#a5d0b5', [[w * .301, h * .185], [w * .358, h * .176], [w * .343, h * .202], [w * .323, h * .199], [w * .286, h * .221]]);
    path(c, '#95c5ab', [[w * .657, h * .193], [w * .704, h * .187], [w * .698, h * .205], [w * .673, h * .201], [w * .654, h * .226], [w * .624, h * .237]]);

    // Sparkling misty waterfall cascade
    path(c, '#d5ecce', [[w * .681, h * .198], [w * .694, h * .197], [w * .689, h * .218], [w * .696, h * .228], [w * .686, h * .263], [w * .670, h * .265], [w * .682, h * .226], [w * .678, h * .217]]);
    path(c, '#f4f6d6', [[w * .685, h * .198], [w * .689, h * .198], [w * .684, h * .218], [w * .688, h * .23], [w * .679, h * .25], [w * .681, h * .229], [w * .681, h * .218]]);
    // Soft mist bank at cascade base
    const mist = c.createRadialGradient(w * 0.678, h * 0.264, 2, w * 0.678, h * 0.264, m * 0.055);
    mist.addColorStop(0, 'rgba(244, 248, 224, 0.70)');
    mist.addColorStop(1, 'rgba(244, 248, 224, 0)');
    c.fillStyle = mist;
    c.beginPath(); c.arc(w * 0.678, h * 0.264, m * 0.055, 0, TAU); c.fill();

    // Near emerald forest ridge
    ridgeline(c, w, h, [[-.03, .226], [.035, .196], [.12, .236], [.197, .263], [.25, .246], [.35, .269], [.46, .282], [.59, .272], [.70, .254], [.76, .248], [.82, .217], [.89, .236], [1.03, .199]], '#4e978a', '#7db796');

    // Warm golden-ivory atmospheric veil softening distant valley horizon for deeper storybook perspective
    const hMist = c.createLinearGradient(0, h * 0.21, 0, h * 0.33);
    hMist.addColorStop(0, 'rgba(255, 244, 206, 0)');
    hMist.addColorStop(0.62, 'rgba(255, 244, 206, 0.22)');
    hMist.addColorStop(1, 'rgba(240, 242, 202, 0)');
    c.fillStyle = hMist;
    c.fillRect(0, h * 0.21, w, h * 0.12);

    // Painterly storybook treetops along horizon (warm sunlit crown highlights!)
    for (let i = 0; i < 27; i++) {
      const x = (i + 0.15) * w / 26, wave = Math.sin(i * 0.71 + 0.5);
      const y = h * (0.287 + 0.018 * wave);
      const radius = m * (0.016 + 0.009 * (1 + Math.sin(i * 4.8)) * 0.5);
      ellipse(c, x, y, radius * 1.6, radius, '#69aa8c');
      ellipse(c, x - radius * 0.35, y - radius * 0.25, radius * 0.95, radius * 0.58, '#8ec28d');
      ellipse(c, x + radius * 0.7, y + radius * 0.32, radius * 1.1, radius * 0.72, '#5c9d81');
    }

    for (const [x, y, s] of [[.055, .298, .00125], [.13, .307, .00080], [.22, .279, .00062], [.319, .291, .00050], [.758, .281, .00064], [.854, .278, .00090], [.925, .281, .00142]]) {
      distantPalm(c, w * x, h * y, m * s, '#3f8876');
    }

    // 3. Rich layered gouache meadow & forest banks
    const green = c.createLinearGradient(0, h * 0.28, 0, h);
    green.addColorStop(0, '#8bc17f');
    green.addColorStop(0.35, '#6bae7d');
    green.addColorStop(0.75, '#4b9075');
    green.addColorStop(1, '#367465');
    c.fillStyle = green;
    c.beginPath();
    c.moveTo(0, h * 0.257);
    c.bezierCurveTo(w * 0.19, h * 0.28, w * 0.26, h * 0.286, w * 0.49, h * 0.304);
    c.bezierCurveTo(w * 0.67, h * 0.296, w * 0.87, h * 0.265, w, h * 0.255);
    c.lineTo(w, h); c.lineTo(0, h); c.closePath();
    c.fill();

    // Warm sunlit hillside washes & cool shaded forest pockets beside the trail
    path(c, 'rgba(208, 230, 146, 0.42)', [[0, h * .292], [w * .25, h * .306], [w * .455, h * .32], [0, h * .382]]);
    path(c, 'rgba(196, 226, 142, 0.40)', [[w, h * .292], [w * .753, h * .307], [w * .555, h * .321], [w, h * .366]]);
    path(c, 'rgba(32, 108, 96, 0.24)', [[0, h * .445], [w * .34, h * .35], [w * .26, h * .42], [0, h * .53]]);
    path(c, 'rgba(34, 108, 90, 0.22)', [[w, h * .585], [w * .675, h * .372], [w * .71, h * .376], [w, h * .50]]);
    // Soft dappled warm light pools across the grassy banks
    for (let i = 0; i < 16; i++) {
      const z = 0.22 + (i / 16) * 0.85;
      const side = i % 2 === 0 ? -1 : 1;
      const p = project(w, h, z, side * (2.0 + (i % 3) * 0.45));
      const pool = c.createRadialGradient(p.x, p.y, 2, p.x, p.y, 38 * p.scale);
      pool.addColorStop(0, 'rgba(246, 240, 168, 0.22)');
      pool.addColorStop(1, 'rgba(246, 240, 168, 0)');
      c.fillStyle = pool;
      c.beginPath(); c.ellipse(p.x, p.y, 44 * p.scale, 16 * p.scale, 0, 0, TAU); c.fill();
    }

    // Shimmering valley stream on the right low ground
    c.fillStyle = '#8dc6b2';
    c.beginPath();
    c.moveTo(w * .68, h * .273);
    c.bezierCurveTo(w * .66, h * .283, w * .80, h * .286, w * .75, h * .296);
    c.bezierCurveTo(w * .72, h * .304, w * .87, h * .302, w * 1.02, h * .330);
    c.lineTo(w * 1.02, h * .350);
    c.bezierCurveTo(w * .94, h * .322, w * .74, h * .318, w * .728, h * .303);
    c.bezierCurveTo(w * .716, h * .296, w * .755, h * .293, w * .735, h * .288);
    c.quadraticCurveTo(w * .64, h * .284, w * .68, h * .273);
    c.fill();
    // Delicate water highlights
    c.strokeStyle = 'rgba(236, 249, 222, 0.58)';
    c.lineWidth = Math.max(1.2, m * 0.0022);
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(w * .74, h * .304); c.quadraticCurveTo(w * .81, h * .310, w * .87, h * .316);
    c.moveTo(w * .89, h * .326); c.quadraticCurveTo(w * .94, h * .332, w * .98, h * .337);
    c.stroke();

    // Rich gouache groves framing the upper valley hills (positioned ABOVE y=0.47h so
    // wide encounters at z=0.72 — Parque, MamaeColo, Quintal, AriWaniaIlde, Gatinhos —
    // stand cleanly against open sunlit meadow grass with zero visual clutter behind faces!)
    for (const [x, y, s] of [[.05, .322, .00095], [.22, .320, .00049], [.38, .312, .00018], [.01, .404, .00138], [.82, .325, .00045], [.91, .342, .00078], [1, .402, .00116]]) {
      grove(c, x * w, y * h, m * s, '#4d9276', '#67aa82', '#95c488');
    }
    for (const [x, y, s] of [[-.04, .448, .00142], [.085, .418, .00076], [.985, .454, .00095], [1.08, .474, .00195]]) {
      grove(c, x * w, y * h, m * s, '#3f826a', '#599d79', '#89be82');
    }

    // Serene sunlit grassy clearing glow behind both encounter zones (z ~ 0.68, lane ±2.0)
    // so visiting faces pop with warm storybook clarity on both 834x1194 and 390x844!
    for (const side of [-1, 1]) {
      const cp = project(w, h, 0.68, side * 1.98);
      const clrR = Math.max(w * 0.24, 120 * cp.scale);
      const clr = c.createRadialGradient(cp.x, cp.y - 36 * cp.scale, 8, cp.x, cp.y - 26 * cp.scale, clrR);
      clr.addColorStop(0, 'rgba(220, 238, 162, 0.26)');
      clr.addColorStop(0.6, 'rgba(182, 222, 150, 0.10)');
      clr.addColorStop(1, 'rgba(182, 222, 150, 0)');
      c.fillStyle = clr;
      c.beginPath(); c.ellipse(cp.x, cp.y - 26 * cp.scale, clrR, clrR * 0.68, 0, 0, TAU); c.fill();
    }

    // Painterly storybook grass tufts & delicate wildflowers scattered calmly along the banks
    // (skipping the face band z=0.52..0.74 directly behind encounter portraits)
    for (let i = 0; i < 48; i++) {
      const z = 0.16 + mod(i * 0.28717, 1.14);
      const lane = (i % 2 ? -1 : 1) * (1.74 + mod(i * 0.721, 1.85));
      if (z > 0.54 && z < 0.74 && Math.abs(lane) < 2.55) continue;
      const p = project(w, h, z, lane), s = p.scale;
      ellipse(c, p.x, p.y, 16 * s, 2.8 * s, 'rgba(30, 96, 74, 0.22)');
      const col = i % 3 === 0 ? '#a1cc82' : '#7eb77e';
      path(c, col, [
        [p.x - 5 * s, p.y], [p.x - 10 * s, p.y - 9 * s], [p.x - 2 * s, p.y - 4.5 * s],
        [p.x + 1 * s, p.y - 14 * s], [p.x + 3.5 * s, p.y - 4.5 * s],
        [p.x + 10 * s, p.y - 8.5 * s], [p.x + 6 * s, p.y]
      ]);
      if (i % 5 === 0 && z > 0.28 && z < 0.92) {
        ellipse(c, p.x + (rng() - 0.5) * 10 * s, p.y - 9 * s, 2.4 * s, 2.2 * s, i % 10 === 0 ? '#fce38a' : '#f6aba0');
      }
    }

    // Tight lush framing on wide landscape screens
    if (w / h > 1.22) {
      for (const side of [-1, 1]) {
        for (let i = 0; i < 5; i++) {
          const x = (side < 0 ? 0 : w) - side * (i - 0.2) * w * 0.037;
          distantPalm(c, x, h * (0.46 + Math.sin(i * 1.4) * 0.06), m * (0.0048 - i * 0.00062), '#337563');
        }
      }
    }
  }

  function ribbon(c, w, h, left, right, start, end, fill, steps = 28) {
    c.beginPath();
    for (let i = 0; i <= steps; i++) {
      const point = project(w, h, lerp(start, end, i / steps), left);
      if (i === 0) c.moveTo(point.x, point.y); else c.lineTo(point.x, point.y);
    }
    for (let i = steps; i >= 0; i--) {
      const point = project(w, h, lerp(start, end, i / steps), right);
      c.lineTo(point.x, point.y);
    }
    c.closePath();
    c.fillStyle = fill;
    c.fill();
  }

  function drawStaticTrailTexture(c, w, h) {
    // Subtle organic gouache trail pebbles & warm sand flecks baked statically (ZERO flicker!)
    const rng = makeRng(707);
    for (let i = 0; i < 42; i++) {
      const z = 0.14 + rng() * 1.08;
      const lane = (rng() - 0.5) * 2.75;
      const p = project(w, h, z, lane);
      const s = p.scale;
      const rx = (2.5 + rng() * 5.2) * s;
      const ry = (1.0 + rng() * 1.9) * s;
      const fill = i % 3 === 0 ? 'rgba(255, 240, 206, 0.24)'
                 : i % 3 === 1 ? 'rgba(168, 124, 86, 0.14)'
                 : 'rgba(196, 152, 108, 0.16)';
      ellipse(c, p.x, p.y, rx, ry, fill);
    }
  }

  function drawFoliageItem(c, art, kind, x, y, size) {
    if (window.SerenoCatsProps && typeof window.SerenoCatsProps.drawProp === 'function') {
      const ok = window.SerenoCatsProps.drawProp(c, x, y, size, kind, 0);
      if (ok !== false) return;
    }
    if (art && typeof art.prop === 'function') {
      const legacy = (kind === 'tree' || kind === 'bush') ? 'fern' : kind;
      art.prop(c, x, y, size, legacy, 0);
    }
  }

  function base(c, w, h, art) {
    forest(c, w, h);

    // 1. Storybook layered grassy/earthy border & warm readable 3-lane dirt trail
    ribbon(c, w, h, -1.68, 1.68, 0, 1.34, '#457659');
    ribbon(c, w, h, -1.62, 1.62, 0, 1.34, '#b38859');
    ribbon(c, w, h, -1.565, 1.565, 0, 1.34, '#ebd196');

    const dirt = c.createLinearGradient(0, h * 0.30, 0, h);
    dirt.addColorStop(0, '#e3cea3');
    dirt.addColorStop(0.24, '#e8c28d');
    dirt.addColorStop(0.68, '#ebc390');
    dirt.addColorStop(1, '#eec28d');
    ribbon(c, w, h, -1.51, 1.51, 0, 1.34, dirt);

    // Soft sunlit central lane glow & calm continuous lane dividers (zero strobe/flicker!)
    ribbon(c, w, h, -0.47, 0.47, 0.02, 1.34, 'rgba(255, 228, 174, 0.20)');
    for (const ln of [-0.5, 0.5]) {
      ribbon(c, w, h, ln - 0.013, ln + 0.013, 0, 1.34, 'rgba(154, 110, 78, 0.24)');
    }
    drawStaticTrailTexture(c, w, h);

    // 2. Stationary multi-layered illustrated gouache foliage margins!
    //    Sorted far -> near, leaving wide open sunlit clearings around z=0.52..0.82 on BOTH banks
    //    so wide encounters (Parque, MamaeColo, Quintal, AriWaniaIlde, Gatinhos, Carona) read cleanly!
    const plants = [
      // Far gateway depth tier (storybook trees & palms framing the valley entrance)
      ['tree',   0.25, -3.15, 0.94],
      ['tree',   0.28,  3.20, 0.90],
      ['bush',   0.34, -2.58, 0.76],
      ['palm',   0.36,  2.78, 0.84],
      ['bush',   0.39,  2.36, 0.68],
      // Mid-upper forest tier (cleanly above the z=0.72 encounter heads on both 834x1194 & 390x844!)
      ['tree',   0.42, -3.02, 0.90],
      ['tree',   0.42,  3.12, 0.88],
      ['palm',   0.45, -2.52, 0.80],
      ['palm',   0.46,  2.60, 0.80],
      ['bush',   0.48, -2.18, 0.64],
      ['flower', 0.49,  2.22, 0.72],
      // Foreground cozy storybook bank accents (cleanly BELOW the z=0.72 encounter feet!)
      ['fern',   0.86, -2.14, 0.82],
      ['fern',   0.87,  2.14, 0.82],
      ['flower', 0.92, -1.80, 0.74],
      ['bush',   0.95,  2.08, 0.78],
      ['bush',   0.98, -2.06, 0.80],
      ['flower', 0.99,  1.84, 0.72],
      ['fern',   1.07,  1.88, 0.80],
      ['fern',   1.08, -1.88, 0.80]
    ];

    // Delicate painted gouache grass blades kissing the outer trail berm (static in cache)
    for (let i = 0; i < 22; i++) {
      const z = 0.22 + (i / 22) * 0.92;
      const side = i % 2 === 0 ? -1 : 1;
      const p = project(w, h, z, side * 1.66);
      const s = p.scale;
      path(c, i % 4 === 0 ? '#7bb876' : '#539068', [
        [p.x - 3 * s, p.y], [p.x - 5.5 * s, p.y - 6.5 * s], [p.x - 0.5 * s, p.y - 3 * s],
        [p.x + 1.5 * s, p.y - 8.5 * s], [p.x + 4 * s, p.y]
      ]);
    }

    for (const [kind, depth, lane, size] of plants) {
      const p = project(w, h, depth, lane);
      // Soft grounded contact shadow under each plant
      const shW = (kind === 'tree' ? 36 : kind === 'bush' ? 30 : 22) * p.scale * size;
      const shH = (kind === 'tree' ? 6.5 : 4.2) * p.scale * size;
      ellipse(c, p.x, p.y, shW, shH, 'rgba(28, 76, 62, 0.18)');
      drawFoliageItem(c, art, kind, p.x, p.y, size * p.scale);
    }
  }

  function prepare(c, w, h, art) {
    const ratio = Math.min(1.6, Math.max(1, c.getTransform ? Math.abs(c.getTransform().a) : 1), 2200 / Math.max(w, h));
    if (
      cache.canvas &&
      cache.width === w &&
      cache.height === h &&
      cache.art === art &&
      cache.assetVer === assetVersion &&
      Math.abs(cache.ratio - ratio) < 0.01
    ) {
      return;
    }
    cache.width = w;
    cache.height = h;
    cache.ratio = ratio;
    cache.art = art;
    cache.assetVer = assetVersion;
    cache.canvas = document.createElement('canvas');
    cache.canvas.width = Math.max(1, Math.ceil(w * ratio));
    cache.canvas.height = Math.max(1, Math.ceil(h * ratio));
    const bg = cache.canvas.getContext('2d');
    bg.scale(ratio, ratio);
    base(bg, w, h, art);
  }

  // Subtle warm filtered sunlight shafts (slow gentle warmth breathing; 100% static when minimal === true!)
  function drawFilteredSunlight(c, w, h, time, minimal) {
    const breath = minimal ? 0.5 : (0.5 + 0.5 * Math.sin(time * 0.55));
    const baseAlpha = 0.042 + breath * 0.028;
    c.save();
    for (const [xTop, xBot, spread, phase] of [
      [w * 0.14, w * 0.34, w * 0.11, 0],
      [w * 0.44, w * 0.66, w * 0.13, 1.8],
      [w * 0.72, w * 0.94, w * 0.10, 3.3]
    ]) {
      const localA = minimal ? baseAlpha : (0.036 + 0.034 * (0.5 + 0.5 * Math.sin(time * 0.48 + phase)));
      const g = c.createLinearGradient(xTop, 0, xBot, h * 0.78);
      g.addColorStop(0, 'rgba(255, 240, 178, ' + (localA * 1.25).toFixed(3) + ')');
      g.addColorStop(0.55, 'rgba(255, 240, 178, ' + (localA * 0.55).toFixed(3) + ')');
      g.addColorStop(1, 'rgba(255, 240, 178, 0)');
      c.fillStyle = g;
      c.beginPath();
      c.moveTo(xTop - spread * 0.45, 0);
      c.lineTo(xTop + spread * 0.45, 0);
      c.lineTo(xBot + spread * 0.85, h * 0.78);
      c.lineTo(xBot - spread * 0.85, h * 0.78);
      c.closePath();
      c.fill();
    }
    c.restore();
  }

  function draw(c, w, h, distance = 0, time = 0, art, minimal = false) {
    if (!(w > 0 && h > 0)) return;
    c.save();
    prepare(c, w, h, art);
    c.drawImage(cache.canvas, 0, 0, w, h);

    // Subtle filtered warm forest light (strictly frozen when minimal === true)
    drawFilteredSunlight(c, w, h, minimal ? 0 : time, minimal);

    // Delicate golden forest pollen / sun-motes drifting ultra-gently in upper valley air
    // (strictly disabled when minimal === true -> 0 differing pixels in Minimal Motion!)
    if (!minimal) {
      const m = Math.min(w, h);
      for (let i = 0; i < 6; i++) {
        const bx = w * (0.12 + ((i * 0.163) % 0.78));
        const by = h * (0.22 + (i % 3) * 0.068);
        const mx = bx + Math.sin(time * (0.34 + i * 0.05) + i * 1.9) * m * 0.016;
        const my = by + Math.cos(time * (0.28 + i * 0.04) + i * 1.3) * m * 0.010;
        const a = 0.16 + 0.18 * (0.5 + 0.5 * Math.sin(time * 0.9 + i * 2.1));
        const r = m * (0.0026 + (i % 2) * 0.0012);
        c.globalAlpha = a;
        ellipse(c, mx, my, r * 2.2, r * 2.2, 'rgba(255, 240, 178, 0.45)');
        ellipse(c, mx, my, r, r, '#fff9d6');
      }
      c.globalAlpha = 1;
    }

    // Gentle soft sand marks indicate steady forward travel (frozen when minimal === true)
    const travel = minimal ? 0 : distance * 0.009;
    for (let i = 0; i < 9; i++) {
      const depth = mod(travel + i * 0.1097, 0.99);
      const lane = mod(i * 0.8661, 2.32) - 1.16;
      const p = project(w, h, depth, lane);
      const fade = Math.min(1, depth / 0.18, (0.99 - depth) / 0.29);
      c.globalAlpha = fade;
      ellipse(
        c, p.x, p.y,
        (2.2 + (i % 3)) * p.scale,
        1.1 * p.scale,
        i % 2 ? 'rgba(140, 102, 76, 0.14)' : 'rgba(255, 231, 193, 0.29)'
      );
    }
    c.restore();
  }

  window.dinoTrackPoint = project;
  window.drawDinoTrack = draw;
})();
