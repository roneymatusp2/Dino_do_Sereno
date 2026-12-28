(() => {
  'use strict';
  const ns = 'http://www.w3.org/2000/svg';
  function icon(shape) {
    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('aria-hidden', 'true');
    const path = document.createElementNS(ns, 'path');
    path.setAttribute('d', shape);
    path.setAttribute('fill', 'none');
    path.setAttribute('stroke', 'currentColor');
    path.setAttribute('stroke-width', '2');
    path.setAttribute('stroke-linecap', 'round');
    path.setAttribute('stroke-linejoin', 'round');
    svg.append(path);
    return svg;
  }
  const book = 'M12 6c-2-2-5.5-2.8-10-2v15c4.2-.8 7.8 0 10 2 2.2-2 5.8-2.8 10-2V4c-4.5-.8-8 0-10 2Zm0 0v15';
  const noteIcon = 'M9 18V6l11-2v11M9 18a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0Zm11-3a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0Z';

  function button(label, text, path, style) {
    const el = document.createElement('button');
    el.type = 'button';
    el.className = style;
    el.setAttribute('aria-label', label);
    if (path) el.append(icon(path));
    if (text) el.append(document.createTextNode(text));
    return el;
  }

  const homeEntry = button('Abrir álbum da turma', 'Álbum', book, 'album-entry album-home');
  const pauseEntry = button('Abrir álbum da turma', 'Álbum', book, 'album-entry album-pause');
  document.querySelector('.hud').prepend(homeEntry);
  document.getElementById('pause-books').prepend(pauseEntry);

  const dialog = document.createElement('dialog');
  dialog.className = 'album-overlay';
  dialog.setAttribute('aria-labelledby', 'album-title');
  dialog.innerHTML = '<article class="album-card"><header class="album-heading"><h2 id="album-title">Álbum da turma</h2></header><figure class="album-picture"><canvas width="1200" height="800" role="img" aria-label="Retrato. Toque para ouvir de novo"></canvas><figcaption aria-live="polite" aria-atomic="true"><strong></strong><small></small></figcaption><p class="album-note" hidden></p></figure><nav class="album-turn" aria-label="Páginas do álbum"></nav></article>';
  const canvas = dialog.querySelector('canvas'), ctx = canvas.getContext('2d');
  const closeButton = button('Fechar álbum', '', 'M6 6l12 12M18 6 6 18', 'album-close');
  const previous = button('Página anterior', '', 'm14.5 5-7 7 7 7', 'album-arrow');
  const next = button('Próxima página', '', 'm9.5 5 7 7-7 7', 'album-arrow');

  const guitarButton = button('Ouvir o violão rosa do primo Mário', 'Ouvir o violão', noteIcon, 'album-guitar');
  guitarButton.id = 'album-guitar';
  guitarButton.hidden = true;
  const guitarCrossIcon = document.createElement('img');
  guitarCrossIcon.className = 'pad-icon album-guitar-cross';
  guitarCrossIcon.src = 'assets/controle/playstation_button_color_cross.png';
  guitarCrossIcon.alt = '';
  guitarCrossIcon.width = 18;
  guitarCrossIcon.height = 18;
  guitarCrossIcon.setAttribute('aria-hidden', 'true');
  guitarButton.append(guitarCrossIcon);
  dialog.querySelector('.album-picture').append(guitarButton);
  const stamp = document.createElement('span');
  stamp.className = 'album-visto';
  stamp.textContent = 'Vi na trilha';
  stamp.hidden = true;
  canvas.after(stamp);

  dialog.querySelector('header').append(closeButton);
  const chooser = document.createElement('label');
  chooser.className = 'album-chooser';
  const chooserText = document.createElement('span');
  chooserText.textContent = 'Escolher retrato';
  const select = document.createElement('select');
  select.setAttribute('aria-label', 'Escolher retrato');
  chooser.append(chooserText, icon('m7 10 5 5 5-5'), select);
  dialog.querySelector('nav').append(previous, chooser, next);
  document.body.append(dialog);

  // A cena é desenhada em 600x400 unidades, com o dobro de pixels para ficar nítida no tablet
  const SCENE_W = 600, SCENE_H = 400;
  let page = 0, opener = null, repaintQueued = false;
  let strumRaf = 0, strumStart = 0;
  const title = dialog.querySelector('strong'), count = dialog.querySelector('small');
  const active = () => dialog.open;

  function currentMember() {
    const entries = window.SerenoCast?.entries;
    if (!entries?.length) return null;
    const idx = ((page % entries.length) + entries.length) % entries.length;
    return entries[idx];
  }

  function musicalCueKind(member = currentMember()) {
    if (!member) return null;
    if (member.name === 'Musica') return 'guitar';
    if (member.name === 'TiaNikaViolao') return 'nikaGuitar';
    return null;
  }

  function isMusicaPage() {
    return Boolean(musicalCueKind());
  }

  function isGuitarFocused() {
    return Boolean(active() && !guitarButton.hidden && document.activeElement === guitarButton);
  }

  function stopStrumAnimation() {
    if (strumRaf) {
      cancelAnimationFrame(strumRaf);
      strumRaf = 0;
    }
    guitarButton.classList.remove('is-playing');
  }

  function startStrumAnimation() {
    stopStrumAnimation();
    guitarButton.classList.add('is-playing');
    const minimal = document.body.dataset.motion === 'minimo';
    if (minimal) {
      setTimeout(() => guitarButton.classList.remove('is-playing'), 600);
      return;
    }
    strumStart = performance.now();
    const tick = now => {
      if (!active() || !isMusicaPage()) {
        stopStrumAnimation();
        return;
      }
      const elapsed = (now - strumStart) / 1000;
      if (elapsed >= 3.85) {
        stopStrumAnimation();
        drawScene(false, 0);
        return;
      }
      drawScene(false, elapsed);
      strumRaf = requestAnimationFrame(tick);
    };
    strumRaf = requestAnimationFrame(tick);
  }

  function drawScene(speak = true, animTime = 0) {
    const cast = window.SerenoCast;
    const entries = cast?.entries;
    if (!entries?.length) return;
    page = (page + entries.length) % entries.length;
    const member = entries[page];
    const cueKind = musicalCueKind(member);
    const isMusica = Boolean(cueKind);
    select.value = String(page);
    title.textContent = member.albumTitle || member.name;
    count.textContent = (page + 1) + ' de ' + entries.length;
    stamp.hidden = !window.SerenoDesafios?.met(member.name);
    previous.disabled = next.disabled = entries.length < 2;

    if (!isMusica && document.activeElement === guitarButton) {
      closeButton.focus({ preventScroll: true });
    }
    guitarButton.hidden = !isMusica;
    if (isMusica) {
      guitarButton.setAttribute('aria-label',
        cueKind === 'nikaGuitar' ? 'Ouvir o violão da tia Nika' : 'Ouvir o violão rosa do primo Mário');
    }
    canvas.classList.toggle('is-musical', isMusica);

    const w = SCENE_W, h = SCENE_H;
    ctx.setTransform(canvas.width / w, 0, 0, canvas.height / h, 0, 0);
    ctx.clearRect(0, 0, w, h);
    const customBg = window.SerenoAlbumBg && typeof window.SerenoAlbumBg.draw === 'function'
      ? window.SerenoAlbumBg.draw(ctx, w, h, member, page)
      : false;
    if (customBg !== true) {
      const sky = ctx.createLinearGradient(0, 0, 0, h);
      const palettes = [
        ['#c7e8d5', '#f1e9ac', '#c9db95', '#a9cd88'],
        ['#f4dcba', '#ffebbd', '#e6ce93', '#c9c88b'],
        ['#c9e8e7', '#e4f0c7', '#c5dcac', '#9ecab0']
      ];
      const p = palettes[page % palettes.length];
      sky.addColorStop(0, p[0]); sky.addColorStop(1, p[1]);
      ctx.fillStyle = sky; ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#fff5cd'; ctx.beginPath(); ctx.arc(470, 90, 38, 0, Math.PI * 2); ctx.fill();
      function hill(y, shift, colour) {
        ctx.fillStyle = colour; ctx.beginPath(); ctx.moveTo(0, h); ctx.lineTo(0, y);
        ctx.bezierCurveTo(110, y - 35 - shift, 180, y + 36, 308, y - 8);
        ctx.bezierCurveTo(435, y - 48, 510, y - 40 + shift, 600, y - 8);
        ctx.lineTo(w, h); ctx.fill();
      }
      hill(275, 10, p[2]); hill(322, -10, p[3]);
      if (member.name === 'Quintal') {
        // The wooden pergola and hanging ferns from the family courtyard.
        ctx.fillStyle = '#dabe77'; ctx.fillRect(0, 170, w, 114);
        ctx.fillStyle = '#ad8655'; ctx.fillRect(21, 0, 11, 295); ctx.fillRect(560, 0, 11, 295);
        ctx.fillStyle = '#795d43'; ctx.fillRect(0, 62, w, 15);
        for (const x of [54, 548]) {
          ctx.save(); ctx.translate(x, 81);
          for (let leaf = 0; leaf < 9; leaf++) {
            const angle = (leaf - 4) * .24, len = 58 + 12 * Math.cos(leaf * 2);
            ctx.save(); ctx.rotate(angle); ctx.strokeStyle = '#547d4c'; ctx.lineWidth = 1.7;
            ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(8, len * .5, 4, len); ctx.stroke();
            for (let y = 7; y < len; y += 7) {
              ctx.fillStyle = leaf % 2 ? '#72a662' : '#89b86e'; const radius = 1 + (1 - y / len) * 7;
              for (const side of [-1, 1]) {
                ctx.beginPath(); ctx.ellipse(4 + side * radius * .8, y, radius, 2.5, side * .48, 0, Math.PI * 2); ctx.fill();
              }
            }
            ctx.restore();
          }
          ctx.restore();
        }
      } else if (['Vovô', 'Avós', 'Bisa', 'BrunoPaula', 'WaniaErasmo'].includes(member.name)) {
        ctx.fillStyle = '#9ecac4'; ctx.fillRect(0, 254, w, 43);
        ctx.strokeStyle = '#cfebce'; ctx.lineWidth = 2; ctx.lineCap = 'round';
        for (let i = 0; i < 15; i++) {
          const x = (i * 89) % w, y = 258 + (i * 19) % 32;
          ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 9 + i % 6 * 4, y); ctx.stroke();
        }
      }
    }
    ctx.fillStyle = '#62977555'; ctx.beginPath(); ctx.ellipse(300, 342, 76, 11, 0, 0, Math.PI * 2); ctx.fill();
    cast.draw(ctx, 300, 343, member.name === 'Quintal' ? 3.05 : 2.70, member.name, animTime, {
      album: true,
      mode: 'album',
      width: w,
      height: h
    });
    const note = dialog.querySelector('.album-note');
    note.textContent = member.albumNote || '';
    note.hidden = !member.albumNote;
    if (speak) {
      window.DinoSound.unlock();
      if (cueKind) {
        window.DinoSound.play(cueKind);
        startStrumAnimation();
      } else {
        window.DinoSound.stopGuitar?.();
      }
      window.DinoSound.speak(member.albumNote || member.albumTitle || member.name, member.clipId);
      window.DinoSound.prepareVoice?.(entries[(page + 1) % entries.length].clipId);
    }
  }

  // Movimento curto da foto: 'hello' ao toque, 'next' e 'prev' ao virar a página
  function stillPhoto() { canvas.classList.remove('is-hello', 'is-next', 'is-prev'); }
  canvas.addEventListener('animationend', stillPhoto);

  function movePhoto(kind) {
    stillPhoto();
    if (document.body.dataset.motion === 'minimo') return;
    void canvas.offsetWidth;
    canvas.classList.add('is-' + kind);
  }

  // Tocar na foto chama a pessoa de novo: ela fala outra vez ou toca o violão
  function callAgain() {
    const member = currentMember();
    if (!active() || !member) return;
    movePhoto('hello');
    if (isMusicaPage()) { playAlbumGuitar(); return; }
    window.DinoSound.unlock();
    window.DinoSound.play('carinho');
    window.DinoSound.speak(member.albumNote || member.albumTitle || member.name, member.clipId);
  }

  function paint() {
    stopStrumAnimation();
    drawScene(true, 0);
  }

  function playAlbumGuitar() {
    const cueKind = musicalCueKind();
    if (!active() || !cueKind) return false;
    window.DinoSound.unlock();
    window.DinoSound.play(cueKind);
    startStrumAnimation();
    return true;
  }

  function primaryAction() {
    if (!active()) return;
    if (isGuitarFocused()) {
      playAlbumGuitar();
    } else {
      step(1);
    }
  }

  function toggleGuitarFocus() {
    if (!active() || guitarButton.hidden) return false;
    if (document.activeElement === guitarButton) {
      closeButton.focus({ preventScroll: true });
    } else {
      guitarButton.focus({ preventScroll: true });
    }
    return true;
  }

  function open(source) {
    if (active() || window.SerenoDinoPicker?.active || window.SerenoCaderno?.active ||
        !['home', 'paused'].includes(document.body.dataset.state) ||
        !window.SerenoCast?.entries?.length) return;
    opener = source?.focus ? source : document.activeElement;
    select.replaceChildren(...window.SerenoCast.entries.map((member, index) => {
      const option = document.createElement('option');
      option.value = String(index);
      option.textContent = member.albumTitle || member.name;
      return option;
    }));
    page = 0;
    stillPhoto();
    paint();
    dialog.showModal();
    closeButton.focus({ preventScroll: true });
  }

  function close() {
    if (active()) {
      stopStrumAnimation();
      window.DinoSound.stopVoice();
      window.DinoSound.stopGuitar?.();
      window.SerenoInput?.consumeConfirm?.();
      window.SerenoInput?.consumeBack?.();
      dialog.close();
    }
  }

  function step(direction) {
    if (!active() || !direction) return;
    page += Math.sign(direction);
    paint();
    movePhoto(direction > 0 ? 'next' : 'prev');
  }

  dialog.addEventListener('close', () => {
    if (active()) return;
    stopStrumAnimation();
    window.DinoSound.stopVoice();
    window.DinoSound.stopGuitar?.();
    window.SerenoInput?.consumeConfirm?.();
    window.SerenoInput?.consumeBack?.();
    if (opener?.isConnected) opener.focus({ preventScroll: true });
    opener = null;
  });

  window.SerenoAssets?.onReady?.(() => {
    if (!active() || repaintQueued) return;
    repaintQueued = true;
    requestAnimationFrame(() => {
      repaintQueued = false;
      if (active()) drawScene(false, 0);
    });
  });

  guitarButton.onclick = () => {
    playAlbumGuitar();
  };

  // Arrastar a foto para o lado vira a página; um toque chama a pessoa de novo
  let touch = null;
  canvas.addEventListener('pointerdown', e => {
    touch = { id: e.pointerId, x: e.clientX, y: e.clientY };
    try { canvas.setPointerCapture(e.pointerId); } catch (_) {}
  });
  canvas.addEventListener('pointerup', e => {
    if (!touch || touch.id !== e.pointerId) return;
    const dx = e.clientX - touch.x, dy = e.clientY - touch.y;
    touch = null;
    if (Math.abs(dx) > 36 && Math.abs(dx) > Math.abs(dy)) step(dx < 0 ? 1 : -1);
    else if (Math.hypot(dx, dy) < 24) callAgain();
  });
  canvas.addEventListener('pointercancel', () => { touch = null; });
  canvas.addEventListener('contextmenu', e => e.preventDefault());

  closeButton.onclick = close;
  select.onchange = () => {
    if (!active() || select.selectedIndex < 0) return;
    page = select.selectedIndex;
    paint();
  };
  previous.onclick = () => step(-1);
  next.onclick = () => step(1);
  homeEntry.onclick = () => open(homeEntry);
  pauseEntry.onclick = () => open(pauseEntry);
  dialog.addEventListener('click', e => { if (e.target === dialog) close(); });
  dialog.addEventListener('keydown', e => {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.target === select && e.key !== 'Tab') return;
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight' || e.code === 'KeyA' || e.code === 'KeyD') {
      e.preventDefault(); e.stopPropagation();
      if (!e.repeat) step((e.key === 'ArrowLeft' || e.code === 'KeyA') ? -1 : 1);
    } else if (e.key === 'Escape') {
      e.preventDefault(); e.stopPropagation(); close();
    } else if (e.key === 'Tab') {
      const buttons = [closeButton, !guitarButton.hidden ? guitarButton : null, previous, select, next]
        .filter(b => b && !b.disabled);
      const current = buttons.indexOf(document.activeElement);
      const newIndex = (current + (e.shiftKey ? -1 : 1) + buttons.length) % buttons.length;
      e.preventDefault(); buttons[newIndex].focus();
    }
  });
  window.SerenoAlbum = {
    open,
    close,
    step,
    primaryAction,
    playGuitar: playAlbumGuitar,
    toggleGuitarFocus,
    isGuitarSelected: isGuitarFocused,
    get active() { return active(); }
  };
})();
