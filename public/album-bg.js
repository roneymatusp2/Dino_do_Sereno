/* Dino do Sereno — illustrated gouache backdrops for the album pages.
 *
 * API: window.SerenoAlbumBg.draw(ctx, w, h, member, page) -> true when the whole
 * background (sky, ground and setting) was painted, false otherwise so album.js can
 * keep its own fallback. The figures are drawn afterwards by album.js.
 *
 * Rules followed here:
 * - Soft, low-contrast washes; props stay at the edges (x < 18% or x > 82%) or below the
 *   feet line so they never compete with the faces in the middle of the page.
 * - Fully deterministic (seeded noise, no clock): identical on every frame, so it is
 *   safe for Movimento mínimo and for the strum animation repaint loop.
 * - Each scene is rendered once per size into an offscreen canvas and then blitted.
 */
(() => {
  'use strict';
  const TAU = Math.PI * 2;

  // Same gouache family as track.js / album.js palettes.
  const C = {
    skyMint: '#c7e8d5', skyAqua: '#c9e8e7', skyCream: '#f1e9ac', skyPeach: '#f6dcc3', skyRose: '#f5d9d6',
    sun: '#fff5cd', hillA: '#c9db95', hillB: '#a9cd88', hillC: '#9ecab0', hillD: '#c5dcac',
    leafDark: '#547d4c', leafMid: '#72a662', leafLight: '#89b86e', leafPale: '#b5d39a',
    wood: '#ad8655', woodDark: '#795d43', woodLight: '#dabe77', straw: '#e6ce93',
    water: '#9ecac4', waterLight: '#cfebce', waterDeep: '#86b8b6',
    terracotta: '#d4957a', terracottaLight: '#ecc0a6', cream: '#fbf1dc', wallWarm: '#f3e3c8',
    rose: '#efb7c2', roseLight: '#f8d7dc', roseDeep: '#d98ea0', lilac: '#cdbbe0',
    sky: '#bfe0ea', white: '#fffaf0', blue: '#a9c9e6', red: '#e59c8f', yellow: '#f6dd8a'
  };

  // Scene -> setting. Unknown names fall back to a gentle garden.
  const THEMES = {
    'Rúbia': 'jardimRosa',
    MamaeColo: 'salaColo',
    Parque: 'parque',
    'Família': 'jardim',
    Gatinhos: 'salaGatos',
    Carona: 'salaGatos',
    Tom: 'sofa',
    Nebraska: 'sofa',
    Montana: 'janela',
    'Avós': 'lago',
    'Vovô': 'lago',
    Bisa: 'lago',
    BrunoPaula: 'lago',
    WaniaErasmo: 'lago',
    'Vovó': 'trilha',
    Quintal: 'quintal',
    BelinhaBia: 'quintal',
    Tio: 'varanda',
    Lucas: 'varanda',
    LelaIlde: 'varanda',
    AriWaniaIlde: 'festa',
    Musica: 'musica',
    Livro: 'livraria',
    Dindos: 'jardim',
    Sereno: 'clareira',
    'Inês': 'jardim',
    Rodolfo: 'jardim',
    Wanessa: 'jardim',
    Veronica: 'jardim',
    Roney: 'jardim',
    Primas: 'parquinho',
    WanessaUlisses: 'estrada',
    FabioAline: 'tropical',
    TiaNikaViolao: 'bancoTrilha'
  };

  // Flower tints so the many "jardim" pages do not look identical.
  const GARDEN_TINT = {
    'Família': [C.yellow, C.white], Dindos: [C.roseDeep, C.roseLight], 'Inês': [C.lilac, C.white],
    Rodolfo: [C.yellow, C.red], Wanessa: [C.blue, C.white], Veronica: [C.roseLight, C.yellow],
    Roney: [C.blue, C.yellow]
  };

  function hash(str) {
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }
  function rng(seed) {
    let s = seed >>> 0 || 1;
    return () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };
  }
  function alpha(hex, a) {
    const n = parseInt(hex.slice(1), 16);
    return `rgba(${n >> 16 & 255},${n >> 8 & 255},${n & 255},${a})`;
  }

  // ---------- gouache primitives ----------
  // Irregular blob: several translucent passes with jittered radius -> soft painted edge.
  function blob(c, r, x, y, rx, ry, color, passes = 3, a = 0.55) {
    for (let p = 0; p < passes; p++) {
      c.fillStyle = alpha(color, a / (p * 0.35 + 1));
      c.beginPath();
      const n = 14, off = r() * TAU;
      for (let i = 0; i <= n; i++) {
        const ang = off + i / n * TAU;
        const k = 0.86 + r() * 0.22;
        const px = x + Math.cos(ang) * rx * k, py = y + Math.sin(ang) * ry * k;
        if (i === 0) c.moveTo(px, py); else c.lineTo(px, py);
      }
      c.closePath(); c.fill();
    }
  }
  function hill(c, r, w, h, y, amp, color, a = 1) {
    c.fillStyle = alpha(color, a);
    c.beginPath(); c.moveTo(0, h); c.lineTo(0, y);
    const seg = 5;
    for (let i = 1; i <= seg; i++) {
      const x0 = (i - 0.5) / seg * w, x1 = i / seg * w;
      c.quadraticCurveTo(x0, y - amp * (0.4 + r() * 0.9), x1, y + (r() - 0.5) * amp * 0.5);
    }
    c.lineTo(w, h); c.closePath(); c.fill();
  }
  function sky(c, w, h, top, bottom, horizon = 0.75) {
    const g = c.createLinearGradient(0, 0, 0, h * horizon);
    g.addColorStop(0, top); g.addColorStop(1, bottom);
    c.fillStyle = g; c.fillRect(0, 0, w, h);
  }
  function sun(c, x, y, rad) {
    const g = c.createRadialGradient(x, y, rad * 0.2, x, y, rad * 2.4);
    g.addColorStop(0, alpha(C.sun, 0.95)); g.addColorStop(0.35, alpha(C.sun, 0.55)); g.addColorStop(1, alpha(C.sun, 0));
    c.fillStyle = g; c.beginPath(); c.arc(x, y, rad * 2.4, 0, TAU); c.fill();
    c.fillStyle = alpha(C.sun, 0.9); c.beginPath(); c.arc(x, y, rad, 0, TAU); c.fill();
  }
  function cloud(c, r, x, y, s) {
    for (let i = 0; i < 4; i++) blob(c, r, x + (i - 1.5) * 18 * s, y + (i % 2 ? -6 : 2) * s, 22 * s, 13 * s, C.white, 2, 0.45);
  }
  function tree(c, r, x, base, s, tones = [C.leafDark, C.leafMid, C.leafLight]) {
    c.fillStyle = alpha(C.woodDark, 0.75);
    c.beginPath(); c.moveTo(x - 6 * s, base); c.quadraticCurveTo(x - 3 * s, base - 50 * s, x - 2 * s, base - 90 * s);
    c.lineTo(x + 3 * s, base - 90 * s); c.quadraticCurveTo(x + 4 * s, base - 50 * s, x + 7 * s, base); c.fill();
    const crown = base - 118 * s;
    blob(c, r, x, crown, 58 * s, 50 * s, tones[0], 2, 0.6);
    blob(c, r, x - 22 * s, crown + 14 * s, 36 * s, 30 * s, tones[1], 2, 0.55);
    blob(c, r, x + 20 * s, crown - 10 * s, 34 * s, 28 * s, tones[2], 2, 0.5);
    blob(c, r, x - 8 * s, crown - 22 * s, 22 * s, 16 * s, C.leafPale, 1, 0.45);
  }
  function bush(c, r, x, y, s, tone = C.leafMid, flowers = null) {
    blob(c, r, x, y, 44 * s, 26 * s, C.leafDark, 2, 0.5);
    blob(c, r, x - 10 * s, y - 6 * s, 30 * s, 18 * s, tone, 2, 0.55);
    if (flowers) for (let i = 0; i < 9; i++) {
      const fx = x + (r() - 0.5) * 70 * s, fy = y + (r() - 0.7) * 30 * s;
      dot(c, fx, fy, (2.6 + r() * 2) * s, flowers[i % flowers.length], 0.9);
    }
  }
  function dot(c, x, y, rad, color, a = 1) {
    c.fillStyle = alpha(color, a); c.beginPath(); c.arc(x, y, rad, 0, TAU); c.fill();
  }
  function flower(c, x, y, s, petal, center = C.yellow) {
    for (let i = 0; i < 5; i++) {
      const a = i / 5 * TAU;
      dot(c, x + Math.cos(a) * 3.2 * s, y + Math.sin(a) * 3.2 * s, 2.6 * s, petal, 0.9);
    }
    dot(c, x, y, 1.8 * s, center, 1);
  }
  function grassTufts(c, r, w, y0, y1, n, color = C.leafMid, avoidCenter = true) {
    c.strokeStyle = alpha(color, 0.55); c.lineWidth = 1.6; c.lineCap = 'round';
    for (let i = 0; i < n; i++) {
      const x = r() * w, y = y0 + r() * (y1 - y0);
      if (avoidCenter && x > w * 0.3 && x < w * 0.7 && y < y1 - 12) continue;
      for (let k = -1; k <= 1; k++) {
        c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + k * 3, y - 6, x + k * 5, y - 9 - r() * 4); c.stroke();
      }
    }
  }
  function plank(c, x, y, w, h, color, a = 1) { c.fillStyle = alpha(color, a); c.fillRect(x, y, w, h); }
  function roundRect(c, x, y, w, h, rad) {
    c.beginPath(); c.moveTo(x + rad, y); c.arcTo(x + w, y, x + w, y + h, rad); c.arcTo(x + w, y + h, x, y + h, rad);
    c.arcTo(x, y + h, x, y, rad); c.arcTo(x, y, x + w, y, rad); c.closePath();
  }
  function pottedPlant(c, r, x, base, s) {
    c.fillStyle = alpha(C.terracotta, 0.95);
    c.beginPath(); c.moveTo(x - 18 * s, base - 34 * s); c.lineTo(x + 18 * s, base - 34 * s); c.lineTo(x + 13 * s, base); c.lineTo(x - 13 * s, base); c.fill();
    plank(c, x - 20 * s, base - 38 * s, 40 * s, 6 * s, C.terracottaLight, 0.95);
    for (let i = 0; i < 7; i++) {
      const a = -Math.PI / 2 + (i - 3) * 0.32;
      c.save(); c.translate(x, base - 38 * s); c.rotate(a + Math.PI / 2);
      blob(c, r, 0, -34 * s, 10 * s, 28 * s, i % 2 ? C.leafMid : C.leafDark, 1, 0.8);
      c.restore();
    }
  }
  function fern(c, x, y, len, angle, color) {
    c.save(); c.translate(x, y); c.rotate(angle);
    c.strokeStyle = alpha(C.leafDark, 0.8); c.lineWidth = 1.6;
    c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(6, len * 0.5, 3, len); c.stroke();
    for (let yy = 6; yy < len; yy += 6) {
      const rad = 1 + (1 - yy / len) * 7;
      for (const side of [-1, 1]) {
        c.fillStyle = alpha(color, 0.85);
        c.beginPath(); c.ellipse(3 + side * rad * 0.8, yy, rad, 2.4, side * 0.5, 0, TAU); c.fill();
      }
    }
    c.restore();
  }
  function curtain(c, x, y, w, h, color, flip) {
    c.fillStyle = alpha(color, 0.85);
    c.beginPath(); c.moveTo(x, y);
    c.lineTo(x + w, y);
    c.quadraticCurveTo(x + w * (flip ? 0.2 : 0.8) * 0.6 + (flip ? 0 : w * 0.3), y + h * 0.55, x + (flip ? w * 0.65 : w * 0.35) , y + h);
    c.lineTo(flip ? x + w : x, y + h); c.closePath(); c.fill();
    c.strokeStyle = alpha('#ffffff', 0.35); c.lineWidth = 2;
    for (let i = 1; i < 4; i++) {
      c.beginPath(); c.moveTo(x + i * w / 4, y + 4); c.lineTo(x + i * w / 4 + (flip ? 4 : -4), y + h * 0.8); c.stroke();
    }
  }
  function windowFrame(c, x, y, w, h, outside) {
    const g = c.createLinearGradient(0, y, 0, y + h);
    g.addColorStop(0, outside[0]); g.addColorStop(1, outside[1]);
    c.fillStyle = g; c.fillRect(x, y, w, h);
    c.strokeStyle = alpha(C.white, 0.95); c.lineWidth = 7; c.strokeRect(x, y, w, h);
    c.lineWidth = 4; c.beginPath(); c.moveTo(x + w / 2, y); c.lineTo(x + w / 2, y + h); c.moveTo(x, y + h / 2); c.lineTo(x + w, y + h / 2); c.stroke();
  }
  function bunting(c, w, y, sag, colors) {
    c.strokeStyle = alpha(C.woodDark, 0.6); c.lineWidth = 1.5;
    c.beginPath(); c.moveTo(0, y); c.quadraticCurveTo(w / 2, y + sag * 2, w, y); c.stroke();
    const n = 15;
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) / n, x = t * w;
      const yy = (1 - t) * (1 - t) * y + 2 * (1 - t) * t * (y + sag * 2) + t * t * y;
      c.fillStyle = alpha(colors[i % colors.length], 0.85);
      c.beginPath(); c.moveTo(x - 11, yy); c.lineTo(x + 11, yy); c.lineTo(x, yy + 20); c.closePath(); c.fill();
    }
  }
  function note(c, x, y, s, color) {
    c.fillStyle = alpha(color, 0.7); c.strokeStyle = alpha(color, 0.7); c.lineWidth = 2 * s;
    c.beginPath(); c.ellipse(x, y, 5 * s, 3.6 * s, -0.4, 0, TAU); c.fill();
    c.beginPath(); c.moveTo(x + 4.5 * s, y - 1); c.lineTo(x + 4.5 * s, y - 20 * s); c.quadraticCurveTo(x + 10 * s, y - 16 * s, x + 12 * s, y - 10 * s); c.stroke();
  }
  function butterfly(c, x, y, s, color) {
    for (const side of [-1, 1]) {
      c.fillStyle = alpha(color, 0.8);
      c.beginPath(); c.ellipse(x + side * 4 * s, y - 2 * s, 4.5 * s, 3.4 * s, side * 0.5, 0, TAU); c.fill();
      c.beginPath(); c.ellipse(x + side * 3 * s, y + 3 * s, 3 * s, 2.4 * s, -side * 0.4, 0, TAU); c.fill();
    }
    c.fillStyle = alpha(C.woodDark, 0.8); c.fillRect(x - 0.6 * s, y - 4 * s, 1.2 * s, 9 * s);
  }
  function rainbow(c, w, h) {
    const cols = [C.red, C.yellow, C.leafPale, C.blue, C.lilac];
    c.lineWidth = 9;
    cols.forEach((col, i) => {
      c.strokeStyle = alpha(col, 0.28);
      c.beginPath(); c.arc(w * 0.5, h * 0.78, w * 0.46 - i * 9, Math.PI * 1.04, Math.PI * 1.96); c.stroke();
    });
  }
  function floorBoards(c, w, h, y, color, line) {
    plank(c, 0, y, w, h - y, color);
    c.strokeStyle = alpha(line, 0.35); c.lineWidth = 1.4;
    for (let i = 1; i < 6; i++) { const yy = y + (h - y) * (i / 6) ** 1.4; c.beginPath(); c.moveTo(0, yy); c.lineTo(w, yy); c.stroke(); }
  }
  function rug(c, x, y, rx, ry, base, trim) {
    c.fillStyle = alpha(base, 0.9); c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, TAU); c.fill();
    c.strokeStyle = alpha(trim, 0.8); c.lineWidth = 4; c.beginPath(); c.ellipse(x, y, rx * 0.84, ry * 0.72, 0, 0, TAU); c.stroke();
    c.lineWidth = 2; c.beginPath(); c.ellipse(x, y, rx * 0.62, ry * 0.48, 0, 0, TAU); c.stroke();
  }

  // Paper grain + center glow that lifts the faces off the backdrop.
  let grain = null;
  function grainTile() {
    if (grain) return grain;
    const t = document.createElement('canvas'); t.width = t.height = 96;
    const g = t.getContext('2d'), r = rng(9071);
    for (let i = 0; i < 900; i++) {
      g.fillStyle = r() < 0.5 ? 'rgba(255,255,255,.10)' : 'rgba(90,70,40,.06)';
      g.fillRect(r() * 96, r() * 96, 1 + r() * 1.5, 1 + r() * 1.5);
    }
    grain = t; return grain;
  }
  function finish(c, w, h) {
    const glow = c.createRadialGradient(w * 0.5, h * 0.42, h * 0.08, w * 0.5, h * 0.42, h * 0.62);
    glow.addColorStop(0, 'rgba(255,250,232,.42)'); glow.addColorStop(0.6, 'rgba(255,250,232,.16)'); glow.addColorStop(1, 'rgba(255,250,232,0)');
    c.fillStyle = glow; c.fillRect(0, 0, w, h);
    try { c.fillStyle = c.createPattern(grainTile(), 'repeat'); c.fillRect(0, 0, w, h); } catch (_) { /* grain is optional */ }
    const v = c.createRadialGradient(w / 2, h / 2, h * 0.45, w / 2, h / 2, h * 0.95);
    v.addColorStop(0, 'rgba(60,70,40,0)'); v.addColorStop(1, 'rgba(60,70,40,.10)');
    c.fillStyle = v; c.fillRect(0, 0, w, h);
  }

  // ---------- settings ----------
  const S = {};

  function outdoorBase(c, r, w, h, top, bottom, hills, sunPos = [0.79, 0.2]) {
    sky(c, w, h, top, bottom);
    sun(c, w * sunPos[0], h * sunPos[1], h * 0.085);
    cloud(c, r, w * 0.17, h * 0.17, 1); cloud(c, r, w * 0.6, h * 0.1, 0.7);
    hills.forEach(([y, amp, col]) => hill(c, r, w, h, h * y, amp, col));
  }

  S.jardim = (c, r, w, h, name) => {
    const tint = GARDEN_TINT[name] || [C.roseLight, C.white];
    outdoorBase(c, r, w, h, C.skyMint, C.skyCream, [[0.66, 30, C.hillD], [0.73, 26, C.hillA], [0.81, 18, C.hillB]]);
    tree(c, r, w * 0.06, h * 0.78, 1.15); tree(c, r, w * 0.95, h * 0.8, 1.05, [C.leafDark, C.leafLight, C.leafMid]);
    bush(c, r, w * 0.14, h * 0.86, 1, C.leafMid, tint); bush(c, r, w * 0.87, h * 0.88, 1.1, C.leafLight, tint);
    grassTufts(c, r, w, h * 0.8, h, 60);
    for (let i = 0; i < 16; i++) {
      const x = r() < 0.5 ? r() * w * 0.24 : w * 0.76 + r() * w * 0.24;
      flower(c, x, h * (0.88 + r() * 0.1), 0.9 + r() * 0.5, tint[i % 2]);
    }
  };

  S.jardimRosa = (c, r, w, h) => {
    outdoorBase(c, r, w, h, C.skyRose, C.skyPeach, [[0.67, 28, C.hillD], [0.75, 22, C.hillA], [0.83, 16, C.hillB]], [0.8, 0.18]);
    // Rose arch hinted only at the borders.
    for (const side of [0, 1]) {
      const x = side ? w * 0.93 : w * 0.07;
      c.strokeStyle = alpha(C.woodLight, 0.9); c.lineWidth = 7;
      c.beginPath(); c.moveTo(x, h * 0.86); c.lineTo(x, h * 0.25); c.quadraticCurveTo(x, h * 0.06, side ? w * 0.82 : w * 0.18, h * 0.03); c.stroke();
      for (let i = 0; i < 12; i++) {
        const yy = h * (0.08 + i * 0.065), xx = x + (r() - 0.5) * 34 + (i < 3 ? (side ? -1 : 1) * (3 - i) * 14 : 0);
        blob(c, r, xx, yy, 20, 14, i % 2 ? C.leafMid : C.leafDark, 1, 0.65);
        if (i % 2 === 0) { dot(c, xx + 6, yy - 3, 6, C.roseDeep, 0.85); dot(c, xx + 6, yy - 3, 3, C.roseLight, 0.9); }
      }
    }
    bush(c, r, w * 0.17, h * 0.88, 1.05, C.leafMid, [C.rose, C.roseDeep, C.white]);
    bush(c, r, w * 0.84, h * 0.89, 1.1, C.leafLight, [C.rose, C.roseLight, C.roseDeep]);
    grassTufts(c, r, w, h * 0.82, h, 50);
    for (let i = 0; i < 6; i++) dot(c, w * (0.25 + r() * 0.5), h * (0.08 + r() * 0.3), 2 + r() * 2, C.roseLight, 0.5);
  };

  S.parque = (c, r, w, h) => {
    outdoorBase(c, r, w, h, C.skyAqua, '#eef3cf', [[0.62, 22, C.hillC], [0.7, 28, C.hillD], [0.79, 16, C.hillB]], [0.5, 0.12]);
    // Distant canopy line of the tree-lined park (photo 27).
    for (let i = 0; i < 9; i++) blob(c, r, w * (i / 8), h * 0.6, 50, 26, i % 2 ? C.hillC : C.leafPale, 1, 0.55);
    tree(c, r, w * 0.03, h * 0.82, 1.4); tree(c, r, w * 0.98, h * 0.83, 1.35, [C.leafDark, C.leafLight, C.leafMid]);
    // Swing on the left edge.
    const sx = w * 0.13, top = h * 0.4, base = h * 0.84;
    c.strokeStyle = alpha(C.wood, 0.95); c.lineWidth = 6; c.lineCap = 'round';
    c.beginPath(); c.moveTo(sx - 42, base); c.lineTo(sx - 26, top); c.lineTo(sx + 26, top); c.lineTo(sx + 42, base); c.stroke();
    c.beginPath(); c.moveTo(sx - 26, top); c.lineTo(sx - 36, base); c.moveTo(sx + 26, top); c.lineTo(sx + 36, base); c.stroke();
    c.strokeStyle = alpha(C.woodDark, 0.7); c.lineWidth = 1.6;
    c.beginPath(); c.moveTo(sx - 10, top); c.lineTo(sx - 10, h * 0.7); c.moveTo(sx + 10, top); c.lineTo(sx + 10, h * 0.7); c.stroke();
    plank(c, sx - 15, h * 0.7, 30, 5, C.red, 0.9);
    // Bench on the right edge.
    const bx = w * 0.88, by = h * 0.82;
    plank(c, bx - 34, by - 26, 68, 6, C.wood); plank(c, bx - 34, by - 16, 68, 6, C.wood);
    plank(c, bx - 30, by - 10, 6, 14, C.woodDark); plank(c, bx + 24, by - 10, 6, 14, C.woodDark);
    // Sand path and dappled light.
    c.fillStyle = alpha(C.straw, 0.55);
    c.beginPath(); c.moveTo(w * 0.3, h); c.quadraticCurveTo(w * 0.45, h * 0.86, w * 0.5, h * 0.79); c.quadraticCurveTo(w * 0.55, h * 0.86, w * 0.72, h); c.fill();
    for (let i = 0; i < 14; i++) blob(c, r, r() * w, h * (0.84 + r() * 0.14), 14 + r() * 10, 4 + r() * 3, C.sun, 1, 0.3);
    grassTufts(c, r, w, h * 0.8, h, 55);
  };

  S.parquinho = (c, r, w, h) => {
    outdoorBase(c, r, w, h, '#cfe6ef', '#f5ead2', [[0.66, 24, C.hillD], [0.74, 22, C.hillA], [0.82, 14, C.hillB]], [0.16, 0.16]);
    rainbow(c, w, h);
    // Slide on the right edge.
    const x = w * 0.9, base = h * 0.85;
    c.strokeStyle = alpha(C.woodDark, 0.85); c.lineWidth = 4;
    c.beginPath(); c.moveTo(x + 18, base); c.lineTo(x + 18, h * 0.5); c.moveTo(x + 38, base); c.lineTo(x + 38, h * 0.5); c.stroke();
    for (let i = 0; i < 5; i++) { const yy = h * 0.55 + i * 18; c.beginPath(); c.moveTo(x + 18, yy); c.lineTo(x + 38, yy); c.stroke(); }
    c.strokeStyle = alpha(C.rose, 0.95); c.lineWidth = 12; c.lineCap = 'round';
    c.beginPath(); c.moveTo(x + 18, h * 0.51); c.quadraticCurveTo(x - 10, h * 0.62, x - 34, base - 6); c.stroke();
    tree(c, r, w * 0.05, h * 0.82, 1.2);
    bush(c, r, w * 0.16, h * 0.9, 0.9, C.leafLight, [C.rose, C.lilac, C.white]);
    grassTufts(c, r, w, h * 0.82, h, 50);
    butterfly(c, w * 0.12, h * 0.42, 1.3, C.lilac); butterfly(c, w * 0.86, h * 0.3, 1.1, C.rose);
    for (let i = 0; i < 12; i++) flower(c, r() < 0.5 ? r() * w * 0.22 : w * 0.78 + r() * w * 0.2, h * (0.88 + r() * 0.1), 1, i % 2 ? C.rose : C.lilac);
  };

  S.clareira = (c, r, w, h) => {
    outdoorBase(c, r, w, h, C.skyMint, '#eef0bf', [[0.64, 26, C.hillC], [0.72, 24, C.hillA], [0.8, 16, C.hillB]]);
    // Same forest as the trail: palms and ferns framing the little hero.
    for (const [x, s, flip] of [[w * 0.05, 1.2, 1], [w * 0.95, 1.1, -1]]) {
      c.strokeStyle = alpha(C.wood, 0.9); c.lineWidth = 8 * s;
      c.beginPath(); c.moveTo(x, h * 0.86); c.quadraticCurveTo(x + flip * 14, h * 0.5, x + flip * 6, h * 0.22); c.stroke();
      for (let i = 0; i < 7; i++) {
        const a = -Math.PI / 2 + (i - 3) * 0.5;
        c.save(); c.translate(x + flip * 6, h * 0.22); c.rotate(a + Math.PI / 2);
        blob(c, r, 0, -40 * s, 9 * s, 42 * s, i % 2 ? C.leafMid : C.leafDark, 1, 0.75); c.restore();
      }
    }
    for (let i = 0; i < 6; i++) fern(c, i < 3 ? w * (0.02 + i * 0.06) : w * (0.82 + (i - 3) * 0.07), h * 0.97, 52 + r() * 18, Math.PI + (r() - 0.5) * 0.9, i % 2 ? C.leafLight : C.leafMid);
    grassTufts(c, r, w, h * 0.8, h, 55);
    // Little three-toed footprints walking past the bottom edge.
    c.fillStyle = alpha(C.woodDark, 0.18);
    for (let i = 0; i < 5; i++) {
      const fx = w * (0.26 + i * 0.12), fy = h * (0.95 - (i % 2) * 0.025);
      c.beginPath(); c.ellipse(fx, fy, 6, 4, 0, 0, TAU); c.fill();
      for (const d of [-1, 0, 1]) { c.beginPath(); c.ellipse(fx + d * 5 + 3, fy - 6 + Math.abs(d) * 2, 2, 3.4, d * 0.4, 0, TAU); c.fill(); }
    }
  };

  S.trilha = (c, r, w, h) => {
    outdoorBase(c, r, w, h, C.skyMint, '#f0ecc4', [[0.63, 22, C.hillC], [0.71, 26, C.hillD], [0.8, 14, C.hillB]]);
    c.fillStyle = alpha(C.straw, 0.7);
    c.beginPath(); c.moveTo(w * 0.22, h); c.quadraticCurveTo(w * 0.42, h * 0.78, w * 0.49, h * 0.64); c.lineTo(w * 0.52, h * 0.64); c.quadraticCurveTo(w * 0.6, h * 0.78, w * 0.8, h); c.fill();
    tree(c, r, w * 0.04, h * 0.84, 1.3); tree(c, r, w * 0.17, h * 0.72, 0.7, [C.leafMid, C.leafLight, C.leafPale]);
    tree(c, r, w * 0.97, h * 0.86, 1.3, [C.leafDark, C.leafLight, C.leafMid]); tree(c, r, w * 0.84, h * 0.71, 0.65, [C.leafMid, C.leafPale, C.leafLight]);
    bush(c, r, w * 0.12, h * 0.94, 0.9, C.leafMid, [C.white, C.yellow]); bush(c, r, w * 0.9, h * 0.95, 0.9, C.leafLight, [C.roseLight, C.white]);
    grassTufts(c, r, w, h * 0.8, h, 45);
  };

  S.lago = (c, r, w, h) => {
    outdoorBase(c, r, w, h, C.skyAqua, '#eaf1d4', [[0.6, 20, C.hillC], [0.64, 16, C.hillD]], [0.78, 0.17]);
    for (let i = 0; i < 8; i++) blob(c, r, w * (i / 7), h * 0.6, 46, 22, i % 2 ? C.leafMid : C.hillC, 1, 0.5);
    // Water band behind the figures' legs.
    const g = c.createLinearGradient(0, h * 0.63, 0, h * 0.76);
    g.addColorStop(0, C.waterDeep); g.addColorStop(1, C.water);
    c.fillStyle = g; c.fillRect(0, h * 0.63, w, h * 0.14);
    c.strokeStyle = alpha(C.waterLight, 0.85); c.lineWidth = 2; c.lineCap = 'round';
    for (let i = 0; i < 18; i++) {
      const x = r() * w, y = h * (0.645 + r() * 0.11);
      c.beginPath(); c.moveTo(x, y); c.lineTo(x + 8 + r() * 18, y); c.stroke();
    }
    dot(c, w * 0.79, h * 0.68, 16, C.sun, 0.35);
    hill(c, r, w, h, h * 0.77, 10, C.hillA); hill(c, r, w, h, h * 0.84, 8, C.hillB);
    // Small pier on the right, reeds on the left.
    plank(c, w * 0.86, h * 0.71, w * 0.14, 8, C.wood); plank(c, w * 0.88, h * 0.72, 5, 24, C.woodDark); plank(c, w * 0.96, h * 0.72, 5, 24, C.woodDark);
    for (let i = 0; i < 9; i++) {
      const x = w * (0.02 + i * 0.018), top = h * (0.6 + r() * 0.06);
      c.strokeStyle = alpha(C.leafDark, 0.8); c.lineWidth = 2;
      c.beginPath(); c.moveTo(x, h * 0.8); c.quadraticCurveTo(x + 4, (top + h * 0.8) / 2, x + 2, top); c.stroke();
      if (i % 2) { c.fillStyle = alpha(C.woodDark, 0.85); c.beginPath(); c.ellipse(x + 2, top + 6, 2.6, 7, 0, 0, TAU); c.fill(); }
    }
    for (const [x, y] of [[w * 0.2, h * 0.72], [w * 0.74, h * 0.7]]) { dot(c, x, y, 7, C.leafMid, 0.8); flower(c, x + 4, y - 3, 0.6, C.roseLight); }
    grassTufts(c, r, w, h * 0.82, h, 45);
  };

  S.estrada = (c, r, w, h) => {
    outdoorBase(c, r, w, h, '#cfe7f0', '#f4ead0', [[0.6, 26, C.hillC], [0.68, 30, C.hillD], [0.78, 18, C.hillA]], [0.2, 0.18]);
    c.fillStyle = alpha('#c9c1ad', 0.9);
    c.beginPath(); c.moveTo(w * 0.18, h); c.quadraticCurveTo(w * 0.34, h * 0.78, w * 0.62, h * 0.66); c.quadraticCurveTo(w * 0.72, h * 0.62, w * 0.86, h * 0.6);
    c.lineTo(w * 0.88, h * 0.61); c.quadraticCurveTo(w * 0.7, h * 0.7, w * 0.86, h); c.fill();
    c.strokeStyle = alpha(C.white, 0.7); c.lineWidth = 3; c.setLineDash([10, 12]);
    c.beginPath(); c.moveTo(w * 0.52, h); c.quadraticCurveTo(w * 0.5, h * 0.76, w * 0.75, h * 0.635); c.stroke(); c.setLineDash([]);
    // Tiny car driving away in the distance.
    const cx = w * 0.84, cy = h * 0.6;
    roundRect(c, cx - 12, cy - 8, 24, 8, 3); c.fillStyle = alpha(C.red, 0.9); c.fill();
    roundRect(c, cx - 7, cy - 13, 14, 6, 3); c.fill();
    dot(c, cx - 7, cy, 2.6, C.woodDark); dot(c, cx + 7, cy, 2.6, C.woodDark);
    // Fence posts at the edges.
    for (let i = 0; i < 4; i++) { plank(c, w * 0.02 + i * 26, h * 0.74 - i * 4, 5, 34, C.wood); plank(c, w * 0.95 - i * 26, h * 0.76 - i * 4, 5, 34, C.wood); }
    plank(c, 0, h * 0.77, w * 0.17, 4, C.woodLight); plank(c, w * 0.83, h * 0.79, w * 0.17, 4, C.woodLight);
    tree(c, r, w * 0.12, h * 0.66, 0.6, [C.leafMid, C.leafLight, C.leafPale]);
    grassTufts(c, r, w, h * 0.82, h, 40);
  };

  S.tropical = (c, r, w, h) => {
    outdoorBase(c, r, w, h, '#c4e6e3', '#f8e5bf', [[0.66, 20, C.hillC], [0.74, 24, C.hillA], [0.82, 14, C.hillB]], [0.5, 0.14]);
    for (const [x, s, flip] of [[w * 0.07, 1.3, 1], [w * 0.93, 1.25, -1], [w * 0.17, 0.75, 1]]) {
      c.strokeStyle = alpha(C.wood, 0.95); c.lineWidth = 7 * s;
      const top = h * (0.86 - 0.62 * s / 1.3);
      c.beginPath(); c.moveTo(x, h * 0.88); c.quadraticCurveTo(x + flip * 18 * s, (top + h * 0.88) / 2, x + flip * 8 * s, top); c.stroke();
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * TAU;
        c.save(); c.translate(x + flip * 8 * s, top); c.rotate(a);
        blob(c, r, 0, -34 * s, 8 * s, 36 * s, i % 2 ? C.leafMid : C.leafDark, 1, 0.75); c.restore();
      }
    }
    for (const [x, y] of [[w * 0.12, h * 0.9], [w * 0.86, h * 0.9], [w * 0.22, h * 0.95]]) {
      bush(c, r, x, y, 0.8, C.leafMid);
      for (let k = 0; k < 3; k++) flower(c, x + (k - 1) * 18, y - 10 - k * 3, 1.6, C.red, C.yellow);
    }
    grassTufts(c, r, w, h * 0.82, h, 45);
  };

  // Indoor settings ----------------------------------------------------
  function wall(c, w, h, top, bottom, floorY) {
    const g = c.createLinearGradient(0, 0, 0, floorY);
    g.addColorStop(0, top); g.addColorStop(1, bottom);
    c.fillStyle = g; c.fillRect(0, 0, w, floorY);
    plank(c, 0, floorY - 10, w, 10, C.white, 0.6);
  }

  S.salaColo = (c, r, w, h) => {
    const floorY = h * 0.72;
    wall(c, w, h, '#f6e4cc', '#f1d6bc', floorY);
    // Warm afternoon window on the left with sheer curtains (photo 24 coziness).
    windowFrame(c, w * 0.02, h * 0.1, w * 0.17, h * 0.42, [C.skyAqua, '#f5efcf']);
    curtain(c, 0, h * 0.06, w * 0.07, h * 0.56, C.terracottaLight, false);
    curtain(c, w * 0.16, h * 0.06, w * 0.06, h * 0.56, C.terracottaLight, true);
    const beam = c.createLinearGradient(w * 0.1, 0, w * 0.45, h);
    beam.addColorStop(0, 'rgba(255,245,205,.35)'); beam.addColorStop(1, 'rgba(255,245,205,0)');
    c.fillStyle = beam; c.beginPath(); c.moveTo(w * 0.04, h * 0.12); c.lineTo(w * 0.19, h * 0.12); c.lineTo(w * 0.62, h); c.lineTo(w * 0.2, h); c.fill();
    // Little framed sun drawing + plant on the right.
    plank(c, w * 0.86, h * 0.16, 52, 42, C.woodLight); plank(c, w * 0.86 + 5, h * 0.16 + 5, 42, 32, C.cream);
    dot(c, w * 0.86 + 26, h * 0.16 + 20, 8, C.yellow, 0.9);
    floorBoards(c, w, h, floorY, '#e2c296', C.woodDark);
    pottedPlant(c, r, w * 0.92, h * 0.86, 1.15);
    rug(c, w * 0.5, h * 0.87, w * 0.36, h * 0.09, C.terracotta, C.cream);
  };

  S.salaGatos = (c, r, w, h) => {
    const floorY = h * 0.68;
    wall(c, w, h, '#e4efe3', '#eef0dc', floorY);
    windowFrame(c, w * 0.8, h * 0.1, w * 0.17, h * 0.38, [C.skyMint, '#f5efcf']);
    curtain(c, w * 0.77, h * 0.06, w * 0.06, h * 0.5, C.hillC, false);
    curtain(c, w * 0.95, h * 0.06, w * 0.05, h * 0.5, C.hillC, true);
    pottedPlant(c, r, w * 0.07, h * 0.8, 1.05);
    floorBoards(c, w, h, floorY, '#e8d1a8', C.woodDark);
    rug(c, w * 0.5, h * 0.86, w * 0.38, h * 0.1, '#a9cfc6', C.white);
    // Toy mouse + ball of yarn at the edges.
    dot(c, w * 0.86, h * 0.9, 9, C.rose, 0.9);
    c.strokeStyle = alpha(C.roseDeep, 0.7); c.lineWidth = 1.4; c.beginPath(); c.arc(w * 0.86, h * 0.9, 6, 0.3, 4); c.stroke();
    c.beginPath(); c.moveTo(w * 0.86 - 8, h * 0.92); c.quadraticCurveTo(w * 0.8, h * 0.96, w * 0.76, h * 0.93); c.stroke();
  };

  S.sofa = (c, r, w, h) => {
    const floorY = h * 0.74;
    wall(c, w, h, '#f1e6d2', '#efe0c4', floorY);
    floorBoards(c, w, h, floorY, '#e3c9a0', C.woodDark);
    // Wide soft sofa behind the cat.
    roundRect(c, w * 0.06, h * 0.42, w * 0.88, h * 0.36, 26); c.fillStyle = alpha('#b9cfae', 0.95); c.fill();
    roundRect(c, w * 0.02, h * 0.52, w * 0.11, h * 0.3, 18); c.fillStyle = alpha('#a8c39c', 1); c.fill();
    roundRect(c, w * 0.87, h * 0.52, w * 0.11, h * 0.3, 18); c.fill();
    roundRect(c, w * 0.12, h * 0.66, w * 0.76, h * 0.12, 14); c.fillStyle = alpha('#c8dbbd', 1); c.fill();
    plank(c, w * 0.1, h * 0.8, 10, 14, C.woodDark); plank(c, w * 0.88, h * 0.8, 10, 14, C.woodDark);
    // Cushions only at the corners.
    roundRect(c, w * 0.12, h * 0.5, 62, 48, 14); c.fillStyle = alpha(C.yellow, 0.9); c.fill();
    roundRect(c, w * 0.78, h * 0.5, 62, 48, 14); c.fillStyle = alpha(C.terracottaLight, 0.95); c.fill();
    pottedPlant(c, r, w * 0.95, h * 0.98, 0.7);
  };

  S.janela = (c, r, w, h) => {
    const floorY = h * 0.76;
    wall(c, w, h, '#efe7d6', '#ece0c8', floorY);
    // Big window with garden outside, the cat bed sits on the sill (photo 05).
    windowFrame(c, w * 0.18, h * 0.06, w * 0.64, h * 0.6, [C.skyAqua, '#eef3cf']);
    c.save(); c.beginPath(); c.rect(w * 0.18, h * 0.06, w * 0.64, h * 0.6); c.clip();
    hill(c, r, w, h, h * 0.5, 20, C.hillD, 0.8); tree(c, r, w * 0.26, h * 0.62, 0.7); tree(c, r, w * 0.76, h * 0.64, 0.6, [C.leafMid, C.leafLight, C.leafPale]);
    c.restore();
    c.strokeStyle = alpha(C.white, 0.95); c.lineWidth = 7; c.strokeRect(w * 0.18, h * 0.06, w * 0.64, h * 0.6);
    curtain(c, w * 0.1, h * 0.02, w * 0.12, h * 0.7, C.roseLight, false);
    curtain(c, w * 0.78, h * 0.02, w * 0.12, h * 0.7, C.roseLight, true);
    plank(c, w * 0.14, h * 0.66, w * 0.72, 12, C.white, 0.95);
    floorBoards(c, w, h, floorY, '#e3c9a0', C.woodDark);
    pottedPlant(c, r, w * 0.07, h * 0.94, 0.9);
  };

  S.musica = (c, r, w, h) => {
    const floorY = h * 0.73;
    wall(c, w, h, '#f6e2d8', '#f2dccb', floorY);
    curtain(c, 0, 0, w * 0.1, h * 0.7, C.roseLight, false);
    curtain(c, w * 0.9, 0, w * 0.1, h * 0.7, C.roseLight, true);
    floorBoards(c, w, h, floorY, '#e0bf92', C.woodDark);
    // Standing lamp on the right edge.
    const lx = w * 0.88;
    plank(c, lx - 2, h * 0.3, 4, h * 0.55, C.woodDark);
    c.fillStyle = alpha(C.yellow, 0.95); c.beginPath(); c.moveTo(lx - 24, h * 0.31); c.lineTo(lx + 24, h * 0.31); c.lineTo(lx + 14, h * 0.2); c.lineTo(lx - 14, h * 0.2); c.fill();
    const lg = c.createRadialGradient(lx, h * 0.3, 4, lx, h * 0.3, 110);
    lg.addColorStop(0, 'rgba(255,240,190,.45)'); lg.addColorStop(1, 'rgba(255,240,190,0)'); c.fillStyle = lg; c.fillRect(lx - 110, h * 0.3 - 110, 220, 220);
    // Pink notes floating above the edges (the pink guitar).
    note(c, w * 0.14, h * 0.24, 1.3, C.roseDeep); note(c, w * 0.08, h * 0.44, 1, C.rose);
    note(c, w * 0.8, h * 0.14, 1.1, C.roseDeep); note(c, w * 0.94, h * 0.5, 0.9, C.rose);
    rug(c, w * 0.5, h * 0.87, w * 0.36, h * 0.09, C.roseLight, C.white);
  };

  S.livraria = (c, r, w, h) => {
    const floorY = h * 0.74;
    wall(c, w, h, '#f2ead6', '#ece0c3', floorY);
    floorBoards(c, w, h, floorY, '#dcbb8c', C.woodDark);
    const spines = [C.red, C.blue, C.yellow, C.leafMid, C.lilac, C.terracotta, C.hillC, C.rose];
    for (const x0 of [0, w * 0.83]) {
      const sw = w * 0.17;
      plank(c, x0, h * 0.04, sw, h * 0.78, C.wood);
      for (let s = 0; s < 5; s++) {
        const y = h * (0.08 + s * 0.145);
        plank(c, x0 + 6, y, sw - 12, h * 0.12, '#8a6a49');
        let x = x0 + 9;
        while (x < x0 + sw - 14) {
          const bw = 6 + r() * 7, bh = h * (0.08 + r() * 0.035);
          plank(c, x, y + h * 0.12 - bh, bw, bh, spines[Math.floor(r() * spines.length)], 0.92);
          x += bw + 1.5;
        }
        plank(c, x0 + 4, y + h * 0.12, sw - 8, 4, C.woodDark);
      }
    }
    // Celebration bunting for the book launch (photo 19).
    bunting(c, w, h * 0.05, 14, [C.yellow, C.blue, C.rose, C.leafLight]);
    rug(c, w * 0.5, h * 0.88, w * 0.3, h * 0.07, '#cfd9b6', C.white);
  };

  S.quintal = (c, r, w, h, name) => {
    sky(c, w, h, C.skyMint, C.skyCream);
    sun(c, w * 0.78, h * 0.18, h * 0.07);
    // Courtyard wall + pergola with hanging ferns (photo 16 / 26).
    plank(c, 0, h * 0.42, w, h * 0.3, '#ecd9b6');
    for (let i = 0; i < 12; i++) plank(c, i * w / 12 + 2, h * 0.42, 1.5, h * 0.3, C.woodLight, 0.5);
    hill(c, r, w, h, h * 0.71, 10, C.hillA); hill(c, r, w, h, h * 0.8, 8, C.hillB);
    plank(c, w * 0.035, 0, 11, h * 0.74, C.wood); plank(c, w * 0.935, 0, 11, h * 0.74, C.wood);
    plank(c, 0, h * 0.15, w, 14, C.woodDark);
    for (let i = 0; i < 10; i++) plank(c, i * w / 9 - 4, h * 0.13, 8, 6, C.wood);
    for (const x of [w * 0.09, w * 0.91]) for (let leaf = 0; leaf < 9; leaf++) fern(c, x, h * 0.19, 54 + 10 * Math.cos(leaf * 2), (leaf - 4) * 0.22, leaf % 2 ? C.leafMid : C.leafLight);
    pottedPlant(c, r, w * 0.06, h * 0.86, 0.9); pottedPlant(c, r, w * 0.94, h * 0.87, 0.95);
    if (name === 'BelinhaBia') {
      // Belinha's starry dress echoed as tiny blue stars at the top corners.
      for (const [x, y] of [[w * 0.2, h * 0.06], [w * 0.28, h * 0.1], [w * 0.74, h * 0.07], [w * 0.82, h * 0.05]]) {
        c.fillStyle = alpha(C.blue, 0.85); c.beginPath();
        for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rad = i % 2 ? 3 : 7; c.lineTo(x + Math.cos(a) * rad, y + Math.sin(a) * rad); }
        c.closePath(); c.fill();
      }
    }
    grassTufts(c, r, w, h * 0.82, h, 40);
  };

  S.varanda = (c, r, w, h, name) => {
    sky(c, w, h, C.skyAqua, '#f2eccb', 0.6);
    hill(c, r, w, h, h * 0.5, 20, C.hillD); hill(c, r, w, h, h * 0.56, 16, C.hillA);
    for (let i = 0; i < 7; i++) blob(c, r, w * (i / 6), h * 0.5, 40, 22, i % 2 ? C.leafMid : C.hillC, 1, 0.5);
    // Porch roof edge, columns and railing (railing sits behind the legs only).
    plank(c, 0, 0, w, h * 0.07, C.woodLight); plank(c, 0, h * 0.07, w, 6, C.woodDark, 0.8);
    plank(c, w * 0.02, 0, 16, h * 0.8, C.cream); plank(c, w * 0.953, 0, 16, h * 0.8, C.cream);
    floorBoards(c, w, h, h * 0.74, '#d9b98a', C.woodDark);
    plank(c, 0, h * 0.58, w, 7, C.white, 0.9);
    for (let x = 12; x < w; x += 22) plank(c, x, h * 0.6, 5, h * 0.14, C.white, Math.abs(x - w / 2) < w * 0.3 ? 0.5 : 0.75);
    plank(c, 0, h * 0.73, w, 4, C.white, 0.9);
    // Hanging plants under the roof, at the corners.
    for (const x of [w * 0.12, w * 0.88]) {
      c.strokeStyle = alpha(C.woodDark, 0.6); c.lineWidth = 1.2;
      c.beginPath(); c.moveTo(x - 8, h * 0.08); c.lineTo(x, h * 0.2); c.lineTo(x + 8, h * 0.08); c.stroke();
      plank(c, x - 12, h * 0.2, 24, 12, C.terracotta);
      for (let k = 0; k < 6; k++) fern(c, x, h * 0.22, 30 + k * 4, (k - 2.5) * 0.35, k % 2 ? C.leafMid : C.leafLight);
    }
    pottedPlant(c, r, w * 0.08, h * 0.95, 0.95);
    if (name === 'Lucas') { dot(c, w * 0.9, h * 0.92, 10, C.rose, 0.9); }
    else if (name === 'LelaIlde') { pottedPlant(c, r, w * 0.92, h * 0.95, 0.85); for (let k = 0; k < 4; k++) flower(c, w * 0.92 + (k - 1.5) * 10, h * 0.62 - k % 2 * 8, 1.1, C.blue); }
    else pottedPlant(c, r, w * 0.92, h * 0.95, 0.85);
  };

  S.festa = (c, r, w, h, name) => {
    S.varanda(c, r, w, h, name);
    bunting(c, w, h * 0.09, 16, [C.yellow, C.blue, C.rose, C.leafLight, C.terracottaLight]);
  };

  S.bancoTrilha = (c, r, w, h) => {
    // Trailside clearing with warm afternoon light, soft bench behind the feet line, and gentle music notes at the borders.
    outdoorBase(c, r, w, h, C.skyMint, '#f6e7c4', [[0.62, 22, C.hillC], [0.7, 24, C.hillD], [0.79, 14, C.hillB]], [0.8, 0.16]);
    // Forest trail winding off to the left horizon.
    c.fillStyle = alpha(C.straw, 0.68);
    c.beginPath();
    c.moveTo(w * 0.12, h);
    c.quadraticCurveTo(w * 0.34, h * 0.78, w * 0.44, h * 0.64);
    c.lineTo(w * 0.5, h * 0.64);
    c.quadraticCurveTo(w * 0.6, h * 0.78, w * 0.86, h);
    c.fill();
    // Framing trees at the outer edges only (clear center for Tia Nika & guitar).
    tree(c, r, w * 0.05, h * 0.84, 1.3);
    tree(c, r, w * 0.18, h * 0.72, 0.68, [C.leafMid, C.leafLight, C.leafPale]);
    tree(c, r, w * 0.95, h * 0.85, 1.28, [C.leafDark, C.leafLight, C.leafMid]);
    tree(c, r, w * 0.83, h * 0.71, 0.64, [C.leafMid, C.leafPale, C.leafLight]);
    // Low wooden trailside bench silhouette tucked softly behind the figure's lower body.
    const bx = w * 0.5, by = h * 0.83;
    plank(c, bx - 96, by - 40, 192, 9, C.woodLight, 0.72);
    plank(c, bx - 96, by - 27, 192, 9, C.wood, 0.78);
    plank(c, bx - 102, by - 12, 204, 10, C.wood, 0.85);
    plank(c, bx - 84, by - 42, 8, 52, C.woodDark, 0.75);
    plank(c, bx + 76, by - 42, 8, 52, C.woodDark, 0.75);
    // Warm dappled sun patches + wildflowers at the borders.
    for (let i = 0; i < 10; i++) blob(c, r, r() * w, h * (0.85 + r() * 0.12), 16 + r() * 10, 4 + r() * 3, C.sun, 1, 0.28);
    bush(c, r, w * 0.11, h * 0.93, 0.95, C.leafMid, [C.yellow, C.roseLight, C.white]);
    bush(c, r, w * 0.9, h * 0.93, 0.95, C.leafLight, [C.terracottaLight, C.yellow, C.white]);
    grassTufts(c, r, w, h * 0.82, h, 46);
    for (let i = 0; i < 10; i++) {
      const x = i < 5 ? w * (0.04 + r() * 0.19) : w * (0.77 + r() * 0.19);
      flower(c, x, h * (0.89 + r() * 0.09), 0.9 + r() * 0.4, i % 2 ? C.yellow : C.terracottaLight);
    }
    // Delicate acoustic notes drifting near the upper outer corners.
    note(c, w * 0.13, h * 0.24, 1.15, C.terracotta);
    note(c, w * 0.2, h * 0.15, 0.9, C.wood);
    note(c, w * 0.86, h * 0.27, 1.1, C.terracotta);
    note(c, w * 0.91, h * 0.17, 0.85, C.wood);
  };

  S.jardimDefault = S.jardim;

  // ---------- public API ----------
  const SHARP = 2;       // pixels por unidade, para a página ficar nítida no tablet
  const CACHE_MAX = 4;   // só as páginas vizinhas ficam na memória
  const cache = new Map();
  function themeOf(name) { return THEMES[name] || 'jardim'; }

  function render(w, h, name) {
    const canvas = document.createElement('canvas');
    canvas.width = w * SHARP; canvas.height = h * SHARP;
    const c = canvas.getContext('2d');
    c.scale(SHARP, SHARP);
    const theme = themeOf(name);
    const r = rng(hash(theme + ':' + name));
    c.save(); c.lineCap = 'round'; c.lineJoin = 'round';
    (S[theme] || S.jardim)(c, r, w, h, name);
    c.restore();
    finish(c, w, h);
    return canvas;
  }

  function draw(ctx, w, h, member, page) {
    try {
      const name = typeof member === 'string' ? member : member?.name;
      if (!ctx || !name || !(w > 0) || !(h > 0)) return false;
      const key = name + '@' + w + 'x' + h;
      let art = cache.get(key);
      if (!art) {
        art = render(w, h, name);
        cache.set(key, art);
        while (cache.size > CACHE_MAX) cache.delete(cache.keys().next().value);
      }
      ctx.drawImage(art, 0, 0, w, h);
      return true;
    } catch (err) {
      return false;
    }
  }

  window.SerenoAlbumBg = {
    draw,
    themeOf,
    has: name => Object.prototype.hasOwnProperty.call(THEMES, name),
    themes: Object.freeze({ ...THEMES })
  };
})();
