/* Dino do Sereno — visual character selector ("Com quem você quer brincar?").
 *
 * Exposes window.SerenoPicker with 3 big illustrated categories understandable
 * without reading: Dinossauros (4), Família (28, Mamãe & Sereno featured first)
 * and Robô aspirador (1).
 *
 * Works with touch, keyboard (←/→/↑/↓/WASD/Tab/Enter/Space/Esc/Q/E) and
 * PlayStation controllers (D-pad/stick, ✕ confirm with release-consumption,
 * ○ back, L1/R1 or tab row to switch categories).
 *
 * Reads window.SerenoRoster when available, with graceful fallback to DinoArt.
 * Safe to load in pure Node (no DOM required) for static verification.
 */
(() => {
  'use strict';

  const CATEGORIES = [
    { id: 'dinos', label: 'Dinossauros', hint: 'Quatro dinos amigos' },
    { id: 'family', label: 'Família', hint: 'Mamãe, Sereno e toda a turma' },
    { id: 'robo', label: 'Robô aspirador', hint: 'Limpa a pista sozinho' }
  ];
  const CAT_IDS = CATEGORIES.map(c => c.id);

  const PAD_ICONS = {
    left: 'assets/controle/playstation_dpad_left.png',
    right: 'assets/controle/playstation_dpad_right.png',
    stick: 'assets/controle/playstation_stick_l_horizontal.png',
    cross: 'assets/controle/playstation_button_color_cross.png'
  };

  const DEFAULT_DINOS = [
    { id: 'mascote', category: 'dinos', name: 'Dinossaurinho', desc: 'O mascote da trilha' },
    { id: 'triceratopo', category: 'dinos', name: 'Tricerátopo', desc: 'Gola larga e três chifres' },
    { id: 'estegossauro', category: 'dinos', name: 'Estegossauro', desc: 'Placas nas costas' },
    { id: 'diplodoco', category: 'dinos', name: 'Diplodoco', desc: 'Pescoço bem comprido' }
  ];

  const DEFAULT_ROBO = {
    id: 'robo-aspirador',
    category: 'robo',
    name: 'Robô aspirador',
    desc: 'Limpa migalhas e poeira sozinho!',
    portrait: 'assets/gatos/aspirador.webp'
  };

  // ---------- Pure helpers (also exported for static Node tests) ----------

  function normalizeCategory(cat) {
    if (cat === 'dinos' || cat === 'dino' || cat === 'dinossauros') return 'dinos';
    if (cat === 'family' || cat === 'familia' || cat === 'família') return 'family';
    if (cat === 'robo' || cat === 'robô' || cat === 'robot' || cat === 'aspirador') return 'robo';
    return 'dinos';
  }

  function inferCategoryFromEntry(entry) {
    if (!entry) return 'dinos';
    if (entry.category) return normalizeCategory(entry.category);
    if (entry.id === 'robo-aspirador' || entry.id === 'robo') return 'robo';
    if (['mascote', 'triceratopo', 'estegossauro', 'diplodoco'].includes(entry.id)) return 'dinos';
    return 'family';
  }

  function readRosterItems(roster, dinoArt, cat) {
    const key = normalizeCategory(cat);
    if (roster) {
      if (typeof roster.getByCategory === 'function') {
        const list = roster.getByCategory(key);
        if (Array.isArray(list) && list.length) return list.map(item => ({ ...item, category: key }));
      }
      if (typeof roster.getCategory === 'function') {
        const list = roster.getCategory(key);
        if (Array.isArray(list) && list.length) return list.map(item => ({ ...item, category: key }));
      }
      if (key === 'dinos' && Array.isArray(roster.dinos) && roster.dinos.length) {
        return roster.dinos.map(item => ({ ...item, category: 'dinos' }));
      }
      if (key === 'family' && Array.isArray(roster.family) && roster.family.length) {
        return roster.family.map(item => ({ ...item, category: 'family' }));
      }
      if (key === 'robo' && roster.robo) {
        const arr = Array.isArray(roster.robo) ? roster.robo : [roster.robo];
        if (arr.length) return arr.map(item => ({ ...item, category: 'robo' }));
      }
    }
    if (key === 'dinos') {
      const list = dinoArt?.getDinoList?.();
      if (Array.isArray(list) && list.length) return list.map(item => ({ ...item, category: 'dinos' }));
      return DEFAULT_DINOS.map(item => ({ ...item }));
    }
    if (key === 'robo') return [{ ...DEFAULT_ROBO }];
    return [];
  }

  function findEntryAcrossRoster(roster, dinoArt, id) {
    if (!id) return null;
    if (roster && typeof roster.get === 'function') {
      const hit = roster.get(id);
      if (hit) return { ...hit, category: inferCategoryFromEntry(hit) };
    }
    if (roster && typeof roster.getById === 'function') {
      const hit = roster.getById(id);
      if (hit) return { ...hit, category: inferCategoryFromEntry(hit) };
    }
    for (const cat of CAT_IDS) {
      const items = readRosterItems(roster, dinoArt, cat);
      const found = items.find(item => item.id === id);
      if (found) return found;
    }
    return null;
  }

  // Deterministic 2D navigation between tabs bar and cards grid.
  function computeGridMove(state, direction, itemCount, cols = 2) {
    const c = Math.max(1, Number(cols) || 1);
    const n = Math.max(0, Number(itemCount) || 0);
    const catIdx = Math.max(0, CAT_IDS.indexOf(normalizeCategory(state.category)));
    const area = state.focusArea === 'tabs' ? 'tabs' : 'grid';
    const idx = Math.max(0, Math.min(Math.max(0, n - 1), Number(state.focusIndex) || 0));

    if (area === 'tabs') {
      if (direction === 'left') {
        const nextCat = CAT_IDS[(catIdx - 1 + CAT_IDS.length) % CAT_IDS.length];
        return { category: nextCat, focusArea: 'tabs', focusIndex: 0, categoryChanged: true };
      }
      if (direction === 'right') {
        const nextCat = CAT_IDS[(catIdx + 1) % CAT_IDS.length];
        return { category: nextCat, focusArea: 'tabs', focusIndex: 0, categoryChanged: true };
      }
      if (direction === 'down' && n > 0) {
        return { category: CAT_IDS[catIdx], focusArea: 'grid', focusIndex: 0, categoryChanged: false };
      }
      if (direction === 'up' && n > 0) {
        return { category: CAT_IDS[catIdx], focusArea: 'grid', focusIndex: n - 1, categoryChanged: false };
      }
      return { category: CAT_IDS[catIdx], focusArea: 'tabs', focusIndex: 0, categoryChanged: false };
    }

    if (n === 0) {
      return { category: CAT_IDS[catIdx], focusArea: 'tabs', focusIndex: 0, categoryChanged: false };
    }
    if (direction === 'left') {
      return { category: CAT_IDS[catIdx], focusArea: 'grid', focusIndex: (idx - 1 + n) % n, categoryChanged: false };
    }
    if (direction === 'right') {
      return { category: CAT_IDS[catIdx], focusArea: 'grid', focusIndex: (idx + 1) % n, categoryChanged: false };
    }
    if (direction === 'up') {
      if (idx < c) {
        return { category: CAT_IDS[catIdx], focusArea: 'tabs', focusIndex: idx, categoryChanged: false };
      }
      return { category: CAT_IDS[catIdx], focusArea: 'grid', focusIndex: idx - c, categoryChanged: false };
    }
    if (direction === 'down') {
      const next = idx + c;
      if (next < n) {
        return { category: CAT_IDS[catIdx], focusArea: 'grid', focusIndex: next, categoryChanged: false };
      }
      // If there is a partial last row and we're above it, land on the last item; else go to tabs.
      const lastRowStart = Math.floor((n - 1) / c) * c;
      if (idx < lastRowStart) {
        return { category: CAT_IDS[catIdx], focusArea: 'grid', focusIndex: n - 1, categoryChanged: false };
      }
      return { category: CAT_IDS[catIdx], focusArea: 'tabs', focusIndex: idx, categoryChanged: false };
    }
    return { category: CAT_IDS[catIdx], focusArea: 'grid', focusIndex: idx, categoryChanged: false };
  }

  function resolveInitialState(roster, dinoArt, selectedId, forcedCategory) {
    const chosen = findEntryAcrossRoster(roster, dinoArt, selectedId);
    const category = forcedCategory ? normalizeCategory(forcedCategory) : inferCategoryFromEntry(chosen);
    const items = readRosterItems(roster, dinoArt, category);
    const foundIdx = chosen ? items.findIndex(item => item.id === chosen.id) : -1;
    return {
      category,
      focusArea: items.length ? 'grid' : 'tabs',
      focusIndex: foundIdx >= 0 ? foundIdx : 0,
      selectedId: chosen ? chosen.id : (items[0]?.id || 'mascote')
    };
  }

  const testHelpers = {
    CATEGORIES,
    normalizeCategory,
    inferCategoryFromEntry,
    readRosterItems,
    findEntryAcrossRoster,
    computeGridMove,
    resolveInitialState
  };

  // Pure Node environment (static verification without browser): export logic cleanly.
  if (typeof document === 'undefined' || typeof window === 'undefined') {
    if (typeof globalThis !== 'undefined') {
      globalThis.SerenoPicker = {
        active: false,
        category: 'dinos',
        focusArea: 'grid',
        focusIndex: 0,
        configure() {},
        open() {},
        close() {},
        select() { return null; },
        setCategory() {},
        stepCategory() {},
        move() {},
        confirm() { return null; },
        paint() {},
        updateHints() {},
        setMinimal() {},
        paintCategoryIcon() {},
        registerCategoryCanvas() {},
        _test: testHelpers
      };
    }
    return;
  }

  // ---------- Scoped styles matching the gouache storybook UI ----------

  const PICKER_CSS = `
.sp-overlay{position:fixed;inset:0;max-width:none;max-height:none;width:100%;height:100%;padding:max(10px,env(safe-area-inset-top)) max(12px,env(safe-area-inset-right)) max(12px,env(safe-area-inset-bottom)) max(12px,env(safe-area-inset-left));border:0;background:transparent;margin:0;color:#234e41;overflow:hidden;overscroll-behavior:contain;z-index:20}
.sp-overlay[open]{display:grid;place-items:center}
.sp-overlay::backdrop{background:rgba(16,57,50,.74)}
.sp-card{position:relative;display:flex;flex-direction:column;width:min(100%,44rem);max-height:min(94dvh,50rem);padding:clamp(.75rem,2.4vmin,1.3rem);background:#fff1ce;border:3px solid #29513f;border-radius:26px;box-shadow:0 5px 0 #cfbd8d,0 8px 0 #294f42,0 18px 46px #153a3944}
.sp-head{display:flex;gap:10px;align-items:center;justify-content:space-between;margin-bottom:.65rem;flex:none}
.sp-head h2{font-size:clamp(1.12rem,4.4vw,1.62rem);font-weight:950;letter-spacing:-.03em;margin:0;line-height:1.1;color:#1e473b}
.sp-close{width:44px;height:44px;border-radius:50%;display:grid;place-items:center;color:#254f40;background:#f2e2b8;border:2px solid #385942;flex:none}
.sp-close:active,.sp-tab:active,.sp-choice:active{transform:translateY(2px)}
.sp-close svg{width:20px;height:20px}
.sp-tabs{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:clamp(.4rem,1.6vw,.7rem);margin-bottom:.75rem;flex:none}
.sp-tab{position:relative;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:.24rem;padding:.38rem .35rem .48rem;background:#fbf1d6;border:2.5px solid #9db48b;border-radius:18px;box-shadow:0 3px 0 #c9c198;color:#234d3f;transition:transform .12s ease,border-color .12s ease,background .12s ease,box-shadow .12s ease}
.sp-tab.is-active{background:#ffecaa;border-color:#234e40;box-shadow:0 0 0 2.5px #ffda70,0 4px 0 #234e40}
.sp-tab.is-focused{outline:3px solid #246867;outline-offset:2px}
.sp-tab-icon{display:block;width:clamp(54px,14vw,84px);height:clamp(46px,11.5vw,68px);border-radius:12px;background:#d8ebc2}
.sp-tab strong{font-size:clamp(.78rem,2.7vw,1rem);font-weight:900;line-height:1.1;white-space:nowrap}
.sp-tab-count{position:absolute;top:5px;right:6px;min-width:21px;height:21px;padding:0 5px;border-radius:12px;background:#255e50;color:#fff8db;font-size:.7rem;font-weight:900;display:grid;place-items:center}
.sp-body{overflow-y:auto;overscroll-behavior:contain;padding:4px 4px 8px;flex:1 1 auto;min-height:0;-webkit-overflow-scrolling:touch}
.sp-grid{display:grid;gap:clamp(.55rem,1.9vw,.85rem)}
.sp-grid[data-cat="dinos"]{grid-template-columns:repeat(2,minmax(0,1fr))}
.sp-grid[data-cat="family"]{grid-template-columns:repeat(2,minmax(0,1fr))}
.sp-grid[data-cat="robo"]{grid-template-columns:minmax(0,22rem);justify-content:center}
@media(min-width:540px){.sp-grid[data-cat="family"]{grid-template-columns:repeat(3,minmax(0,1fr))}}
@media(min-width:740px){.sp-grid[data-cat="family"]{grid-template-columns:repeat(4,minmax(0,1fr))}}
.sp-choice{position:relative;display:flex;flex-direction:column;align-items:center;text-align:center;gap:.24rem;padding:.45rem .45rem .58rem;background:#fffbeb;border:2.5px solid #9db48b;border-radius:20px;box-shadow:0 3px 0 #c9c198;color:#224c3e;transition:transform .12s ease,border-color .12s ease,box-shadow .12s ease}
.sp-choice.is-featured{background:#fff8e2;border-color:#d5a34e;box-shadow:0 3px 0 #d1b578}
.sp-choice.is-featured::before{content:"★";position:absolute;top:.42rem;left:.48rem;width:22px;height:22px;border-radius:50%;background:#ffda70;color:#234637;font-size:.78rem;font-weight:900;display:grid;place-items:center;border:1.5px solid #a97f32}
.sp-choice:hover,.sp-choice.is-active{border-color:#234e40;box-shadow:0 0 0 3px #ffda70,0 5px 0 #234e40}
.sp-choice.is-selected{background:#fff6d1;border-color:#265646}
.sp-choice.is-selected::after{content:"✓";position:absolute;top:.42rem;right:.45rem;width:24px;height:24px;border-radius:50%;background:#265646;color:#fff8db;font-size:.85rem;font-weight:900;display:grid;place-items:center;box-shadow:0 2px 0 #183a30}
.sp-choice:focus-visible{outline:3px solid #246867;outline-offset:3px}
.sp-thumb{display:block;width:100%;height:auto;aspect-ratio:1/1;border-radius:14px;background:#d8ebc2}
.sp-grid[data-cat="dinos"] .sp-thumb{aspect-ratio:12/11}
.sp-grid[data-cat="robo"] .sp-thumb{aspect-ratio:4/3}
.sp-choice strong{font-size:clamp(.9rem,3.2vw,1.1rem);font-weight:900;line-height:1.14;margin-top:.08rem}
.sp-choice small{font-size:clamp(.72rem,2.4vw,.84rem);font-weight:700;color:#4a6b5b;line-height:1.2}
.sp-robo-cta{display:inline-flex;align-items:center;gap:6px;margin-top:.35rem;padding:.4rem 1rem;border-radius:16px;background:#ffda70;border:2px solid #234637;color:#234637;font-size:.9rem;font-weight:900;box-shadow:inset 0 -3px #f0b548}
.sp-hint{margin:.65rem 0 0;text-align:center;font-size:.85rem;font-weight:750;color:#3d6150;display:flex;align-items:center;justify-content:center;flex-wrap:wrap;gap:4px;flex:none}
.sp-hint.is-pad{width:max-content;max-width:100%;margin:.65rem auto 0;padding:5px 13px;border-radius:18px;background:#174c43;color:#fff7d6;box-shadow:0 2.5px 0 #123e3566}
body[data-motion="minimo"] .sp-choice,body[data-motion="minimo"] .sp-tab{transition:none}
@media(orientation:landscape) and (max-height:520px){
  .sp-card{width:min(52rem,96vw);padding:8px 12px}
  .sp-head{margin-bottom:4px}
  .sp-tabs{margin-bottom:6px;gap:6px}
  .sp-tab{flex-direction:row;padding:4px 8px;gap:8px}
  .sp-tab-icon{width:46px;height:38px}
  .sp-grid[data-cat="dinos"]{grid-template-columns:repeat(4,minmax(0,1fr))}
  .sp-grid[data-cat="family"]{grid-template-columns:repeat(5,minmax(0,1fr))}
  .sp-choice{padding:4px}
  .sp-hint{margin-top:4px;font-size:.76rem}
  .sp-grid[data-cat="robo"]{grid-template-columns:minmax(0,30rem)}
  .sp-grid[data-cat="robo"] .sp-choice{display:grid;grid-template-columns:minmax(0,12rem) minmax(0,1fr);column-gap:1rem;justify-items:start;text-align:left;padding:8px 12px}
  .sp-grid[data-cat="robo"] .sp-thumb{grid-row:1/4}
  .sp-robo-cta{margin-top:.1rem}
}
@media(max-width:360px){
  .sp-tab strong{white-space:normal}
  .sp-choice small{display:none}
}
@media(max-width:360px),(orientation:landscape) and (max-width:760px){.sp-tab-count{display:none}}
@media(min-width:700px) and (min-height:900px){
  .sp-card{width:min(100%,52rem);max-height:min(94dvh,66rem)}
  .sp-close{width:58px;height:58px}
  .sp-close svg{width:26px;height:26px}
  .sp-grid[data-cat="dinos"] .sp-thumb{aspect-ratio:4/3}
  .sp-grid[data-cat="robo"]{grid-template-columns:minmax(0,30rem)}
  .sp-tab strong{font-size:1.12rem}
  .sp-choice strong{font-size:1.2rem}
  .sp-choice small{font-size:.92rem}
}
@media(orientation:landscape) and (min-width:900px) and (min-height:521px){
  .sp-card{width:min(96vw,64rem)}
  .sp-close{width:54px;height:54px}
  .sp-grid[data-cat="dinos"]{grid-template-columns:repeat(4,minmax(0,1fr))}
  .sp-grid[data-cat="family"]{grid-template-columns:repeat(5,minmax(0,1fr))}
}
`;

  function injectStyle() {
    if (document.getElementById('sereno-picker-style')) return;
    const style = document.createElement('style');
    style.id = 'sereno-picker-style';
    style.textContent = PICKER_CSS;
    document.head.append(style);
  }

  function makeSvg(pathD) {
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('aria-hidden', 'true');
    const p = document.createElementNS(ns, 'path');
    p.setAttribute('d', pathD);
    p.setAttribute('fill', 'none');
    p.setAttribute('stroke', 'currentColor');
    p.setAttribute('stroke-width', '2.2');
    p.setAttribute('stroke-linecap', 'round');
    p.setAttribute('stroke-linejoin', 'round');
    svg.append(p);
    return svg;
  }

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

  // ---------- Illustrated portraits & category tab icons ----------

  function drawBackdrop(c, cw, ch, variant) {
    const sky = c.createLinearGradient(0, 0, 0, ch);
    if (variant === 'featured') {
      sky.addColorStop(0, '#f7dce0');
      sky.addColorStop(0.65, '#f9ebd0');
      sky.addColorStop(1, '#d7e3a8');
    } else if (variant === 'robo') {
      sky.addColorStop(0, '#d9efe6');
      sky.addColorStop(0.62, '#f2edd7');
      sky.addColorStop(1, '#e4cba0');
    } else if (variant === 'family') {
      sky.addColorStop(0, '#cfead9');
      sky.addColorStop(0.66, '#f6ecc3');
      sky.addColorStop(1, '#c8df9e');
    } else {
      sky.addColorStop(0, '#c8ecd9');
      sky.addColorStop(0.66, '#f4ecbc');
      sky.addColorStop(1, '#cbe19e');
    }
    c.fillStyle = sky;
    c.fillRect(0, 0, cw, ch);
    if (variant === 'robo') {
      // Soft wooden floorboards + aqua rug for the robot vacuum.
      c.fillStyle = '#e4c99c';
      c.fillRect(0, ch * 0.66, cw, ch * 0.34);
      c.fillStyle = 'rgba(155, 206, 194, 0.85)';
      c.beginPath();
      c.ellipse(cw * 0.5, ch * 0.82, cw * 0.4, ch * 0.13, 0, 0, Math.PI * 2);
      c.fill();
      c.strokeStyle = 'rgba(255, 250, 240, 0.8)';
      c.lineWidth = 2.5;
      c.beginPath();
      c.ellipse(cw * 0.5, ch * 0.82, cw * 0.33, ch * 0.095, 0, 0, Math.PI * 2);
      c.stroke();
    } else {
      c.fillStyle = '#fff5cc';
      c.beginPath();
      c.arc(cw * 0.8, ch * 0.2, cw * 0.1, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = variant === 'featured' ? '#b8d796' : '#a9d08e';
      c.beginPath();
      c.moveTo(0, ch);
      c.lineTo(0, ch * 0.77);
      c.quadraticCurveTo(cw * 0.5, ch * 0.66, cw, ch * 0.79);
      c.lineTo(cw, ch);
      c.closePath();
      c.fill();
    }
  }

  function drawFallbackRobo(c, cx, cy, s) {
    c.save();
    c.translate(cx, cy);
    c.scale(s, s);
    c.fillStyle = 'rgba(35, 72, 62, 0.22)';
    c.beginPath(); c.ellipse(0, 14, 48, 12, 0, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#36464f';
    c.beginPath(); c.ellipse(0, 6, 46, 20, 0, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#536773';
    c.beginPath(); c.ellipse(0, 0, 44, 18, 0, 0, Math.PI * 2); c.fill();
    c.strokeStyle = '#9be8de';
    c.lineWidth = 3;
    c.beginPath(); c.ellipse(0, -1, 24, 9.5, 0, 0, Math.PI * 2); c.stroke();
    c.fillStyle = '#2c3a42';
    c.beginPath(); c.ellipse(0, -8, 13, 6.5, 0, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#c8f8ef';
    c.beginPath(); c.arc(0, -8, 3.2, 0, Math.PI * 2); c.fill();
    c.restore();
  }

  function drawFallbackPersonBust(c, cw, ch, name, tint) {
    const [shirt, hair, skin] = Array.isArray(tint) ? tint : ['#7bb092', '#5b4338', '#edc1a0'];
    const cx = cw * 0.5, cy = ch * 0.56;
    c.fillStyle = shirt;
    c.beginPath(); c.ellipse(cx, ch * 0.96, cw * 0.3, ch * 0.22, 0, Math.PI, 0); c.fill();
    c.fillStyle = skin;
    c.beginPath(); c.arc(cx, cy - ch * 0.04, cw * 0.21, 0, Math.PI * 2); c.fill();
    c.fillStyle = hair;
    c.beginPath(); c.arc(cx, cy - ch * 0.1, cw * 0.22, Math.PI, 0); c.fill();
    c.fillStyle = '#2d473c';
    c.font = `900 ${Math.round(cw * 0.14)}px ui-rounded, system-ui, sans-serif`;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText((name || '?').slice(0, 1).toUpperCase(), cx, cy - ch * 0.02);
  }

  function drawImageFit(c, img, cx, bottomY, maxW, maxH) {
    if (!img || !img.naturalWidth || !img.naturalHeight) return false;
    const scale = Math.min(maxW / img.naturalWidth, maxH / img.naturalHeight);
    const dw = img.naturalWidth * scale;
    const dh = img.naturalHeight * scale;
    c.imageSmoothingEnabled = true;
    c.imageSmoothingQuality = 'high';
    c.drawImage(img, cx - dw * 0.5, bottomY - dh, dw, dh);
    return true;
  }

  function paintCategoryIcon(canvas, catId) {
    if (!canvas) return;
    const c = canvas.getContext('2d');
    if (!c) return;
    const cw = canvas.width, ch = canvas.height;
    const key = normalizeCategory(catId);
    const assets = window.SerenoAssets;
    c.clearRect(0, 0, cw, ch);
    drawBackdrop(c, cw, ch, key === 'robo' ? 'robo' : key === 'family' ? 'featured' : 'dinos');

    if (key === 'dinos') {
      const img = assets?.get?.('assets/dinos/mascote-portrait.webp');
      if (!drawImageFit(c, img, cw * 0.5, ch * 0.95, cw * 0.88, ch * 0.88)) {
        const s = Math.min(cw / 140, ch / 130);
        window.DinoArt?.dino?.(c, cw * 0.5, ch * 0.92, s, 0, 0, 'mascote');
      }
      return;
    }

    if (key === 'robo') {
      if (typeof window.SerenoRobo?.drawPortrait === 'function') {
        const s = Math.min(cw / 145, ch / 100);
        window.SerenoRobo.drawPortrait(c, cw * 0.5, ch * 0.78, s, 0, { minimal: true });
        return;
      }
      const img = assets?.get?.('assets/gatos/aspirador.webp');
      if (!drawImageFit(c, img, cw * 0.5, ch * 0.9, cw * 0.82, ch * 0.72)) {
        drawFallbackRobo(c, cw * 0.5, ch * 0.64, Math.min(cw, ch) / 110);
      }
      return;
    }

    // Família tab: Mamãe + Sereno side by side — unmistakable without reading!
    const mamae = assets?.get?.('assets/familia/rubia-retrato.webp');
    const sereno = assets?.get?.('assets/familia/sereno-retrato.webp');
    let drew = false;
    if (mamae) drew = drawImageFit(c, mamae, cw * 0.34, ch * 0.99, cw * 0.6, ch * 0.9) || drew;
    if (sereno) drew = drawImageFit(c, sereno, cw * 0.69, ch * 1.0, cw * 0.54, ch * 0.82) || drew;
    if (!drew) {
      drawFallbackPersonBust(c, cw * 0.65, ch, 'M', ['#d97d93', '#3b2c27', '#f0c4a6']);
      c.save(); c.translate(cw * 0.35, ch * 0.08);
      drawFallbackPersonBust(c, cw * 0.58, ch * 0.88, 'S', ['#9cb4bf', '#7a5236', '#f1c4a2']);
      c.restore();
    }
  }

  function paintEntryCard(card, animTime, minimal) {
    const c = card.ctx;
    if (!c) return;
    const cw = card.canvas.width, ch = card.canvas.height;
    const entry = card.entry;
    const cat = entry.category;
    const t = minimal ? 0 : animTime;
    const assets = window.SerenoAssets;

    c.clearRect(0, 0, cw, ch);
    drawBackdrop(c, cw, ch, card.featured ? 'featured' : cat);

    if (cat === 'dinos') {
      c.fillStyle = 'rgba(46, 86, 66, 0.20)';
      c.beginPath();
      c.ellipse(cw * 0.5, ch * 0.89, cw * 0.27, ch * 0.042, 0, 0, Math.PI * 2);
      c.fill();
      const scale = Math.min(cw / 164, (ch * 0.86) / 145);
      if (window.DinoArt?.dino) {
        window.DinoArt.dino(c, cw * 0.5, ch * 0.89, scale, t, 0, entry.id);
      } else if (window.SerenoDinos?.drawPortrait) {
        window.SerenoDinos.drawPortrait(c, cw * 0.5, ch * 0.89, scale, entry.id, t);
      }
      return;
    }

    if (cat === 'robo') {
      if (typeof window.SerenoRobo?.drawPortrait === 'function') {
        const s = Math.min(cw / 155, ch / 115);
        window.SerenoRobo.drawPortrait(c, cw * 0.5, ch * 0.80, s, t, { minimal });
        return;
      }
      const img = assets?.get?.(entry.portrait || 'assets/gatos/aspirador.webp');
      if (!drawImageFit(c, img, cw * 0.5, ch * 0.86, cw * 0.76, ch * 0.68)) {
        drawFallbackRobo(c, cw * 0.5, ch * 0.62, Math.min(cw, ch) / 120);
      }
      return;
    }

    // Família portrait: big face bust clearly visible in the storybook frame!
    if (typeof window.SerenoFamilyRunners?.drawPortrait === 'function') {
      const drawn = window.SerenoFamilyRunners.drawPortrait(
        c, cw * 0.5, ch * 0.96, cw / 120, entry.id, t,
        { bust: true, closeup: true, minimal, size: 112, offsetY: 108 }
      );
      if (drawn !== false) return;
    }
    const bust = (entry.portrait && assets?.get?.(entry.portrait))
      || (entry.fallbackPortrait && assets?.get?.(entry.fallbackPortrait));
    if (bust) {
      c.save();
      if (t !== 0) {
        const breath = Math.sin(t * 2.2) * 0.012;
        c.translate(cw * 0.5, ch * 0.96);
        c.scale(1 - breath * 0.4, 1 + breath);
        c.translate(-cw * 0.5, -ch * 0.96);
      }
      drawImageFit(c, bust, cw * 0.5, ch * 0.98, cw * 0.94, ch * 0.94);
      c.restore();
      return;
    }
    const body = (entry.body && assets?.get?.(entry.body))
      || (entry.fallbackBody && assets?.get?.(entry.fallbackBody));
    if (body) {
      drawImageFit(c, body, cw * 0.5, ch * 0.96, cw * 0.86, ch * 0.92);
      return;
    }
    drawFallbackPersonBust(c, cw, ch, entry.name, entry.tint);
  }

  // ---------- Modal controller ----------

  let config = {
    onSelect: null,
    onClose: null,
    getSelected: null,
    isMinimal: null,
    isPad: null,
    canOpen: null
  };

  let dialog = null, titleEl = null, closeBtn = null, tabsEl = null, bodyEl = null, gridEl = null, hintEl = null;
  let tabButtons = [];
  let cards = [];
  const externalIconCanvases = [];
  let currentCategory = 'dinos';
  let focusArea = 'grid';
  let focusIndex = 0;
  let opener = null;
  let padMode = false;
  let minimalMode = false;
  let lastAnimTime = 0;
  let repaintQueued = false;

  const isActive = () => Boolean(dialog && dialog.open);
  const getMinimal = () => typeof config.isMinimal === 'function'
    ? Boolean(config.isMinimal())
    : (minimalMode || document.body?.dataset?.motion === 'minimo');
  const getPad = () => typeof config.isPad === 'function'
    ? Boolean(config.isPad())
    : (padMode || document.body?.dataset?.pad === 'on');

  function getSelectedId() {
    if (typeof config.getSelected === 'function') {
      const val = config.getSelected();
      if (val) return typeof val === 'string' ? val : val.id;
    }
    const r = window.SerenoRoster;
    if (typeof r?.loadChoice === 'function') return r.loadChoice();
    if (typeof r?.getSelectedId === 'function') return r.getSelectedId();
    if (typeof r?.getSelected === 'function') {
      const sel = r.getSelected();
      if (sel) return typeof sel === 'string' ? sel : sel.id;
    }
    return window.DinoArt?.getSelectedDino?.() || 'mascote';
  }

  function ensureDialog() {
    if (dialog) return;
    injectStyle();
    dialog = document.createElement('dialog');
    dialog.id = 'sereno-picker';
    dialog.className = 'sp-overlay';
    dialog.setAttribute('aria-labelledby', 'sp-title');

    const card = document.createElement('article');
    card.className = 'sp-card';

    const head = document.createElement('header');
    head.className = 'sp-head';
    titleEl = document.createElement('h2');
    titleEl.id = 'sp-title';
    titleEl.textContent = 'Com quem você quer brincar?';

    closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'sp-close';
    closeBtn.setAttribute('aria-label', 'Fechar escolha de personagem');
    closeBtn.append(makeSvg('M6 6l12 12M18 6 6 18'));
    closeBtn.onclick = () => close(true);
    head.append(titleEl, closeBtn);

    tabsEl = document.createElement('div');
    tabsEl.className = 'sp-tabs';
    tabsEl.setAttribute('role', 'tablist');
    tabsEl.setAttribute('aria-label', 'Categorias de personagens');

    tabButtons = CATEGORIES.map(cat => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'sp-tab';
      btn.setAttribute('role', 'tab');
      btn.dataset.category = cat.id;
      btn.setAttribute('aria-selected', 'false');

      const iconCanvas = document.createElement('canvas');
      iconCanvas.className = 'sp-tab-icon';
      iconCanvas.width = 168;
      iconCanvas.height = 136;
      iconCanvas.setAttribute('aria-hidden', 'true');

      const label = document.createElement('strong');
      label.textContent = cat.label;

      const count = document.createElement('span');
      count.className = 'sp-tab-count';
      count.setAttribute('aria-hidden', 'true');

      btn.append(iconCanvas, label, count);
      btn.addEventListener('click', () => {
        setCategory(cat.id, { focusArea: 'grid', focusIndex: 0 });
        window.DinoSound?.unlock?.();
      });
      btn.addEventListener('focus', () => {
        focusArea = 'tabs';
        if (currentCategory !== cat.id) {
          setCategory(cat.id, { focusArea: 'tabs', skipDomFocus: true });
        } else {
          syncUI();
        }
      });
      tabsEl.append(btn);
      return { id: cat.id, el: btn, canvas: iconCanvas, countEl: count };
    });

    bodyEl = document.createElement('div');
    bodyEl.className = 'sp-body';
    gridEl = document.createElement('div');
    gridEl.className = 'sp-grid';
    gridEl.setAttribute('role', 'tabpanel');
    bodyEl.append(gridEl);

    hintEl = document.createElement('p');
    hintEl.className = 'sp-hint';

    card.append(head, tabsEl, bodyEl, hintEl);
    dialog.append(card);
    document.body.append(dialog);

    dialog.addEventListener('close', () => {
      if (isActive()) return;
      window.SerenoInput?.consumeConfirm?.();
      window.SerenoInput?.consumeBack?.();
      if (opener?.isConnected) opener.focus({ preventScroll: true });
      opener = null;
      config.onClose?.();
    });
    dialog.addEventListener('cancel', e => {
      e.preventDefault();
      close(false);
    });
    dialog.addEventListener('click', e => {
      if (e.target === dialog) close(false);
    });
    dialog.addEventListener('keydown', onKeyDown);
  }

  function preloadCategoryAssets(catId) {
    const assets = window.SerenoAssets;
    const paths = [
      'assets/dinos/mascote-portrait.webp',
      'assets/familia/rubia-retrato.webp',
      'assets/familia/sereno-retrato.webp',
      'assets/gatos/aspirador.webp'
    ];
    const items = readRosterItems(window.SerenoRoster, window.DinoArt, catId);
    for (const item of items) {
      if (item.portrait) paths.push(item.portrait);
      if (item.fallbackPortrait) paths.push(item.fallbackPortrait);
      if (catId === 'dinos' && typeof window.SerenoDinos?.preload === 'function') {
        try { window.SerenoDinos.preload(item.id); } catch (_) {}
      }
    }
    try { assets?.preload?.(paths); } catch (_) {}
  }

  function detectGridColumns() {
    if (!cards.length) return 1;
    if (cards.length === 1) return 1;
    const firstTop = cards[0].el.offsetTop;
    let cols = 0;
    for (let i = 0; i < cards.length; i++) {
      if (Math.abs(cards[i].el.offsetTop - firstTop) <= 4) cols++;
      else break;
    }
    return Math.max(1, cols);
  }

  function buildCards() {
    const items = readRosterItems(window.SerenoRoster, window.DinoArt, currentCategory);
    gridEl.dataset.cat = currentCategory;
    gridEl.setAttribute('aria-label', CATEGORIES.find(c => c.id === currentCategory)?.label || 'Personagens');
    gridEl.replaceChildren();

    cards = items.map((entry, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'sp-choice';
      const featured = Boolean(entry.featured) || (currentCategory === 'family' && idx < 2);
      if (featured) btn.classList.add('is-featured');
      btn.dataset.characterId = entry.id;
      btn.dataset.category = currentCategory;
      btn.setAttribute('aria-pressed', 'false');

      const thumb = document.createElement('canvas');
      thumb.className = 'sp-thumb';
      thumb.width = currentCategory === 'robo' ? 280 : 220;
      thumb.height = currentCategory === 'robo' ? 210 : currentCategory === 'dinos' ? 202 : 220;
      thumb.setAttribute('aria-hidden', 'true');

      const label = document.createElement('strong');
      label.textContent = entry.name || entry.id;

      btn.append(thumb, label);
      if (entry.desc) {
        const desc = document.createElement('small');
        desc.textContent = entry.desc;
        btn.append(desc);
      }
      if (currentCategory === 'robo') {
        const cta = document.createElement('span');
        cta.className = 'sp-robo-cta';
        cta.textContent = 'Brincar com o robô';
        btn.append(cta);
      }

      btn.addEventListener('click', () => {
        focusArea = 'grid';
        focusIndex = idx;
        confirm();
      });
      btn.addEventListener('focus', () => {
        focusArea = 'grid';
        focusIndex = idx;
        syncUI();
      });

      gridEl.append(btn);
      return { id: entry.id, entry, featured, el: btn, canvas: thumb, ctx: thumb.getContext('2d') };
    });

    if (bodyEl) bodyEl.scrollTop = 0;
  }

  function updateTabBadgesAndIcons() {
    for (const tab of tabButtons) {
      const count = readRosterItems(window.SerenoRoster, window.DinoArt, tab.id).length;
      tab.countEl.textContent = String(count);
      paintCategoryIcon(tab.canvas, tab.id);
    }
  }

  function syncUI() {
    const selectedId = getSelectedId();
    for (const tab of tabButtons) {
      const active = tab.id === currentCategory;
      tab.el.classList.toggle('is-active', active);
      tab.el.classList.toggle('is-focused', active && focusArea === 'tabs');
      tab.el.setAttribute('aria-selected', String(active));
      tab.el.tabIndex = active ? 0 : -1;
    }
    cards.forEach((card, idx) => {
      const isSelected = card.id === selectedId;
      const isHighlighted = focusArea === 'grid' && idx === focusIndex;
      card.el.classList.toggle('is-selected', isSelected);
      card.el.classList.toggle('is-active', isHighlighted);
      card.el.setAttribute('aria-pressed', String(isSelected));
    });
  }

  function applyDomFocus() {
    if (!isActive()) return;
    if (focusArea === 'tabs') {
      const tab = tabButtons.find(t => t.id === currentCategory);
      tab?.el.focus({ preventScroll: true });
      return;
    }
    const card = cards[focusIndex];
    if (card?.el) {
      card.el.focus({ preventScroll: true });
      try {
        card.el.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: getMinimal() ? 'auto' : 'smooth' });
      } catch (_) {}
    }
  }

  function paint(animTime = 0) {
    lastAnimTime = animTime;
    if (!dialog) return;
    const min = getMinimal();
    for (let i = 0; i < cards.length; i++) {
      const t = (focusArea === 'grid' && i === focusIndex) ? animTime : 0;
      paintEntryCard(cards[i], t, min);
    }
  }

  function updateHints(isPadArg) {
    if (typeof isPadArg === 'boolean') padMode = isPadArg;
    if (!hintEl) return;
    const isPadNow = getPad();
    hintEl.classList.toggle('is-pad', isPadNow);
    if (isPadNow) {
      hintEl.replaceChildren(
        makePadImg(PAD_ICONS.left),
        makePadImg(PAD_ICONS.right),
        makePadImg(PAD_ICONS.stick),
        document.createTextNode(' Escolher · '),
        makePadImg(PAD_ICONS.cross),
        document.createTextNode(' Confirmar · ○ Voltar')
      );
    } else {
      hintEl.textContent = 'Toque no personagem ou use ←/→/↑/↓ e Enter';
    }
  }

  function setCategory(cat, opts = {}) {
    ensureDialog();
    const nextCat = normalizeCategory(cat);
    currentCategory = nextCat;
    preloadCategoryAssets(currentCategory);
    buildCards();
    focusArea = opts.focusArea || (cards.length ? 'grid' : 'tabs');
    if (typeof opts.focusIndex === 'number') {
      focusIndex = Math.max(0, Math.min(Math.max(0, cards.length - 1), opts.focusIndex));
    } else {
      const selId = getSelectedId();
      const idx = cards.findIndex(c => c.id === selId);
      focusIndex = idx >= 0 ? idx : 0;
    }
    updateTabBadgesAndIcons();
    syncUI();
    paint(lastAnimTime);
    if (!opts.skipDomFocus) applyDomFocus();
  }

  function stepCategory(dir) {
    if (!isActive() || !dir) return;
    const idx = CAT_IDS.indexOf(currentCategory);
    const next = CAT_IDS[(idx + Math.sign(dir) + CAT_IDS.length) % CAT_IDS.length];
    setCategory(next, { focusArea: 'grid', focusIndex: 0 });
  }

  function move(direction) {
    if (!isActive()) return;
    const dir = direction === -1 ? 'left' : direction === 1 ? 'right' : direction;
    const cols = detectGridColumns();
    const next = computeGridMove({ category: currentCategory, focusArea, focusIndex }, dir, cards.length, cols);
    if (next.categoryChanged) {
      setCategory(next.category, { focusArea: next.focusArea, focusIndex: next.focusIndex });
    } else {
      focusArea = next.focusArea;
      focusIndex = next.focusIndex;
      syncUI();
      paint(lastAnimTime);
      applyDomFocus();
    }
  }

  function select(id, opts = {}) {
    const entry = findEntryAcrossRoster(window.SerenoRoster, window.DinoArt, id);
    if (!entry) return null;
    if (typeof window.SerenoRoster?.saveChoice === 'function') {
      window.SerenoRoster.saveChoice(entry.id);
    } else if (typeof window.SerenoRoster?.setSelected === 'function') {
      window.SerenoRoster.setSelected(entry.id);
    }
    // Quem recebe onSelect faz a troca e ainda consegue comparar com o personagem anterior
    if (typeof config.onSelect !== 'function' && entry.category === 'dinos') {
      window.DinoArt?.setSelectedDino?.(entry.id);
    }
    if (!opts.silent) {
      window.DinoSound?.unlock?.();
      window.DinoSound?.play?.('leaf');
    }
    config.onSelect?.(entry, opts);
    return entry;
  }

  function confirm() {
    if (!isActive()) return null;
    if (focusArea === 'tabs') {
      if (cards.length === 1 && currentCategory === 'robo') {
        focusArea = 'grid';
        focusIndex = 0;
      } else {
        focusArea = 'grid';
        focusIndex = Math.max(0, Math.min(focusIndex, Math.max(0, cards.length - 1)));
        syncUI();
        paint(lastAnimTime);
        applyDomFocus();
        return null;
      }
    }
    const card = cards[focusIndex];
    if (!card) return null;
    const chosen = select(card.id);
    window.SerenoInput?.consumeConfirm?.();
    if (isActive()) dialog.close();
    return chosen;
  }

  function close(consumeAll = false) {
    if (!isActive()) return;
    if (consumeAll) window.SerenoInput?.consumeConfirm?.();
    window.SerenoInput?.consumeBack?.();
    dialog.close();
  }

  function open(source, forcedCategory) {
    if (isActive() || window.SerenoAlbum?.active) return false;
    if (typeof config.canOpen === 'function' && !config.canOpen()) return false;
    if (typeof config.canOpen !== 'function') {
      const st = document.body?.dataset?.state;
      if (st && !['home', 'paused'].includes(st)) return false;
    }
    ensureDialog();
    opener = source?.focus ? source : document.activeElement;
    const initial = resolveInitialState(window.SerenoRoster, window.DinoArt, getSelectedId(), forcedCategory);
    setCategory(initial.category, {
      focusArea: initial.focusArea,
      focusIndex: initial.focusIndex,
      skipDomFocus: true
    });
    updateHints();
    dialog.showModal();
    applyDomFocus();
    return true;
  }

  function onKeyDown(e) {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    const code = e.code;
    if (code === 'ArrowLeft' || code === 'KeyA') {
      e.preventDefault(); e.stopPropagation();
      if (!e.repeat) move('left');
    } else if (code === 'ArrowRight' || code === 'KeyD') {
      e.preventDefault(); e.stopPropagation();
      if (!e.repeat) move('right');
    } else if (code === 'ArrowUp' || code === 'KeyW') {
      e.preventDefault(); e.stopPropagation();
      if (!e.repeat) move('up');
    } else if (code === 'ArrowDown' || code === 'KeyS') {
      e.preventDefault(); e.stopPropagation();
      if (!e.repeat) move('down');
    } else if (code === 'KeyQ' || code === 'BracketLeft') {
      e.preventDefault(); e.stopPropagation();
      if (!e.repeat) stepCategory(-1);
    } else if (code === 'KeyE' || code === 'BracketRight') {
      e.preventDefault(); e.stopPropagation();
      if (!e.repeat) stepCategory(1);
    } else if (code === 'Escape') {
      e.preventDefault(); e.stopPropagation();
      close(false);
    } else if (code === 'Enter' || code === 'NumpadEnter' || code === 'Space') {
      if (e.target === closeBtn) {
        e.preventDefault(); e.stopPropagation();
        close(true);
      } else {
        e.preventDefault(); e.stopPropagation();
        if (!e.repeat) confirm();
      }
    } else if (e.key === 'Tab') {
      e.preventDefault(); e.stopPropagation();
      const activeTab = tabButtons.find(t => t.id === currentCategory)?.el;
      const activeCard = cards[focusIndex]?.el || cards[0]?.el;
      const ring = [activeTab, activeCard, closeBtn].filter(Boolean);
      const pos = ring.indexOf(document.activeElement);
      const next = ring[(pos + (e.shiftKey ? -1 : 1) + ring.length) % ring.length];
      if (next === activeTab) focusArea = 'tabs';
      else if (next === activeCard) focusArea = 'grid';
      syncUI();
      next?.focus({ preventScroll: true });
    }
  }

  function registerCategoryCanvas(canvas, catId) {
    if (!canvas) return;
    const key = normalizeCategory(catId);
    externalIconCanvases.push({ canvas, key });
    paintCategoryIcon(canvas, key);
  }

  window.SerenoAssets?.onReady?.(() => {
    if (repaintQueued) return;
    repaintQueued = true;
    requestAnimationFrame(() => {
      repaintQueued = false;
      for (const item of externalIconCanvases) {
        if (item.canvas?.isConnected !== false) paintCategoryIcon(item.canvas, item.key);
      }
      if (!isActive()) return;
      updateTabBadgesAndIcons();
      paint(lastAnimTime);
    });
  });

  window.SerenoPicker = {
    configure(opts = {}) {
      config = { ...config, ...opts };
      updateHints();
    },
    open,
    close,
    select,
    setCategory,
    stepCategory,
    move,
    confirm,
    paint,
    updateHints,
    setMinimal(flag) { minimalMode = Boolean(flag); },
    paintCategoryIcon,
    registerCategoryCanvas,
    get active() { return isActive(); },
    get category() { return currentCategory; },
    get focusArea() { return focusArea; },
    get focusIndex() { return focusIndex; },
    _test: testHelpers
  };
})();
