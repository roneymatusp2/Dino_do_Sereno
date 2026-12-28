/* Caderno de figurinhas (window.SerenoCaderno): três páginas com os filhotes que nasceram, os bichos da trilha e
 * as descobertas do passeio. O que falta aparece em silhueta, com uma dica. Tocar num filhote escolhe quem corre
 * junto. Abre pelo botão da tela inicial, pela pausa ou pelo □ do controle.
 * O que foi encontrado fica guardado por missoes.js; os desenhos vêm de surpresas.js. */
(() => {
  'use strict';

  const PX = 208;          // pixels de cada figurinha
  const ns = 'http://www.w3.org/2000/svg';
  const { PAGES, STICKERS } = window.SerenoMissoes;
  const art = window.SerenoSurpresas;
  // Som de cada bicho quando a figurinha é tocada; os filhotes têm voz de dino pequeno
  const VOICES = {
    tom: 'cats', montana: 'cats', nebraska: 'cats', jabuti: 'jabuti', coelhinho: 'coelhinho', capivara: 'capivara', patinhos: 'patinhos',
    sapinho: 'sapinho', 'bem-te-vi': 'passaro', tucano: 'tucano', corujinha: 'corujinha', borboleta: 'boa',
    bolhas: 'bolha', 'pula-pula': 'boing', tchibum: 'poca', estrela: 'estrela'
  };

  let config = { missoes: null, onChoose: null, canOpen: null };
  let page = 0, cards = [], tabs = [], opener = null, repaint = false, focusAt = 0;

  function icon(path) {
    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('aria-hidden', 'true');
    const shape = document.createElementNS(ns, 'path');
    for (const [key, value] of [['d', path], ['fill', 'none'], ['stroke', 'currentColor'], ['stroke-width', '2'], ['stroke-linecap', 'round'], ['stroke-linejoin', 'round']]) shape.setAttribute(key, value);
    svg.append(shape);
    return svg;
  }
  const STICKER_ICON = 'M20 13.5V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h7.5M20 13.5 13.5 20M20 13.5h-4.5a2 2 0 0 0-2 2V20M9 9.2h.01M14.6 9.2h.01M8.6 12.6c1.6 1.7 4.2 1.7 5.8 0';
  const CLOSE_ICON = 'M6 6l12 12M18 6 6 18';

  function make(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text) node.textContent = text;
    if (tag === 'button') node.type = 'button';
    return node;
  }

  function entry(className, label) {
    const button = make('button', 'album-entry ' + className);
    const badge = make('b', 'caderno-novas');
    badge.hidden = true;
    button.append(icon(STICKER_ICON), document.createTextNode(label), badge);
    return button;
  }

  const homeEntry = entry('album-home caderno-home', 'Figurinhas');
  const pauseEntry = entry('album-pause', 'Figurinhas');
  document.querySelector('.hud').prepend(homeEntry);
  document.getElementById('pause-books').append(pauseEntry);

  const dialog = make('dialog', 'album-overlay caderno-overlay');
  dialog.setAttribute('aria-labelledby', 'caderno-titulo');
  const card = make('article', 'album-card caderno-card');
  const header = make('header', 'album-heading');
  const title = make('h2', '', 'Figurinhas');
  title.id = 'caderno-titulo';
  const score = make('p', 'caderno-placar');
  const closeButton = make('button', 'album-close');
  closeButton.setAttribute('aria-label', 'Fechar caderno');
  closeButton.append(icon(CLOSE_ICON));
  header.append(title, score, closeButton);
  const tabBar = make('div', 'caderno-abas');
  tabBar.setAttribute('role', 'tablist');
  const grid = make('div', 'caderno-grade');
  grid.setAttribute('role', 'tabpanel');
  const caption = make('p', 'caderno-legenda');
  caption.setAttribute('aria-live', 'polite');
  card.append(header, tabBar, grid, caption);
  dialog.append(card);
  document.body.append(dialog);

  const active = () => dialog.open;
  const has = id => config.missoes.count(id) > 0;
  const still = () => document.body.dataset.motion === 'minimo';

  tabs = PAGES.map((info, index) => {
    const button = make('button', 'caderno-aba');
    button.setAttribute('role', 'tab');
    const cv = make('canvas');
    cv.width = cv.height = 96;
    cv.setAttribute('aria-hidden', 'true');
    const count = make('small');
    button.append(cv, make('span', '', info.title), count);
    button.onclick = () => showPage(index);
    tabBar.append(button);
    return { button, cv, count, cover: ['pipoca', 'jabuti', 'estrela'][index] };
  });

  function updateBadges() {
    if (!config.missoes) return;
    const total = config.missoes.fresh.length;
    for (const button of [homeEntry, pauseEntry]) {
      const badge = button.querySelector('.caderno-novas');
      badge.hidden = !total;
      badge.textContent = total;
      button.setAttribute('aria-label', 'Abrir caderno de figurinhas' + (total ? ', ' + total + (total > 1 ? ' novas' : ' nova') : ''));
    }
  }

  function paintCard(item) {
    const c = item.cv.getContext('2d');
    c.clearRect(0, 0, PX, PX);
    const figure = art.sticker(item.id, PX, item.found);
    c.drawImage(figure, 0, 0);
    if (!figure.ready) repaint = true;
  }

  function paintAll() {
    repaint = false;
    for (const item of cards) paintCard(item);
    tabs.forEach(tab => {
      const c = tab.cv.getContext('2d');
      c.clearRect(0, 0, 96, 96);
      const figure = art.sticker(tab.cover, 96, true);
      c.drawImage(figure, 0, 0);
      if (!figure.ready) repaint = true;
    });
  }

  function markCompanion() {
    const companion = config.missoes.baby;
    for (const item of cards) {
      const chosen = item.id === companion;
      item.button.classList.toggle('is-companheiro', chosen);
      if (PAGES[page].id === 'filhotes' && item.found) item.button.setAttribute('aria-pressed', String(chosen));
    }
  }

  function describe(item) {
    const info = STICKERS.get(item.id);
    if (!item.found) return info.hint || 'Este filhote ainda está no ovo';
    if (info.page !== 'filhotes') return info.name;
    return config.missoes.baby === item.id ? info.name + ' corre com você' : 'Toque para passear com ' + info.name;
  }

  function showPage(index, focus = true) {
    leavePage();
    page = (index + PAGES.length) % PAGES.length;
    const info = PAGES[page], fresh = new Set(config.missoes.fresh);
    if (info.id === 'filhotes') art.preloadBabies(info.items.map(baby => baby.id));
    tabs.forEach((tab, i) => {
      const all = PAGES[i].items.length, found = PAGES[i].items.filter(item => has(item.id)).length;
      tab.count.textContent = found < all ? found + ' de ' + all : 'Todas ★';
      tab.button.setAttribute('aria-selected', String(i === page));
      tab.button.classList.toggle('is-active', i === page);
      tab.button.classList.toggle('tem-nova', PAGES[i].items.some(item => fresh.has(item.id)) && i !== page);
      tab.button.tabIndex = i === page ? 0 : -1;
    });
    cards = info.items.map((data, i) => {
      const button = make('button', 'figurinha'), cv = make('canvas'), found = has(data.id);
      cv.width = cv.height = PX;
      cv.setAttribute('aria-hidden', 'true');
      button.append(cv, make('span', '', found ? data.name : '?'));
      if (fresh.has(data.id)) button.append(make('b', 'figurinha-nova', 'Nova!'));
      button.classList.toggle('falta', !found);
      button.setAttribute('aria-label', found ? data.name : 'Ainda não encontrada. ' + (data.hint || 'Este filhote ainda está no ovo'));
      const item = { id: data.id, button, cv, found };
      button.onclick = () => touch(i);
      button.addEventListener('focus', () => { focusAt = i; caption.textContent = describe(item); });
      button.addEventListener('animationend', () => button.classList.remove('is-pulando', 'is-quieta'));
      return item;
    });
    grid.replaceChildren(...cards.map(item => item.button));
    grid.setAttribute('aria-label', info.title);
    score.textContent = config.missoes.stars + ' ★' + (config.missoes.record ? ' · ' + config.missoes.record + ' m' : '');
    score.setAttribute('aria-label', config.missoes.stars + ' estrelas. Passeio mais longo: ' + config.missoes.record + ' metros');
    markCompanion();
    paintAll();
    caption.textContent = info.id === 'filhotes' ? 'Toque num filhote para ele correr com você' : 'Toque numa figurinha';
    if (focus) {
      focusAt = Math.max(0, cards.findIndex(item => fresh.has(item.id)));
      cards[focusAt].button.focus({ preventScroll: true });
    }
  }

  // Quem folheou a página já viu as novidades dela
  function leavePage() {
    for (const item of cards) config.missoes.seen(item.id);
    updateBadges();
  }

  function touch(i) {
    const item = cards[i];
    if (!item) return;
    const info = STICKERS.get(item.id);
    window.DinoSound.unlock();
    item.button.classList.remove('is-pulando', 'is-quieta');
    if (!still()) {
      void item.button.offsetWidth;
      item.button.classList.add(item.found ? 'is-pulando' : 'is-quieta');
    }
    if (!item.found) {
      window.DinoSound.play('ovo');
    } else if (info.page === 'filhotes') {
      const next = config.missoes.baby === item.id ? null : item.id;
      config.missoes.choose(next);
      config.onChoose?.(next);
      window.DinoSound.play(next ? 'filhote' : 'coelhinho');
      markCompanion();
    } else {
      window.DinoSound.play(VOICES[item.id] || 'figurinha');
    }
    caption.textContent = item.found && info.page === 'filhotes' && config.missoes.baby !== item.id
      ? info.name + ' ficou no caderno' : describe(item);
  }

  function open(source) {
    if (active() || !config.missoes || window.SerenoAlbum?.active || window.SerenoDinoPicker?.active) return false;
    if (config.canOpen && !config.canOpen()) return false;
    opener = source?.focus ? source : document.activeElement;
    // Abre na primeira página que tem novidade
    const fresh = new Set(config.missoes.fresh);
    const first = PAGES.findIndex(info => info.items.some(item => fresh.has(item.id)));
    cards = [];
    dialog.showModal();
    showPage(first >= 0 ? first : 0);
    return true;
  }

  function close() {
    if (active()) dialog.close();
  }

  dialog.addEventListener('close', () => {
    if (active()) return;
    leavePage();
    cards = [];
    grid.replaceChildren();
    window.SerenoInput?.consumeConfirm?.();
    window.SerenoInput?.consumeBack?.();
    if (opener?.isConnected) opener.focus({ preventScroll: true });
    opener = null;
  });

  const columns = () => {
    if (cards.length < 2) return 1;
    const top = cards[0].button.offsetTop;
    const wrap = cards.findIndex(item => item.button.offsetTop !== top);
    return wrap < 0 ? cards.length : wrap;
  };

  // Direcional e setas andam pela grade; passar da ponta vira a página
  function move(dir) {
    if (!active()) return;
    const cols = columns(), step = { left: -1, right: 1, up: -cols, down: cols }[dir];
    const next = focusAt + step;
    if (dir === 'left' && focusAt === 0) { showPage(page - 1); cards.at(-1).button.focus({ preventScroll: true }); return; }
    if (dir === 'right' && focusAt === cards.length - 1) { showPage(page + 1); cards[0].button.focus({ preventScroll: true }); return; }
    if (next >= 0 && next < cards.length) cards[next].button.focus({ preventScroll: true });
  }

  function stepPage(dir) { if (active()) showPage(page + Math.sign(dir)); }
  function primary() {
    if (!active()) return;
    if (document.activeElement === closeButton) close(); else touch(focusAt);
  }

  closeButton.onclick = close;
  homeEntry.onclick = () => open(homeEntry);
  pauseEntry.onclick = () => open(pauseEntry);
  dialog.addEventListener('click', e => { if (e.target === dialog) close(); });
  dialog.addEventListener('contextmenu', e => e.preventDefault());
  dialog.addEventListener('keydown', e => {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    const dir = { ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down' }[e.code];
    if (dir) {
      e.preventDefault(); e.stopPropagation();
      if (!e.repeat) move(dir);
    } else if (e.key === 'Escape') {
      e.preventDefault(); e.stopPropagation(); close();
    } else if (e.key === 'Tab') {
      const ring = [tabs[page].button, cards[focusAt]?.button, closeButton].filter(Boolean);
      const at = ring.indexOf(document.activeElement);
      e.preventDefault();
      ring[(at + (e.shiftKey ? -1 : 1) + ring.length) % ring.length].focus();
    }
  });

  window.SerenoAssets?.onReady?.(() => {
    if (!active() || !repaint) return;
    repaint = false;
    requestAnimationFrame(() => { if (active()) paintAll(); });
  });

  window.SerenoCaderno = {
    configure(options) { config = { ...config, ...options }; updateBadges(); },
    open, close, move, stepPage, primary, updateBadges,
    get active() { return active(); }
  };
})();
