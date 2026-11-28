/* Non-blocking prioritized image loader and decoded-image cache for local game assets. */
(() => {
  'use strict';

  const VALID_DINOS = new Set(['mascote', 'triceratopo', 'estegossauro', 'diplodoco']);
  const HOME_STATIC_ASSETS = new Set([
    'assets/familia/roney-corpo.webp',
    'assets/familia/rubia-corpo.webp',
    'assets/familia/rubia-retrato.webp',
    'assets/familia/sereno-corpo.webp',
    'assets/gatos/tom-corpo.webp',
    'assets/gatos/montana-corpo.webp',
    'assets/gatos/nebraska-corpo.webp',
    'assets/gatos/aspirador.webp',
    'assets/cenario/leaf.webp',
    'assets/cenario/rock.webp',
    'assets/cenario/log.webp',
    'assets/cenario/palmeira.webp',
    'assets/cenario/arvore-copa.webp',
    'assets/cenario/samambaia.webp',
    'assets/cenario/arbusto-flor.webp',
    'assets/cenario/flor.webp'
  ]);

  let preferredDino = 'mascote';
  try {
    const saved = localStorage.getItem('serenoPersonagem') || localStorage.getItem('dinoEspecie');
    if (saved && VALID_DINOS.has(saved)) preferredDino = saved;
  } catch (_) {}

  const entries = new Map();
  const listeners = new Set();
  const bgQueue = [];
  const bgQueuedSet = new Set();
  const MAX_BG_CONCURRENT = 6;
  let highInFlight = 0;
  let bgInFlight = 0;
  let bgUnlocked = false;

  function normalize(path) {
    if (typeof path !== 'string') return '';
    return path.trim().replace(/^\.?\/+/, '');
  }

  function isPriorityPath(path) {
    if (HOME_STATIC_ASSETS.has(path)) return true;
    if (path === `assets/dinos/${preferredDino}-portrait.webp` ||
        path === `assets/dinos/${preferredDino}-runner.webp`) return true;
    return false;
  }

  function notify(path, img) {
    for (const fn of listeners) {
      try {
        fn(path, img);
      } catch (_) { /* Listener errors must never interrupt rendering. */ }
    }
  }

  function pumpBackground() {
    if (!bgUnlocked && highInFlight > 0) return;
    while (bgInFlight < MAX_BG_CONCURRENT && bgQueue.length > 0) {
      const path = bgQueue.shift();
      bgQueuedSet.delete(path);
      const entry = entries.get(path);
      if (!entry || entry.started) continue;
      startEntry(path, entry, false);
    }
  }

  function startEntry(path, entry, isHigh) {
    if (entry.started) return;
    entry.started = true;
    entry.high = isHigh;
    if (isHigh) highInFlight++;
    else bgInFlight++;

    const img = new Image();
    img.decoding = 'async';
    try { img.fetchPriority = isHigh ? 'high' : 'low'; } catch (_) {}

    let settled = false;
    const settle = (ok) => {
      if (settled) return;
      settled = true;
      if (isHigh) highInFlight = Math.max(0, highInFlight - 1);
      else bgInFlight = Math.max(0, bgInFlight - 1);

      if (ok && img.naturalWidth > 0 && img.naturalHeight > 0) {
        entry.status = 'ready';
        entry.img = img;
        notify(path, img);
        entry.resolve(img);
      } else {
        entry.status = 'error';
        entry.img = null;
        entry.resolve(null);
      }
      if (highInFlight === 0) bgUnlocked = true;
      pumpBackground();
    };

    const onLoaded = () => {
      if (typeof img.decode === 'function') {
        img.decode().then(() => settle(true), () => settle(true));
      } else {
        settle(true);
      }
    };

    img.onload = onLoaded;
    img.onerror = () => settle(false);
    img.src = path;
    if (img.complete && img.naturalWidth > 0) onLoaded();
  }

  function ensureEntry(rawPath, priority) {
    const path = normalize(rawPath);
    if (!path) return null;
    let entry = entries.get(path);
    const wantHigh = priority === 'high' || isPriorityPath(path);

    if (!entry) {
      let resolveFn;
      const promise = new Promise(resolve => { resolveFn = resolve; });
      entry = { status: 'loading', img: null, promise, resolve: resolveFn, started: false, high: wantHigh };
      entries.set(path, entry);
      if (wantHigh) {
        startEntry(path, entry, true);
      } else {
        bgQueue.push(path);
        bgQueuedSet.add(path);
        // Defer background start briefly so all high-priority home & selected-dino requests register first.
        queueMicrotask(pumpBackground);
      }
    } else if (wantHigh && !entry.started) {
      // Promote queued background item immediately to high priority.
      bgQueuedSet.delete(path);
      startEntry(path, entry, true);
    }
    return entry;
  }

  function get(rawPath) {
    const path = normalize(rawPath);
    if (!path) return null;
    const existing = entries.get(path);
    if (!existing) {
      ensureEntry(path, 'high');
      return null;
    }
    if (!existing.started) {
      bgQueuedSet.delete(path);
      startEntry(path, existing, true);
      return null;
    }
    if (existing.status === 'ready' && existing.img && existing.img.complete && existing.img.naturalWidth > 0) {
      return existing.img;
    }
    return null;
  }

  function isReady(rawPath) {
    const path = normalize(rawPath);
    if (!path) return false;
    const entry = entries.get(path);
    return Boolean(entry && entry.status === 'ready' && entry.img && entry.img.complete && entry.img.naturalWidth > 0);
  }

  function preload(paths, priority) {
    if (!paths) return Promise.resolve([]);
    const list = typeof paths === 'string' ? [paths] : Array.from(paths);
    const promises = list.map(p => {
      const entry = ensureEntry(p, priority);
      return entry ? entry.promise : Promise.resolve(null);
    });
    return Promise.all(promises);
  }

  function onReady(fn) {
    if (typeof fn !== 'function') return () => {};
    listeners.add(fn);
    return () => { listeners.delete(fn); };
  }

  // Ensure background queue always drains even if a priority asset is slow on a constrained link.
  setTimeout(() => {
    bgUnlocked = true;
    pumpBackground();
  }, 240);

  window.SerenoAssets = { get, preload, isReady, onReady };
})();
