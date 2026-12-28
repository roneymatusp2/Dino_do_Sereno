(() => {
  'use strict';
  const byId = id => document.getElementById(id);
  const canvas = byId('scene'), ctx = canvas.getContext('2d');
  const portrait = byId('face').getContext('2d');
  const art = window.DinoArt, sound = window.DinoSound;
  const clamp = (n, a, b) => Math.min(b, Math.max(a, n));
  const cast = window.SerenoCast;
  const family = cast.entries;
  const festa = window.SerenoFesta?.create?.() || null;
  // Desafios: as regras ficam em missoes.js, os desenhos em surpresas.js e o cartão em painel.js
  const missoes = window.SerenoMissoes.create({ storage: (() => { try { return window.localStorage; } catch (_) { return null; } })() });
  const surpresas = window.SerenoSurpresas;
  const crew = surpresas.createCrew(), effects = surpresas.createEffects();
  const painel = window.SerenoPainel.create({
    hud: document.querySelector('.hud'),
    speak: text => { if (!sound.isSpeaking?.()) sound.speak(text); }
  });

  const HORIZON_DIST = 62.5;
  const ENCOUNTER_SPAWN_Z = 0.08;
  const ENCOUNTER_GREET_Z = 0.44;
  const ENCOUNTER_EXIT_Z = 1.24;
  const FIRST_ENCOUNTER_AT = 38;
  const ENCOUNTER_SPACING = 44;

  const pickerDialog = byId('dino-picker');
  const pickerGrid = byId('dino-grid');
  const pickerClose = byId('dino-close');
  const pickerHint = byId('dino-hint');
  const chooseDinoBtn = byId('choose-dino');
  const changeCharBtn = byId('change-char');
  const whoShortcutButtons = Array.from(document.querySelectorAll('[data-picker-cat]'));

  let state = 'home', w = 1, h = 1, dpr = 1, distance = 0, time = 0, lane = 0, visualLane = 0, laneVel = 0;
  let leaves = 0, cleanedCount = 0, jumpTime = 0, bump = 0, last = 0, nextRow = 0, row = 0;
  let nextMessAt = 36, messRowIndex = 0, messList = [], roboSuctionIntensity = 0;
  let nextVisitAt = FIRST_ENCOUNTER_AT, visit = 0, encounterSlot = 0;
  let objects = [], sparks = [], encounters = [], activeCallout = null, visitor = null;
  let pad = false, muted = false;
  let pickerFocusIndex = 0, pickerOpener = null, pickerCards = [];
  let calloutRepaintQueued = false;
  let launchTop = 0, titleBottom = 0, helloAt = -Infinity;
  let gaps = [], birth = null, nextLook = 0, soaring = false, fingers = false;

  try { muted = localStorage.getItem('dinoSom') === 'off'; } catch {}
  const reducePreference = matchMedia('(prefers-reduced-motion: reduce)');
  let minimal = reducePreference.matches, laneStart = 0, laneElapsed = 1, rollIn = 0;
  try { const pref = localStorage.getItem('dinoMovimento'); if (pref) minimal = pref === 'minimo'; } catch {}

  const queryParams = (() => {
    try { return new URLSearchParams(window.location.search || ''); }
    catch (_) { return new URLSearchParams(); }
  })();
  const forcedEncounterName = queryParams.get('encontro') || '';

  function currentPlayer() {
    if (typeof art.getSelectedPlayer === 'function') return art.getSelectedPlayer();
    const id = art.getSelectedDino ? art.getSelectedDino() : 'mascote';
    return { id, category: 'dinos', name: 'Dinossaurinho', sceneNames: [] };
  }

  function isRoboMode(player = currentPlayer()) {
    return Boolean(player && player.category === 'robo');
  }

  function isEncounterCompatible(player, sceneName) {
    if (!player || player.category !== 'family' || !sceneName) return true;
    if (window.SerenoRoster && typeof window.SerenoRoster.conflictsWithScene === 'function') {
      return !window.SerenoRoster.conflictsWithScene(player.id, sceneName);
    }
    return !(Array.isArray(player.sceneNames) && player.sceneNames.includes(sceneName));
  }

  function motionUI() {
    byId('motion').setAttribute('aria-pressed', String(minimal));
    byId('motion').textContent = 'Movimento mínimo ' + (minimal ? 'ligado' : 'desligado');
    document.body.dataset.motion = minimal ? 'minimo' : 'suave';
    window.SerenoPicker?.setMinimal?.(minimal);
  }
  function smooth(p) { return p * p * (3 - 2 * p); }

  function volumeUI() {
    sound.setMuted(muted);
    byId('soundIcon').setAttribute('href', muted ? '#i-mute' : '#i-sound');
    byId('volume').setAttribute('aria-label', muted ? 'Ligar som' : 'Desligar som');
  }
  function resize() {
    const box = canvas.getBoundingClientRect();
    w = Math.max(1, box.width); h = Math.max(1, box.height);
    dpr = Math.min(window.devicePixelRatio || 1, 2, 2400 / Math.max(h, w));
    canvas.width = Math.ceil(w * dpr); canvas.height = Math.ceil(h * dpr);
    measureLaunch();
  }
  // Espaço livre na abertura: os personagens ficam em pé entre o título e o painel de botões
  function measureLaunch() {
    const panel = document.querySelector('.launch')?.getBoundingClientRect();
    if (!panel?.height) return;
    const top = canvas.getBoundingClientRect().top;
    launchTop = panel.top - top;
    titleBottom = (document.querySelector('.wordmark')?.getBoundingClientRect().bottom || top) - top;
  }

  const PAD_ICONS = {
    left: 'assets/controle/playstation_dpad_left.png',
    right: 'assets/controle/playstation_dpad_right.png',
    stick: 'assets/controle/playstation_stick_l_horizontal.png',
    cross: 'assets/controle/playstation_button_color_cross.png'
  };

  function makePadImg(src) {
    const img = document.createElement('img');
    img.className = 'pad-icon';
    img.src = src;
    img.alt = '';
    img.width = 20;
    img.height = 20;
    img.setAttribute('aria-hidden', 'true');
    return img;
  }

  function syncSelectedPlayerUI() {
    const player = currentPlayer();
    const robo = isRoboMode(player);
    document.body.dataset.mode = player.category || 'dinos';

    const chooseLabel = byId('choose-label');
    if (chooseLabel) chooseLabel.textContent = player.name ? ('Com quem brincar · ' + player.name) : 'Com quem brincar?';
    const chooseIcon = byId('chooseIcon');
    if (chooseIcon) {
      const iconHref = player.category === 'family' ? '#i-family' : robo ? '#i-robo' : '#i-dino';
      chooseIcon.setAttribute('href', iconHref);
    }
    for (const btn of whoShortcutButtons) {
      const activeCat = btn.dataset.pickerCat === player.category;
      btn.classList.toggle('is-active', activeCat);
      btn.setAttribute('aria-pressed', String(activeCat));
    }
    const meterIcon = byId('meterIcon');
    const meterLabel = byId('meterLabel');
    if (meterIcon) meterIcon.setAttribute('href', robo ? '#i-clean' : '#i-leaf');
    if (meterLabel) meterLabel.textContent = robo ? ' limpezas' : ' folhas';
    try { window.SerenoWorld?.setHero?.(player); } catch (_) {}
    hud();
    measureLaunch();
  }

  function updateHints() {
    document.body.dataset.pad = pad ? 'on' : 'off';
    const padInfo = byId('padinfo');
    if (padInfo) {
      if (pad) {
        padInfo.replaceChildren(
          makePadImg(PAD_ICONS.left),
          makePadImg(PAD_ICONS.right),
          makePadImg(PAD_ICONS.stick),
          document.createTextNode(' Faixas · '),
          makePadImg(PAD_ICONS.cross),
          document.createTextNode(' Jogar · △ Álbum · □ Figurinhas')
        );
      } else {
        padInfo.textContent = 'Controle ou toque';
      }
    }
    if (pickerHint) {
      pickerHint.classList.toggle('is-pad', pad);
      if (pad) {
        pickerHint.replaceChildren(
          makePadImg(PAD_ICONS.left),
          makePadImg(PAD_ICONS.right),
          makePadImg(PAD_ICONS.stick),
          document.createTextNode(' Escolher · '),
          makePadImg(PAD_ICONS.cross),
          document.createTextNode(' Confirmar · ○ Voltar')
        );
      } else {
        pickerHint.textContent = 'Toque no personagem ou use ←/→ e Enter';
      }
    }
    window.SerenoPicker?.updateHints?.(pad);
  }

  function pickerActive() {
    return Boolean(window.SerenoPicker?.active || (pickerDialog && pickerDialog.open));
  }
  const bookActive = () => Boolean(window.SerenoAlbum?.active || window.SerenoCaderno?.active);

  function status() {
    document.body.dataset.state = state;
    byId('paused').hidden = state !== 'paused';
    byId('callout').hidden = state !== 'play' || !(activeCallout || birth);
    if (state !== 'play') showJumpHint(false);
    updateHints();
    if (state === 'home') measureLaunch();
    keepAwake(state === 'play');
    if (!pickerActive() && !bookActive()) {
      document.activeElement?.blur?.();
    }
  }

  // O botão Pular brilha quando há uma pedra ou um tronco logo à frente na mesma faixa
  let jumpHint = false;
  function showJumpHint(on) {
    if (on === jumpHint) return;
    jumpHint = on;
    document.body.dataset.dica = on ? 'pular' : '';
  }

  // A tela não apaga sozinha durante a corrida
  let wakeLock = null, wakePending = false;
  async function keepAwake(on) {
    try {
      if (!on) {
        const lock = wakeLock;
        wakeLock = null;
        await lock?.release?.();
      } else if (!wakeLock && !wakePending && navigator.wakeLock && !document.hidden) {
        wakePending = true;
        const lock = await navigator.wakeLock.request('screen');
        wakePending = false;
        if (state !== 'play') { await lock.release(); return; }
        wakeLock = lock;
        lock.addEventListener?.('release', () => { if (wakeLock === lock) wakeLock = null; });
      }
    } catch (_) { wakePending = false; }
  }

  // Um gesto de voltar no meio da corrida vira pausa; o segundo sai da página normalmente.
  // No iPhone e no iPad isso só vale quando existe uma página anterior para onde o gesto levaria.
  const backLeavesGame = (() => {
    const apple = /iP(?:hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    const installed = navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;
    return !apple || (!installed && history.length > 1);
  })();
  function guardBack() {
    try { if (backLeavesGame && !history.state?.dinoCorrendo) history.pushState({ dinoCorrendo: true }, ''); } catch (_) {}
  }
  // De volta ao início não há corrida para proteger: a entrada extra do histórico sai junto
  let droppingGuard = false;
  function dropBackGuard() {
    try {
      if (!history.state?.dinoCorrendo) return;
      droppingGuard = true;
      setTimeout(() => { droppingGuard = false; }, 800);
      history.back();
    } catch (_) { droppingGuard = false; }
  }
  window.addEventListener('popstate', () => {
    if (droppingGuard) droppingGuard = false;
    else pause();
  });

  function hud() {
    const counter = byId('leafcount'), meter = byId('distance');
    const value = isRoboMode() ? cleanedCount : leaves;
    const metres = String(Math.floor(distance));
    if (counter && counter.textContent !== String(value)) counter.textContent = value;
    if (meter && meter.textContent !== metres) meter.textContent = metres;
  }

  function onPlayerSelected(entry) {
    const previous = currentPlayer();
    const prevWasRobo = isRoboMode(previous);
    const saved = art.setSelectedPlayer ? art.setSelectedPlayer(entry) : entry;
    const nowRobo = isRoboMode(saved);
    syncSelectedPlayerUI();

    if (state === 'paused') {
      // Switching between Robo and Runner modes switches cleanly to that mode's trail.
      if (prevWasRobo !== nowRobo) {
        if (nowRobo && window.SerenoRobo) {
          // O robô não colhe folhas nem frutas, e a corrida dele não tem o tronco comprido
          objects = objects.filter(o => o.kind !== 'leaf' && o.kind !== 'fruta' && !o.wide);
          messList = window.SerenoRobo.createInitialMess().map(item => ({
            ...item,
            at: Math.max(distance + 11, distance + item.at)
          })).filter(item => !objects.some(o => !o.done && o.lane === item.lane && Math.abs(o.at - item.at) < 3));
          messRowIndex = 0;
          nextMessAt = distance + (window.SerenoRobo.CONSTANTS?.INITIAL_NEXT_ROW_AT || 36);
          roboSuctionIntensity = 0;
        } else {
          messList = [];
          roboSuctionIntensity = 0;
          // Os obstáculos que já estavam no caminho ganham as folhas que a corrida do robô não usa
          const ahead = new Map();
          for (const o of objects) {
            if (isObstacle(o) && !o.done && o.at > distance + 6) ahead.set(o.at, [...(ahead.get(o.at) || []), o.lane]);
          }
          for (const [at, lanes] of ahead) addLeaves(at, lanes, row++);
          if (!objects.some(o => !o.done && o.lane === lane && Math.abs(o.at - distance - 13) < 5)) {
            objects.push({ at: distance + 13, lane, kind: 'leaf' });
          }
        }
      }
      // Remove any un-greeted approaching encounter that conflicts with the newly chosen relative.
      if (saved.category === 'family') {
        encounters = encounters.filter(enc => enc.greeted || isEncounterCompatible(saved, enc.entry.name));
        syncWorldEncounters();
      }
      missoes.setMode({ robo: nowRobo });
      announce();
      hud();
    }
  }

  // --- Legacy fallback dinosaur selector modal (used only if SerenoPicker is unavailable) ---
  function getDinoList() {
    return art.getDinoList ? art.getDinoList() : [
      { id: 'mascote', name: 'Dinossaurinho', desc: 'O mascote da trilha' },
      { id: 'triceratopo', name: 'Tricerátopo', desc: 'Gola larga e três chifres' },
      { id: 'estegossauro', name: 'Estegossauro', desc: 'Placas nas costas' },
      { id: 'diplodoco', name: 'Diplodoco', desc: 'Pescoço bem comprido' }
    ];
  }

  function paintDinoCard(card, animTime) {
    const c = card.ctx;
    const cw = card.canvas.width, ch = card.canvas.height;
    c.clearRect(0, 0, cw, ch);
    const sky = c.createLinearGradient(0, 0, 0, ch);
    sky.addColorStop(0, '#c8ecd9');
    sky.addColorStop(0.66, '#f4ecbc');
    sky.addColorStop(1, '#cbe19e');
    c.fillStyle = sky;
    c.fillRect(0, 0, cw, ch);
    c.fillStyle = '#fff5cc';
    c.beginPath();
    c.arc(cw * 0.78, ch * 0.22, cw * 0.11, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = '#a9d08e';
    c.beginPath();
    c.moveTo(0, ch);
    c.lineTo(0, ch * 0.76);
    c.quadraticCurveTo(cw * 0.5, ch * 0.65, cw, ch * 0.78);
    c.lineTo(cw, ch);
    c.closePath();
    c.fill();
    c.fillStyle = 'rgba(46, 86, 66, 0.20)';
    c.beginPath();
    c.ellipse(cw * 0.5, ch * 0.89, cw * 0.27, ch * 0.042, 0, 0, Math.PI * 2);
    c.fill();
    const scale = Math.min(cw / 164, (ch * 0.86) / 145);
    art.dino(c, cw * 0.5, ch * 0.89, scale, minimal ? 0 : animTime, 0, card.id);
  }

  function paintAllDinoCards(animTime) {
    for (let i = 0; i < pickerCards.length; i++) {
      const card = pickerCards[i];
      const t = i === pickerFocusIndex ? animTime : 0;
      paintDinoCard(card, t);
    }
  }

  function syncPickerSelectionUI() {
    const chosen = art.getSelectedDino ? art.getSelectedDino() : 'mascote';
    pickerCards.forEach((card, idx) => {
      const isSaved = card.id === chosen;
      const isHighlighted = idx === pickerFocusIndex;
      card.el.setAttribute('aria-pressed', String(isSaved));
      card.el.classList.toggle('is-selected', isSaved);
      card.el.classList.toggle('is-active', isHighlighted);
    });
  }

  function buildPickerCards() {
    if (!pickerGrid) return;
    const list = getDinoList();
    pickerGrid.replaceChildren();
    pickerCards = list.map((species, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'dino-choice';
      btn.dataset.dinoId = species.id;
      btn.setAttribute('aria-pressed', 'false');

      const thumb = document.createElement('canvas');
      thumb.className = 'dino-thumb';
      thumb.width = 240;
      thumb.height = 220;
      thumb.setAttribute('aria-hidden', 'true');

      const label = document.createElement('strong');
      label.textContent = species.name;

      const desc = document.createElement('small');
      desc.textContent = species.desc || '';

      btn.append(thumb, label, desc);
      btn.addEventListener('click', () => confirmDinoChoice(idx));
      btn.addEventListener('focus', () => {
        pickerFocusIndex = idx;
        syncPickerSelectionUI();
      });

      pickerGrid.append(btn);
      return { id: species.id, el: btn, canvas: thumb, ctx: thumb.getContext('2d') };
    });
  }

  function movePickerFocus(dir) {
    if (!pickerDialog?.open || !pickerCards.length) return;
    pickerFocusIndex = (pickerFocusIndex + Math.sign(dir) + pickerCards.length) % pickerCards.length;
    syncPickerSelectionUI();
    pickerCards[pickerFocusIndex].el.focus({ preventScroll: true });
    paintAllDinoCards(idle);
  }

  function closeDinoPicker(consumeAll = false) {
    if (window.SerenoPicker?.active) {
      window.SerenoPicker.close(consumeAll);
      return;
    }
    if (!pickerDialog?.open) return;
    if (consumeAll) inputControl.consumeConfirm();
    inputControl.consumeBack();
    pickerDialog.close();
  }

  function confirmDinoChoice(index = pickerFocusIndex) {
    if (!pickerCards.length) return;
    const clamped = ((index % pickerCards.length) + pickerCards.length) % pickerCards.length;
    const chosen = pickerCards[clamped];
    onPlayerSelected({ id: chosen.id, category: 'dinos' });
    sound.unlock();
    sound.play('leaf');
    inputControl.consumeConfirm();
    if (pickerDialog?.open) pickerDialog.close();
  }

  function openCharacterPicker(source, forcedCategory) {
    if (pickerActive() || bookActive()) return;
    if (state !== 'home' && state !== 'paused') return;
    if (window.SerenoPicker && typeof window.SerenoPicker.open === 'function') {
      window.SerenoPicker.open(source, forcedCategory);
      return;
    }
    if (!pickerDialog) return;
    pickerOpener = source?.focus ? source : document.activeElement;
    buildPickerCards();
    const list = getDinoList();
    if (typeof window.SerenoDinos?.preload === 'function') {
      list.forEach(item => { try { window.SerenoDinos.preload(item.id); } catch (_) {} });
    }
    const chosen = art.getSelectedDino ? art.getSelectedDino() : 'mascote';
    const found = pickerCards.findIndex(c => c.id === chosen);
    pickerFocusIndex = found >= 0 ? found : 0;
    syncPickerSelectionUI();
    updateHints();
    paintAllDinoCards(idle);
    pickerDialog.showModal();
    pickerCards[pickerFocusIndex]?.el.focus({ preventScroll: true });
  }

  if (pickerDialog) {
    pickerDialog.addEventListener('close', () => {
      if (pickerDialog.open) return;
      inputControl.consumeConfirm();
      inputControl.consumeBack();
      if (pickerOpener?.isConnected) pickerOpener.focus({ preventScroll: true });
      pickerOpener = null;
    });
    pickerDialog.addEventListener('cancel', e => {
      e.preventDefault();
      closeDinoPicker(false);
    });
    pickerDialog.addEventListener('click', e => {
      if (e.target === pickerDialog) closeDinoPicker(false);
    });
    pickerDialog.addEventListener('keydown', e => {
      if (e.altKey || e.ctrlKey || e.metaKey) return;
      if (e.code === 'ArrowLeft' || e.code === 'KeyA' || e.code === 'ArrowUp') {
        e.preventDefault(); e.stopPropagation();
        if (!e.repeat) movePickerFocus(-1);
      } else if (e.code === 'ArrowRight' || e.code === 'KeyD' || e.code === 'ArrowDown') {
        e.preventDefault(); e.stopPropagation();
        if (!e.repeat) movePickerFocus(1);
      } else if (e.code === 'Escape') {
        e.preventDefault(); e.stopPropagation();
        closeDinoPicker(false);
      } else if (e.code === 'Space' || e.code === 'Enter' || e.code === 'NumpadEnter') {
        if (e.target === pickerClose) {
          e.preventDefault(); e.stopPropagation();
          closeDinoPicker(true);
        } else {
          e.preventDefault(); e.stopPropagation();
          if (!e.repeat) confirmDinoChoice(pickerFocusIndex);
        }
      } else if (e.key === 'Tab') {
        const focusables = [...pickerCards.map(c => c.el), pickerClose].filter(Boolean);
        const current = focusables.indexOf(document.activeElement);
        const next = (current + (e.shiftKey ? -1 : 1) + focusables.length) % focusables.length;
        e.preventDefault();
        focusables[next].focus();
      }
    });
  }
  if (pickerClose) pickerClose.onclick = () => closeDinoPicker(true);
  if (chooseDinoBtn) chooseDinoBtn.onclick = () => openCharacterPicker(chooseDinoBtn);
  if (changeCharBtn) changeCharBtn.onclick = () => openCharacterPicker(changeCharBtn);
  for (const btn of whoShortcutButtons) {
    const iconCanvas = btn.querySelector('canvas.who-icon');
    if (iconCanvas && window.SerenoPicker) {
      if (typeof window.SerenoPicker.registerCategoryCanvas === 'function') {
        window.SerenoPicker.registerCategoryCanvas(iconCanvas, btn.dataset.pickerCat);
      } else if (typeof window.SerenoPicker.paintCategoryIcon === 'function') {
        window.SerenoPicker.paintCategoryIcon(iconCanvas, btn.dataset.pickerCat);
      }
    }
    btn.onclick = () => openCharacterPicker(btn, btn.dataset.pickerCat);
  }

  // --- Encounter scheduling & continuous approach ---
  function nextCompatibleEntry() {
    const runList = cast.getRunEntries ? cast.getRunEntries() : family;
    if (!runList.length) return null;
    const player = currentPlayer();
    if (visit === 0 && forcedEncounterName) {
      const forced = runList.find(e => e.name.toLowerCase() === forcedEncounterName.toLowerCase());
      if (forced && isEncounterCompatible(player, forced.name)) {
        visit++;
        return forced;
      }
    }
    for (let tries = 0; tries < runList.length; tries++) {
      const candidate = runList[visit % runList.length];
      visit++;
      if (isEncounterCompatible(player, candidate.name)) return candidate;
    }
    return runList[visit++ % runList.length];
  }

  function syncWorldEncounters() {
    try {
      window.SerenoWorld?.setEncounterMeters?.(encounters.map(e => ({ at: e.at, side: e.side })));
    } catch (_) {}
  }

  function spawnApproachingEncounters() {
    const horizonAt = distance + HORIZON_DIST * (1 - ENCOUNTER_SPAWN_Z);
    let changed = false;
    while (nextVisitAt <= horizonAt) {
      const entry = nextCompatibleEntry();
      if (!entry) break;
      // Preserve iconic left-margin placement for Musica (Vovô Humberto & Primo Mário)
      // while alternating sides naturally for all other encounters.
      const side = entry.name === 'Musica' ? -1 : (encounterSlot % 2 === 0 ? 1 : -1);
      encounters.push({
        entry,
        at: nextVisitAt,
        side,
        greeted: false,
        greetTime: 0
      });
      sound.prepareVoice?.(entry.clipId);
      encounterSlot++;
      nextVisitAt += ENCOUNTER_SPACING;
      changed = true;
    }
    if (changed) syncWorldEncounters();
  }

  function paintCallout() {
    if (!visitor && !birth) return;
    // O retrato é desenhado em 110 unidades, com o dobro de pixels para ficar nítido no tablet
    portrait.setTransform(byId('face').width / 110, 0, 0, byId('face').height / 110, 0, 0);
    portrait.clearRect(0, 0, 110, 110);
    if (birth) { surpresas.drawBabyPortrait(portrait, 50, 100, .80, birth.baby); return; }
    const wide = visitor.name === 'Quintal';
    cast.draw(portrait, 55, wide ? 86 : 104, wide ? .68 : .90, visitor.name, 0, {
      closeup: true,
      mode: 'closeup',
      width: 110,
      height: 110
    });
  }

  function openCallout(name, line) {
    byId('who').textContent = name;
    byId('message').textContent = line;
    byId('callout').hidden = false;
    paintCallout();
  }

  function triggerEncounterGreeting(enc) {
    birth = null;
    activeCallout = enc;
    visitor = enc.entry;
    openCallout(visitor.title, visitor.line);
    missoes.meet(visitor.name);
    for (const cat of CATS_SEEN[visitor.name] || []) missoes.stick(cat);
    const cue = visitor.name === 'Musica'
      ? 'guitar'
      : visitor.name === 'TiaNikaViolao'
        ? 'nikaGuitar'
        : visitor.pet
          ? 'cats'
          : 'family';
    sound.play(cue);
    sound.speak(visitor.voice, visitor.clipId);
  }

  function start() {
    if (pickerActive() || bookActive()) return;
    const player = currentPlayer();
    const robo = isRoboMode(player);
    sound.unlock();
    state = 'play'; time = 0; distance = 0; leaves = 0; cleanedCount = 0; row = 0;
    visit = 0; encounterSlot = 0;
    lane = visualLane = laneStart = laneVel = jumpTime = bump = rollIn = 0;
    laneElapsed = 1; sparks = []; encounters = []; activeCallout = null; visitor = null;
    roboSuctionIntensity = nextLook = 0; birth = chimeNow = null; soaring = false;
    nextVisitAt = FIRST_ENCOUNTER_AT;

    if (robo && window.SerenoRobo) {
      objects = [];
      messList = window.SerenoRobo.createInitialMess();
      messRowIndex = 0;
      nextMessAt = window.SerenoRobo.CONSTANTS?.INITIAL_NEXT_ROW_AT || 36;
      nextRow = 44;
    } else {
      messList = [];
      objects = [{ at: 13, lane: 0, kind: 'leaf' }, { at: 21, lane: 0, kind: 'leaf' }];
      nextRow = 36;
    }
    gaps = [{ from: robo ? 28 : 21, to: nextRow, lane: 0 }];

    try { window.SerenoWorld?.reset?.(); } catch (_) {}
    festa?.reset();
    calmMeter();
    effects.reset();
    missoes.start({ robo, touch: fingers });
    crew.reset(missoes.baby, missoes.egg);
    surpresas.preloadBabies([missoes.baby, missoes.egg?.filhote]);
    painel.reset(prizes());
    announce();
    syncWorldEncounters();
    spawnApproachingEncounters();
    syncSelectedPlayerUI();
    status();
    hud();
    guardBack();
    sound.play('start');
  }

  function pause() {
    if (state !== 'play') return;
    state = 'paused';
    sound.stopVoice();
    sound.play('pause');
    missoes.store();
    window.SerenoCaderno?.updateBadges();
    status();
  }
  function resume() {
    if (state !== 'paused') return;
    state = 'play';
    rollIn = 0;
    last = 0;
    sound.unlock();
    guardBack();
    status();
  }
  function home() {
    state = 'home';
    encounters = [];
    try { window.SerenoWorld?.reset?.(); } catch (_) {}
    syncWorldEncounters();
    activeCallout = birth = null;
    visitor = null;
    sparks = [];
    messList = [];
    roboSuctionIntensity = 0;
    missoes.stop();
    painel.hide();
    window.SerenoCaderno?.updateBadges();
    sound.stopVoice();
    sound.stopGuitar?.();
    dropBackGuard();
    status();
  }

  function steer(dir) {
    if (window.SerenoPicker?.active) { window.SerenoPicker.move(dir < 0 ? 'left' : 'right'); return; }
    if (pickerDialog?.open) { movePickerFocus(dir); return; }
    if (window.SerenoAlbum?.active) { window.SerenoAlbum.step(dir); return; }
    if (window.SerenoCaderno?.active) { window.SerenoCaderno.move(dir < 0 ? 'left' : 'right'); return; }
    if (state !== 'play') return;
    goToLane(clamp(lane + dir, -1, 1));
  }
  function goToLane(next) {
    if (next === lane) return;
    if (jumpTime === 0) effects.add('poeira', time, { at: distance, lane: visualLane, push: Math.sign(lane - next) });
    laneStart = visualLane; lane = next; laneElapsed = 0;
  }

  // --- Pulo ---
  // O botão acende cedo, porque criança pequena demora a reagir. Quem pula assim que ele acende fica no ar
  // um pouco mais, até passar a pedra, e quem toca em cima da hora também passa.
  const JUMP_TIME = .88, HINT_FROM = 1.05;
  let jumpSpan = JUMP_TIME;
  const pace = () => (minimal ? 3.05 : 3.8);
  // O tronco comprido (wide) fecha as três faixas: só dá para passar pulando
  const OBSTACLES = new Set(['rock', 'log', 'tronco']);
  const isObstacle = o => OBSTACLES.has(o.kind);
  // O salto do cogumelo é sempre do mesmo comprimento, em metros, para alcançar o que está no alto
  const BOUNCE_REACH = 5.1, BOUNCE_LIFT = 1.9;

  // Segundos até o próximo obstáculo da faixa, contando a retomada gradual depois do início e da pausa
  function obstacleIn() {
    let gap = Infinity;
    for (const o of objects) {
      if (!o.done && isObstacle(o) && o.at > distance && (o.wide || Math.abs(o.lane - lane) < .5)) gap = Math.min(gap, o.at - distance);
    }
    let seconds = 0;
    while (gap > 0 && seconds < 1.5) {
      gap -= .05 * pace() * smooth(Math.min(1, rollIn + seconds / 1.45));
      seconds += .05;
    }
    return gap > 0 ? Infinity : seconds;
  }

  function jump() {
    if (state !== 'play' || jumpTime !== 0) return;
    const ahead = obstacleIn();
    jumpSpan = ahead > .7 && ahead < HINT_FROM + .1 ? ahead + .2 : JUMP_TIME;
    jumpTime = jumpSpan;
    soaring = false;
    sound.play('jump');
  }

  function bounce() {
    jumpSpan = BOUNCE_REACH / pace();
    jumpTime = jumpSpan;
    soaring = true;
  }

  const leapNow = () => (jumpTime ? Math.sin(Math.PI * jumpTime / jumpSpan) : 0);
  const airborne = () => jumpTime > 0 && (leapNow() >= .28 || jumpTime > jumpSpan - .12);

  function upAction() {
    if (window.SerenoPicker?.active) { window.SerenoPicker.move('up'); return; }
    if (pickerDialog?.open) { movePickerFocus(-1); return; }
    if (window.SerenoCaderno?.active) { window.SerenoCaderno.move('up'); return; }
    if (state === 'play') jump();
  }
  function downAction() {
    if (window.SerenoPicker?.active) { window.SerenoPicker.move('down'); return; }
    if (pickerDialog?.open) { movePickerFocus(1); return; }
    if (window.SerenoAlbum?.active) { window.SerenoAlbum.toggleGuitarFocus?.(); return; }
    if (window.SerenoCaderno?.active) window.SerenoCaderno.move('down');
  }
  function tabAction(dir) {
    if (window.SerenoPicker?.active) { window.SerenoPicker.stepCategory(dir); return; }
    if (window.SerenoCaderno?.active) window.SerenoCaderno.stepPage(dir);
  }
  function primary() {
    if (window.SerenoPicker?.active) { window.SerenoPicker.confirm(); return; }
    if (pickerDialog?.open) { confirmDinoChoice(pickerFocusIndex); return; }
    if (window.SerenoAlbum?.active) {
      if (typeof window.SerenoAlbum.primaryAction === 'function') window.SerenoAlbum.primaryAction();
      else window.SerenoAlbum.step(1);
      return;
    }
    if (window.SerenoCaderno?.active) { window.SerenoCaderno.primary(); return; }
    if (state === 'home') start();
    else if (state === 'paused') resume();
    else jump();
  }
  function confirmAction() {
    if (window.SerenoPicker?.active) { window.SerenoPicker.confirm(); return; }
    if (pickerDialog?.open) { confirmDinoChoice(pickerFocusIndex); return; }
    if (window.SerenoAlbum?.active) { window.SerenoAlbum.close(); return; }
    if (window.SerenoCaderno?.active) { window.SerenoCaderno.primary(); return; }
    menu();
  }
  function backAction() {
    if (window.SerenoPicker?.active) { window.SerenoPicker.close(false); return; }
    if (pickerDialog?.open) { closeDinoPicker(false); return; }
    if (window.SerenoAlbum?.active) { window.SerenoAlbum.close(); return; }
    if (window.SerenoCaderno?.active) { window.SerenoCaderno.close(); return; }
    if (state === 'paused') resume();
    else if (state === 'play') pause();
  }
  function menu() {
    if (window.SerenoPicker?.active) { window.SerenoPicker.close(false); return; }
    if (pickerDialog?.open) { closeDinoPicker(false); return; }
    if (window.SerenoAlbum?.active) { window.SerenoAlbum.close(); return; }
    if (window.SerenoCaderno?.active) { window.SerenoCaderno.close(); return; }
    if (state === 'play') pause();
    else primary();
  }

  // Folhas de cada fileira: uma sozinha, um caminho de três ou uma extra no alto, em cima do obstáculo.
  // Sempre existe folha numa faixa livre, então dá para brincar só com esquerda e direita. O tronco comprido é
  // a exceção: ele só aparece para quem já pula bem, e as folhas dele ficam todas no alto.
  function addLeaves(at, blocked, index) {
    const options = [-1, 0, 1].filter(i => !blocked.includes(i));
    if (!options.length) {
      for (const l of blocked) objects.push({ at, lane: l, kind: 'leaf', high: true });
      return 0;
    }
    const good = options[Math.floor(Math.random() * options.length)];
    for (const step of index % 2 === 1 ? [-2.4, 0, 2.4] : [0]) {
      objects.push({ at: at + step, lane: good, kind: 'leaf' });
    }
    if (missoes.highLeaf(index)) objects.push({ at, lane: blocked[index % blocked.length], kind: 'leaf', high: true });
    return good;
  }

  function addRow() {
    const robo = isRoboMode(), at = nextRow;
    const blockedByMess = robo
      ? new Set(messList.filter(m => Math.abs(m.at - at) < 5.5).map(m => Math.round(m.lane)))
      : new Set();
    const freeLanes = [-1, 0, 1].filter(l => !blockedByMess.has(l));
    let near = 0;
    if (freeLanes.length) {
      const plan = missoes.planRow(row, freeLanes);
      if (plan.wide) objects.push({ at, lane: 0, kind: 'tronco', wide: true });
      else plan.lanes.forEach((l, i) => objects.push({ at, lane: l, kind: (row + i) % 3 === 1 ? 'log' : 'rock' }));
      near = robo ? [0, -1, 1].find(l => !plan.lanes.includes(l)) ?? 0 : addLeaves(at, plan.lanes, row);
    }
    nextRow += missoes.rowGap();
    gaps.push({ from: at, to: nextRow, lane: near });
    row++;
  }

  // Surpresa no meio do intervalo entre duas fileiras. Ela brota já perto, para combinar com a missão do momento,
  // sempre a uma faixa de distância no máximo de onde a criança acabou de passar.
  const GROW_AT = 30;
  function addTreat(gap) {
    const plan = missoes.planTreat(objects.some(o => o.kind === 'ovo' && !o.done));
    if (!plan) return;
    // O cogumelo fica mais perto da fileira que passou, para sobrar chão depois do salto
    const middle = (gap.from + gap.to) / 2, mushroomAt = Math.min(gap.from + 9, gap.to - 10);
    const roomAt = (l, at) => [...objects, ...messList].every(o => Math.abs(o.at - at) > 4 || !(o.wide || Math.abs(o.lane - l) < .5));
    const reachable = at => [0, -1, 1].map(step => gap.lane + step).filter(l => Math.abs(l) <= 1 && roomAt(l, at));
    const put = (kind, at, l, more) => objects.push({ kind, at, lane: l, born: time, ...more });
    let { kind } = plan;
    let lanes = reachable(kind === 'cogumelo' ? mushroomAt : middle);
    if (kind === 'cogumelo') {
      // O salto termina perto da fileira seguinte: só vale a faixa que estiver livre lá
      lanes = lanes.filter(l => !objects.some(o => isObstacle(o) && Math.abs(o.at - gap.to) < 1 && (o.wide || o.lane === l)));
      if (!lanes.length) { kind = 'bolha'; lanes = reachable(middle); }
    }
    if (!lanes.length) return;
    const l = lanes[Math.floor(Math.random() * lanes.length)];
    if (kind === 'bolha') {
      [44, 58, 44].forEach((height, i) => put('bolha', middle + (i - 1) * 1.3, l, { height }));
    } else if (kind === 'cogumelo') {
      put('cogumelo', mushroomAt, l);
      const up = isRoboMode() ? 'bolha' : 'leaf';
      [[1.4, 100], [2.4, 128], [3.3, 100]].forEach(([ahead, height]) => put(up, mushroomAt + ahead, l, { height, high: true }));
    } else if (kind === 'fruta') {
      put('fruta', middle, l, { fruit: plan.fruit });
      const other = [-1, 0, 1].filter(x => x !== l && roomAt(x, middle));
      if (plan.decoy && other.length) put('fruta', middle, other[Math.floor(Math.random() * other.length)], { fruit: plan.decoy });
    } else {
      if (kind === 'ovo') surpresas.preloadBabies([plan.baby]);
      put(kind, middle, l, { baby: plan.baby });
    }
  }

  function burst(color, count) {
    if (minimal) return;
    const p = window.dinoTrackPoint(w, h, 1, visualLane);
    for (let i = 0; i < count; i++) {
      const a = Math.PI * 2 * i / count;
      sparks.push({ x: p.x, y: p.y - 59 * p.scale, vx: Math.cos(a) * 74 * p.scale, vy: (Math.sin(a) * 55 - 42) * p.scale, life: .6, color });
    }
  }

  // Conta mais uma folha ou limpeza e comemora as dezenas
  function reward(total) {
    const prize = festa ? festa.collect(total, time) : { step: 0, party: false, rainbow: false };
    if (prize.party) {
      chime(prize.rainbow ? 'arcoiris' : 'festa');
      missoes.stick('borboleta');
      if (prize.rainbow) missoes.stick('arco-iris');
      burst('#ffe08a', 12);
      calmMeter();
      void scoreMeter?.offsetWidth;
      scoreMeter?.classList.add('is-party');
    }
    return prize;
  }

  const scoreMeter = byId('leafcount')?.closest('.meter');
  function calmMeter() { scoreMeter?.classList.remove('is-party'); }
  scoreMeter?.addEventListener('animationend', calmMeter);

  // Um som por vez: quando várias coisas boas acontecem juntas, toca só a mais importante.
  const RANK = { bump: 1, boa: 1, leaf: 1, bolha: 2, nham: 2, carinho: 2, marco: 2, figurinha: 2, missao: 3, poca: 3, boing: 3, ovo: 4, festa: 4, estrela: 5, arcoiris: 6, nasceu: 7 };
  let chimeNow = null;
  function chime(kind, step) {
    if (!chimeNow || (RANK[kind] || 2) >= (RANK[chimeNow.kind] || 2)) chimeNow = { kind, step };
  }

  const prizes = () => ({ slots: missoes.slots, egg: missoes.egg });

  // Leva as novidades das regras para o cartão, a turma, os efeitos e o som
  function announce() {
    for (const news of missoes.drain()) {
      if (news.type === 'missao') {
        painel.mission(news.mission, news.quiet, news.quiet ? null : () => chime('missao'));
      } else if (news.type === 'progresso') {
        painel.progress();
      } else if (news.type === 'estrela') {
        painel.star(prizes());
        effects.add('estrela', time);
        festa?.cheer(time);
        chime('estrela');
      } else if (news.type === 'ovo-na-trilha') {
        surpresas.preloadBabies([news.baby]);
        painel.egg(prizes());
      } else if (news.type === 'ovo') {
        crew.catchEgg(news.baby, time);
        painel.egg(prizes(), 'ovo');
        chime('ovo');
      } else if (news.type === 'calor') {
        crew.warm(time);
        painel.egg(prizes(), news.ready ? 'pronto' : null);
      } else if (news.type === 'nasceu') {
        crew.hatch(news.baby, time);
        painel.born(prizes());
        effects.add('casca', time, { at: distance, lane: visualLane, dx: -63, color: surpresas.SHELL[news.baby] });
        festa?.cheer(time);
        chime('nasceu');
        birth = { baby: news.baby, age: 0 };
        if (news.first) openCallout(news.name + ' nasceu!', 'Agora passeia com você');
        else openCallout(news.name + ' de novo!', 'Veio passear outra vez');
      } else if (news.type === 'figurinha') {
        painel.sticker(news.id, () => chime('figurinha'));
      }
    }
  }

  // O ovo pronto choca no intervalo entre duas pessoas, com tempo de apresentar o filhote sem atropelar ninguém
  const BIRTH_TIME = 3.8;
  function hatchWhenCalm() {
    const egg = missoes.egg;
    if (!egg?.comigo || egg.calor < egg.precisa || jumpTime > 0 || activeCallout || birth || sound.isSpeaking?.()) return;
    const waiting = encounters.filter(enc => !enc.greeted).map(enc => enc.at - HORIZON_DIST * (1 - ENCOUNTER_GREET_Z) - distance);
    if (Math.min(Infinity, ...waiting) > (BIRTH_TIME + .4) * pace()) missoes.hatch();
  }

  // Lugares, festas, bichos e placas que viram figurinha quando a criança passa por eles
  const CATS_SEEN = {
    Gatinhos: ['tom', 'montana', 'nebraska'], Lucas: ['tom'], Tom: ['tom'], Montana: ['montana'], Nebraska: ['nebraska'], Carona: ['tom', 'nebraska']
  };
  function lookAround() {
    if (distance < nextLook) return;
    if (Math.floor(distance / 100) > Math.floor((nextLook - 2) / 100) && distance >= 100) {
      chime('marco');
      burst('#ffe08a', 10);
    }
    nextLook = distance + 2;
    missoes.travel(distance);
    const world = window.SerenoWorld, here = world?.getState?.(distance);
    if (!here) return;
    if (here.lakeAmt > .7) missoes.stick('lago');
    if (here.nightMix > .7) missoes.stick('noite');
    if (here.natalMix > .6) missoes.stick('natal');
    if (here.carnavalMix > .6) missoes.stick('carnaval');
    for (const id of world.seenAt?.(distance) || []) missoes.stick(id);
  }

  // Altura do desenho: pulo do jogador ou pulinho de alegria, o que estiver mais alto.
  // As colisões usam só o pulo de verdade.
  function liftNow() {
    const leap = leapNow();
    return minimal || !festa ? leap : Math.max(leap, festa.joy(time) * .6);
  }
  const liftUnits = () => liftNow() * (minimal ? 26 : 45) * (soaring && jumpTime > 0 ? BOUNCE_LIFT : 1);

  // Poça e cogumelo valem enquanto o pé estiver em cima deles; o resto vale no instante em que se passa
  const UNDERFOOT = { poca: [-.9, .9], cogumelo: [-1, .6] };

  function takeTreat(o) {
    const spot = { at: o.at, lane: o.lane, height: o.height || 0 };
    if (o.kind === 'poca') {
      effects.add('respingo', time, spot);
      chime('poca');
    } else if (o.kind === 'cogumelo') {
      bounce();
      chime('boing');
    } else if (o.kind === 'bolha') {
      effects.add('estouro', time, spot);
      chime('bolha');
    } else if (o.kind === 'fruta') {
      effects.add('mordida', time, { ...spot, color: surpresas.FRUIT_COLOR[o.fruit] });
      chime('nham');
    } else if (o.kind === 'ovo') {
      missoes.catchEgg();
      return;
    }
    missoes.hit(o.kind, o.fruit);
  }

  function update(dt) {
    time += dt;
    rollIn = Math.min(1, rollIn + dt / 1.45);
    distance += dt * pace() * smooth(rollIn);
    hud();

    const prevVisual = visualLane;
    laneElapsed = Math.min(1, laneElapsed + dt / (minimal ? .54 : .42));
    visualLane = laneStart + (lane - laneStart) * smooth(laneElapsed);
    laneVel = dt > 0 && laneElapsed < 1 ? clamp((visualLane - prevVisual) / dt, -4, 4) : 0;

    if (jumpTime > 0 && jumpTime <= dt) effects.add('poeira', time, { at: distance, lane: visualLane });
    jumpTime = Math.max(0, jumpTime - dt);
    bump = Math.max(0, bump - dt);
    crew.update(dt, time, visualLane, liftUnits());

    const robo = isRoboMode();
    if (robo && window.SerenoRobo) {
      while (nextMessAt < distance + 58) {
        const added = window.SerenoRobo.spawnRow(nextMessAt, messRowIndex, [...objects, ...messList]);
        if (Array.isArray(added)) messList.push(...added);
        nextMessAt += window.SerenoRobo.nextRowSpacing(messRowIndex);
        messRowIndex++;
      }
    }
    while (nextRow < distance + 58) addRow();
    while (gaps.length && (gaps[0].from + gaps[0].to) / 2 < distance + GROW_AT) addTreat(gaps.shift());

    spawnApproachingEncounters();
    for (const enc of encounters) {
      const z = 1 + (distance - enc.at) / HORIZON_DIST;
      if (!enc.greeted && z >= ENCOUNTER_GREET_Z) {
        enc.greeted = true;
        enc.greetTime = 0;
        triggerEncounterGreeting(enc);
      } else if (enc.greeted) {
        enc.greetTime += dt;
      }
    }
    const prevEncCount = encounters.length;
    encounters = encounters.filter(enc => (1 + (distance - enc.at) / HORIZON_DIST) <= ENCOUNTER_EXIT_Z);
    if (encounters.length !== prevEncCount) syncWorldEncounters();
    if (activeCallout) {
      const calloutZ = 1 + (distance - activeCallout.at) / HORIZON_DIST;
      if (activeCallout.greetTime > 5.8 || calloutZ > 1.22) {
        activeCallout = null;
        visitor = null;
        byId('callout').hidden = true;
      }
    }
    if (birth && (birth.age += dt) > BIRTH_TIME) {
      birth = null;
      byId('callout').hidden = !activeCallout;
    }

    if (robo && window.SerenoRobo) {
      const res = window.SerenoRobo.updateMess(
        messList,
        { distance, lane, visualLane, paused: false, minimal },
        dt,
        {
          onCleaned: () => {
            cleanedCount++;
            sound.play('suction');
            burst('#b4fff4', 7);
            reward(cleanedCount);
            missoes.hit('limpeza');
            hud();
          }
        }
      );
      roboSuctionIntensity = res ? (res.suctionIntensity || 0) : 0;
    } else {
      roboSuctionIntensity = 0;
    }

    const flying = airborne();
    let passed = null;
    for (const obj of objects) {
      if (obj.done) continue;
      const past = distance - obj.at, onTop = UNDERFOOT[obj.kind];
      if (past < (onTop ? onTop[0] : 0)) continue;
      const here = obj.wide || Math.abs(obj.lane - visualLane) <= .51;
      if (onTop) {
        obj.done = past > onTop[1];
        if (obj.done || !here || flying) continue;
        obj.done = true;
        obj.hitAt = time;
        takeTreat(obj);
        continue;
      }
      obj.done = true;
      if (isObstacle(obj)) {
        // Fileira com dois obstáculos conta uma vez só, pelo que aconteceu com quem joga
        const result = !here ? 'desviou' : flying ? 'pulou' : 'bateu';
        if (!passed || here) passed = { result, trunk: Boolean(obj.wide) };
        if (!here) continue;
        if (flying) {
          chime('boa');
          burst('#fff2b8', 6);
          missoes.hit('pulo');
        } else {
          bump = .6;
          chime('bump');
          burst('#ffe3a7', 5);
        }
      } else if (here && (!obj.high || flying)) {
        if (obj.kind !== 'leaf') {
          obj.collected = true;
          takeTreat(obj);
        } else if (!robo) {
          obj.collected = true;
          leaves++;
          const prize = reward(leaves);
          if (!prize.party) chime('leaf', prize.step);
          burst('#d9f58b', 8);
          missoes.hit('folha');
          if (obj.high) missoes.hit('alta');
          hud();
        }
      }
    }
    if (passed) missoes.feel(passed.result, passed.trunk);
    showJumpHint(jumpTime === 0 && obstacleIn() < HINT_FROM);
    objects = objects.filter(o => o.at > distance - 13);

    lookAround();
    announce();   // o que o ovo tem a dizer sai antes de ele nascer
    hatchWhenCalm();
    const talking = Boolean(activeCallout || birth || sound.isSpeaking?.());
    missoes.tick(dt, talking);
    announce();
    painel.tick(dt, talking);
    if (chimeNow) sound.play(chimeNow.kind, chimeNow.step);
    chimeNow = null;

    for (const s of sparks) { s.life -= dt; s.x += s.vx * dt; s.y += s.vy * dt; s.vy += 70 * dt; }
    sparks = sparks.filter(s => s.life > 0);

    try {
      window.SerenoWorld?.update?.(distance, dt, {
        minimal,
        paused: false,
        rainbow: festa ? festa.rainbow(time) : 0,
        hasEncounter: encounters.length > 0,
        activeEncounterZ: encounters.length ? Math.max(...encounters.map(e => 1 + (distance - e.at) / HORIZON_DIST)) : 0
      });
    } catch (_) {}
  }

  function shadow(x, y, scale) {
    ctx.fillStyle = 'rgba(75,65,41,.23)';
    ctx.beginPath();
    ctx.ellipse(x, y, 35 * scale, 8 * scale, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  const HIGH_LEAF = 62;
  function leafAt(p, t, high = false, height = HIGH_LEAF) {
    const s = p.scale * .80;
    if (!high) shadow(p.x, p.y, s * .6);
    const y = p.y - s * ((high ? height : 18) + (minimal ? 0 : (high ? 3 : 1.2) * Math.sin(t * 1.6)));
    ctx.save();
    ctx.shadowColor = '#fef0a2';
    ctx.shadowBlur = 6 * s;
    art.prop(ctx, p.x, y, s, 'leaf', minimal ? 0 : t);
    ctx.restore();
  }

  const zOf = (from, at) => 1 + (from - at) / HORIZON_DIST;

  function encounterMarginLane(name) {
    const wide = w >= h;
    const base = wide ? 1.74 : 1.62;
    const wideGroup = name === 'Quintal' || name === 'Gatinhos' || name === 'Parque' ||
      name === 'AriWaniaIlde' || name === 'WaniaErasmo';
    return wideGroup ? base + 0.08 : base;
  }

  function drawEncounter(enc, p, z) {
    const entry = enc.entry;
    const s = p.scale * 1.33;
    const riding = entry.name === 'Gatinhos' || entry.name === 'Carona';
    const fadeIn = clamp((z - 0.05) / 0.11, 0, 1);
    const animT = minimal ? 0 : (enc.greeted ? time : time * 0.35);
    const x = p.x;
    const y = p.y - (riding && !minimal ? Math.sin(time * 2) * s : 0);

    ctx.save();
    ctx.globalAlpha *= fadeIn;
    shadow(x, p.y, s);
    cast.draw(ctx, x, y, s, entry.name, animT, {
      mode: 'track',
      z,
      side: enc.side,
      greeted: enc.greeted
    });

    if (minimal || !enc.greeted || enc.greetTime > 5.2) {
      ctx.restore();
      return;
    }

    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    for (let i = 0; i < 2; i++) {
      const phase = (enc.greetTime * .54 + i * .25) % 1;
      const x0 = Math.sin(i * 2.5 + phase * 4) * 36, y0 = -91 - phase * 38;
      ctx.save();
      ctx.translate(x0, y0);
      ctx.globalAlpha = .82 * Math.sin(Math.PI * phase);
      ctx.lineWidth = 1.3;
      if (entry.pet) {
        ctx.fillStyle = '#a86860'; ctx.beginPath(); ctx.ellipse(0, 0, 3, 2.5, 0, 0, 7); ctx.fill();
        for (let k = 0; k < 3; k++) { ctx.beginPath(); ctx.arc(-2.8 + k * 2.8, -3.5 - (k === 1), 1.2, 0, 7); ctx.fill(); }
      } else if (entry.name === 'Sereno') {
        ctx.strokeStyle = '#66b8bf'; ctx.fillStyle = '#f5ffff'; ctx.beginPath(); ctx.arc(0, 0, 4 + i, 0, 7); ctx.stroke();
        ctx.beginPath(); ctx.arc(-2, -2, 1.2, 0, 7); ctx.fill();
      } else {
        ctx.fillStyle = entry.name === 'Avós' ? '#ea9d49' : '#e78085';
        ctx.beginPath(); ctx.moveTo(0, 4);
        ctx.bezierCurveTo(-12, -3, -4, -9, 0, -4);
        ctx.bezierCurveTo(5, -9, 11, -2, 0, 4);
        ctx.fill();
      }
      ctx.restore();
    }
    ctx.restore();
    ctx.restore();
  }

  function playScene() {
    const player = currentPlayer();
    const robo = isRoboMode(player);
    const items = objects
      .filter(o => !o.collected)
      .map(o => ({ ...o, z: 1 + (distance - o.at) / HORIZON_DIST }));

    if (robo && messList.length) {
      for (const m of messList) {
        items.push({ kind: 'mess', mess: m, at: m.at, lane: m.lane, z: 1 + (distance - m.at) / HORIZON_DIST });
      }
    }

    for (const enc of encounters) {
      const z = 1 + (distance - enc.at) / HORIZON_DIST;
      if (z >= 0.05 && z <= ENCOUNTER_EXIT_Z) {
        items.push({
          kind: 'family',
          enc,
          z,
          lane: enc.side * encounterMarginLane(enc.entry.name)
        });
      }
    }

    items.push({ kind: 'player', z: 1, lane: visualLane });
    items.sort((a, b) => a.z - b.z);

    const playerPt = window.dinoTrackPoint(w, h, 1, visualLane);
    const heroHeight = robo ? 74 : player.category === 'family' ? 128 * (player.heightScale || 1) : 118;
    for (const item of items) {
      if (item.z < 0.03) continue;
      const p = window.dinoTrackPoint(w, h, item.z, item.lane);
      if (item.kind === 'player') {
        const lift = liftNow();
        shadow(p.x, p.y, p.scale * (1 - (soaring && jumpTime > 0 ? .4 : .22) * lift));
        festa?.drawButterflies(ctx, p, heroHeight, time, minimal, 'back');
        ctx.save();
        ctx.translate(p.x, p.y - p.scale * liftUnits());
        if (typeof art.playableRunner === 'function') {
          art.playableRunner(ctx, 0, 0, p.scale, minimal ? 0 : time, lift, player, {
            laneVel: minimal ? 0 : laneVel,
            minimal,
            paused: state === 'paused',
            suction: roboSuctionIntensity,
            bump: bump / 0.6,
            skipShadow: true
          });
        } else {
          (art.runner || art.dino)(ctx, 0, 0, p.scale, minimal ? 0 : time, lift);
        }
        ctx.restore();
        const egg = missoes.egg;
        crew.draw(ctx, (z, at) => window.dinoTrackPoint(w, h, z, at), time, minimal, egg ? egg.calor / egg.precisa : 0, w);
        festa?.drawButterflies(ctx, p, heroHeight, time, minimal, 'front');
      } else if (item.kind === 'family') {
        drawEncounter(item.enc, p, item.z);
      } else if (item.kind === 'mess') {
        window.SerenoRobo?.drawMess?.(ctx, item.mess, p, minimal ? 0 : time, minimal, {
          robotPoint: playerPt
        });
      } else if (item.kind === 'leaf') {
        ctx.save();
        if (item.born !== undefined) ctx.globalAlpha *= clamp((time - item.born) / .4, 0, 1);
        leafAt(p, time, item.high, item.height);
        ctx.restore();
      } else if (item.kind === 'tronco') {
        const left = window.dinoTrackPoint(w, h, item.z, -1.46), right = window.dinoTrackPoint(w, h, item.z, 1.46);
        surpresas.drawTrunk(ctx, left.x, right.x, p.y, p.scale);
      } else if (!isObstacle(item)) {
        surpresas.drawTreat(ctx, item, p, time, minimal);
      } else {
        shadow(p.x, p.y, p.scale * .72);
        art.prop(ctx, p.x, p.y, p.scale * .87, item.kind, minimal ? 0 : time);
      }
    }

    festa?.drawCares(ctx, w, h, distance, time, minimal, window.dinoTrackPoint, zOf);
    effects.draw(ctx, time, minimal, {
      distance, height: heroHeight + liftUnits(), hero: playerPt, depth: zOf,
      point: (z, at) => window.dinoTrackPoint(w, h, z, at)
    });

    ctx.save();
    for (const s of sparks) {
      ctx.globalAlpha = clamp(s.life * 2, 0, 1);
      ctx.fillStyle = s.color;
      ctx.beginPath();
      ctx.arc(s.x, s.y, 3 + 2 * s.life, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function splash(t) {
    const s = Math.min(w / 370, h / 670);
    const player = currentPlayer();
    // Chão da abertura: a linha onde todos ficam em pé, sempre acima dos botões
    const floorY = Math.min(h * .75, (launchTop || h) - 10);
    const depthFor = y => Math.pow(clamp((y - h * .305) / (h * .545), .02, 1), 1 / 1.62);
    for (const [z, l] of [[.33, 0], [.43, -1], [.55, 0]]) leafAt(window.dinoTrackPoint(w, h, z, l), t);
    const l = window.dinoTrackPoint(w, h, Math.min(.88, depthFor(floorY)), -1.28);
    const r = window.dinoTrackPoint(w, h, Math.min(.82, depthFor(floorY - 4)), 1.31);
    cast.draw(ctx, l.x, l.y, .88 * l.scale, 'Família', minimal ? 0 : t, { mode: 'home' });
    cast.draw(ctx, r.x, r.y, .86 * r.scale, 'Gatinhos', minimal ? 0 : t, { mode: 'home' });
    const y = Math.min(h * .715, floorY);
    // No celular em pé, quem tem filhote fica um pouco menor para os gatinhos continuarem aparecendo
    const fit = missoes.baby && w < h && w < 560 ? .87 : 1;
    const heroScale = clamp(Math.min(s * (player.category === 'robo' ? 1.55 : 1.72) * fit, (y - titleBottom) / 128), .4, 2.75);
    // Tocar no personagem da abertura arranca dois pulinhos
    const hello = (t - helloAt) / 1.1;
    const hop = !minimal && hello >= 0 && hello < 1 ? Math.abs(Math.sin(hello * Math.PI * 2)) * (1 - hello * .35) : 0;
    shadow(w * .5, y, heroScale * (1 - .2 * hop));
    const heroY = y - hop * 20 * heroScale;
    if (typeof art.playablePortrait === 'function') {
      art.playablePortrait(ctx, w * .5, heroY, heroScale, minimal ? 0 : t * .55, player);
    } else {
      art.dino(ctx, w * .5, heroY, heroScale, minimal ? 0 : t * .55, 0);
    }
    // O filhote que passeia junto também espera na abertura
    if (missoes.baby) {
      const babyScale = heroScale * .43, x = w * .5 + heroScale * 51, up = minimal || !hop ? 0 : Math.abs(Math.sin(hello * Math.PI * 3)) * 16 * babyScale;
      shadow(x, y + 6 * heroScale, babyScale);
      surpresas.drawBabyPortrait(ctx, x, y + 6 * heroScale - up, babyScale, missoes.baby, minimal ? 0 : t);
    }
  }

  let idle = 0;
  function frame(now) {
    // Pedido no começo: se algo falhar num quadro, o próximo vem do mesmo jeito e o passeio não congela
    requestAnimationFrame(frame);
    const dt = last ? clamp((now - last) / 1000, 0, .055) : 0; last = now;
    if (state === 'play') update(dt);
    else if (state === 'home' && !minimal) idle += dt;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const homeMode = state === 'home';
    window.drawDinoTrack(ctx, w, h, homeMode ? 0 : distance, homeMode ? idle : time, art, minimal);
    if (homeMode) splash(idle); else playScene();
    if (window.SerenoPicker?.active) window.SerenoPicker.paint(idle);
    else if (pickerDialog?.open) paintAllDinoCards(idle);
  }

  function preloadPriorityAssets() {
    const player = currentPlayer();
    if (player.category === 'dinos') {
      try { window.SerenoDinos?.preload?.(player.id); } catch (_) {}
    } else if (player.category === 'family') {
      try { window.SerenoFamilyRunners?.preload?.(player.id); } catch (_) {}
    } else if (player.category === 'robo') {
      try { window.SerenoRobo?.preload?.(); } catch (_) {}
    }
    surpresas.preloadBabies([missoes.baby, missoes.egg?.filhote]);
    try { window.SerenoCatsProps?.preload?.('home'); } catch (_) {}
    try { window.SerenoPeople?.preload?.('home'); } catch (_) {}

    const backgroundLoad = () => {
      try { window.SerenoAssets?.preload?.(Object.values(PAD_ICONS)); } catch (_) {}
      try { sound.preloadGuitar?.(); } catch (_) {}
      try {
        for (const species of getDinoList()) {
          if (species.id !== player.id) window.SerenoDinos?.preload?.(species.id);
        }
      } catch (_) {}
      try { window.SerenoRoster?.preloadPortraits?.(); } catch (_) {}
      try { window.SerenoRobo?.preload?.(); } catch (_) {}
      try { window.SerenoWorld?.preload?.(); } catch (_) {}
      try { window.SerenoCatsProps?.preload?.(); } catch (_) {}
      try { window.SerenoPeople?.preload?.(); } catch (_) {}
      try { window.Parentes?.preload?.(); } catch (_) {}
      try { window.SerenoCouples?.preload?.(); } catch (_) {}
      try { window.SerenoEncontros?.preload?.(); } catch (_) {}
      try { window.SerenoNovosParentes?.preload?.(); } catch (_) {}
    };
    if (typeof window.requestIdleCallback === 'function') {
      window.requestIdleCallback(backgroundLoad, { timeout: 900 });
    } else {
      setTimeout(backgroundLoad, 250);
    }
  }

  window.SerenoAssets?.onReady?.(() => {
    if (calloutRepaintQueued) return;
    calloutRepaintQueued = true;
    requestAnimationFrame(() => {
      calloutRepaintQueued = false;
      if (state === 'play') paintCallout();
      if (window.SerenoPicker?.active) window.SerenoPicker.paint(idle);
      else if (pickerDialog?.open) paintAllDinoCards(idle);
    });
  });

  byId('start').onclick = start; byId('resume').onclick = resume; byId('homebtn').onclick = home; byId('pause').onclick = pause;
  byId('motion').onclick = () => { minimal = !minimal; if (minimal) sparks = []; motionUI(); try { localStorage.setItem('dinoMovimento', minimal ? 'minimo' : 'suave'); } catch {} };
  byId('volume').onclick = () => { muted = !muted; volumeUI(); sound.unlock(); byId('volume').blur(); try { localStorage.setItem('dinoSom', muted ? 'off' : 'on'); } catch {} };
  const acts = { left: () => steer(-1), right: () => steer(1), jump };
  document.querySelectorAll('[data-act]').forEach(b => {
    b.onpointerdown = e => { e.preventDefault(); acts[b.dataset.act](); };
    b.onclick = e => { if (e.detail === 0) acts[b.dataset.act](); b.blur(); };
  });
  // --- Toque na trilha ---
  // Arrastar para o lado troca de faixa na hora, arrastar para cima pula, tocar numa folha ou surpresa vai até
  // ela, tocar numa bolha estoura de longe e tocar em alguém da margem faz carinho. Qualquer outro toque pula.
  // Segurar o dedo vale como toque.
  const SWIPE = 26, SWIPE_AGAIN = 70, HOLD_MS = 220;
  let contact = null;

  function touchSomeone(x, y) {
    let near = null;
    for (const enc of encounters) {
      const z = zOf(distance, enc.at);
      if (z < .22 || z > 1.2 || (near && z < near.z)) continue;
      const laneAt = enc.side * encounterMarginLane(enc.entry.name);
      const p = window.dinoTrackPoint(w, h, z, laneAt), size = p.scale * 1.33;
      const dx = (x - p.x) / Math.max(38, 44 * size), dy = (y - (p.y - 50 * size)) / Math.max(46, 62 * size);
      if (dx * dx + dy * dy <= 1) near = { enc, z, lane: laneAt };
    }
    if (near) {
      missoes.hit('carinho');
      const { enc } = near;
      const pet = Boolean(enc.entry.pet);
      festa?.care({ at: enc.at, lane: near.lane, height: (pet ? 84 : 104) * 1.33, scale: 1.2, kind: pet ? 'paw' : 'heart' }, time);
      // Quem ainda não cumprimentou cumprimenta já; quem já terminou de falar repete se for chamado de novo
      if (!enc.greeted || (enc.greetTime > 4 && !sound.isSpeaking?.())) {
        enc.greeted = true;
        enc.greetTime = 0;
        triggerEncounterGreeting(enc);
      } else {
        chime('carinho');
      }
      return true;
    }
    const world = window.SerenoWorld;
    const friend = world?.tapAt?.(x, y, w, h, distance, window.dinoTrackPoint);
    if (!friend) return false;
    world.poke(friend.id, time);
    festa?.care({ at: friend.at, lane: friend.lane, height: friend.height, scale: 1.1, kind: 'heart' }, time);
    chime({ friend: 'amigo', shadeCritter: 'coelhinho' }[friend.kind] || friend.kind);
    missoes.hit('carinho');
    missoes.stick(world.stickerOf?.(friend.kind));
    return true;
  }

  function popBubble(x, y) {
    let near = null;
    for (const o of objects) {
      const z = zOf(distance, o.at);
      if (o.done || o.kind !== 'bolha' || z < .3 || z > 1.02 || (near && o.at > near.at)) continue;
      const p = window.dinoTrackPoint(w, h, z, o.lane);
      if (Math.hypot(x - p.x, y - (p.y - o.height * p.scale)) < Math.max(32, 34 * p.scale)) near = o;
    }
    if (!near) return false;
    near.done = near.collected = true;
    takeTreat(near);
    return true;
  }

  // O que dá para buscar com um toque, e a altura do meio do desenho
  const REACHABLE = { leaf: 27, mess: 27, fruta: 36, ovo: 38, cogumelo: 36, poca: 2 };
  function touchedThing(x, y) {
    let best = null, bestGap = Infinity;
    for (const o of [...objects, ...messList]) {
      if (o.done || !(o.kind in REACHABLE)) continue;
      const z = zOf(distance, o.at);
      if (z < .3 || z > .99) continue;
      const p = window.dinoTrackPoint(w, h, z, o.lane);
      const height = o.high ? ((o.height || HIGH_LEAF) + 22) * .8 : REACHABLE[o.kind];
      const gap = Math.hypot(x - p.x, y - (p.y - height * p.scale));
      if (gap < Math.max(36, 40 * p.scale) && gap < bestGap) { best = o; bestGap = gap; }
    }
    return best;
  }

  function tapOnTrail(clientX, clientY) {
    if (state !== 'play') return;
    const box = canvas.getBoundingClientRect();
    const x = clientX - box.left, y = clientY - box.top;
    // Com uma pedra logo à frente, o carinho também pula, para o toque nunca atrapalhar a corrida
    if (popBubble(x, y) || touchSomeone(x, y)) { if (jumpHint) jump(); return; }
    const target = touchedThing(x, y);
    if (target && target.lane !== lane) goToLane(target.lane);
    // Quem toca na poça ou no cogumelo da própria faixa quer pisar neles, e não pular por cima
    else if (!target || !(target.kind in UNDERFOOT) || jumpHint) jump();
  }

  function sayHello(clientX, clientY) {
    const box = canvas.getBoundingClientRect();
    if (Math.abs(clientX - box.left - w * .5) > Math.max(90, w * .16) || clientY - box.top < h * .3) return;
    const { category } = currentPlayer();
    helloAt = idle;
    sound.unlock();
    sound.play(category === 'robo' ? 'suction' : category === 'family' ? 'carinho' : 'amigo');
  }

  function dropContact() {
    clearTimeout(contact?.timer);
    contact = null;
  }

  canvas.onpointerdown = e => {
    if (state !== 'play' && state !== 'home') return;
    if (!fingers) { fingers = true; missoes.setMode({ touch: true }); }
    if (contact && !contact.done) tapOnTrail(contact.startX, contact.startY);
    dropContact();
    const touch = { id: e.pointerId, startX: e.clientX, startY: e.clientY, x: e.clientX, y: e.clientY, moved: 0, done: false, swiped: false };
    touch.timer = setTimeout(() => {
      if (contact !== touch || touch.done || touch.moved > 10 || state !== 'play') return;
      touch.done = true;
      tapOnTrail(touch.startX, touch.startY);
    }, HOLD_MS);
    contact = touch;
    try { canvas.setPointerCapture(e.pointerId); } catch (_) {}
  };
  canvas.onpointermove = e => {
    if (!contact || contact.id !== e.pointerId || state !== 'play') return;
    const dx = e.clientX - contact.x, dy = e.clientY - contact.y;
    contact.moved = Math.max(contact.moved, Math.hypot(e.clientX - contact.startX, e.clientY - contact.startY));
    const sideways = Math.abs(dx) >= (contact.swiped ? SWIPE_AGAIN : SWIPE) && Math.abs(dx) > Math.abs(dy);
    const upwards = !contact.swiped && dy <= -SWIPE && Math.abs(dy) >= Math.abs(dx);
    if (!sideways && !upwards) return;
    if (sideways) steer(Math.sign(dx)); else jump();
    contact.done = contact.swiped = true;
    contact.x = e.clientX;
    contact.y = e.clientY;
  };
  canvas.onpointerup = e => {
    if (!contact || contact.id !== e.pointerId) return;
    const touch = contact;
    dropContact();
    if (state === 'home') sayHello(touch.startX, touch.startY);
    else if (!touch.done) tapOnTrail(touch.startX, touch.startY);
  };
  canvas.onpointercancel = e => { if (contact?.id === e.pointerId) dropContact(); };
  byId('world').addEventListener('contextmenu', e => e.preventDefault());

  const inputControl = window.dinoInput({
    left: acts.left,
    right: acts.right,
    up: upAction,
    down: downAction,
    tab: tabAction,
    primary,
    confirm: confirmAction,
    back: backAction,
    menu,
    album: () => {
      if (pickerActive()) { closeDinoPicker(false); return; }
      if (window.SerenoCaderno?.active) { window.SerenoCaderno.close(); return; }
      const album = window.SerenoAlbum;
      if (album?.active) album.close(); else album?.open();
    },
    caderno: () => {
      if (window.SerenoCaderno?.active) window.SerenoCaderno.close();
      else window.SerenoCaderno?.open();
    },
    connected: b => { pad = b; updateHints(); },
    disconnect: pause
  });

  if (window.SerenoPicker && typeof window.SerenoPicker.configure === 'function') {
    window.SerenoPicker.configure({
      getSelected: () => currentPlayer().id,
      onSelect: entry => onPlayerSelected(entry),
      onClose: () => {
        inputControl.consumeConfirm();
        inputControl.consumeBack();
        updateHints();
      },
      isMinimal: () => minimal,
      isPad: () => pad,
      canOpen: () => state === 'home' || state === 'paused'
    });
  }

  window.SerenoCaderno?.configure({
    missoes,
    canOpen: () => state === 'home' || state === 'paused',
    onChoose: id => crew.choose(id)
  });
  window.SerenoDesafios = missoes;

  window.SerenoDinoPicker = {
    open: openCharacterPicker,
    close: closeDinoPicker,
    get active() { return pickerActive(); },
    select: id => onPlayerSelected(id)
  };

  window.SerenoGameState = {
    HORIZON_DIST,
    ENCOUNTER_SPAWN_Z,
    ENCOUNTER_GREET_Z,
    ENCOUNTER_EXIT_Z,
    FIRST_ENCOUNTER_AT,
    ENCOUNTER_SPACING,
    computeEncounterZ: (dist, at) => 1 + (dist - at) / HORIZON_DIST,
    isEncounterCompatible: (playerId, sceneName) => isEncounterCompatible(art.resolvePlayerEntry(playerId), sceneName),
    get state() { return state; },
    get player() { return currentPlayer(); },
    get distance() { return distance; },
    get leaves() { return leaves; },
    get cleanedCount() { return cleanedCount; },
    get butterflies() { return festa ? festa.butterflies : 0; }
  };

  const voiceLink = document.querySelector('.parent-voice-link');
  if (voiceLink && typeof location === 'object' &&
      (location.hostname.endsWith('.github.io') ||
       location.hostname.endsWith('.web.app') ||
       location.hostname.endsWith('.firebaseapp.com') ||
       location.protocol === 'file:' ||
       /^\/Dino_do_Sereno(?:\/|$)/i.test(location.pathname || ''))) {
    voiceLink.hidden = true;
  }

  document.addEventListener('visibilitychange', () => { if (document.hidden) { pause(); last = 0; } });
  window.addEventListener('pagehide', () => missoes.store());
  window.addEventListener('blur', pause);
  window.addEventListener('resize', resize);
  document.fonts?.ready?.then?.(measureLaunch);

  // Guarda o jogo para brincar sem internet. Só nos endereços publicados; em casa, o servidor local serve sempre o arquivo novo.
  if ('serviceWorker' in navigator && /\.(web\.app|firebaseapp\.com|github\.io)$/.test(location.hostname)) {
    window.addEventListener('load', () => {
      setTimeout(() => navigator.serviceWorker.register('sw.js').catch(() => {}), 2500);
    });
  }

  resize(); volumeUI(); motionUI(); syncSelectedPlayerUI(); status(); preloadPriorityAssets(); requestAnimationFrame(frame);
})();
