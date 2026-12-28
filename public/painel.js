/* Cartão da missão durante o passeio (window.SerenoPainel): figura do que fazer, uma bolinha por passo e o prêmio.
 * Sem relógio e sem palavras obrigatórias, para quem ainda não lê. Quando chega uma missão ele cresce por alguns
 * segundos; estrela, ovo e figurinha nova passam por ele em fila, um de cada vez, sem atropelar a fala da família.
 * Tocar no cartão lê a missão em voz alta, com a voz do aparelho. As regras estão em missoes.js. */
(() => {
  'use strict';

  const SHOW = { nova: 3.4, estrela: 1.9, ovo: 2.8, pronto: 2.6, figurinha: 2.6 };   // segundos de cada aviso
  const AT_ONCE = new Set(['estrela', 'ovo']);   // resposta ao que acabou de acontecer: não espera ninguém terminar de falar
  const PX = 144;
  // Lugar das estrelas que faltam para o próximo ovo, de uma a seis: [raio, posições no quadrado]
  const PRIZE_STARS = [
    [.40, [[.5, .52]]],
    [.25, [[.29, .52], [.73, .52]]],
    [.22, [[.5, .27], [.26, .70], [.74, .70]]],
    [.21, [[.27, .28], [.73, .28], [.27, .74], [.73, .74]]],
    [.18, [[.31, .29], [.69, .29], [.18, .72], [.5, .72], [.82, .72]]],
    [.17, [[.18, .30], [.5, .30], [.82, .30], [.18, .72], [.5, .72], [.82, .72]]]
  ];

  const el = (tag, className, parent) => {
    const node = document.createElement(tag);
    if (className) node.className = className;
    parent?.append(node);
    return node;
  };

  function create({ hud, speak = null }) {
    const art = window.SerenoSurpresas;
    const card = el('button', 'missao');
    card.id = 'missao';
    card.type = 'button';
    card.hidden = true;
    const face = el('canvas', 'missao-figura', card);
    const middle = el('span', 'missao-meio', card);
    const text = el('span', 'missao-texto', middle);
    const dots = el('span', 'missao-pontos', middle);
    const prize = el('canvas', 'missao-premio', card);
    for (const cv of [face, prize]) { cv.width = cv.height = PX; cv.setAttribute('aria-hidden', 'true'); }
    const live = el('p', 'sr', document.body);
    live.setAttribute('aria-live', 'polite');
    hud.append(card);

    let mission = null, slots = { filled: 0, of: 1 }, egg = null;
    let queue = [], now = null, left = 0, painted = '';

    const paint = (cv, draw) => {
      const c = cv.getContext('2d');
      c.setTransform(1, 0, 0, 1, 0, 0);
      c.clearRect(0, 0, cv.width, cv.height);
      return draw(c) !== false;
    };

    // O prêmio à direita: estrelas que faltam para o próximo ovo, ou o ovo com um anel que enche de calor
    function paintPrize() {
      return paint(prize, c => {
        if (egg) {
          const mid = PX / 2, r = mid - 9, ratio = Math.min(1, egg.calor / egg.precisa);
          c.lineWidth = 13;
          c.lineCap = 'round';
          c.strokeStyle = 'rgba(120, 104, 62, .22)';
          c.beginPath(); c.arc(mid, mid, r, 0, Math.PI * 2); c.stroke();
          if (ratio > 0) {
            c.strokeStyle = ratio >= 1 ? '#f58a4a' : '#ffb93f';
            c.beginPath(); c.arc(mid, mid, r, -Math.PI / 2, -Math.PI / 2 + ratio * Math.PI * 2); c.stroke();
          }
          c.save();
          c.globalAlpha = egg.comigo ? 1 : .5;
          c.translate(PX * .215, PX * .185);
          const ok = art.eggFigure(c, egg.filhote, PX * .57, egg.comigo ? ratio : 0);
          c.restore();
          return ok;
        }
        const [r, spots] = PRIZE_STARS[Math.min(PRIZE_STARS.length, slots.of) - 1];
        spots.forEach(([x, y], i) => art.star(c, x * PX, y * PX, r * PX, i < slots.filled));
        return true;
      });
    }

    // Uma, duas ou três figurinhas lado a lado, uma encostando na outra
    function paintStickers(ids) {
      const size = ids.length > 1 ? Math.round(PX * .9) : PX, step = PX * .6;
      widen(ids.length > 1 ? (size + step * (ids.length - 1)) / PX : 1);
      return paint(face, c => ids.map((id, i) => {
        const figure = art.sticker(id, size, true);
        c.drawImage(figure, i * step, (PX - size) * (i % 2));
        return figure.ready;
      }).every(Boolean));
    }

    function widen(times) {
      const width = Math.round(PX * times);
      if (face.width !== width) face.width = width;
      card.style.setProperty('--figuras', times);
    }

    function paintDots() {
      if (dots.childElementCount !== mission.goal) {
        dots.replaceChildren(...Array.from({ length: mission.goal }, () => el('i')));
      }
      [...dots.children].forEach((dot, i) => dot.classList.toggle('cheio', i < mission.done));
    }

    // Redesenha quando algo muda; enquanto faltar alguma imagem, tenta de novo quando ela chega
    function render() {
      const mode = now ? now.type : mission ? 'missao' : 'vazio';
      card.dataset.modo = mode;
      card.hidden = mode === 'vazio';
      let ready = true;
      if (mode !== 'figurinha') widen(1);
      if (mode === 'figurinha') {
        text.textContent = now.ids.length > 1 ? now.ids.length + ' figurinhas novas!' : 'Figurinha nova!';
        ready = paintStickers(now.ids);
      } else if (mode === 'estrela') {
        text.textContent = 'Muito bem!';
        paint(face, c => art.star(c, PX / 2, PX * .53, PX * .47));
      } else if (mode === 'ovo' || mode === 'pronto') {
        text.textContent = mode === 'ovo' ? 'Cuide do ovinho!' : 'Está quase nascendo!';
        ready = paint(face, c => art.eggFigure(c, now.baby, PX, mode === 'ovo' ? 0 : 1));
      } else if (mission) {
        text.textContent = mission.label;
        ready = paint(face, c => art.figure(c, art.missionFigure(mission), PX));
      }
      dots.hidden = !mission || (mode !== 'missao' && mode !== 'nova');
      if (!dots.hidden) paintDots();
      prize.hidden = mode === 'figurinha' || mode === 'ovo' || mode === 'pronto';
      if (!prize.hidden) ready = paintPrize() && ready;
      card.setAttribute('aria-label', mission ? 'Missão: ' + mission.label + '. ' + mission.done + ' de ' + mission.goal + '. Tocar para ouvir' : 'Missão');
      painted = ready ? 'ok' : 'falta';
    }

    function bump(name) {
      card.classList.remove(name);
      if (document.body.dataset.motion === 'minimo') return;
      void card.offsetWidth;
      card.classList.add(name);
    }
    card.addEventListener('animationend', e => { if (e.target === card) card.classList.remove('chega', 'conta'); });

    // Um aviso por vez. Enquanto alguém da família fala, os outros esperam.
    function advance(busy) {
      while (queue.length && !(busy && !AT_ONCE.has(queue[0].type))) {
        const item = queue.shift();
        if (item.type === 'nova' && item.mission !== mission) continue;
        // Figurinhas ganhas juntas aparecem juntas
        while (item.type === 'figurinha' && queue[0]?.type === 'figurinha' && item.ids.length < 3) item.ids.push(...queue.shift().ids);
        now = item;
        left = SHOW[item.type];
        item.onShow?.();
        render();
        if (!item.quiet) bump('chega');
        return true;
      }
      return false;
    }

    card.addEventListener('click', () => {
      if (mission) speak?.(mission.label);
      card.blur();
    });
    window.SerenoAssets?.onReady?.(() => { if (painted === 'falta' && !card.hidden) render(); });

    return {
      reset(state) {
        queue = [];
        now = null;
        mission = null;
        slots = state.slots;
        egg = state.egg;
        render();
      },
      mission(newMission, quiet = false, onShow = null) {
        mission = newMission;
        live.textContent = 'Missão: ' + mission.label;
        queue.push({ type: 'nova', mission, quiet, onShow });
        if (!now) render();
      },
      progress() {
        if (now && now.type !== 'nova') return;
        render();
        bump('conta');
      },
      star(state) {
        slots = state.slots;
        egg = state.egg;
        mission = null;
        live.textContent = 'Missão completa!';
        // A comemoração passa na frente do que estiver esperando
        now = null;
        queue.unshift({ type: 'estrela' });
      },
      egg(state, news = null) {
        slots = state.slots;
        egg = state.egg;
        if (news && egg) queue[AT_ONCE.has(news) ? 'unshift' : 'push']({ type: news, baby: egg.filhote });
        if (!now) render();
      },
      // Nasceu: o aviso de que estava quase perde o sentido, mesmo que já venha outro ovo
      born(state) {
        slots = state.slots;
        egg = state.egg;
        queue = queue.filter(item => item.type !== 'pronto');
        if (now?.type === 'pronto') now = null;
        if (!now) render();
      },
      sticker(id, onShow) { queue.push({ type: 'figurinha', ids: [id], onShow }); },
      // Conta o tempo dos avisos; parado na pausa. busy: alguém está falando.
      tick(dt, busy = false) {
        if (now) {
          left -= dt;
          if (left > 0) return;
          now = null;
          if (!advance(busy)) render();
        } else {
          advance(busy);
        }
      },
      hide() { queue = []; now = null; mission = null; render(); },
      get showing() { return now ? now.type : null; }
    };
  }

  window.SerenoPainel = { create, SHOW };
})();
