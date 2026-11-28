/* Família — Levas 2 e 3 (fotos 26 e 28–36): sete novas cenas de encontro para a pista e o álbum.
 * Origem (x, y) no centro dos pés, mesma convenção de people.js / parentes.js / casais.js.
 * draw(ctx, x, y, s, name, t, opts) → true quando a cena é desta casa; false caso contrário.
 * t === 0 (álbum, aviso #face e Movimento mínimo) → 100% estático. opts.closeup → bustos para o #face 110×110.
 */
(() => {
  'use strict';
  const N = 'assets/familia-novos/', F = 'assets/familia/';
  // bodyH = altura do quadro 280×380 na escala 1 (pés em 0.965·bodyH). Crianças menores, adolescente quase adulta.
  const SPRITES = {
    Belinha:   { bust: N + 'belinha-retrato.webp',     body: N + 'belinha-corpo.webp',     bodyH: 84,  bustSize: 108, bustOffsetY: 106, phase: 0.2, kid: true },
    PrimaBia:  { bust: N + 'prima-bia-retrato.webp',   body: N + 'prima-bia-corpo.webp',   bodyH: 107, bustSize: 112, bustOffsetY: 109, phase: 1.3 },
    Valentina: { bust: N + 'valentina-retrato.webp',   body: N + 'valentina-corpo.webp',   bodyH: 78,  bustSize: 108, bustOffsetY: 106, phase: 0.5, kid: true },
    Isabela:   { bust: N + 'isabela-retrato.webp',     body: N + 'isabela-corpo.webp',     bodyH: 89,  bustSize: 108, bustOffsetY: 106, phase: 1.7, kid: true },
    Ulisses:   { bust: N + 'tio-ulisses-retrato.webp', body: N + 'tio-ulisses-corpo.webp', bodyH: 116, bustSize: 112, bustOffsetY: 109, phase: 0.9 },
    Lela:      { bust: N + 'tia-lela-retrato.webp',    body: N + 'tia-lela-corpo.webp',    bodyH: 108, bustSize: 112, bustOffsetY: 109, phase: 0.4 },
    Fabio:     { bust: N + 'tio-fabio-retrato.webp',   body: N + 'tio-fabio-corpo.webp',   bodyH: 117, bustSize: 112, bustOffsetY: 109, phase: 0.1 },
    Aline:     { bust: N + 'tia-aline-retrato.webp',   body: N + 'tia-aline-corpo.webp',   bodyH: 111, bustSize: 112, bustOffsetY: 109, phase: 1.2 },
    Ari:       { bust: N + 'tio-ari-retrato.webp',     body: N + 'tio-ari-corpo.webp',     bodyH: 115, bustSize: 112, bustOffsetY: 109, phase: 0.7 },
    // Sprites já aprovados da casa `familia` (reuso, mesma pessoa em todas as cenas)
    Wanessa:   { bust: F + 'tia-wanessa-retrato.webp', body: F + 'tia-wanessa-corpo.webp', bodyH: 110, bustSize: 112, bustOffsetY: 109, phase: 1.6 },
    Ilde:      { bust: F + 'til-ilde-retrato.webp',    body: F + 'til-ilde-corpo.webp',    bodyH: 115, bustSize: 112, bustOffsetY: 109, phase: 0.3 },
    Wania:     { bust: F + 'vovo-12-retrato.webp',     body: F + 'vovo-12-corpo.webp',     bodyH: 111, bustSize: 112, bustOffsetY: 109, phase: 1.1 },
    Erasmo:    { bust: F + 'vovo-lago-retrato.webp',   body: F + 'vovo-lago-corpo.webp',   bodyH: 115, bustSize: 112, bustOffsetY: 109, phase: 0.4 },
    Sereno:    { bust: F + 'sereno-retrato.webp',      body: F + 'sereno-corpo.webp',      bodyH: 92,  bustSize: 108, bustOffsetY: 106, phase: 1.4, kid: true }
  };

  // Cores de fallback (enquanto o WebP carrega a partida segue jogável com silhuetas guache simples).
  const TINT = {
    Belinha: ['#2f3f6e', '#7a5238', '#f0c4a0'], PrimaBia: ['#4a4d55', '#4b3328', '#e6b896'],
    Valentina: ['#7da3c8', '#c9a46a', '#f2c9a8'], Isabela: ['#f4f1ea', '#b98d5c', '#f1c7a4'],
    Ulisses: ['#2c2c30', '#5a4a40', '#e2ad8c'], Lela: ['#a9c8e2', '#e8dcc0', '#f0c4a6'],
    Fabio: ['#a8dcc0', '#4b3a2f', '#ecbc9a'], Aline: ['#d9c58e', '#6b4d36', '#eec1a0'],
    Ari: ['#a9cbe6', '#5b4536', '#dca582'], Wanessa: ['#3a3d52', '#383338', '#dfac8e'],
    Ilde: ['#d8a98a', '#e1d9ca', '#c5997c'], Wania: ['#d9c9ad', '#3a3134', '#e3b08f'],
    Erasmo: ['#34405e', '#c9c9c4', '#d9a483'], Sereno: ['#d9dcdc', '#7a5236', '#f1c4a2']
  };

  // Cenas: [nome, dx, dy, escala, atraso de fase] na ordem de desenho (fundo → frente).
  const SCENES = {
    // Foto 26 — Belinha à frente/esquerda, Prima Bia à direita (mais alta, um passo atrás)
    BelinhaBia: {
      body: [['PrimaBia', 19, -3, .93, .6], ['Belinha', -19, 2, .95, 0]],
      face: [['Belinha', -23, -12, .76], ['PrimaBia', 24, -16, .72]]
    },
    // Foto 28 — Valentina (tiara de unicórnio) à esquerda, Isabela (boné rosa) à direita
    Primas: {
      body: [['Valentina', -21, 0, .97, 0], ['Isabela', 21, 0, .97, .7]],
      face: [['Valentina', -23, -13, .76], ['Isabela', 23, -13, .76]]
    },
    // Foto 29 — Vovó Wania com o Sereno junto, Vovô Erasmo à direita
    WaniaErasmo: {
      body: [['Wania', -25, -2, .90, 0], ['Erasmo', 25, -3, .92, .6], ['Sereno', -2, 3, .62, 1]],
      face: [['Wania', -22, -20, .66], ['Erasmo', 22, -20, .66], ['Sereno', 0, 4, .62]]
    },
    // Fotos 30–32 — Tia Wanessa à esquerda, Tio Ulisses à direita
    WanessaUlisses: {
      body: [['Ulisses', 24, -2, .92, .6], ['Wanessa', -24, 0, .92, 0]],
      face: [['Wanessa', -24, -14, .75], ['Ulisses', 24, -14, .75]]
    },
    // Foto 33 — Tia Lela à esquerda, Tio Ilde à direita
    LelaIlde: {
      body: [['Ilde', 24, -2, .92, .6], ['Lela', -24, 0, .92, 0]],
      face: [['Lela', -24, -14, .75], ['Ilde', 24, -14, .75]]
    },
    // Foto 34 — Tio Fábio à esquerda, Tia Aline à direita
    FabioAline: {
      body: [['Fabio', -23, -2, .92, 0], ['Aline', 23, 0, .91, .6]],
      face: [['Fabio', -24, -14, .75], ['Aline', 24, -14, .75]]
    },
    // Foto 36 — Tio Ari à esquerda, Vovó Wania ao centro, Tio Ilde à direita
    AriWaniaIlde: {
      body: [['Ari', -33, -3, .86, 0], ['Ilde', 33, -3, .86, .9], ['Wania', 0, 1, .84, .45]],
      face: [['Ari', -22, -20, .66], ['Ilde', 22, -20, .66], ['Wania', 0, 4, .62]]
    }
  };
  const NAMES = Object.keys(SCENES);

  function loader() { const l = window.SerenoAssets; return l && typeof l.get === 'function' ? l : null; }

  function preload() {
    const l = window.SerenoAssets;
    if (!l || typeof l.preload !== 'function') return Promise.resolve([]);
    const paths = [];
    for (const k of Object.keys(SPRITES)) paths.push(SPRITES[k].bust, SPRITES[k].body);
    return l.preload(paths);
  }

  function shadow(c, rx) {
    c.beginPath(); c.ellipse(0, -1, rx, 3.6, 0, 0, Math.PI * 2);
    c.fillStyle = 'rgba(35,78,62,.17)'; c.fill();
  }

  // Silhueta guache mínima (só enquanto o sprite não chegou): corpo arredondado, cabeça, cabelo.
  function fallback(c, who, closeup, t) {
    const [top, hair, skin] = TINT[who] || ['#9ab', '#544', '#e9b99a'];
    const kid = SPRITES[who] && SPRITES[who].kid;
    const k = kid ? .78 : 1;
    c.save(); c.scale(k, k);
    if (!closeup && t !== 0) c.rotate(Math.sin(t * 1.9 + SPRITES[who].phase) * .024);
    if (closeup) {
      c.beginPath(); c.ellipse(0, -18, 40, 26, 0, Math.PI, 0); c.fillStyle = top; c.fill();
      c.beginPath(); c.ellipse(0, -62, 27, 31, 0, 0, Math.PI * 2); c.fillStyle = skin; c.fill();
      c.beginPath(); c.ellipse(0, -76, 29, 20, 0, Math.PI, 0); c.fillStyle = hair; c.fill();
    } else {
      shadow(c, 18);
      c.fillStyle = '#4a4140'; c.fillRect(-9, -36, 7, 34); c.fillRect(2, -36, 7, 34);
      c.beginPath(); c.roundRect(-16, -72, 32, 40, 12); c.fillStyle = top; c.fill();
      c.beginPath(); c.arc(0, -86, 13, 0, Math.PI * 2); c.fillStyle = skin; c.fill();
      c.beginPath(); c.ellipse(0, -92, 14, 9, 0, Math.PI, 0); c.fillStyle = hair; c.fill();
    }
    c.restore();
  }

  function person(c, x, y, s, who, t, closeup) {
    const spec = SPRITES[who];
    const l = loader();
    const img = l && l.get(closeup ? spec.bust : spec.body);
    c.save();
    c.translate(x, y);
    c.scale(s, s);
    if (!img) { fallback(c, who, closeup, t); c.restore(); return; }
    c.imageSmoothingEnabled = true;
    c.imageSmoothingQuality = 'high';
    if (closeup) {
      const sz = spec.bustSize, w = sz * (img.naturalWidth / img.naturalHeight);
      c.drawImage(img, -w * 0.5, -spec.bustOffsetY, w, sz);
    } else {
      const moving = t !== 0;
      const h = spec.bodyH, w = h * (img.naturalWidth / img.naturalHeight);
      shadow(c, spec.kid ? 17 : 21);
      if (moving) {
        // Gesto vivo e sutil: balanço de aceno a partir dos pés + respiração; crianças dão um pulinho leve.
        const p = t + spec.phase;
        const sway = Math.sin(p * 1.9) * (spec.kid ? 0.03 : 0.024);
        const breath = Math.sin(p * 2.5) * 0.012;
        if (spec.kid) c.translate(0, -Math.max(0, Math.sin(p * 2.2)) * 1.4);
        c.rotate(sway);
        c.scale(1 - breath * 0.45, 1 + breath);
      }
      c.drawImage(img, -w * 0.5, -h * 0.965, w, h);
    }
    c.restore();
  }

  function draw(c, x, y, s = 1, name = 'BelinhaBia', t = 0, opts) {
    const scene = SCENES[name];
    if (!scene) return false;
    const closeup = Boolean(opts && opts.closeup);
    const list = closeup ? scene.face : scene.body;
    for (const [who, dx, dy, z, lag = 0] of list) {
      person(c, x + dx * s, y + dy * s, s * z, who, closeup || t === 0 ? 0 : t + lag, closeup);
    }
    return true;
  }

  preload();
  window.SerenoNovosParentes = { draw, preload, names: NAMES, has: n => Object.prototype.hasOwnProperty.call(SCENES, n) };
})();
