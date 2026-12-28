/* Prêmios do passeio (window.SerenoFesta): cada folha seguida sobe uma nota, a cada 10 o personagem dá
 * pulinhos de alegria e ganha uma borboleta, a cada 50 aparece um arco-íris, e quem recebe um toque na
 * margem solta corações ou patinhas. Folhas e limpezas do robô têm contagens separadas no jogo.
 * Nada aqui muda velocidade, faixas, câmera ou colisões, e o Movimento mínimo mostra tudo parado. */
(() => {
  'use strict';

  const TAU = Math.PI * 2;
  const clamp = (n, a, b) => Math.min(b, Math.max(a, n));
  const smooth = p => { const t = clamp(p, 0, 1); return t * t * (3 - 2 * t); };

  const RULES = {
    PARTY_EVERY: 10,
    RAINBOW_EVERY: 50,
    MAX_BUTTERFLIES: 5,
    STREAK_GAP: 7,      // segundos sem folha até a melodia recomeçar da primeira nota
    JOY_TIME: 1.1,
    RAINBOW_TIME: 14,
    CARE_TIME: 1.7
  };

  // Atlas com cinco borboletas de asas abertas, 112x96 px cada. Nenhuma é verde, para não parecer folha.
  const SPRITE = 'assets/cenario/borboletas.webp';
  const CELL_W = 112, CELL_H = 96, PX_PER_UNIT = 3.3;
  const FALLBACK_COLORS = ['#f0719f', '#f7a23e', '#5aa9ec', '#a981ea', '#ffd44f'];
  const RESTING_SPOTS = [[-54, .80], [54, .78], [-36, 1.08], [36, 1.06], [0, 1.24]];

  function drawHeart(ctx, size, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, size * .8);
    ctx.bezierCurveTo(-size * 1.9, -size * .5, -size * .7, -size * 1.5, 0, -size * .6);
    ctx.bezierCurveTo(size * .7, -size * 1.5, size * 1.9, -size * .5, 0, size * .8);
    ctx.fill();
  }

  function drawPaw(ctx, size, color) {
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.ellipse(0, size * .25, size * .85, size * .7, 0, 0, TAU); ctx.fill();
    for (let k = 0; k < 3; k++) {
      ctx.beginPath();
      ctx.arc((k - 1) * size * .75, -size * (k === 1 ? .95 : .7), size * .34, 0, TAU);
      ctx.fill();
    }
  }

  function drawButterfly(ctx, index, open) {
    ctx.scale(open, 1);
    const img = window.SerenoAssets?.get?.(SPRITE);
    if (img) {
      const cw = CELL_W / PX_PER_UNIT, ch = CELL_H / PX_PER_UNIT;
      ctx.drawImage(img, index * CELL_W, 0, CELL_W, CELL_H, -cw / 2, -ch / 2, cw, ch);
      return;
    }
    ctx.fillStyle = FALLBACK_COLORS[index];
    for (const side of [-1, 1]) {
      ctx.beginPath(); ctx.ellipse(side * 8, -4, 8, 7, side * .4, 0, TAU); ctx.fill();
      ctx.beginPath(); ctx.ellipse(side * 6, 5, 5, 5, 0, 0, TAU); ctx.fill();
    }
  }

  function create() {
    let streak = 0, lastAt = -Infinity, joyAt = -Infinity, rainbowAt = -Infinity;
    let butterflies = [];
    let cares = [];

    function reset() {
      streak = 0;
      lastAt = joyAt = rainbowAt = -Infinity;
      butterflies = [];
      cares = [];
    }

    // Mais uma folha ou limpeza. Devolve a nota da melodia e se é hora de festa ou de arco-íris.
    function collect(total, time) {
      if (time - lastAt > RULES.STREAK_GAP) streak = 0;
      const step = streak++;
      lastAt = time;
      const party = total > 0 && total % RULES.PARTY_EVERY === 0;
      const rainbow = total > 0 && total % RULES.RAINBOW_EVERY === 0;
      if (party) {
        joyAt = time;
        streak = 0;
        if (butterflies.length < RULES.MAX_BUTTERFLIES) butterflies.push(time);
      }
      if (rainbow) rainbowAt = time;
      return { step, party, rainbow };
    }

    // Altura (0 a 1) dos dois pulinhos de alegria
    function joy(time) {
      const p = (time - joyAt) / RULES.JOY_TIME;
      return p >= 0 && p < 1 ? Math.abs(Math.sin(p * TAU)) * (1 - p * .35) : 0;
    }

    // Os mesmos pulinhos fora das dezenas: estrela de missão e filhote que nasce
    function cheer(time) { joyAt = time; }

    // Presença (0 a 1) do arco-íris no céu
    function rainbow(time) {
      const since = time - rainbowAt;
      if (!(since >= 0 && since < RULES.RAINBOW_TIME)) return 0;
      return Math.min(smooth(since / 1.6), smooth((RULES.RAINBOW_TIME - since) / 3.5));
    }

    // Carinho em alguém da margem: { at, lane, height, scale, kind: 'heart' | 'paw' }
    function care(spot, time) {
      cares = cares.filter(c => time - c.born < RULES.CARE_TIME).slice(-5);
      cares.push({ ...spot, born: time });
    }

    // Borboletas em volta do personagem. A volta tem frente e fundo: layer 'back' vai antes dele, 'front' depois.
    function drawButterflies(ctx, p, height, time, minimal, layer) {
      for (let i = 0; i < butterflies.length; i++) {
        const angle = time * (.66 + .06 * i) + i * 2.4;
        const depth = minimal ? 1 : Math.sin(angle);
        if ((depth < 0 ? 'back' : 'front') !== layer) continue;
        const enter = minimal ? 1 : smooth((time - butterflies[i]) / .9);
        const [restX, restY] = RESTING_SPOTS[i];
        const x = minimal ? restX : Math.cos(angle) * (50 + 7 * (i % 3));
        const y = minimal ? -height * restY
          : -height * (.70 + .13 * (i * 2 % 3)) + Math.sin(time * 1.7 + i * 2.1) * 8 + depth * 6;
        const size = .80 * (.9 + .1 * depth) * enter;
        if (size < .02) continue;
        ctx.save();
        ctx.translate(p.x + x * p.scale, p.y + (y - (1 - enter) * 30) * p.scale);
        ctx.scale(p.scale * size, p.scale * size);
        ctx.rotate(minimal ? 0 : Math.sin(time * 1.3 + i) * .22);
        drawButterfly(ctx, i, minimal ? .92 : .30 + .70 * Math.abs(Math.sin(time * 8.2 + i * 1.9)));
        ctx.restore();
      }
    }

    function drawCares(ctx, w, h, distance, time, minimal, project, depthOf) {
      for (const spot of cares) {
        const age = time - spot.born;
        const z = depthOf(distance, spot.at);
        if (age < 0 || age >= RULES.CARE_TIME || z < .1 || z > 1.3) continue;
        const p = project(w, h, z, spot.lane);
        const unit = Math.max(p.scale * (spot.scale || 1), .5);
        for (let k = 0; k < 6; k++) {
          const u = minimal ? .45 : clamp((age - k * .09) / (RULES.CARE_TIME - .55), 0, 1);
          if (u <= 0 || u >= 1) continue;
          ctx.save();
          ctx.globalAlpha *= Math.sin(Math.PI * Math.min(1, u * 1.02 + .04));
          ctx.translate(
            p.x + ((k - 2.5) * 13 + (minimal ? 0 : Math.sin(u * 4 + k) * 5)) * unit,
            p.y - spot.height * p.scale - (4 + u * 44 + (k % 2) * 10) * unit
          );
          ctx.scale(unit, unit);
          const size = 5.4 + (k % 3) * 1.6;
          if (spot.kind === 'paw') drawPaw(ctx, size, k % 2 ? '#a86860' : '#d28f7c');
          else drawHeart(ctx, size, ['#e9798a', '#ff9fb2', '#f39a5b'][k % 3]);
          ctx.restore();
        }
      }
    }

    return {
      reset, collect, joy, cheer, rainbow, care, drawButterflies, drawCares,
      get butterflies() { return butterflies.length; }
    };
  }

  window.SerenoFesta = { create, RULES, SPRITE };
  window.SerenoAssets?.preload?.([SPRITE]);
})();
