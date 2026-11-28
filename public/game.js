(() => {
  'use strict';
  const byId = id => document.getElementById(id);
  const canvas = byId('scene'), ctx = canvas.getContext('2d');
  const portrait = byId('face').getContext('2d');
  const art = window.DinoArt, sound = window.DinoSound;
  const clamp = (n, a, b) => Math.min(b, Math.max(a, n));
  const cast = window.SerenoCast;
  const family = cast.entries;

  const pickerDialog = byId('dino-picker');
  const pickerGrid = byId('dino-grid');
  const pickerClose = byId('dino-close');
  const pickerHint = byId('dino-hint');
  const chooseDinoBtn = byId('choose-dino');

  let state = 'home', w = 1, h = 1, dpr = 1, distance = 0, time = 0, lane = 0, visualLane = 0;
  let leaves = 0, jumpTime = 0, bump = 0, last = 0, nextRow = 0, nextVisit = 0, row = 0, visit = 0;
  let objects = [], sparks = [], visitor = null, visitTime = 0, pad = false, muted = false;
  let pickerFocusIndex = 0, pickerOpener = null, pickerCards = [];
  let calloutRepaintQueued = false;

  try { muted = localStorage.getItem('dinoSom') === 'off'; } catch {}
  const reducePreference = matchMedia('(prefers-reduced-motion: reduce)');
  let minimal = reducePreference.matches, laneStart = 0, laneElapsed = 1, rollIn = 0;
  try { const pref = localStorage.getItem('dinoMovimento'); if (pref) minimal = pref === 'minimo'; } catch {}

  function motionUI() {
    byId('motion').setAttribute('aria-pressed', String(minimal));
    byId('motion').textContent = 'Movimento mínimo ' + (minimal ? 'ligado' : 'desligado');
    document.body.dataset.motion = minimal ? 'minimo' : 'suave';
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
          document.createTextNode(' Jogar · △ Álbum')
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
        pickerHint.textContent = 'Toque no dinossauro ou use ←/→ e Enter';
      }
    }
  }
  function pickerActive() {
    return Boolean(pickerDialog && pickerDialog.open);
  }
  function status() {
    document.body.dataset.state = state;
    byId('paused').hidden = state !== 'paused';
    byId('callout').hidden = state !== 'play' || !visitor;
    updateHints();
    if (!pickerActive() && !window.SerenoAlbum?.active) {
      document.activeElement?.blur?.();
    }
  }
  function hud() {
    const counter = byId('leafcount'), meter = byId('distance'), metres = String(Math.floor(distance));
    if (counter.textContent !== String(leaves)) counter.textContent = leaves;
    if (meter.textContent !== metres) meter.textContent = metres;
  }

  // --- Dinosaur selector modal ---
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
      btn.addEventListener('click', () => {
        confirmDinoChoice(idx);
      });
      btn.addEventListener('focus', () => {
        pickerFocusIndex = idx;
        syncPickerSelectionUI();
      });

      pickerGrid.append(btn);
      return { id: species.id, el: btn, canvas: thumb, ctx: thumb.getContext('2d') };
    });
  }

  function movePickerFocus(dir) {
    if (!pickerActive() || !pickerCards.length) return;
    pickerFocusIndex = (pickerFocusIndex + Math.sign(dir) + pickerCards.length) % pickerCards.length;
    syncPickerSelectionUI();
    pickerCards[pickerFocusIndex].el.focus({ preventScroll: true });
    paintAllDinoCards(idle);
  }

  function closeDinoPicker(consumeAll = false) {
    if (!pickerActive()) return;
    if (consumeAll) inputControl.consumeConfirm();
    inputControl.consumeBack();
    pickerDialog.close();
  }

  function confirmDinoChoice(index = pickerFocusIndex) {
    if (!pickerCards.length) return;
    const clamped = ((index % pickerCards.length) + pickerCards.length) % pickerCards.length;
    const chosen = pickerCards[clamped];
    if (art.setSelectedDino) art.setSelectedDino(chosen.id);
    sound.unlock();
    sound.play('leaf');
    inputControl.consumeConfirm();
    if (pickerActive()) pickerDialog.close();
  }

  function openDinoPicker(source) {
    if (!pickerDialog || pickerActive() || window.SerenoAlbum?.active || state !== 'home') return;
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
      if (pickerActive()) return;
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
  if (chooseDinoBtn) chooseDinoBtn.onclick = () => openDinoPicker(chooseDinoBtn);

  function start() {
    if (pickerActive() || window.SerenoAlbum?.active) return;
    sound.unlock(); state = 'play'; time = 0; distance = 0; leaves = 0; row = 0; visit = 0;
    lane = visualLane = laneStart = jumpTime = bump = rollIn = 0; laneElapsed = 1; sparks = []; visitor = null;
    objects = [{ at: 13, lane: 0, kind: 'leaf' }, { at: 21, lane: 0, kind: 'leaf' }];
    nextRow = 36; nextVisit = 20; status(); hud(); sound.play('start');
  }
  function pause() { if (state !== 'play') return; state = 'paused'; sound.stopVoice(); sound.play('pause'); status(); }
  function resume() { if (state !== 'paused') return; state = 'play'; rollIn = 0; last = 0; sound.unlock(); status(); }
  function home() { state = 'home'; visitor = null; sparks = []; sound.stopVoice(); sound.stopGuitar?.(); status(); }

  function steer(dir) {
    if (pickerActive()) { movePickerFocus(dir); return; }
    if (window.SerenoAlbum?.active) { window.SerenoAlbum.step(dir); return; }
    if (state !== 'play') return;
    const next = clamp(lane + dir, -1, 1);
    if (next !== lane) { laneStart = visualLane; lane = next; laneElapsed = 0; }
  }
  function jump() { if (state === 'play' && jumpTime === 0) { jumpTime = .88; sound.play('jump'); } }
  function primary() {
    if (pickerActive()) { confirmDinoChoice(pickerFocusIndex); return; }
    if (window.SerenoAlbum?.active) {
      if (typeof window.SerenoAlbum.primaryAction === 'function') window.SerenoAlbum.primaryAction();
      else window.SerenoAlbum.step(1);
      return;
    }
    if (state === 'home') start();
    else if (state === 'paused') resume();
    else jump();
  }
  function confirmAction() {
    if (pickerActive()) { confirmDinoChoice(pickerFocusIndex); return; }
    if (window.SerenoAlbum?.active) { window.SerenoAlbum.close(); return; }
    menu();
  }
  function backAction() {
    if (pickerActive()) { closeDinoPicker(false); return; }
    if (window.SerenoAlbum?.active) { window.SerenoAlbum.close(); return; }
    if (state === 'paused') resume();
    else if (state === 'play') pause();
  }
  function menu() {
    if (pickerActive()) { closeDinoPicker(false); return; }
    if (window.SerenoAlbum?.active) { window.SerenoAlbum.close(); return; }
    if (state === 'play') pause();
    else primary();
  }

  function paintCallout() {
    if (!visitor) return;
    portrait.clearRect(0, 0, 110, 110);
    const wide = visitor.name === 'Quintal';
    cast.draw(portrait, 55, wide ? 86 : 104, wide ? .68 : .90, visitor.name, 0, {
      closeup: true,
      mode: 'closeup',
      width: 110,
      height: 110
    });
  }

  function showFamily() {
    const runList = cast.getRunEntries ? cast.getRunEntries() : family;
    visitor = runList[visit % runList.length]; visit++; visitTime = 0;
    byId('who').textContent = visitor.title; byId('message').textContent = visitor.line;
    byId('callout').hidden = false;
    paintCallout();
    sound.play(visitor.name === 'Musica' ? 'guitar' : visitor.pet ? 'cats' : 'family');
    sound.speak(visitor.voice, visitor.clipId);
  }
  function addRow() {
    const obstacleLane = Math.floor(Math.random() * 3) - 1;
    const options = [-1, 0, 1].filter(i => i !== obstacleLane);
    const good = options[Math.floor(Math.random() * 2)];
    objects.push({ at: nextRow, lane: obstacleLane, kind: row % 3 === 1 ? 'log' : 'rock' });
    objects.push({ at: nextRow, lane: good, kind: 'leaf' });
    nextRow += 17 + Math.random() * 4; row++;
  }
  function burst(color, count) {
    if (minimal) return;
    const p = window.dinoTrackPoint(w, h, 1, visualLane);
    for (let i = 0; i < count; i++) {
      const a = Math.PI * 2 * i / count;
      sparks.push({ x: p.x, y: p.y - 59 * p.scale, vx: Math.cos(a) * 74 * p.scale, vy: (Math.sin(a) * 55 - 42) * p.scale, life: .6, color });
    }
  }
  function update(dt) {
    time += dt;
    rollIn = Math.min(1, rollIn + dt / 1.45);
    distance += dt * (minimal ? 3.05 : 3.8) * smooth(rollIn); hud();
    laneElapsed = Math.min(1, laneElapsed + dt / (minimal ? .54 : .42));
    visualLane = laneStart + (lane - laneStart) * smooth(laneElapsed);
    jumpTime = Math.max(0, jumpTime - dt); bump = Math.max(0, bump - dt);
    while (nextRow < distance + 58) addRow();
    if (distance >= nextVisit) { showFamily(); nextVisit = distance + 40; }
    if (visitor) { visitTime += dt; if (visitTime > 6.2) { visitor = null; byId('callout').hidden = true; } }
    const height = jumpTime ? Math.sin(Math.PI * jumpTime / .88) : 0;
    for (const obj of objects) {
      if (obj.done || obj.at > distance) continue;
      obj.done = true;
      if (Math.abs(obj.lane - visualLane) > .51) continue;
      if (obj.kind === 'leaf') { obj.collected = true; leaves++; sound.play('leaf'); burst('#d9f58b', 8); hud(); }
      else if (height < .28) { bump = .6; sound.play('bump'); burst('#ffe3a7', 5); }
    }
    objects = objects.filter(o => o.at > distance - 13);
    for (const s of sparks) { s.life -= dt; s.x += s.vx * dt; s.y += s.vy * dt; s.vy += 70 * dt; }
    sparks = sparks.filter(s => s.life > 0);
  }
  function shadow(x, y, scale) {
    ctx.fillStyle = 'rgba(75,65,41,.23)'; ctx.beginPath(); ctx.ellipse(x, y, 35 * scale, 8 * scale, 0, 0, Math.PI * 2); ctx.fill();
  }
  function leafAt(p, t) {
    const s = p.scale * .80;
    shadow(p.x, p.y, s * .6);
    const y = p.y - s * (18 + (minimal ? 0 : 1.2 * Math.sin(t * 1.6)));
    ctx.save(); ctx.shadowColor = '#fef0a2'; ctx.shadowBlur = 6 * s; art.prop(ctx, p.x, y, s, 'leaf', minimal ? 0 : t); ctx.restore();
  }
  function greet(p, s) {
    const riding = visitor.name === 'Gatinhos' || visitor.name === 'Carona';
    const wideMargin = visitor.name === 'Quintal' ? 72
      : visitor.name === 'Gatinhos' ? 65
      : ['Parque', 'AriWaniaIlde', 'WaniaErasmo'].includes(visitor.name) ? 62
      : ['BelinhaBia', 'Primas', 'WanessaUlisses', 'LelaIlde', 'FabioAline'].includes(visitor.name) ? 50
      : 42;
    const margin = wideMargin * s;
    const x = clamp(p.x, margin, w - margin);
    const y = p.y - (riding && !minimal ? Math.sin(visitTime * 2) * s : 0);
    ctx.save();
    ctx.globalAlpha *= clamp(Math.min(visitTime / .6, (6.2 - visitTime) / .65), 0, 1);
    shadow(x, p.y, s); cast.draw(ctx, x, y, s, visitor.name, minimal ? 0 : time, { mode: 'track' });
    if (minimal) { ctx.restore(); return; }
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    for (let i = 0; i < 2; i++) {
      const phase = (visitTime * .54 + i * .25) % 1;
      const x0 = Math.sin(i * 2.5 + phase * 4) * 36, y0 = -91 - phase * 38;
      ctx.save(); ctx.translate(x0, y0); ctx.globalAlpha = .82 * Math.sin(Math.PI * phase);
      ctx.lineWidth = 1.3;
      if (visitor.pet) {
        ctx.fillStyle = '#a86860'; ctx.beginPath(); ctx.ellipse(0, 0, 3, 2.5, 0, 0, 7); ctx.fill();
        for (let k = 0; k < 3; k++) { ctx.beginPath(); ctx.arc(-2.8 + k * 2.8, -3.5 - (k === 1), 1.2, 0, 7); ctx.fill(); }
      } else if (visitor.name === 'Sereno') {
        ctx.strokeStyle = '#66b8bf'; ctx.fillStyle = '#f5ffff'; ctx.beginPath(); ctx.arc(0, 0, 4 + i, 0, 7); ctx.stroke();
        ctx.beginPath(); ctx.arc(-2, -2, 1.2, 0, 7); ctx.fill();
      } else {
        ctx.fillStyle = visitor.name === 'Avós' ? '#ea9d49' : '#e78085'; ctx.beginPath(); ctx.moveTo(0, 4);
        ctx.bezierCurveTo(-12, -3, -4, -9, 0, -4); ctx.bezierCurveTo(5, -9, 11, -2, 0, 4); ctx.fill();
      }
      ctx.restore();
    }
    ctx.restore(); ctx.restore();
  }
  function playScene() {
    const items = objects.filter(o => !o.collected).map(o => ({ ...o, z: 1 + (distance - o.at) / 62.5 }));
    if (visitor) items.push({ kind: 'family', z: .72, lane: (visit % 2 ? 1 : -1) * 1.86 });
    items.push({ kind: 'dino', z: 1, lane: visualLane });
    items.sort((a, b) => a.z - b.z);
    for (const item of items) {
      if (item.z < 0.03) continue;
      const p = window.dinoTrackPoint(w, h, item.z, item.lane);
      if (item.kind === 'dino') {
        const lift = jumpTime ? Math.sin(Math.PI * jumpTime / .88) : 0;
        shadow(p.x, p.y, p.scale * (1 - .22 * lift));
        ctx.save(); ctx.translate(p.x, p.y - p.scale * (minimal ? 26 : 45) * lift);
        // The dinosaur stays upright when changing lanes or touching an obstacle.
        (art.runner || art.dino)(ctx, 0, 0, p.scale, minimal ? 0 : time, lift); ctx.restore();
      } else if (item.kind === 'family') {
        const s = p.scale * 1.33;
        greet(p, s);
      } else if (item.kind === 'leaf') leafAt(p, time);
      else { shadow(p.x, p.y, p.scale * .72); art.prop(ctx, p.x, p.y, p.scale * .87, item.kind, minimal ? 0 : time); }
    }
    ctx.save();
    for (const s of sparks) {
      ctx.globalAlpha = clamp(s.life * 2, 0, 1); ctx.fillStyle = s.color;
      ctx.beginPath(); ctx.arc(s.x, s.y, 3 + 2 * s.life, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }
  function splash(t) {
    const s = Math.min(w / 370, h / 670);
    for (const [z, l] of [[.33, 0], [.43, -1], [.55, 0]]) leafAt(window.dinoTrackPoint(w, h, z, l), t);
    const l = window.dinoTrackPoint(w, h, .88, -1.28), r = window.dinoTrackPoint(w, h, .82, 1.31);
    cast.draw(ctx, l.x, l.y, .88 * l.scale, 'Família', minimal ? 0 : t, { mode: 'home' });
    cast.draw(ctx, r.x, r.y, .86 * r.scale, 'Gatinhos', minimal ? 0 : t, { mode: 'home' });
    const heroScale = clamp(s * 1.72, .65, 2.75);
    const y = h * .715;
    shadow(w * .5, y, heroScale);
    art.dino(ctx, w * .5, y, heroScale, minimal ? 0 : t * .55, 0);
  }
  let idle = 0;
  function frame(now) {
    const dt = last ? clamp((now - last) / 1000, 0, .055) : 0; last = now;
    if (state === 'play') update(dt);
    else if (state === 'home' && !minimal) idle += dt;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const homeMode = state === 'home';
    window.drawDinoTrack(ctx, w, h, homeMode ? 0 : distance, homeMode ? idle : time, art, minimal);
    if (homeMode) splash(idle); else playScene();
    if (pickerActive()) paintAllDinoCards(idle);
    requestAnimationFrame(frame);
  }

  function preloadPriorityAssets() {
    const selected = art.getSelectedDino ? art.getSelectedDino() : 'mascote';
    try { window.SerenoDinos?.preload?.(selected); } catch (_) {}
    try { window.SerenoCatsProps?.preload?.('home'); } catch (_) {}
    try { window.SerenoPeople?.preload?.('home'); } catch (_) {}

    const backgroundLoad = () => {
      try { window.SerenoAssets?.preload?.(Object.values(PAD_ICONS)); } catch (_) {}
      try { sound.preloadGuitar?.(); } catch (_) {}
      try {
        for (const species of getDinoList()) {
          if (species.id !== selected) window.SerenoDinos?.preload?.(species.id);
        }
      } catch (_) {}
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
      if (state === 'play' && visitor) paintCallout();
      if (pickerActive()) paintAllDinoCards(idle);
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
  let contact = null;
  canvas.onpointerdown = e => { if (state === 'play') { contact = { x: e.clientX, y: e.clientY, id: e.pointerId }; canvas.setPointerCapture(e.pointerId); } };
  canvas.onpointerup = e => {
    if (!contact || contact.id !== e.pointerId) return;
    const dx = e.clientX - contact.x, dy = e.clientY - contact.y; contact = null;
    if (Math.abs(dx) > 22 && Math.abs(dx) > Math.abs(dy)) steer(Math.sign(dx)); else jump();
  };
  canvas.onpointercancel = () => { contact = null; };
  const inputControl = window.dinoInput({
    left: acts.left,
    right: acts.right,
    down: () => { if (window.SerenoAlbum?.active) window.SerenoAlbum.toggleGuitarFocus?.(); },
    primary,
    confirm: confirmAction,
    back: backAction,
    menu,
    album: () => {
      if (pickerActive()) { closeDinoPicker(false); return; }
      const album = window.SerenoAlbum;
      if (album?.active) album.close(); else album?.open();
    },
    connected: b => { pad = b; updateHints(); },
    disconnect: pause
  });

  window.SerenoDinoPicker = {
    open: openDinoPicker,
    close: closeDinoPicker,
    get active() { return pickerActive(); },
    select: id => { if (art.setSelectedDino) art.setSelectedDino(id); }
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
  window.addEventListener('blur', pause);
  window.addEventListener('resize', resize);
  resize(); volumeUI(); motionUI(); status(); preloadPriorityAssets(); requestAnimationFrame(frame);
})();
