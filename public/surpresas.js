/* Desenhos dos desafios (window.SerenoSurpresas): o que aparece no meio da pista (bolhas, poça, cogumelo,
 * frutas, tronco comprido e ovo), o ovo e os filhotes que correm junto, os efeitos de cada toque e as figuras
 * do cartão da missão e do caderno.
 *
 * Aqui só se desenha: quem decide o que aparece é missoes.js, e quem junta tudo é game.js. As medidas estão em
 * unidades do jogo, com o pé em (0, 0). No Movimento mínimo tudo aparece parado. */
(() => {
  'use strict';

  const TAU = Math.PI * 2;
  const clamp = (n, a, b) => Math.min(b, Math.max(a, n));
  const smooth = p => { const t = clamp(p, 0, 1); return t * t * (3 - 2 * t); };
  const mix = (a, b, t) => a + (b - a) * t;

  // --- Imagens: [arquivo, x, y, largura, altura] ---
  const TRAIL = {
    cogumelo: ['assets/trilha/cogumelo.webp', -48, -68, 96, 76],
    poca: ['assets/trilha/poca.webp', -56, -19, 112, 38],
    bolha: ['assets/trilha/bolha.webp', -25, -25, 50, 50],
    ninho: ['assets/trilha/ninho.webp', -36, -22, 72, 32]
  };
  const FRUIT = { file: 'assets/trilha/frutas.webp', order: ['morango', 'banana', 'uva', 'laranja', 'melancia'], w: 44, h: 46, foot: 43.5, px: 3 };
  const FRUIT_COLOR = { morango: '#f4515a', banana: '#ffd640', uva: '#9a62d2', laranja: '#fb962a', melancia: '#f4525c' };
  const TRUNK = { file: 'assets/trilha/tronco.webp', top: -50, w: 300, h: 58, cap: 48, px: 2.5 };
  // Cada filhote tem um arquivo: oito passos, o pulo e o parado (128 px cada), o retrato e o ovo
  const BABY = {
    file: id => 'assets/filhotes/' + id + '.webp',
    cell: 128, cols: 5, footX: 64, footY: 112, px: .736, air: 8, idle: 9,
    portrait: { x: 0, y: 256, w: 264, h: 256, footX: 128, footY: 232, px: 1.44 },
    egg: { x: 266, y: 376, w: 100, h: 132, left: -19.2, top: -48.5, px: 2.6 },
    size: .45   // altura do filhote em relação ao dino grande
  };
  const SHELL = {
    pipoca: '#ffe9a3', pitanga: '#ffb9ac', mirtilo: '#b5ccf5', caju: '#ffcf9a', jujuba: '#ffc3dc', kiwi: '#d4ee9d',
    pacoca: '#eccfa2', limao: '#e2f28e', amora: '#d5b8f2', pitaya: '#ffa9cd', tapioca: '#fbf3e2', brigadeiro: '#a5694a'
  };

  const ASSETS = [...Object.values(TRAIL).map(([file]) => file), FRUIT.file, TRUNK.file];
  const image = file => window.SerenoAssets?.get?.(file) || null;
  const preload = files => window.SerenoAssets?.preload?.(files) || Promise.resolve([]);
  const preloadBabies = ids => preload(ids.filter(Boolean).map(BABY.file));

  function oval(ctx, x, y, rx, ry, fill, angle = 0) {
    if (rx <= 0 || ry <= 0) return;
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, angle, 0, TAU);
    ctx.fill();
  }

  function outline(ctx, color, width) {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.stroke();
  }

  const groundShadow = (ctx, rx) => oval(ctx, 0, 0, rx, rx * .24, 'rgba(75, 65, 41, .23)');

  function halo(ctx, y, r, t) {
    const glow = ctx.createRadialGradient(0, y, r * .1, 0, y, r);
    glow.addColorStop(0, 'rgba(255, 248, 190, .80)');
    glow.addColorStop(1, 'rgba(255, 244, 168, 0)');
    ctx.save();
    ctx.globalAlpha *= t ? .55 + .16 * Math.sin(t * 3) : .55;
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(0, y, r, 0, TAU); ctx.fill();
    ctx.restore();
  }

  function starPath(ctx, x, y, r, inner = .47) {
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + i * Math.PI / 5, d = i % 2 ? r * inner : r;
      ctx[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * d, y + Math.sin(a) * d);
    }
    ctx.closePath();
  }

  function star(ctx, x, y, r, filled = true) {
    ctx.save();
    ctx.lineJoin = 'round';
    starPath(ctx, x, y, r);
    if (!filled) {
      ctx.fillStyle = 'rgba(120, 104, 62, .14)'; ctx.fill();
      outline(ctx, 'rgba(120, 104, 62, .55)', r * .16);
    } else {
      const g = ctx.createLinearGradient(x, y - r, x, y + r);
      g.addColorStop(0, '#fff0a6'); g.addColorStop(.5, '#ffd34f'); g.addColorStop(1, '#f2a531');
      ctx.fillStyle = g; ctx.fill();
      outline(ctx, '#8a5418', r * .17);
      oval(ctx, x - r * .24, y - r * .26, r * .17, r * .11, 'rgba(255, 255, 255, .85)', -.6);
    }
    ctx.restore();
  }

  function sparkle(ctx, x, y, r, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(x, y - r);
    ctx.quadraticCurveTo(x + r * .16, y - r * .16, x + r, y);
    ctx.quadraticCurveTo(x + r * .16, y + r * .16, x, y + r);
    ctx.quadraticCurveTo(x - r * .16, y + r * .16, x - r, y);
    ctx.quadraticCurveTo(x - r * .16, y - r * .16, x, y - r);
    ctx.fill();
  }

  // --- O que aparece na pista ---
  function drawFruit(ctx, id) {
    const img = image(FRUIT.file), cell = Math.max(0, FRUIT.order.indexOf(id));
    if (img) {
      ctx.drawImage(img, cell * FRUIT.w * FRUIT.px, 0, FRUIT.w * FRUIT.px, FRUIT.h * FRUIT.px, -FRUIT.w / 2, -FRUIT.foot, FRUIT.w, FRUIT.h);
    } else {
      oval(ctx, 0, -18, 16, 17, FRUIT_COLOR[id] || '#f4515a');
      outline(ctx, '#64302a', 2);
    }
  }

  function drawPiece(ctx, kind) {
    const [file, x, y, w, h] = TRAIL[kind], img = image(file);
    if (img) { ctx.drawImage(img, x, y, w, h); return; }
    // Enquanto a pintura não chega vale um desenho simples
    if (kind === 'bolha') { oval(ctx, 0, 0, 22, 22, 'rgba(206, 240, 255, .45)'); outline(ctx, '#4a86ae', 2); }
    else if (kind === 'poca') { oval(ctx, 0, 0, 50, 12, '#7fc8d8'); outline(ctx, '#2f6f8e', 2); }
    else if (kind === 'ninho') { oval(ctx, 0, -4, 32, 11, '#c2934c'); outline(ctx, '#6d4a22', 2); }
    else {
      ctx.fillStyle = '#f7e4c3'; ctx.fillRect(-15, -30, 30, 31);
      ctx.beginPath(); ctx.arc(0, -28, 42, Math.PI, TAU); ctx.closePath();
      ctx.fillStyle = '#ec5049'; ctx.fill(); outline(ctx, '#611d2c', 2.4);
    }
  }

  // Nasce crescendo, com um pulinho no fim
  function sprout(age, minimal) {
    if (!(age < (minimal ? .3 : .55))) return 1;
    if (minimal) return 1;
    const p = clamp(age / .55, 0, 1) - 1;
    return Math.max(0, 1 + 2.3 * p * p * p + 1.3 * p * p);
  }

  // Aperto do cogumelo quando alguém quica: amassa rápido e volta balançando
  function squash(since) {
    if (!(since >= 0 && since < .9)) return 0;
    return since < .1 ? since / .1 : Math.exp(-(since - .1) * 5.5) * Math.cos((since - .1) * 17);
  }

  function drawTreat(ctx, item, p, time, minimal) {
    const t = minimal ? 0 : time, age = item.born === undefined ? 9 : time - item.born;
    const s = p.scale * sprout(age, minimal);
    if (s <= 0) return;
    ctx.save();
    if (minimal) ctx.globalAlpha *= clamp(age / .3, 0, 1);
    ctx.translate(p.x, p.y);
    ctx.scale(s, s);
    if (item.kind === 'bolha') {
      const sway = t ? Math.sin(t * 2.7 + item.at * 2) * .035 : 0;
      ctx.globalAlpha *= .9;
      groundShadow(ctx, 13);
      ctx.globalAlpha /= .9;
      ctx.translate(0, -item.height - (t ? Math.sin(t * 1.9 + item.at) * 4 : 0));
      ctx.scale(1.16 * (1 + sway), 1.16 * (1 - sway));
      drawPiece(ctx, 'bolha');
    } else if (item.kind === 'poca') {
      drawPiece(ctx, 'poca');
      const ring = t ? (t * .42 + item.at) % 1 : .45;
      ctx.globalAlpha *= .6 * Math.sin(Math.PI * ring);
      ctx.beginPath(); ctx.ellipse(6, 0, 8 + ring * 30, 2 + ring * 7.4, 0, 0, TAU);
      outline(ctx, '#f2ffff', 1.6);
    } else if (item.kind === 'cogumelo') {
      const press = item.hitAt === undefined ? 0 : squash(time - item.hitAt) * (minimal ? .3 : 1);
      const calm = t ? Math.sin(t * 3 + item.at) * .024 : 0;
      groundShadow(ctx, 40);
      ctx.scale(1 + press * .20 - calm * .6, 1 - press * .34 + calm);
      drawPiece(ctx, 'cogumelo');
    } else if (item.kind === 'fruta') {
      groundShadow(ctx, 17);
      ctx.translate(0, -9 - (t ? Math.sin(t * 2 + item.at) * 2.4 : 0));
      halo(ctx, -22, 39, t);
      ctx.rotate(t ? Math.sin(t * 2.3 + item.at) * .07 : 0);
      ctx.scale(1.24, 1.24);
      drawFruit(ctx, item.fruit);
    } else if (item.kind === 'ovo') {
      groundShadow(ctx, 40);
      halo(ctx, -30, 58, t);
      ctx.scale(1.25, 1.25);
      ctx.save();
      ctx.translate(0, -3);
      // De vez em quando o ovo balança, para chamar
      const call = t ? Math.max(0, Math.sin(t * 1.9)) : 0;
      ctx.rotate(Math.sin(t * 15) * .09 * call * call);
      drawEgg(ctx, item.baby);
      ctx.restore();
      drawPiece(ctx, 'ninho');
    }
    ctx.restore();
  }

  // Tronco que atravessa a pista: as pontas ficam inteiras e o meio repete para cobrir a largura
  function drawTrunk(ctx, left, right, y, s) {
    const img = image(TRUNK.file), cap = TRUNK.cap * s, top = y + TRUNK.top * s, height = TRUNK.h * s;
    oval(ctx, (left + right) / 2, y, (right - left) * .51, 9 * s, 'rgba(75, 65, 41, .24)');
    if (!img) {
      ctx.fillStyle = '#a26a3f';
      ctx.fillRect(left, y - 40 * s, right - left, 40 * s);
      return;
    }
    const k = TRUNK.px, middle = (TRUNK.w - 2 * TRUNK.cap) * k, tall = TRUNK.h * k, span = right - left - 2 * cap;
    const tiles = span / (middle / k * s) < 2.1 ? 1 : 3, step = span / tiles;
    for (let i = 0; i < tiles; i++) {
      ctx.save();
      ctx.translate(left + cap + step * (i + .5), top);
      if (i % 2) ctx.scale(-1, 1);
      ctx.drawImage(img, TRUNK.cap * k, 0, middle, tall, -step / 2 - .5, 0, step + 1, height);
      ctx.restore();
    }
    ctx.drawImage(img, 0, 0, TRUNK.cap * k, tall, left, top, cap + .5, height);
    ctx.drawImage(img, (TRUNK.w - TRUNK.cap) * k, 0, TRUNK.cap * k, tall, right - cap - .5, top, cap + .5, height);
  }

  // --- Ovo e filhotes ---
  function drawEgg(ctx, baby) {
    const img = image(BABY.file(baby)), e = BABY.egg;
    if (img) {
      ctx.drawImage(img, e.x, e.y, e.w, e.h, e.left, e.top, e.w / e.px, e.h / e.px);
    } else {
      oval(ctx, 0, -22, 17, 22, SHELL[baby] || '#ffe9a3');
      outline(ctx, '#7a5520', 2);
    }
  }

  // Rachadura em zigue-zague que avança conforme o calor (0 a 1). No fim ela abre e dois olhinhos espiam.
  const RIFT = [[-17.6, -23], [-12.5, -27], [-7.5, -21.5], [-2.5, -26], [2.5, -21], [7.5, -26], [12.5, -21.5], [17.6, -25]];

  function riftPath(ctx, seen, gape) {
    ctx.beginPath();
    RIFT.slice(0, seen + 1).forEach(([x, y], i) => ctx[i ? 'lineTo' : 'moveTo'](x, y));
    if (!gape) return;
    for (const [x, y] of RIFT.slice(1, -1).reverse()) ctx.lineTo(x, y - gape * Math.cos(x / 17.6 * Math.PI / 2));
    ctx.closePath();
  }

  function drawCracks(ctx, ratio, t) {
    const seen = Math.ceil(clamp(ratio / .75, 0, 1) * (RIFT.length - 1));
    if (!seen) return;
    const gape = ratio >= 1 ? 13 : ratio >= .75 ? 10 : 0;
    ctx.save();
    ctx.lineCap = ctx.lineJoin = 'round';
    riftPath(ctx, seen, gape);
    if (gape) { ctx.fillStyle = '#8b5546'; ctx.fill(); }
    outline(ctx, '#5b3c2c', gape ? 1.4 : 1.8);
    if (gape) {
      // Os olhos ficam inteiros, por cima da abertura: recortados pelo zigue-zague eles pareciam bravos
      const size = gape / 13, blink = t && Math.sin(t * 2.1) > .95 ? .12 : 1, y = ratio >= 1 ? -28.6 : -27.2;
      for (const side of [-1, 1]) {
        oval(ctx, side * 5.2, y, 4.2 * size, 5 * size * blink, '#fffdf4');
        oval(ctx, side * 4.8, y + .5, 2.8 * size, 3.6 * size * blink, '#2c1c17');
        oval(ctx, side * 4.8 - .9, y - .9, 1.1 * size, 1.3 * size * blink, '#ffffff');
      }
    }
    ctx.restore();
  }

  // Ovo que corre ao lado, com dois pezinhos
  function drawEggRunner(ctx, x, y, s, baby, { ratio = 0, time = 0, minimal = false, lift = 0, warm = Infinity } = {}) {
    const t = minimal ? 0 : time, step = t * 12;
    const ready = ratio >= 1, glad = !minimal && warm < .35 ? Math.sin(warm / .35 * Math.PI) : 0;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    groundShadow(ctx, 15);
    ctx.translate(0, -lift);
    for (const side of [-1, 1]) {
      const up = t ? Math.max(0, Math.sin(step + (side > 0 ? Math.PI : 0))) * 5 : 0;
      ctx.beginPath(); ctx.ellipse(side * 7.4, -1.6 - up, 6, 3.6, side * .16, 0, TAU);
      ctx.fillStyle = '#f5a852'; ctx.fill(); outline(ctx, '#7a4312', 1.6);
    }
    ctx.translate(0, -4 - (t ? Math.abs(Math.sin(step * .5)) * 3 : 0));
    ctx.rotate(t ? Math.sin(step * .5) * .06 + (ready ? Math.sin(t * 34) * .05 : 0) : 0);
    ctx.scale(1 + glad * .12, 1 + glad * .10);
    drawEgg(ctx, baby);
    drawCracks(ctx, ratio, t);
    ctx.restore();
  }

  function drawBaby(ctx, x, y, s, id, { time = 0, minimal = false, lift = 0, shadow = true } = {}) {
    const img = image(BABY.file(id));
    if (!img) return false;
    const t = minimal ? 0 : time;
    const frame = lift > 2 ? BABY.air : t ? Math.floor(t * 12.4) % 8 : BABY.idle;
    const k = BABY.size / BABY.px;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    if (shadow) groundShadow(ctx, 17 * (1 - Math.min(.3, lift / 200)));
    ctx.drawImage(img, (frame % BABY.cols) * BABY.cell, Math.floor(frame / BABY.cols) * BABY.cell, BABY.cell, BABY.cell,
      -BABY.footX * k, -BABY.footY * k - lift, BABY.cell * k, BABY.cell * k);
    ctx.restore();
    return true;
  }

  // Retrato de corpo inteiro, de lado. A altura fica perto de 118 * size unidades, como a dos dinos.
  function drawBabyPortrait(ctx, x, y, s, id, time = 0) {
    const img = image(BABY.file(id)), b = BABY.portrait;
    if (!img) return false;
    const breath = time ? Math.sin(time * 2.6) : 0;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s * (1 - breath * .012), s * (1 + breath * .018));
    ctx.drawImage(img, b.x, b.y, b.w, b.h, -b.footX / b.px, -b.footY / b.px, b.w / b.px, b.h / b.px);
    ctx.restore();
    return true;
  }

  // --- Turma que corre junto: o ovo à esquerda e o filhote à direita, sempre um passo atrás do jogador ---
  function createCrew() {
    const SIDE = 63, LAG = .11;
    let babies = [], egg = null, follow = 0, lifts = [], warmAt = -Infinity;

    function reset(babyId = null, eggState = null) {
      babies = babyId ? [{ id: babyId, side: 1, now: 1, from: -9, leaving: 0 }] : [];
      egg = eggState && eggState.comigo ? { baby: eggState.filhote, from: -9 } : null;
      follow = 0;
      lifts = [];
      warmAt = -Infinity;
    }

    // O recém-nascido que estava à esquerda passa para a direita e o companheiro anterior sai pulando para o campo
    function makeRoom(time) {
      for (const baby of babies) {
        if (baby.side < 0) baby.side = 1;
        else if (!baby.leaving) baby.leaving = time;
      }
    }

    function catchEgg(id, time) {
      if (babies.some(baby => baby.side < 0)) makeRoom(time);
      egg = { baby: id, from: time };
      warmAt = time;
    }

    function hatch(id, time) {
      egg = null;
      babies.push({ id, side: -1, now: -1, from: time, leaving: 0 });
    }

    // Troca feita no caderno: só o escolhido fica
    function choose(id) {
      babies = id ? [{ id, side: 1, now: 1, from: -9, leaving: 0 }] : [];
    }

    function update(dt, time, lane, lift) {
      follow += (lane - follow) * (1 - Math.exp(-dt * 10));
      lifts.push([time, lift]);
      while (lifts.length > 2 && lifts[1][0] <= time - LAG) lifts.shift();
      for (const baby of babies) baby.now += (baby.side - baby.now) * (1 - Math.exp(-dt * 4));
      babies = babies.filter(baby => !baby.leaving || time - baby.leaving < 1.1);
    }

    // width: largura da tela. No celular em pé, quem está na faixa da ponta não empurra a turma para fora dela.
    function draw(ctx, point, time, minimal, ratio, width = Infinity) {
      const p = point(1, follow), lift = lifts.length ? lifts[0][1] : 0;
      const y = p.y + 4 * p.scale, inside = (x, half) => clamp(x, half * p.scale, width - half * p.scale);
      for (const baby of babies) {
        const gone = baby.leaving ? clamp((time - baby.leaving) / 1.05, 0, 1) : 0;
        const born = clamp((time - baby.from) / .6, 0, 1);
        const jump = Math.max(lift, gone ? Math.abs(Math.sin(gone * TAU)) * 16 : 0, born < 1 && !minimal ? Math.sin(born * Math.PI) * 34 : 0);
        ctx.save();
        ctx.globalAlpha *= 1 - gone * gone;
        const x = p.x + baby.now * SIDE * p.scale * (1 + gone * 1.6);
        drawBaby(ctx, baby.leaving ? x : inside(x, 31), y, p.scale * mix(.55, 1, minimal ? 1 : smooth(born)), baby.id, { time: time + baby.side, minimal, lift: jump });
        ctx.restore();
      }
      if (egg) {
        const enter = minimal ? 1 : smooth((time - egg.from) / .45);
        drawEggRunner(ctx, inside(p.x - SIDE * enter * p.scale, 20), y, p.scale * mix(1.2, 1, enter), egg.baby,
          { ratio, time, minimal, lift: Math.max(lift, Math.sin(enter * Math.PI) * 30), warm: time - warmAt });
      }
    }

    return {
      reset, catchEgg, hatch, choose, update, draw,
      warm: time => { warmAt = time; },
      get lane() { return follow; },
      get babies() { return babies.map(baby => baby.id); }
    };
  }

  // --- Efeitos presos ao chão da trilha: somem com ela, param na pausa e não existem no Movimento mínimo ---
  const LIFE = { estouro: .45, respingo: .75, poeira: .5, casca: 1.2, mordida: .55, estrela: 1.6 };

  function createEffects() {
    let list = [];

    const add = (kind, time, spot = {}) => {
      list = list.filter(e => time - e.born < LIFE[e.kind]).slice(-14);
      list.push({ kind, born: time, at: 0, lane: 0, height: 0, color: '#fff2b8', ...spot });
    };

    function drawOne(ctx, e, u) {
      const fade = 1 - u;
      if (e.kind === 'estouro') {
        ctx.globalAlpha *= fade;
        ctx.beginPath(); ctx.arc(0, -e.height, 22 + u * 18, 0, TAU);
        outline(ctx, '#eafaff', 3.4 * fade + .4);
        for (let i = 0; i < 8; i++) {
          const a = i / 8 * TAU + .3, r = 20 + u * 30;
          oval(ctx, Math.cos(a) * r, -e.height + Math.sin(a) * r + u * u * 16, 3.6 * fade + .5, 3.6 * fade + .5, i % 2 ? '#a5e4f7' : '#ffc4e4');
        }
      } else if (e.kind === 'respingo') {
        ctx.globalAlpha *= Math.min(1, fade * 1.7);
        ctx.beginPath(); ctx.ellipse(0, 0, 22 + u * 46, 6 + u * 11, 0, 0, TAU);
        outline(ctx, '#d9f6fb', 3 * fade + .4);
        for (let i = 0; i < 12; i++) {
          const a = (i / 11 - .5) * 2.5, v = 62 + (i * 37 % 30);
          oval(ctx, Math.sin(a) * v * u * 1.05, -(v * 1.55 * u - 118 * u * u) * Math.cos(a * .7), 4.4 - (i % 3) * .8, 5.4 - (i % 3), i % 2 ? '#8fd6ea' : '#d9f6fb', a);
        }
      } else if (e.kind === 'poeira') {
        ctx.globalAlpha *= fade * .5;
        for (let i = 0; i < 5; i++) {
          const a = (i - 2) * .62;
          oval(ctx, Math.sin(a) * (16 + u * 26) + (e.push || 0) * u * 26, -3 - u * (7 + (i % 2) * 6), 5 + u * 9, 3.6 + u * 6, '#f0dcb4');
        }
      } else if (e.kind === 'casca') {
        ctx.globalAlpha *= Math.min(1, fade * 2);
        for (let i = 0; i < 9; i++) {
          const a = (i / 8 - .5) * 2.7, v = 52 + (i * 47 % 64), size = .7 + (i * 5 % 7) * .1;
          ctx.save();
          ctx.translate(Math.sin(a) * v * u, -26 - (v * 1.6 * u - 122 * u * u));
          ctx.rotate(i + u * 5);
          ctx.scale(size, size);
          ctx.beginPath(); ctx.moveTo(-6, -3); ctx.lineTo(0, -7); ctx.lineTo(6, -2); ctx.lineTo(3, 5); ctx.lineTo(-4, 4); ctx.closePath();
          ctx.fillStyle = e.color; ctx.fill(); outline(ctx, '#6a4a30', 1.3);
          ctx.restore();
        }
        for (let i = 0; i < 6; i++) {
          const a = i / 6 * TAU + .5, r = 24 + u * 44;
          sparkle(ctx, Math.cos(a) * r, -36 + Math.sin(a) * r * .8, 7 * Math.sin(Math.PI * Math.min(1, u * 1.2)), i % 2 ? '#fff6c4' : '#ffd1e3');
        }
      } else if (e.kind === 'mordida') {
        ctx.globalAlpha *= fade;
        for (let i = 0; i < 8; i++) {
          const a = i / 8 * TAU, r = 10 + u * 34;
          oval(ctx, Math.cos(a) * r, -30 + Math.sin(a) * r * .8 + u * u * 26, 4 * fade + 1, 3.2 * fade + 1, e.color, a);
        }
      }
    }

    // A estrela da missão sobe por cima da cabeça de quem joga
    function drawStar(ctx, p, height, u, minimal) {
      const grow = minimal ? 1 : u < .22 ? 1.25 * Math.sin(u / .22 * Math.PI / 2) : 1 + .25 * Math.max(0, 1 - (u - .22) / .14);
      const rise = minimal ? 34 : 14 + 52 * smooth(u * 1.15);
      ctx.save();
      ctx.globalAlpha *= clamp((1 - u) / .22, 0, 1);
      ctx.translate(p.x, p.y - (height + rise) * p.scale);
      ctx.scale(p.scale * grow, p.scale * grow);
      halo(ctx, 0, 62, 0);
      if (!minimal) {
        ctx.save();
        ctx.rotate(u * 1.2);
        for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; sparkle(ctx, Math.cos(a) * 42, Math.sin(a) * 42, 6, '#fff3b0'); }
        ctx.restore();
        ctx.rotate(Math.sin(u * 9) * .16 * (1 - u));
      }
      star(ctx, 0, 0, 27);
      ctx.restore();
    }

    function draw(ctx, time, minimal, { distance, height, hero, point, depth }) {
      for (const e of list) {
        const u = (time - e.born) / LIFE[e.kind];
        if (u < 0 || u >= 1) continue;
        if (e.kind === 'estrela') { drawStar(ctx, hero, height, u, minimal); continue; }
        if (minimal) continue;
        const z = depth(distance, e.at);
        if (z < .1 || z > 1.35) continue;
        const p = point(z, e.lane);
        ctx.save();
        ctx.translate(p.x + (e.dx || 0) * p.scale, p.y);
        ctx.scale(p.scale, p.scale);
        drawOne(ctx, e, u);
        ctx.restore();
      }
    }

    return { add, draw, reset() { list = []; }, get count() { return list.length; } };
  }

  // --- Figuras: tudo que aparece no cartão da missão e no caderno cabe num quadrado de lado `box` ---
  const PICTURES = {
    tom: 'assets/gatos/tom-retrato.webp', montana: 'assets/gatos/montana-retrato.webp', nebraska: 'assets/gatos/nebraska-retrato.webp',
    jabuti: 'assets/cenario/jabuti.webp', coelhinho: 'assets/cenario/coelhinho.webp', capivara: 'assets/cenario/capivara.webp',
    sapinho: 'assets/cenario/sapinho.webp', 'bem-te-vi': 'assets/cenario/passaro.webp', tucano: 'assets/cenario/tucano.webp',
    corujinha: 'assets/cenario/corujinha.webp', natal: 'assets/cenario/casinha-natal.webp', carnaval: 'assets/cenario/sombrinha.webp',
    folha: 'assets/cenario/leaf.webp'
  };

  function place(ctx, file, box, { cut = null, size = 1, x = .5, y = .5 } = {}) {
    const img = image(file);
    if (!img) return false;
    const [sx, sy, sw, sh] = cut || [0, 0, img.naturalWidth || img.width, img.naturalHeight || img.height];
    const k = box * size / Math.max(sw, sh);
    ctx.drawImage(img, sx, sy, sw, sh, box * x - sw * k / 2, box * y - sh * k / 2, sw * k, sh * k);
    return true;
  }

  const drops = (ctx, box, list) => {
    for (const [x, y, r, a] of list) {
      oval(ctx, x * box, y * box, r * box * .72, r * box, '#7cc9df', a);
      outline(ctx, '#2f6f8e', box * .018);
      oval(ctx, x * box - r * box * .2, y * box - r * box * .3, r * box * .18, r * box * .28, 'rgba(255, 255, 255, .85)', a);
    }
  };

  function arrow(ctx, box, points, head) {
    ctx.save();
    ctx.lineCap = ctx.lineJoin = 'round';
    for (const [color, width] of [['#6d3a12', .125], ['#ffcf4a', .07]]) {
      ctx.strokeStyle = color; ctx.lineWidth = box * width;
      ctx.beginPath();
      ctx.moveTo(points[0] * box, points[1] * box);
      ctx.quadraticCurveTo(points[2] * box, points[3] * box, points[4] * box, points[5] * box);
      ctx.moveTo(head[0] * box, head[1] * box);
      ctx.lineTo(points[4] * box, points[5] * box);
      ctx.lineTo(head[2] * box, head[3] * box);
      ctx.stroke();
    }
    ctx.restore();
  }

  function disc(ctx, box, top, bottom, draw) {
    ctx.save();
    ctx.beginPath(); ctx.arc(box / 2, box / 2, box * .47, 0, TAU);
    const g = ctx.createLinearGradient(0, 0, 0, box);
    g.addColorStop(0, top); g.addColorStop(1, bottom);
    ctx.fillStyle = g; ctx.fill();
    ctx.save(); ctx.clip(); draw(); ctx.restore();
    outline(ctx, '#2c4c52', box * .025);
    ctx.restore();
  }

  function moonAndStars(c, b) {
    c.beginPath();
    c.arc(b * .46, b * .47, b * .25, -1.05, 2.35, false);
    c.arc(b * .55, b * .40, b * .20, 1.95, -.70, true);
    c.closePath();
    c.fillStyle = '#fff3c4'; c.fill();
    for (const [x, y, r] of [[.74, .26, .07], [.24, .26, .045], [.80, .60, .05], [.62, .80, .04], [.22, .72, .055]]) sparkle(c, b * x, b * y, b * r, '#fff8d8');
  }

  const FIGURES = {
    borboleta: (c, b) => place(c, 'assets/cenario/borboletas.webp', b, { cut: [0, 0, 112, 96] }),
    patinhos: (c, b) => [
      place(c, 'assets/cenario/pata.webp', b, { size: .76, x: .60, y: .36 }),
      place(c, 'assets/cenario/patinho.webp', b, { size: .45, x: .26, y: .72 }),
      place(c, 'assets/cenario/patinho.webp', b, { size: .45, x: .70, y: .76 })
    ].every(Boolean),
    estrela: (c, b) => { star(c, b * .5, b * .52, b * .45); return true; },
    bolhas: (c, b) => [
      place(c, TRAIL.bolha[0], b, { size: .62, x: .37, y: .62 }),
      place(c, TRAIL.bolha[0], b, { size: .44, x: .74, y: .36 }),
      place(c, TRAIL.bolha[0], b, { size: .28, x: .35, y: .17 })
    ].every(Boolean),
    'pula-pula': (c, b) => {
      const ok = place(c, TRAIL.cogumelo[0], b, { size: .84, y: .62 });
      arrow(c, b, [.26, .20, .5, -.02, .74, .17], [.60, .18, .77, .03]);
      return ok;
    },
    tchibum: (c, b) => {
      const ok = place(c, TRAIL.poca[0], b, { size: .98, y: .76 });
      drops(c, b, [[.5, .28, .15, 0], [.24, .45, .10, -.5], [.76, .45, .10, .5]]);
      return ok;
    },
    lago: (c, b) => {
      let ok = false;
      disc(c, b, '#bfe8dc', '#4f9aa6', () => {
        oval(c, b * .5, b * .86, b * .7, b * .36, '#6fbcc0');
        for (const [x, y, w] of [[.30, .66, .2], [.62, .60, .16], [.55, .80, .3]]) { c.beginPath(); c.moveTo(b * (x - w / 2), b * y); c.lineTo(b * (x + w / 2), b * y); outline(c, 'rgba(240, 255, 250, .8)', b * .02); }
        ok = place(c, 'assets/cenario/taboa.webp', b, { size: .66, x: .28, y: .42 });
        oval(c, b * .66, b * .72, b * .22, b * .08, '#2f6f57');
        oval(c, b * .66, b * .705, b * .20, b * .065, '#79b87f');
        for (const a of [-.8, -.3, .3, .8]) oval(c, b * (.66 + a * .07), b * (.63 - (1 - Math.abs(a)) * .02), b * .032, b * .062, '#ffb9d2', a);
        oval(c, b * .66, b * .655, b * .028, b * .02, '#ffd764');
      });
      return ok;
    },
    noite: (c, b) => {
      disc(c, b, '#1c314e', '#4c718c', () => moonAndStars(c, b));
      return true;
    },
    // Sombras de quem ainda não foi encontrado: o disco sozinho não daria pista nenhuma
    'lago-sombra': (c, b) => {
      oval(c, b * .52, b * .86, b * .40, b * .09, '#4f9aa6');
      return place(c, 'assets/cenario/taboa.webp', b, { size: .88, x: .5, y: .44 });
    },
    'noite-sombra': (c, b) => {
      c.save();
      c.translate(-b * .16, -b * .14);
      c.scale(1.34, 1.34);
      moonAndStars(c, b);
      c.restore();
      return true;
    },
    'arco-iris': (c, b) => {
      c.save();
      c.lineWidth = b * .078;
      ['#f28b82', '#fbb874', '#fde36f', '#8fd68c', '#82bff0', '#a79ff0'].forEach((color, i) => {
        c.strokeStyle = color;
        c.beginPath(); c.arc(b * .5, b * .72, b * (.44 - i * .066), Math.PI, TAU); c.stroke();
      });
      c.restore();
      for (const x of [.16, .84]) {
        for (const [dx, dy, r] of [[-.09, .02, .085], [.09, .02, .085], [0, -.035, .11], [0, .035, .10]]) oval(c, b * (x + dx), b * (.76 + dy), b * r, b * r * .86, '#fffdf4');
      }
      return true;
    },
    pulo: (c, b) => {
      const ok = place(c, 'assets/cenario/rock.webp', b, { size: .74, x: .5, y: .70 });
      arrow(c, b, [.10, .62, .48, -.24, .88, .50], [.68, .44, .92, .27]);
      return ok;
    },
    alto: (c, b) => {
      const ok = place(c, PICTURES.folha, b, { size: .68, x: .56, y: .34 });
      arrow(c, b, [.24, .94, .24, .80, .24, .56], [.10, .70, .38, .70]);
      return ok;
    },
    sujeira: (c, b) => {
      for (const [x, y, r, fill, line] of [[.46, .52, .40, '#9ff3ef', '#1b5954'], [.82, .22, .15, '#fff2a6', '#7a6526'], [.80, .82, .12, '#fff2a6', '#7a6526']]) {
        sparkle(c, b * x, b * y, b * (r + .055), line);
        sparkle(c, b * x, b * y, b * r, fill);
      }
      return true;
    },
    carinho: (c, b) => {
      c.save();
      c.translate(b * .5, b * .53);
      c.beginPath();
      c.moveTo(0, b * .36);
      c.bezierCurveTo(-b * .66, -b * .08, -b * .30, -b * .56, 0, -b * .20);
      c.bezierCurveTo(b * .30, -b * .56, b * .66, -b * .08, 0, b * .36);
      c.fillStyle = '#f2788c'; c.fill(); outline(c, '#8d2c44', b * .045);
      oval(c, 0, b * .06, b * .11, b * .09, '#fff3ea');
      for (const x of [-.12, 0, .12]) oval(c, b * x, b * (x ? -.055 : -.09), b * .044, b * .05, '#fff3ea');
      oval(c, -b * .22, -b * .16, b * .055, b * .035, 'rgba(255, 255, 255, .7)', -.6);
      c.restore();
      return true;
    }
  };
  for (const id of FRUIT.order) {
    FIGURES[id] = (c, b) => place(c, FRUIT.file, b, { cut: [FRUIT.order.indexOf(id) * FRUIT.w * FRUIT.px, 0, FRUIT.w * FRUIT.px, FRUIT.h * FRUIT.px] });
  }
  for (const [id, meters] of [['m100', 100], ['m500', 500], ['m1000', 1000]]) {
    FIGURES[id] = (c, b) => {
      c.save();
      c.translate(b * .5, b * .97);
      c.scale(b / 100, b / 100);
      const ok = window.SerenoWorld?.drawMilestone?.(c, meters);
      c.restore();
      return Boolean(ok);
    };
  }

  // Desenha a figura e devolve false enquanto faltar alguma imagem
  function figure(ctx, id, box) {
    if (FIGURES[id]) return FIGURES[id](ctx, box) !== false;
    if (PICTURES[id]) return place(ctx, PICTURES[id], box);
    if (SHELL[id]) {
      const b = BABY.portrait;
      return place(ctx, BABY.file(id), box, { cut: [b.x, b.y, b.w, b.h] });
    }
    return true;
  }

  function eggFigure(ctx, baby, box, ratio = 0) {
    ctx.save();
    ctx.translate(box * .5, box * .97);
    ctx.scale(box / 50, box / 50);
    drawEgg(ctx, baby);
    drawCracks(ctx, ratio, 0);
    ctx.restore();
    return Boolean(image(BABY.file(baby)));
  }

  const MISSION_FIGURE = {
    folhas: 'folha', limpar: 'sujeira', bolhas: 'bolhas', pular: 'pulo', cogumelos: 'pula-pula', pocas: 'tchibum', alto: 'alto', carinho: 'carinho'
  };
  const missionFigure = mission => MISSION_FIGURE[mission.kind] || mission.fruit;

  // Figurinha recortada com borda branca. Quem ainda não apareceu fica em silhueta.
  const stickers = new Map();
  const blank = px => { const cv = document.createElement('canvas'); cv.width = cv.height = px; return cv; };

  function sticker(id, px, found = true) {
    const key = id + ':' + px + ':' + found;
    if (stickers.has(key)) return stickers.get(key);
    const pad = px * .075, art = blank(px), shape = blank(px), out = blank(px);
    const ac = art.getContext('2d'), sc = shape.getContext('2d'), oc = out.getContext('2d');
    ac.imageSmoothingQuality = 'high';
    ac.translate(pad, pad);
    const ready = figure(ac, !found && FIGURES[id + '-sombra'] ? id + '-sombra' : id, px - 2 * pad);
    sc.drawImage(art, 0, 0);
    sc.globalCompositeOperation = 'source-in';
    sc.fillStyle = found ? '#ffffff' : '#c3b58c';
    sc.fillRect(0, 0, px, px);
    if (found) {
      const r = px * .034;
      oc.save();
      oc.shadowColor = 'rgba(70, 56, 24, .38)';
      oc.shadowBlur = px * .022;
      oc.shadowOffsetY = px * .014;
      for (let i = 0; i < 18; i++) oc.drawImage(shape, Math.cos(i / 18 * TAU) * r, Math.sin(i / 18 * TAU) * r);
      oc.restore();
      for (let i = 0; i < 18; i++) oc.drawImage(shape, Math.cos(i / 18 * TAU) * r, Math.sin(i / 18 * TAU) * r);
      oc.drawImage(art, 0, 0);
    } else {
      oc.globalAlpha = .62;
      oc.drawImage(shape, 0, 0);
    }
    if (ready) {
      if (stickers.size > 120) stickers.clear();
      stickers.set(key, out);
    }
    out.ready = ready;
    return out;
  }

  window.SerenoSurpresas = {
    ASSETS, SHELL, FRUIT_COLOR, BABY,
    preload: () => preload(ASSETS),
    preloadBabies,
    drawTreat, drawTrunk, drawEgg, drawEggRunner, drawBaby, drawBabyPortrait,
    createCrew, createEffects,
    figure, eggFigure, missionFigure, sticker, star
  };
  preload(ASSETS);
})();
