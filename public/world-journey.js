/* Continuous storybook journey engine for Dino do Sereno (window.SerenoWorld).
 * Eliminates the static-margin treadmill: every fence post, gate, tree, palm, bush,
 * flower, lakeside reed, animal (capivara, passaro), climate cue, and Natal/Carnaval
 * landmark lives at a real world position in meters (`at`), grows smoothly via
 * dinoTrackPoint(w, h, z, lane), passes beside the player, and exits off-screen.
 *
 * Places:    quintal -> floresta -> lago (continuous cycle with smooth crossfades)
 * Time:      dia -> tarde (long shadows) -> noite (moon, stars, fireflies, readable trail)
 * Climate:   ameno -> calor (sunflowers, shade critters) -> frio (cool tones, distant lake mist)
 * Festivals: nenhum -> natal (porch star, garland fences, warm lights) -> carnaval (ribbons, banners, plaza)
 * Shortcuts: ?tema=noite|tarde|dia|calor|frio|natal|carnaval|lago|quintal|floresta
 *            and window.SerenoWorld.jumpTo(tema)
 */
(() => {
  'use strict';

  const TAU = Math.PI * 2;
  const HORIZON_SPAN = 62.5; // Exact same perspective span used in game.js: z = 1 + (distance - at) / 62.5
  const PLACE_CYCLE = 240;   // Quintal (0..52) -> Floresta (52..136) -> Lago (136..240)
  const TIME_CYCLE = 420;    // Dia (0..185) -> Tarde (185..275) -> Noite (275..390) -> Amanhecer (390..420)
  const CLIMATE_CYCLE = 360; // Ameno (0..75) -> Calor (75..185) -> Frio (215..335) -> Ameno
  const FEST_CYCLE = 620;    // Nenhum -> Natal (320..440) -> Nenhum -> Carnaval (485..605)

  const VALID_THEMES = [
    'dia', 'tarde', 'noite', 'calor', 'frio',
    'natal', 'carnaval', 'lago', 'quintal', 'floresta'
  ];

  const HOST = typeof window !== 'undefined' ? window : globalThis;
  const HAS_CAPYBARA_WEBP = true;
  const HAS_BIRD_WEBP = true;

  // Enfeites pintados com o mesmo guache das árvores: [arquivo, x, y, largura, altura],
  // em unidades do jogo e com o pé em (0, 0).
  const PAINTED = {
    ipeAmarelo: ['ipe-amarelo', -88, -184, 176, 188],
    ipeRosa: ['ipe-rosa', -88, -184, 176, 188],
    pinheiro: ['pinheiro', -64.5, -167.5, 129, 172],
    casinha: ['casinha-natal', -66, -136, 132, 141],
    arco: ['arco-estrela', -54, -122, 108, 126],
    guirlanda: ['guirlanda', -42, -58, 84, 62],
    girassol: ['girassol', -24, -80, 50, 84],
    taboa: ['taboa', -28, -72, 62, 76],
    coelhinho: ['coelhinho', -30, -52, 60, 56],
    porteira: ['porteira', -64, -74, 82, 78],
    estandarte: ['estandarte', -34, -120, 68, 124],
    sombrinha: ['sombrinha', -31, -62, 62, 66],
    gorro: ['gorro', -22, -34, 46, 40],
    mourao: ['mourao', -8.4, -48, 16.84, 50.5],
    jabuti: ['jabuti', -42, -47, 76, 52],
    pata: ['pata', -30, -44, 60, 49],
    patinho: ['patinho', -30, -44, 60, 49],
    sapinho: ['sapinho', -24, -36, 48, 41],
    corujinha: ['corujinha', -23, -48, 46, 52],
    tucano: ['tucano', -38, -56, 62, 64],
    placa: ['placa', -42, -92, 84, 97],
    balao: ['balao', -44, -66, 88, 137],
    pipa: ['pipa', -24, -32, 48, 62]
  };
  // Capim, margaridas, trevos, cogumelinhos e pedras: seis desenhos lado a lado num arquivo só
  const TUFTS = { file: 'assets/cenario/moitinhas.webp', w: 40, h: 34, foot: 31, px: 3, step: 1.9, odds: [.16, .52, .70, .84, .90, 1] };

  const EXTRA_ASSETS = [
    'assets/cenario/palmeira.webp',
    'assets/cenario/arvore-copa.webp',
    'assets/cenario/samambaia.webp',
    'assets/cenario/arbusto-flor.webp',
    'assets/cenario/flor.webp',
    ...(HAS_CAPYBARA_WEBP ? ['assets/cenario/capivara.webp'] : []),
    ...(HAS_BIRD_WEBP ? ['assets/cenario/passaro.webp'] : []),
    ...Object.values(PAINTED).map(([file]) => 'assets/cenario/' + file + '.webp'),
    TUFTS.file
  ];

  const clamp = (n, a, b) => Math.min(b, Math.max(a, n));
  const lerp = (a, b, t) => a + (b - a) * clamp(t, 0, 1);
  const smoothstep = (e0, e1, x) => {
    const t = clamp((x - e0) / (e1 - e0 || 1), 0, 1);
    return t * t * (3 - 2 * t);
  };
  const mod = (n, span) => ((n % span) + span) % span;

  // Pure deterministic hash [0, 1) for stable world variation per segment/lap
  function hash01(seed) {
    let x = (Math.floor(seed) * 1664525 + 1013904223) >>> 0;
    x ^= x >>> 16;
    x = Math.imul(x, 2246822519) >>> 0;
    x ^= x >>> 13;
    return (x >>> 0) / 4294967296;
  }

  // Smooth band weight: rises from 0->1 over [start-fade, start], stays 1 until end, falls 1->0 over [end, end+fade]
  function bandWeight(pos, cycle, start, end, fade) {
    const p = mod(pos, cycle);
    let best = 0;
    for (const shift of [-cycle, 0, cycle]) {
      const a = start + shift, b = end + shift;
      const up = smoothstep(a - fade, a, p);
      const dn = 1 - smoothstep(b, b + fade, p);
      const w = up * dn;
      if (w > best) best = w;
    }
    return best;
  }

  // Color blending helpers
  function hexToRgb(hex) {
    const v = parseInt(hex.slice(1), 16);
    return [(v >> 16) & 255, (v >> 8) & 255, v & 255];
  }
  function mixHex(a, b, t) {
    const k = clamp(t, 0, 1);
    if (k <= 0.001) return a;
    if (k >= 0.999) return b;
    const ra = hexToRgb(a), rb = hexToRgb(b);
    const r = Math.round(ra[0] + (rb[0] - ra[0]) * k);
    const g = Math.round(ra[1] + (rb[1] - ra[1]) * k);
    const bl = Math.round(ra[2] + (rb[2] - ra[2]) * k);
    return '#' + ((1 << 24) | (r << 16) | (g << 8) | bl).toString(16).slice(1);
  }
  function mixPalettes(base, target, t) {
    const k = clamp(t, 0, 1);
    if (k <= 0.001) return { ...base };
    const out = {};
    for (const key of Object.keys(base)) {
      out[key] = typeof base[key] === 'string' && base[key][0] === '#'
        ? mixHex(base[key], target[key], k)
        : lerp(base[key], target[key], k);
    }
    return out;
  }

  const PAL_DAY = {
    skyTop: '#78cfd2', skyMid: '#b8e3d0', skyBot: '#f8d5a2',
    ridgeFarTop: '#a1cabe', ridgeFarBot: '#b6d5b8',
    ridgeMidTop: '#74b6aa', ridgeMidBot: '#9cc8a8',
    ridgeNearTop: '#4e978a', ridgeNearBot: '#7db796',
    groundTop: '#8bc17f', groundMid: '#6bae7d', groundBot: '#3b7968',
    bermOuter: '#457659', bermMid: '#b38859', bermInner: '#ebd196',
    dirtTop: '#e3cea3', dirtMid: '#e8c28d', dirtBot: '#eec28d',
    waterTop: '#7ec2b8', waterBot: '#5aa7a4', waterHi: '#e4f7e4',
    sunCol: '#fff2ba', moonAlpha: 0, starAlpha: 0, fireflyAlpha: 0, sunElevation: 1
  };
  const PAL_DUSK = {
    skyTop: '#5b82ad', skyMid: '#d99878', skyBot: '#fad292',
    ridgeFarTop: '#968da3', ridgeFarBot: '#c69e8e',
    ridgeMidTop: '#747b8c', ridgeMidBot: '#a58c82',
    ridgeNearTop: '#4d6f6e', ridgeNearBot: '#7b8b6f',
    groundTop: '#889e64', groundMid: '#658561', groundBot: '#395d52',
    bermOuter: '#445d49', bermMid: '#a6744c', bermInner: '#e6be80',
    dirtTop: '#dfb98a', dirtMid: '#e0ad76', dirtBot: '#e3a970',
    waterTop: '#99b5b4', waterBot: '#748e98', waterHi: '#fde3b4',
    sunCol: '#ffd080', moonAlpha: 0.25, starAlpha: 0.15, fireflyAlpha: 0.28, sunElevation: 0.38
  };
  const PAL_NIGHT = {
    skyTop: '#1c314e', skyMid: '#2e4e6e', skyBot: '#4c718c',
    ridgeFarTop: '#33526e', ridgeFarBot: '#456a7e',
    ridgeMidTop: '#29485e', ridgeMidBot: '#3a606f',
    ridgeNearTop: '#213f4c', ridgeNearBot: '#325a5d',
    groundTop: '#3a675c', groundMid: '#2d5650', groundBot: '#1f4140',
    bermOuter: '#274842', bermMid: '#6c6252', bermInner: '#b5ab92',
    // Moonlit pale sand keeps rocks, logs, and glowing leaves 100% legible at night!
    dirtTop: '#bfb79f', dirtMid: '#c6bc9f', dirtBot: '#c9be9e',
    waterTop: '#37627a', waterBot: '#274a62', waterHi: '#d4ecff',
    sunCol: '#fff5d4', moonAlpha: 1, starAlpha: 0.92, fireflyAlpha: 0.92, sunElevation: 0
  };
  const PAL_WARM = {
    skyTop: '#74d1cf', skyMid: '#c5e8c8', skyBot: '#ffe0a2',
    ridgeFarTop: '#a9d0b8', ridgeFarBot: '#c5dbb2',
    ridgeMidTop: '#7cbba4', ridgeMidBot: '#a9ce9f',
    ridgeNearTop: '#569c84', ridgeNearBot: '#89bf8c',
    groundTop: '#9bc97b', groundMid: '#79b578', groundBot: '#468265',
    bermOuter: '#4f7f56', bermMid: '#be8e58', bermInner: '#f1d696',
    dirtTop: '#ead4a2', dirtMid: '#efc88c', dirtBot: '#f3c68a',
    waterTop: '#82cbbd', waterBot: '#5eadab', waterHi: '#f0fce0',
    sunCol: '#fff6bc', moonAlpha: 0, starAlpha: 0, fireflyAlpha: 0, sunElevation: 1
  };
  const PAL_COOL = {
    skyTop: '#7cbcd0', skyMid: '#badcd9', skyBot: '#e3e8d8',
    ridgeFarTop: '#98bcc2', ridgeFarBot: '#b3cfc7',
    ridgeMidTop: '#6ca3a8', ridgeMidBot: '#94beb8',
    ridgeNearTop: '#478283', ridgeNearBot: '#71a69b',
    groundTop: '#77ae87', groundMid: '#5a9782', groundBot: '#356d67',
    bermOuter: '#3c6c5d', bermMid: '#9a8064', bermInner: '#ded0aa',
    dirtTop: '#dcd0b4', dirtMid: '#dfc8a1', dirtBot: '#e1c59c',
    waterTop: '#7cb5be', waterBot: '#5a94a2', waterHi: '#e6f5f5',
    sunCol: '#fff7dc', moonAlpha: 0, starAlpha: 0, fireflyAlpha: 0, sunElevation: 0.85
  };

  // --- Theme override & runtime state (?tema=... or window.SerenoWorld.jumpTo(tema)) ---
  let themeOverride = null;
  let encounterMeters = []; // optional [{ at, side }] registered by game.js
  let runtimeInfo = { distance: 0, minimal: false, paused: false, hasEncounter: false, activeEncounterZ: 0, rainbow: 0 };
  let heroDino = null;       // espécie escolhida para correr; nunca aparece também como amigo na margem
  const pokes = new Map();   // carinhos do jogador: id do bicho ou amigo -> instante do toque

  function readQueryTheme() {
    try {
      if (typeof location === 'object' && location && typeof location.search === 'string') {
        const params = new URLSearchParams(location.search);
        const raw = (params.get('tema') || '').trim().toLowerCase();
        if (VALID_THEMES.includes(raw)) return raw;
      }
    } catch (_) {}
    return null;
  }
  themeOverride = readQueryTheme();

  function reset() {
    runtimeInfo = { distance: 0, minimal: false, paused: false, hasEncounter: false, activeEncounterZ: 0, rainbow: 0 };
    encounterMeters = [];
    pokes.clear();
  }

  function setHero(player) {
    heroDino = player && player.category === 'dinos' ? player.id : null;
  }

  function update(distance = 0, dt = 0, info = null) {
    if (info && info.paused) {
      runtimeInfo.paused = true;
      return runtimeInfo;
    }
    if (dt < 0) return runtimeInfo;
    runtimeInfo = {
      distance: Math.max(0, Number(distance) || 0),
      minimal: Boolean(info && info.minimal),
      paused: false,
      hasEncounter: Boolean(info && info.hasEncounter),
      activeEncounterZ: Number(info && info.activeEncounterZ) || 0,
      rainbow: clamp(Number(info && info.rainbow) || 0, 0, 1)
    };
    return runtimeInfo;
  }

  function setEncounterMeters(list) {
    const next = Array.isArray(list) ? list.filter(x => x && typeof x.at === 'number') : [];
    // Quem acabou de passar continua contando até os enfeites perto dele saírem da tela
    const here = runtimeInfo.distance;
    const passed = encounterMeters.filter(e => e.at <= here && e.at > here - 45 && !next.some(n => n.at === e.at));
    encounterMeters = passed.concat(next);
  }

  function depthAt(distance, at) {
    return 1 + (distance - at) / HORIZON_SPAN;
  }

  // Quanto de lago existe em cada metro do caminho (0 = campo, 1 = água encostando na margem direita).
  // A água é desenhada por profundidade com esta mesma conta, então ela chega andando, como o resto do mundo.
  function lakeAmountAt(at) {
    const ov = themeOverride;
    if (ov === 'lago') return 1;
    if (ov === 'quintal' || ov === 'floresta') return 0;
    const band = at < 60 ? 0 : bandWeight(at, PLACE_CYCLE, 134, 228, 22);
    return ov === 'frio' ? Math.max(0.85, band) : band;
  }

  // Encontros da família: um a cada 44 m a partir de 38 m (par = direita, ímpar = esquerda, como no jogo).
  const ENC_FIRST = 38, ENC_STEP = 44;
  const gapAt = g => ENC_FIRST + ENC_STEP * (g + 0.5); // meio do intervalo entre dois encontros
  const FRIENDS = ['triceratopo', 'diplodoco', 'estegossauro', 'mascote'];

  function friendSpecies(n) {
    const pool = FRIENDS.filter(id => id !== heroDino);
    return pool[mod(n, pool.length)];
  }

  // 0 = vez da capivara, 1 = vez do pássaro, -1 = intervalo sem bicho do lago
  function lakeTurn(g) {
    if (themeOverride === 'lago' || themeOverride === 'frio') return g % 3 === 2 ? -1 : g % 3;
    if (themeOverride === 'quintal' || themeOverride === 'floresta') return -1;
    const inLap = mod(gapAt(g), PLACE_CYCLE);
    if (inLap < 136 || inLap > 222) return -1;
    return inLap - ENC_STEP < 136 ? 0 : 1;
  }

  // Marcos das festas: o anúncio no primeiro intervalo livre, a casinha ou a praça no seguinte.
  function festivalTurn(g) {
    if (lakeTurn(g) >= 0) return null;
    if (themeOverride === 'natal' || themeOverride === 'carnaval') {
      const names = themeOverride === 'natal' ? ['natalStar', 'natalHouse'] : ['carnavalGate', 'carnavalPlaza'];
      return names[g % 3] || null;
    }
    if (themeOverride) return null;
    const at = gapAt(g), base = Math.floor(at / FEST_CYCLE) * FEST_CYCLE;
    for (const [from, to, first, second] of [
      [base + 318, base + 442, 'natalStar', 'natalHouse'],
      [base + 483, base + 607, 'carnavalGate', 'carnavalPlaza']
    ]) {
      if (at < from || at > to) continue;
      const free = [];
      for (let k = Math.max(0, Math.ceil((from - gapAt(0)) / ENC_STEP)); gapAt(k) <= to; k++) {
        if (lakeTurn(k) < 0) free.push(k);
      }
      const turn = free.indexOf(g);
      if (free.length === 1) return second;
      return turn === 0 ? first : turn === 1 ? second : null;
    }
    return null;
  }

  function isFriendGap(g) {
    if (g < 1 || lakeTurn(g) >= 0 || festivalTurn(g)) return false;
    const st = getState(gapAt(g));
    return st.natalMix < 0.35 && st.carnavalMix < 0.35;
  }

  // O que acontece no meio de cada intervalo: um bicho do lago, um marco de festa ou um dino amigo esperando.
  // Nunca coincide com a chegada de alguém da família.
  const gapMoments = new Map();
  function gapMoment(g) {
    if (!(g >= 0)) return null;
    const key = (themeOverride || '') + ':' + g;
    if (gapMoments.has(key)) return gapMoments.get(key);
    const at = gapAt(g);
    let moment = null;
    const turn = lakeTurn(g);
    const fest = turn < 0 ? festivalTurn(g) : null;
    if (turn >= 0) {
      const kind = turn === 0 ? 'capivara' : 'passaro';
      moment = { at, side: 1, items: [{ id: kind + '-' + g, at, lane: 2.06, kind, scale: turn === 0 ? 0.98 : 0.94, meta: { moment: true, tap: turn === 0 ? [54, 76] : [44, 70] } }] };
    } else if (fest === 'natalStar') {
      moment = { at, side: -1, items: [{ id: 'natal-star-' + g, at, lane: -2.14, kind: fest, scale: 1, meta: { moment: true } }] };
    } else if (fest === 'carnavalGate') {
      moment = { at, side: -1, items: [{ id: 'carn-gate-' + g, at, lane: -1.92, kind: fest, scale: 1, meta: { moment: true } }] };
    } else if (fest) {
      const natal = fest === 'natalHouse';
      moment = {
        at, side: -1, items: [
          { id: fest + '-' + g, at: at + (natal ? 1.6 : 0.2), lane: natal ? -2.86 : -2.02, kind: fest, scale: natal ? 1.12 : 1.06, meta: { moment: true } },
          { id: 'amigo-' + g, at, lane: -1.98, kind: 'friend', scale: 0.84, meta: { moment: true, n: g, wears: natal ? 'gorro' : 'sombrinha', tap: [60, 116] } }
        ]
      };
    } else if (g === 0 && !themeOverride) {
      moment = { at, side: 1, items: [{ id: 'jabuti-0', at, lane: 2, kind: 'jabuti', scale: 0.92, meta: { moment: true, tap: [58, 50] } }] };
    } else if (isFriendGap(g)) {
      let n = 0;
      for (let k = 1; k < g; k++) if (isFriendGap(k)) n++;
      const byLake = lakeAmountAt(at) > 0.04 || lakeAmountAt(at + 5) > 0.04 || lakeAmountAt(at - 5) > 0.04;
      const side = byLake || n % 2 === 1 ? -1 : 1;
      moment = { at, side, items: [{ id: 'amigo-' + g, at, lane: side * 2, kind: 'friend', scale: 0.88, meta: { moment: true, n, tap: [60, 116] } }] };
    }
    if (gapMoments.size > 400) gapMoments.clear();
    gapMoments.set(key, moment);
    return moment;
  }

  function momentNear(at) {
    return gapMoment(Math.round((at - gapAt(0)) / ENC_STEP));
  }

  // Bichos menores, onze metros antes da próxima pessoa: patos e sapo no lago, tucano na floresta,
  // coruja de noite e jabuti perto do quintal. O lado é sempre o que está livre.
  const critterSpots = new Map();
  const LAKE_CRITTER = { patinhos: [2.3, 0.84, [60, 50]], sapinho: [2.12, 0.9, [46, 46]] };
  function critterSpot(k) {
    if (!(k >= 0)) return null;
    const key = (themeOverride || '') + ':' + k;
    if (critterSpots.has(key)) return critterSpots.get(key);
    const at = ENC_FIRST + ENC_STEP * k + 33, st = getState(at);
    const calm = st.natalMix < 0.35 && st.carnavalMix < 0.35;
    let kind = null;
    if (st.lakeAmt > 0.95) kind = k % 2 ? 'sapinho' : 'patinhos';
    else if (calm && st.nightMix > 0.6) kind = 'corujinha';
    else if (calm && st.nightMix < 0.3 && k > 0) kind = st.places.floresta > 0.6 ? 'tucano' : st.places.quintal > 0.6 ? 'jabuti' : null;
    let spot = null;
    if (LAKE_CRITTER[kind]) {
      const [lane, scale, tap] = LAKE_CRITTER[kind];
      spot = { id: kind + '-' + k, at, side: 1, lane, kind, scale, meta: { moment: true, tap } };
    } else if (kind) {
      const side = [-1, 1].find(s => !familyNear(at, s, 7, 10) && (s < 0 || lakeAmountAt(at) < 0.05));
      const walks = kind === 'jabuti';
      if (side) spot = { id: kind + '-' + k, at, side, lane: side * (walks ? 2 : 1.96), kind, scale: walks ? 0.92 : 0.96, meta: { moment: true, tap: walks ? [58, 50] : [44, 88] } };
    }
    if (critterSpots.size > 400) critterSpots.clear();
    critterSpots.set(key, spot);
    return spot;
  }

  // Uma placa a cada cem metros, na margem que estiver livre
  const MILE = 100;
  function milestone(n) {
    const at = n * MILE, moment = momentNear(at);
    const free = side => !familyNear(at, side, 6, 9) && !(moment && moment.side === side && Math.abs(moment.at - at) < 7);
    const side = free(-1) ? -1 : free(1) ? 1 : 0;   // à direita, no lago, ela fica fincada na água rasa
    return side ? { id: 'placa-' + n, at, side, lane: side * 1.9, kind: 'milestone', scale: 0.9, meta: { moment: true, meters: at } } : null;
  }
  function byMilestone(at, side) {
    const n = Math.round(at / MILE);
    if (n < 1 || Math.abs(at - n * MILE) > 5) return false;
    const sign = milestone(n);
    return Boolean(sign && sign.side === side);
  }

  // A margem do lago acompanha a trilha e avança um pouco sobre a água onde alguém está parado.
  function shoreLaneAt(at) {
    const bank = (centre, half, reach) => reach * (1 - smoothstep(half * 0.4, half * 1.9, Math.abs(at - centre)));
    let reach = 0;
    const k = Math.round((at - ENC_FIRST) / ENC_STEP);
    if (k >= 0 && k % 2 === 0) reach = bank(ENC_FIRST + k * ENC_STEP, 5, 0.9);
    const moment = momentNear(at);
    if (moment && moment.side > 0) reach = Math.max(reach, bank(moment.at, 5, 0.95));
    return 1.67 + reach;
  }

  function getState(distance = 0) {
    const dist = Math.max(0, Number(distance) || 0);
    const ov = themeOverride;

    // 1. Place weights (quintal -> floresta -> lago, smooth transitions over ~18m)
    let quintalW = bandWeight(dist, PLACE_CYCLE, 0, 49, 12);
    let lagoW = bandWeight(dist, PLACE_CYCLE, 138, 224, 18);
    // Keep quintal cleanly at 1.0 right at the start (distance 0..48, past Mamãe at 38m + last fence posts!)
    if (dist < 49) { quintalW = 1; lagoW = 0; }
    let florestaW = clamp(1 - quintalW - lagoW, 0, 1);

    // 2. Time of day (dia -> tarde -> noite -> dia)
    let duskMix = bandWeight(dist, TIME_CYCLE, 195, 255, 28);
    let nightMix = bandWeight(dist, TIME_CYCLE, 285, 375, 30);
    if (dist < 160) { duskMix = 0; nightMix = 0; }

    // 3. Climate (ameno -> calor -> frio)
    let warmMix = bandWeight(dist, CLIMATE_CYCLE, 82, 172, 24);
    let coolMix = bandWeight(dist, CLIMATE_CYCLE, 225, 325, 26);

    // 4. Festivals (natal & carnaval — can appear in any month!)
    let natalMix = bandWeight(dist, FEST_CYCLE, 330, 430, 26);
    let carnavalMix = bandWeight(dist, FEST_CYCLE, 495, 595, 26);
    if (dist < 290) { natalMix = 0; carnavalMix = 0; }

    // Apply ?tema=... or jumpTo(tema) override smoothly so every theme is testable right from meter 0!
    if (ov === 'quintal') { quintalW = 1; florestaW = 0; lagoW = 0; }
    else if (ov === 'floresta') { quintalW = 0; florestaW = 1; lagoW = 0; }
    else if (ov === 'lago') { quintalW = 0; florestaW = 0; lagoW = 1; }
    else if (ov === 'dia') { duskMix = 0; nightMix = 0; }
    else if (ov === 'tarde') { duskMix = 1; nightMix = 0; }
    else if (ov === 'noite') { duskMix = 0; nightMix = 1; }
    else if (ov === 'calor') { warmMix = 1; coolMix = 0; duskMix = 0; nightMix = 0; }
    else if (ov === 'frio') { coolMix = 1; warmMix = 0; lagoW = Math.max(lagoW, 0.85); quintalW = 0; florestaW = 1 - lagoW; }
    else if (ov === 'natal') { natalMix = 1; carnavalMix = 0; duskMix = Math.max(duskMix, 0.45); nightMix = Math.max(nightMix, 0.55); }
    else if (ov === 'carnaval') { carnavalMix = 1; natalMix = 0; duskMix = 0; nightMix = 0; warmMix = Math.max(warmMix, 0.6); }

    const dayMix = clamp(1 - duskMix - nightMix, 0, 1);
    const place = lagoW >= 0.5 ? 'lago' : quintalW >= 0.5 ? 'quintal' : 'floresta';
    const timeOfDay = nightMix >= 0.5 ? 'noite' : duskMix >= 0.45 ? 'tarde' : 'dia';
    const climate = coolMix >= 0.45 ? 'frio' : warmMix >= 0.45 ? 'calor' : 'ameno';
    const festival = natalMix >= 0.45 ? 'natal' : carnavalMix >= 0.45 ? 'carnaval' : 'nenhum';

    // Blend palette smoothly across climate -> dusk -> night
    let palette = { ...PAL_DAY };
    if (warmMix > 0.005) palette = mixPalettes(palette, PAL_WARM, warmMix * (1 - nightMix));
    if (coolMix > 0.005) palette = mixPalettes(palette, PAL_COOL, coolMix * (1 - nightMix * 0.7));
    if (duskMix > 0.005) palette = mixPalettes(palette, PAL_DUSK, duskMix);
    if (nightMix > 0.005) palette = mixPalettes(palette, PAL_NIGHT, nightMix);

    // Lake opens gradually starting ~112m (water peeks through bushes first, reeds follow!)
    const lakeAmt = lakeAmountAt(dist);

    const shadowStretch = clamp(duskMix * 0.95 + nightMix * 0.35, 0, 1);
    const mistAmt = clamp(coolMix * (0.45 + 0.55 * lakeAmt), 0, 1);

    return {
      distance: dist,
      override: ov,
      place,
      places: { quintal: quintalW, floresta: florestaW, lago: lagoW },
      timeOfDay,
      dayMix, duskMix, nightMix,
      climate,
      warmMix, coolMix,
      festival,
      natalMix, carnavalMix,
      lakeAmt,
      shadowStretch,
      mistAmt,
      palette
    };
  }

  function jumpTo(tema) {
    const clean = typeof tema === 'string' ? tema.trim().toLowerCase() : '';
    if (!clean || clean === 'auto' || clean === 'normal') {
      themeOverride = null;
      return { theme: null, distance: 0, state: getState(0) };
    }
    if (!VALID_THEMES.includes(clean)) {
      return { theme: themeOverride, distance: 0, state: getState(0), valid: false };
    }
    themeOverride = clean;
    return { theme: clean, distance: 0, state: getState(0), valid: true };
  }

  function clearTheme() {
    themeOverride = null;
  }

  // Helper: push tall trees slightly further outward if an encounter occupies the exact same meter & side
  // Alguém da família nesta margem, de `before` metros antes até `after` metros depois de `at`?
  // A agenda dos encontros é fixa (lados alternados), então o cenário já nasce com o lugar de cada um aberto.
  // A lista registrada pelo jogo cobre quem foge da alternância.
  function familyNear(at, side, before, after) {
    const k = Math.round((at - ENC_FIRST) / ENC_STEP), gridAt = ENC_FIRST + ENC_STEP * k;
    if (k >= 0 && (k % 2 === 0 ? 1 : -1) === side && at > gridAt - before && at < gridAt + after) return true;
    return encounterMeters.some(enc => enc.side === side && at > enc.at - before && at < enc.at + after);
  }

  function adjustLaneForEncounter(at, side, baseLane, isTall) {
    if (!isTall) return baseLane;
    if (familyNear(at, side, 9, 9)) return side * Math.max(Math.abs(baseLane), 3.05);
    const moment = momentNear(at);
    if (moment && moment.side === side && Math.abs(moment.at - at) < 9) {
      return side * Math.max(Math.abs(baseLane), 3.3);
    }
    return baseLane;
  }

  // Flores, moitas e taboas saem da frente de quem está na margem e de trás da cabeça de cada um.
  function crowdsSomeone(at, side, lane) {
    const reach = Math.abs(lane);
    if (reach < 2.45 && familyNear(at, side, 7, 13)) return true;
    if (reach < 2.7 && byMilestone(at, side)) return true;
    const critter = critterSpot(Math.round((at - ENC_FIRST - 33) / ENC_STEP));
    if (critter && critter.side === side && reach < 2.7 && Math.abs(at - critter.at) < 4) return true;
    const moment = momentNear(at);
    return Boolean(moment && moment.side === side && reach < 2.9 && Math.abs(at - moment.at) < 5.5);
  }

  // A cerca abre passagem onde há um amigo ou um enfeite de festa
  function fenceOpenAt(at, side) {
    if (byMilestone(at, side)) return true;
    const moment = momentNear(at);
    return Boolean(moment && moment.side === side && Math.abs(moment.at - at) < 5.5);
  }

  const TALL_KINDS = new Set(['tree', 'palm', 'pineTree', 'ipeTree', 'carnavalBanner']);
  const FENCE_KINDS = new Set(['fencePost', 'yardGate']);
  const CRITTER_KINDS = new Set(['jabuti', 'tucano', 'corujinha', 'patinhos', 'sapinho']);
  const LAKESIDE_KINDS = new Set(['reed', 'vitoria', 'capivara', 'passaro', 'patinhos', 'sapinho', 'milestone']);

  // --- Deterministic Continuous World Roadside Generator (zero treadmill!) ---
  // Generates all landmarks in the active meter window [distance - 24, distance + 62]
  // purely as a deterministic function of world meter `at` + active theme override!
  function getVisibleProps(distance = 0, opts = {}) {
    const dist = Math.max(0, Number(distance) || 0);
    const minAt = Math.max(4, dist - 22);
    const maxAt = dist + 60;
    const isHome = Boolean(opts.homeMode);
    const list = [];

    // Helper to add a prop cleanly if inside visible range
    function pushProp(id, at, side, lane, kind, scale, meta) {
      if (at < minAt || at > maxAt) return;
      // On home splash screen (distance === 0), keep z > 0.78 foreground clean for hero & splash cast
      if (isHome && at < 15) return;
      // Nada de árvore, cerca ou flor plantada dentro da água
      if (side > 0 && !LAKESIDE_KINDS.has(kind) && lakeAmountAt(at) > 0.12) return;
      const tall = TALL_KINDS.has(kind);
      if (!tall && !FENCE_KINDS.has(kind) && !(meta && meta.moment) && crowdsSomeone(at, side, lane)) return;
      const finalLane = adjustLaneForEncounter(at, side, lane, tall);
      list.push({ id, at, side, lane: finalLane, kind, scale, meta: meta || null });
    }

    // Uma árvore em cada dez é um ipê florido; no frio entram os pinheiros
    function treeKind(slot, cool, fallback) {
      if (cool > 0.5) return 'pineTree';
      return hash01(slot * 131 + 5) < 0.1 ? 'ipeTree' : fallback;
    }

    // Generate deterministic slots every 7 meters along the road
    const STEP = 7;
    function pushFence(id, at, side, hasRail) {
      if (fenceOpenAt(at, side)) return;
      pushProp(id, at, side, side * 1.94, 'fencePost', 0.92, { hasRail: hasRail && !fenceOpenAt(at + STEP, side), nextAt: at + STEP });
    }
    const firstSlot = Math.max(1, Math.floor(minAt / STEP));
    const lastSlot = Math.ceil(maxAt / STEP);

    for (let slot = firstSlot; slot <= lastSlot; slot++) {
      const baseAt = slot * STEP;
      const st = getState(baseAt);
      const lap = Math.floor(baseAt / PLACE_CYCLE);
      const inLap = mod(baseAt, PLACE_CYCLE);
      const rA = hash01(slot * 31 + 7);
      const rB = hash01(slot * 59 + 19);
      const rC = hash01(slot * 97 + 41);

      // === 1. QUINTAL (Wooden fence posts + open gate at ~21m + last posts past 38m Mamãe + yard flowers) ===
      if (st.places.quintal >= 0.45) {
        const atPost = baseAt;
        const isGateSpot = ((inLap >= 17 && inLap <= 23) || (themeOverride === 'quintal' && slot === 3)) && !fenceOpenAt(atPost, -1);
        if (isGateSpot) {
          // Open rustic wooden yard gate on left margin (lane ±1.94 so Mamãe stands cleanly in front of the fence!)
          pushProp('gate-' + slot, atPost, -1, -1.94, 'yardGate', 0.96, { open: true });
          pushFence('fpost-r-' + slot, atPost, 1, true);
          pushProp('bush-r-' + slot, atPost + 2.5, 1, 2.46, 'bush', 0.78);
        } else if (inLap <= 50 || themeOverride === 'quintal') {
          const isLastPost = inLap >= 43 && inLap <= 50 && themeOverride !== 'quintal';
          pushFence('fpost-l-' + slot, atPost, -1, !isLastPost);
          pushFence('fpost-r-' + slot, atPost, 1, !isLastPost);
          // Cozy backyard trees & flowers behind the wooden fence
          if (slot % 2 === 0) {
            pushProp('ytree-l-' + slot, atPost + 1.5, -1, -(2.52 + rA * 0.5), treeKind(slot, 0, rB > 0.4 ? 'tree' : 'palm'), 0.88 + rA * 0.16, { rosa: rC > 0.5 });
          } else {
            pushProp('yflw-l-' + slot, atPost + 2.2, -1, -2.18, rC > 0.5 ? 'flower' : 'bush', 0.72 + rB * 0.16);
          }
          if (slot % 2 === 1) {
            pushProp('ytree-r-' + slot, atPost + 1.0, 1, 2.55 + rB * 0.5, rA > 0.45 ? 'tree' : 'palm', 0.86 + rB * 0.16);
          } else {
            pushProp('yflw-r-' + slot, atPost + 2.5, 1, 2.18, 'flower', 0.74);
          }
        }
      }

      // === 2. BEIRA DO LAGO (Reeds along right shoreline + lush left bank + capivara & passaro!) ===
      else if (st.places.lago >= 0.45 || st.lakeAmt >= 0.55) {
        // Right side: shimmering water edge lined with reeds, plus vitórias-régias floating further out
        pushProp('reed-r-' + slot, baseAt + rA * 2.4, 1, 1.76 + rB * 0.22, 'reed', 0.70 + rC * 0.26, { swaySeed: slot });
        if (slot % 3 === 0) {
          pushProp('reed2-r-' + slot, baseAt + 3.2, 1, 1.92 + rA * 0.25, 'reed', 0.60 + rB * 0.2, { swaySeed: slot + 9 });
        }
        if (slot % 2 === 1 && lakeAmountAt(baseAt + 4.6) > 0.95) {
          pushProp('vitoria-' + slot, baseAt + 4.6, 1, 2.5 + rA * 0.9, 'vitoria', 0.8 + rB * 0.3, { flower: rC > 0.35 });
        }
        // Left side: asymmetric open/shaded riverside canopy (trees, palms, ferns)
        const leftOpen = Math.sin(slot * 0.55 + lap * 1.7) > 0.35;
        if (!leftOpen) {
          const leftKind = treeKind(slot, st.coolMix, rA > 0.42 ? 'palm' : 'tree');
          pushProp('ltree-l-' + slot, baseAt + rB * 2.5, -1, -(2.32 + rC * 0.65), leftKind, 0.86 + rA * 0.22, { rosa: rB > 0.5 });
        }
        pushProp('lbank-l-' + slot, baseAt + 3.0, -1, -(1.88 + rA * 0.28), rB > 0.5 ? 'fern' : 'bush', 0.72 + rC * 0.18);
      }

      // === 3. TRILHA DA FLORESTA (Distinct landmark Ipê after the fence + asymmetric open/closed stretches!) ===
      else {
        const denseLeft = Math.sin(slot * 0.48 + lap * 2.1) > -0.25;
        const denseRight = Math.cos(slot * 0.43 + lap * 1.3) > -0.25;
        const lakeApproaching = st.lakeAmt > 0.15;

        // Memorable golden flowering Ipê right after the last backyard fence posts ("Adiante aparece uma árvore diferente")
        if (inLap >= 54 && inLap < 62 && themeOverride !== 'floresta') {
          pushProp('ipe-landmark-' + slot, baseAt + 1.2, -1, -2.28, 'ipeTree', 1.05, { rosa: lap % 2 === 1 });
        } else if (denseLeft) {
          const kindL = treeKind(slot, st.coolMix, rA > 0.46 ? 'tree' : 'palm');
          pushProp('ftree-l-' + slot, baseAt + rB * 2.5, -1, -(2.32 + rC * 0.75), kindL, 0.84 + rA * 0.26, { rosa: rB > 0.5 });
        }
        if (rC > 0.32) {
          const lowL = st.warmMix > 0.5 && rB > 0.55 ? 'sunflower' : (rB > 0.65 ? 'bush' : rB > 0.32 ? 'fern' : 'flower');
          pushProp('flow-l-' + slot, baseAt + 3.2, -1, -(1.86 + rA * 0.34), lowL, 0.72 + rB * 0.20);
        }

        // Right margin (opens up naturally when approaching the lake so water peeks through!)
        if (lakeApproaching) {
          pushProp('pre-reed-' + slot, baseAt + 2.0, 1, 1.78 + rA * 0.2, 'reed', 0.65 + rB * 0.22, { swaySeed: slot });
          if (slot % 2 === 0) {
            pushProp('pre-bush-' + slot, baseAt + 4.0, 1, 2.25, 'bush', 0.68);
          }
        } else {
          if (denseRight) {
            const kindR = treeKind(slot + 500, st.coolMix, rB > 0.46 ? 'palm' : 'tree');
            pushProp('ftree-r-' + slot, baseAt + rC * 2.6, 1, 2.34 + rA * 0.75, kindR, 0.84 + rB * 0.26, { rosa: rA > 0.5 });
          }
          if (rA > 0.34) {
            const lowR = st.warmMix > 0.5 && rC > 0.52 ? 'sunflower' : (rC > 0.62 ? 'bush' : rC > 0.30 ? 'fern' : 'flower');
            pushProp('flow-r-' + slot, baseAt + 3.4, 1, 1.88 + rB * 0.34, lowR, 0.72 + rC * 0.20);
          }
        }
      }

      // === 4. CLIMATE ACCENTS (Calor: sunflowers + shade critters; Frio: crisp pines) ===
      if (st.warmMix >= 0.55 && slot % 3 === 1) {
        const sSide = slot % 2 === 0 ? -1 : 1;
        if (!(sSide === 1 && st.lakeAmt > 0.5)) {
          pushProp('sunflw-' + slot, baseAt + 1.4, sSide, sSide * 2.42, 'sunflower', 0.84 + rA * 0.16);
        }
        if (slot % 6 === 1) {
          pushProp('critter-' + slot, baseAt + 4.2, -1, -1.98, 'shadeCritter', 0.92, { tap: [32, 52] });
        }
      }

      // === 5. FESTAS: guirlandas ou estandartes ao longo do trecho, alternando os lados ===
      if (st.natalMix >= 0.5) {
        const gSide = slot % 2 === 0 ? -1 : 1;
        pushProp('natal-garland-' + slot, baseAt, gSide, gSide * 1.86, 'natalGarland', 0.94);
      }
      if (st.carnavalMix >= 0.5) {
        const bSide = slot % 2 === 0 ? 1 : -1;
        pushProp('carn-banner-' + slot, baseAt, bSide, bSide * 2.06, 'carnavalBanner', 0.96, { swaySeed: slot });
      }
    }

    // === 6. MOMENTOS DOS INTERVALOS: capivara, pássaro, marcos das festas e dinos amigos ===
    const gapFirst = Math.max(0, Math.floor((minAt - gapAt(0)) / ENC_STEP));
    for (let g = gapFirst; gapAt(g) <= maxAt + 4; g++) {
      const moment = gapMoment(g);
      if (!moment) continue;
      for (const item of moment.items) {
        pushProp(item.id, item.at, moment.side, item.lane, item.kind, item.scale, item.meta);
      }
    }

    // === 7. BICHOS MENORES E PLACAS DOS CEM METROS ===
    const spotFirst = Math.max(0, Math.floor((minAt - ENC_FIRST - 33) / ENC_STEP));
    for (let k = spotFirst; ENC_FIRST + ENC_STEP * k + 33 <= maxAt; k++) {
      const spot = critterSpot(k);
      if (spot) pushProp(spot.id, spot.at, spot.side, spot.lane, spot.kind, spot.scale, spot.meta);
    }
    for (let n = Math.max(1, Math.ceil(minAt / MILE)); n * MILE <= maxAt; n++) {
      const sign = milestone(n);
      if (sign) pushProp(sign.id, sign.at, sign.side, sign.lane, sign.kind, sign.scale, sign.meta);
    }

    // Sort strictly far -> near by depth z (higher `at` is further away!)
    list.sort((a, b) => b.at - a.at);
    return list;
  }

  // --- Drawing helpers for Gouache Storybook World ---
  function getImg(path) {
    if (!HOST.SerenoAssets || typeof HOST.SerenoAssets.get !== 'function') return null;
    return HOST.SerenoAssets.get(path);
  }

  // Desenha um enfeite pintado; devolve false enquanto a imagem não chegou (vale o desenho simples).
  function stamp(c, key) {
    const [file, x, y, width, height] = PAINTED[key];
    const img = getImg('assets/cenario/' + file + '.webp');
    if (!img) return false;
    c.drawImage(img, x, y, width, height);
    return true;
  }

  // Dois pulinhos de alegria depois de um carinho (0 quando ninguém tocou)
  function pokeHop(id, time) {
    const since = time - (pokes.has(id) ? pokes.get(id) : Infinity);
    if (!(since >= 0 && since < 1.1)) return 0;
    return Math.abs(Math.sin(since / 1.1 * TAU)) * (1 - since * 0.35);
  }

  function ellipse(c, x, y, rx, ry, fill, angle = 0) {
    if (rx <= 0 || ry <= 0) return;
    c.fillStyle = fill;
    c.beginPath();
    c.ellipse(x, y, rx, ry, angle, 0, TAU);
    c.fill();
  }

  function poly(c, fill, pts) {
    c.fillStyle = fill;
    c.beginPath();
    c.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]);
    c.closePath();
    c.fill();
  }

  function drawCloud(c, x, y, width, pal) {
    c.save();
    c.translate(x, y);
    c.scale(width, width);
    c.beginPath();
    c.moveTo(-0.49, 0.04);
    c.bezierCurveTo(-0.53, -0.014, -0.44, -0.07, -0.35, -0.061);
    c.bezierCurveTo(-0.33, -0.17, -0.21, -0.22, -0.12, -0.165);
    c.bezierCurveTo(-0.04, -0.34, 0.16, -0.29, 0.19, -0.13);
    c.bezierCurveTo(0.29, -0.19, 0.39, -0.10, 0.37, -0.055);
    c.bezierCurveTo(0.47, -0.08, 0.54, 0.002, 0.47, 0.034);
    c.bezierCurveTo(0.27, 0.10, -0.26, 0.09, -0.49, 0.04);
    const g = c.createLinearGradient(0, -0.28, 0, 0.10);
    g.addColorStop(0, mixHex('#fffbe0', '#8fa8c2', pal.moonAlpha * 0.65));
    g.addColorStop(1, mixHex('#f7d8a8', '#5c7894', pal.moonAlpha * 0.72));
    c.fillStyle = g;
    c.globalAlpha = 1 - pal.moonAlpha * 0.45;
    c.fill();
    c.restore();
  }

  function drawRidgeline(c, w, h, pts, top, bot) {
    const g = c.createLinearGradient(0, h * 0.10, 0, h * 0.38);
    g.addColorStop(0, top);
    g.addColorStop(1, bot);
    const v = pts.map(([x, y]) => [x * w, y * h]);
    v.push([1.03 * w, h * 0.45], [-0.03 * w, h * 0.45]);
    poly(c, g, v);
  }

  // Lua crescente recortada só com dois arcos, sem disco escuro por cima do céu.
  function drawMoon(c, x, y, r, alpha) {
    c.save();
    c.globalAlpha = alpha;
    const glow = c.createRadialGradient(x, y, r * 0.5, x, y, r * 3.2);
    glow.addColorStop(0, 'rgba(232, 244, 255, 0.42)');
    glow.addColorStop(1, 'rgba(232, 244, 255, 0)');
    c.fillStyle = glow;
    c.beginPath(); c.arc(x, y, r * 3.2, 0, TAU); c.fill();
    const ox = r * 0.42, oy = -r * 0.16, inner = r * 0.84;
    const d = Math.hypot(ox, oy), axis = Math.atan2(oy, ox);
    const a = (r * r - inner * inner + d * d) / (2 * d);
    const outerTurn = Math.acos(a / r), innerTurn = Math.acos((a - d) / inner);
    c.fillStyle = '#fff8dc';
    c.beginPath();
    c.arc(x, y, r, axis + outerTurn, axis - outerTurn + TAU, false);
    c.arc(x + ox, y + oy, inner, axis - innerTurn, axis + innerTurn - TAU, true);
    c.closePath();
    c.fill();
    c.restore();
  }

  // Arco-íris das conquistas: nasce atrás das montanhas e some devagar.
  function drawRainbow(c, w, h, alpha) {
    const radius = Math.min(w * 0.47, h * 0.265), band = radius * 0.042;
    const cx = w * 0.5, cy = h * 0.315;
    c.save();
    c.lineWidth = band * 1.12;
    c.globalAlpha = alpha * 0.62;
    ['#f28b82', '#fbb874', '#fdeb8a', '#9fdc9a', '#8fc8f2', '#a6a3ee', '#d9a6e6'].forEach((color, i) => {
      c.strokeStyle = color;
      c.beginPath(); c.arc(cx, cy, radius - i * band, Math.PI, TAU); c.stroke();
    });
    c.restore();
  }

  // Lago em perspectiva: a margem é uma linha do mundo, amostrada em metros fixos.
  function drawLake(c, w, h, distance, time, minimal, project, pal) {
    const STEP = 0.75, edge = w * 1.06;
    const shore = [];
    let wet = false;
    const sample = at => {
      const z = depthAt(distance, at);
      const amount = lakeAmountAt(at);
      const p = project(w, h, z, shoreLaneAt(at));
      if (amount > 0.02) wet = true;
      shore.push([lerp(edge, p.x, amount), p.y, p.scale]);
    };
    sample(distance + 61.8);
    for (let k = Math.floor((distance + 61) / STEP); k * STEP > distance - 22 && k >= 0; k--) sample(k * STEP);
    if (!wet || shore.length < 2) return;

    const last = shore[shore.length - 1];
    const band = (from, to, fill, alpha) => {
      c.globalAlpha = alpha;
      c.fillStyle = fill;
      c.beginPath();
      shore.forEach(([x, y, s], i) => { if (i) c.lineTo(x + from * s, y); else c.moveTo(x + from * s, y); });
      if (to === null) {
        c.lineTo(Math.max(edge, last[0]), last[1]);
        c.lineTo(edge, shore[0][1]);
      } else {
        for (let i = shore.length - 1; i >= 0; i--) c.lineTo(shore[i][0] + to * shore[i][2], shore[i][1]);
      }
      c.closePath();
      c.fill();
    };
    c.save();
    band(-15, 3, pal.bermInner, 0.5);
    const water = c.createLinearGradient(w * 0.58, h * 0.29, w, h * 0.88);
    water.addColorStop(0, pal.waterTop);
    water.addColorStop(1, pal.waterBot);
    band(0, null, water, 1);
    band(1, 5, pal.waterHi, 0.62);
    band(11, 13, pal.waterHi, 0.24);

    // Brilhos da água presos ao mundo; só o balanço é animado
    c.strokeStyle = pal.waterHi;
    c.lineCap = 'round';
    for (let k = Math.max(0, Math.ceil((distance - 12) / 2.6)); k * 2.6 < distance + 57; k++) {
      const at = k * 2.6;
      if (lakeAmountAt(at) < 0.8) continue;
      const z = depthAt(distance, at);
      for (let j = 0; j < 2; j++) {
        const r = hash01(k * 13 + j * 7 + 2);
        const p = project(w, h, z, shoreLaneAt(at) + 0.4 + j * 1.2 + r);
        const len = (16 + r * 26) * p.scale;
        if (p.x - len > w) continue;
        const sway = minimal ? 0 : Math.sin(time * 1.1 + k * 1.7 + j) * 5 * p.scale;
        c.globalAlpha = (0.22 + 0.24 * r) * clamp(z / 0.14, 0, 1);
        c.lineWidth = Math.max(1, 2.3 * p.scale);
        c.beginPath();
        c.moveTo(p.x - len / 2 + sway, p.y);
        c.lineTo(p.x + len / 2 + sway, p.y);
        c.stroke();
      }
    }
    c.restore();
  }

  // --- Céu: balão, pipa, revoada, nuvem de dinossauro e estrela cadente ---
  // Cada um atravessa um trecho do passeio bem devagar, atrás das montanhas. O horizonte não se mexe.
  // No Movimento mínimo eles ficam parados e só aparecem e somem aos poucos.
  function skyTrip(distance, from, to, cycle) {
    const d = mod(distance, cycle);
    if (d < from || d > to) return null;
    const u = (d - from) / (to - from);
    return { u, fade: Math.min(1, u / 0.08, (1 - u) / 0.08) };
  }

  function drawDinoCloud(c, x, y, width, pal) {
    c.save();
    c.translate(x, y);
    c.scale(width, width);
    const g = c.createLinearGradient(0, -0.42, 0, 0.12);
    g.addColorStop(0, mixHex('#fffdf0', '#8fa8c2', pal.moonAlpha * 0.65));
    g.addColorStop(1, mixHex('#f9e2bd', '#5c7894', pal.moonAlpha * 0.72));
    c.fillStyle = g;
    c.globalAlpha *= 0.94;
    c.beginPath();
    // Rabo, corpo, pescoço comprido, cabeça e quatro patinhas de algodão
    for (const [px, py, rx, ry] of [
      [-0.47, -0.02, 0.06, 0.035], [-0.39, -0.035, 0.08, 0.05], [-0.29, -0.06, 0.10, 0.08], [-0.14, -0.10, 0.15, 0.125], [0.03, -0.11, 0.16, 0.13],
      [0.17, -0.12, 0.10, 0.10], [0.24, -0.20, 0.075, 0.09], [0.285, -0.29, 0.065, 0.085], [0.32, -0.37, 0.07, 0.06], [0.39, -0.375, 0.075, 0.045],
      [-0.20, 0.03, 0.05, 0.065], [-0.08, 0.045, 0.05, 0.06], [0.07, 0.04, 0.05, 0.065], [0.17, 0.02, 0.045, 0.065]
    ]) { c.moveTo(px + rx, py); c.ellipse(px, py, rx, ry, 0, 0, TAU); }
    c.fill();
    c.restore();
  }

  function drawKite(c, x, y, s, time, minimal, anchorX, anchorY) {
    const t = minimal ? 0 : time, tilt = -0.22 + Math.sin(t * 1.1) * 0.13;
    c.save();
    c.strokeStyle = 'rgba(92, 74, 60, 0.55)';
    c.lineWidth = Math.max(0.8, s * 1.3);
    c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(lerp(x, anchorX, 0.4), lerp(y, anchorY, 0.75), anchorX, anchorY); c.stroke();
    c.translate(x, y);
    c.rotate(tilt);
    c.scale(s, s);
    c.lineCap = 'round';
    const tail = k => [Math.sin(t * 2.6 + k * 0.9) * (3 + k * 1.4), 27 + k * 9];
    c.strokeStyle = '#8d5a4a';
    c.lineWidth = 1.8;
    c.beginPath(); c.moveTo(0, 26);
    for (let k = 1; k <= 5; k++) c.lineTo(...tail(k));
    c.stroke();
    for (let k = 1; k <= 5; k++) {
      const [bx, by] = tail(k), color = ['#ee5f60', '#ffcf4a', '#5aa9ec', '#5cc095', '#c77ce0'][k - 1];
      ellipse(c, bx - 4.4, by, 4.6, 2.8, color, 0.35);
      ellipse(c, bx + 4.4, by, 4.6, 2.8, color, -0.35);
    }
    stamp(c, 'pipa');
    c.restore();
  }

  function drawFlock(c, x, y, s, time, minimal, color) {
    c.save();
    c.strokeStyle = color;
    c.lineCap = c.lineJoin = 'round';
    c.lineWidth = Math.max(1.3, s * 2.4);
    for (const [k, dx, dy] of [[0, 0, 0], [1, 17, 7], [2, 19, -8], [3, 35, 14], [4, 38, -15]]) {
      const flap = minimal ? 0.5 : 0.5 + 0.5 * Math.sin(time * 5 + k * 1.3);
      const bx = x + dx * s, by = y + dy * s, up = (1 + flap * 5) * s;
      c.beginPath();
      c.moveTo(bx - 8 * s, by - up);
      c.quadraticCurveTo(bx - 3 * s, by - up * 0.9, bx, by);
      c.quadraticCurveTo(bx + 3 * s, by - up * 0.9, bx + 8 * s, by - up);
      c.stroke();
    }
    c.restore();
  }

  function drawSkyLife(c, w, h, distance, time, minimal, pal) {
    const m = Math.min(w, h), light = 1 - pal.moonAlpha;
    c.save();
    const cloud = skyTrip(distance, 78, 226, 420);
    if (cloud) {
      c.globalAlpha = cloud.fade;
      drawDinoCloud(c, w * (minimal ? 0.62 : 0.92 - cloud.u * 0.62), h * 0.168, m * 0.23, pal);
    }
    const flock = skyTrip(distance, 196, 262, 420);
    if (flock) {
      c.globalAlpha = flock.fade * 0.85;
      drawFlock(c, w * (minimal ? 0.30 : 1.06 - flock.u * 1.12), h * (0.145 - (minimal ? 0 : 0.03 * flock.u)), m * 0.0021, time, minimal, mixHex('#4d5a63', '#c9d6e2', pal.moonAlpha));
    }
    const kite = skyTrip(distance, 0, 52, 240);
    if (kite && light > 0.5) {
      c.globalAlpha = (distance < 5 ? 1 : kite.fade) * light;
      const sway = minimal ? 0 : Math.sin(time * 0.7);
      const kiteX = w > h ? 0.80 : 0.885;   // ao lado dos botões, sem ficar atrás de nada
      drawKite(c, w * (kiteX + sway * 0.012), h * (0.148 + (minimal ? 0 : Math.sin(time * 0.93)) * 0.006), m * 0.00145, time, minimal, w * (kiteX + 0.10), h * 0.29);
    }
    const balloon = skyTrip(distance, 44, 196, 420);
    if (balloon) {
      c.globalAlpha = balloon.fade;
      const bob = minimal ? 0 : Math.sin(time * 0.6) * h * 0.004;
      // Parado, ele fica onde não encosta no cartão da missão nem nos botões
      const [stillX, stillY] = w > h ? [0.74, 0.135] : [0.86, 0.14];
      c.translate(w * (minimal ? stillX : 1.08 - balloon.u * 1.16), h * (minimal ? stillY : 0.152 - 0.035 * Math.sin(balloon.u * Math.PI)) + bob);
      c.rotate(minimal ? 0 : Math.sin(time * 0.5) * 0.03);
      const s = m * 0.00125;
      c.scale(s, s);
      stamp(c, 'balao');
    }
    c.restore();
    // Uma estrela cadente de vez em quando, só de noite
    const shoot = time % 13;
    if (!minimal && pal.starAlpha > 0.6 && shoot < 1.1) {
      const u = shoot / 1.1, turn = Math.floor(time / 13), sx = w * (0.55 + 0.35 * hash01(turn * 7 + 1)), sy = h * (0.03 + 0.05 * hash01(turn * 11 + 5));
      const x = sx - u * m * 0.42, y = sy + u * m * 0.17;
      const trail = c.createLinearGradient(x, y, x + m * 0.17, y - m * 0.069);
      trail.addColorStop(0, 'rgba(255, 250, 220, ' + (0.95 * Math.sin(Math.PI * u)).toFixed(3) + ')');
      trail.addColorStop(1, 'rgba(255, 250, 220, 0)');
      c.save();
      c.strokeStyle = trail;
      c.lineCap = 'round';
      c.lineWidth = Math.max(2, m * 0.006);
      c.beginPath(); c.moveTo(x, y); c.lineTo(x + m * 0.17, y - m * 0.069); c.stroke();
      c.restore();
    }
  }

  function drawBackdrop(c, w, h, distance, time, minimal, project) {
    const st = getState(distance);
    const pal = st.palette;
    const m = Math.min(w, h);

    // 1. Calm horizon sky
    const sky = c.createLinearGradient(0, 0, 0, h * 0.42);
    sky.addColorStop(0, pal.skyTop);
    sky.addColorStop(0.55, pal.skyMid);
    sky.addColorStop(1, pal.skyBot);
    c.fillStyle = sky;
    c.fillRect(0, 0, w, h * 0.46);

    // 2. Gentle stars & crescent moon at night (twinkle frozen in minimal mode)
    if (pal.starAlpha > 0.04) {
      c.save();
      for (let i = 0; i < 24; i++) {
        const sx = hash01(i * 17 + 3) * w;
        const sy = hash01(i * 29 + 11) * h * 0.23;
        const tw = minimal ? 0.8 : (0.65 + 0.35 * Math.sin(time * 1.4 + i * 2.1));
        c.globalAlpha = pal.starAlpha * tw * 0.85;
        ellipse(c, sx, sy, m * (0.0022 + (i % 2) * 0.0012), m * (0.0022 + (i % 2) * 0.0012), '#fff8d8');
      }
      c.restore();
    }

    // Sun (descends gently at dusk) & Crescent Moon (rises calmly at night)
    if (pal.sunElevation > 0.05) {
      const sx = w * 0.68, sy = h * lerp(0.245, 0.155, pal.sunElevation), sr = m * 0.062;
      c.save();
      c.globalAlpha = clamp(pal.sunElevation * 1.3, 0, 1);
      const glow = c.createRadialGradient(sx, sy, sr * 0.45, sx, sy, sr * 3.6);
      glow.addColorStop(0, 'rgba(255, 236, 168, 0.72)');
      glow.addColorStop(1, 'rgba(255, 236, 168, 0)');
      c.fillStyle = glow;
      c.fillRect(sx - sr * 3.6, sy - sr * 3.6, sr * 7.2, sr * 7.2);
      ellipse(c, sx, sy, sr, sr, pal.sunCol);
      ellipse(c, sx - sr * 0.12, sy - sr * 0.12, sr * 0.72, sr * 0.72, '#fffbe0');
      c.restore();
    }
    if (pal.moonAlpha > 0.05) drawMoon(c, w * 0.385, h * 0.115, m * 0.046, pal.moonAlpha);
    if (runtimeInfo.rainbow > 0.01) drawRainbow(c, w, h, runtimeInfo.rainbow * (1 - 0.4 * pal.moonAlpha));

    // Calm sky clouds
    drawCloud(c, w * 0.20, h * 0.120, m * 0.28, pal);
    drawCloud(c, w * 0.52, h * 0.072, m * 0.14, pal);
    drawCloud(c, w * 0.86, h * 0.108, m * 0.22, pal);
    drawSkyLife(c, w, h, distance, time, minimal, pal);

    // 3. Distant mountains (almost resting on horizon — calm reference anchor!)
    drawRidgeline(c, w, h, [[-.02, .255], [.06, .209], [.13, .222], [.24, .139], [.27, .134], [.35, .208], [.405, .186], [.51, .248], [.64, .178], [.69, .153], [.72, .167], [.81, .221], [.9, .159], [1.03, .24]], pal.ridgeFarTop, pal.ridgeFarBot);
    drawRidgeline(c, w, h, [[-.04, .255], [.09, .185], [.16, .242], [.234, .217], [.301, .185], [.358, .176], [.379, .186], [.423, .232], [.5, .268], [.62, .215], [.657, .193], [.704, .187], [.728, .219], [.784, .227], [.92, .169], [1.025, .235]], pal.ridgeMidTop, pal.ridgeMidBot);

    // Distant waterfall feeding the lake valley
    poly(c, mixHex('#d5ecce', '#88b4cc', pal.moonAlpha * 0.65), [[w * .681, h * .198], [w * .694, h * .197], [w * .689, h * .218], [w * .696, h * .228], [w * .686, h * .263], [w * .670, h * .265], [w * .682, h * .226], [w * .678, h * .217]]);
    poly(c, mixHex('#f4f6d6', '#c8e4f5', pal.moonAlpha * 0.65), [[w * .685, h * .198], [w * .689, h * .198], [w * .684, h * .218], [w * .688, h * .23], [w * .679, h * .25], [w * .681, h * .229], [w * .681, h * .218]]);

    drawRidgeline(c, w, h, [[-.03, .226], [.035, .196], [.12, .236], [.197, .263], [.25, .246], [.35, .269], [.46, .282], [.59, .272], [.70, .254], [.76, .248], [.82, .217], [.89, .236], [1.03, .199]], pal.ridgeNearTop, pal.ridgeNearBot);

    // Horizon atmospheric veil
    const hMist = c.createLinearGradient(0, h * 0.22, 0, h * 0.33);
    hMist.addColorStop(0, 'rgba(255, 244, 206, 0)');
    hMist.addColorStop(0.6, pal.moonAlpha > 0.5 ? 'rgba(130, 172, 204, 0.16)' : 'rgba(255, 244, 206, 0.22)');
    hMist.addColorStop(1, 'rgba(240, 242, 202, 0)');
    c.fillStyle = hMist;
    c.fillRect(0, h * 0.22, w, h * 0.11);

    // Distant horizon treetops (very gentle slow far-shore drift when moving)
    const farShift = minimal ? 0 : mod(distance * 0.18, w / 12);
    for (let i = -1; i < 26; i++) {
      const x = ((i + 0.2) * w / 24) - farShift * 0.25;
      const y = h * (0.289 + 0.015 * Math.sin(i * 0.72 + 0.5));
      const radius = m * (0.015 + 0.008 * (1 + Math.sin(i * 4.8)) * 0.5);
      ellipse(c, x, y, radius * 1.55, radius, pal.ridgeNearBot);
    }

    // 4. Valley ground meadow
    const green = c.createLinearGradient(0, h * 0.28, 0, h);
    green.addColorStop(0, pal.groundTop);
    green.addColorStop(0.38, pal.groundMid);
    green.addColorStop(1, pal.groundBot);
    c.fillStyle = green;
    c.beginPath();
    c.moveTo(0, h * 0.257);
    c.bezierCurveTo(w * 0.19, h * 0.28, w * 0.26, h * 0.286, w * 0.49, h * 0.304);
    c.bezierCurveTo(w * 0.67, h * 0.296, w * 0.87, h * 0.265, w, h * 0.255);
    c.lineTo(w, h); c.lineTo(0, h); c.closePath();
    c.fill();

    // 5. Riacho distante que desce da cachoeira e, onde existe, o lago em perspectiva por cima dele
    c.save();
    const wGrad = c.createLinearGradient(w * 0.58, h * 0.27, w, h * 0.36);
    wGrad.addColorStop(0, pal.waterTop);
    wGrad.addColorStop(1, pal.waterBot);
    c.fillStyle = wGrad;
    c.beginPath();
    c.moveTo(w * .68, h * .273);
    c.bezierCurveTo(w * .66, h * .283, w * .80, h * .286, w * .75, h * .296);
    c.bezierCurveTo(w * .72, h * .304, w * .87, h * .302, w * 1.02, h * .330);
    c.lineTo(w * 1.02, h * .350);
    c.bezierCurveTo(w * .94, h * .322, w * .74, h * .318, w * .728, h * .303);
    c.bezierCurveTo(w * .716, h * .296, w * .755, h * .293, w * .735, h * .288);
    c.quadraticCurveTo(w * .64, h * .284, w * .68, h * .273);
    c.fill();
    c.restore();
    drawLake(c, w, h, distance, time, minimal, project, pal);

    // 6. Soft distant mist hovering over the lake in cool/frio stretches (strictly away from 3 lanes!)
    if (st.mistAmt > 0.04) {
      const drift = minimal ? 0 : Math.sin(time * 0.35) * w * 0.014;
      const rx = Math.max(m * 0.34, w * 0.24), ry = m * 0.10;
      c.save();
      c.translate(w * 0.84 + drift, h * 0.365);
      c.scale(rx, ry);
      const mist = c.createRadialGradient(0, 0, 0, 0, 0, 1);
      mist.addColorStop(0, 'rgba(235, 246, 245, ' + (st.mistAmt * 0.44).toFixed(3) + ')');
      mist.addColorStop(0.5, 'rgba(230, 243, 244, ' + (st.mistAmt * 0.22).toFixed(3) + ')');
      mist.addColorStop(1, 'rgba(226, 241, 243, 0)');
      c.fillStyle = mist;
      c.beginPath(); c.arc(0, 0, 1, 0, TAU); c.fill();
      c.restore();
    }

    // 7. 3-lane readable dirt trail (100% preserved geometry & high contrast day or night!)
    function ribbon(left, right, fill) {
      c.beginPath();
      const steps = 28;
      for (let i = 0; i <= steps; i++) {
        const pt = project(w, h, lerp(0, 1.34, i / steps), left);
        if (i === 0) c.moveTo(pt.x, pt.y); else c.lineTo(pt.x, pt.y);
      }
      for (let i = steps; i >= 0; i--) {
        const pt = project(w, h, lerp(0, 1.34, i / steps), right);
        c.lineTo(pt.x, pt.y);
      }
      c.closePath(); c.fillStyle = fill; c.fill();
    }
    ribbon(-1.68, 1.68, pal.bermOuter);
    ribbon(-1.62, 1.62, pal.bermMid);
    ribbon(-1.565, 1.565, pal.bermInner);
    const dirt = c.createLinearGradient(0, h * 0.30, 0, h);
    dirt.addColorStop(0, pal.dirtTop);
    dirt.addColorStop(0.32, pal.dirtMid);
    dirt.addColorStop(1, pal.dirtBot);
    ribbon(-1.51, 1.51, dirt);
    ribbon(-0.47, 0.47, pal.moonAlpha > 0.5 ? 'rgba(232, 242, 255, 0.12)' : 'rgba(255, 228, 174, 0.20)');
    const guideCol = pal.moonAlpha > 0.5 ? 'rgba(84, 96, 110, 0.30)' : 'rgba(154, 110, 78, 0.24)';
    for (const ln of [-0.5, 0.5]) ribbon(ln - 0.013, ln + 0.013, guideCol);

    return st;
  }

  // --- Gouache Roadside Landmark Painters (anchored strictly at (x, y) feet/root!) ---
  function drawShadow(c, x, y, rx, ry, stretch, side) {
    c.save();
    c.fillStyle = 'rgba(24, 58, 48, 0.20)';
    c.beginPath();
    c.ellipse(x + stretch * rx * 0.75, y, rx * (1 + stretch * 0.7), ry, 0, 0, TAU);
    c.fill();
    c.restore();
  }

  function drawFencePost(c, p, s, nextP) {
    // Draw rustic wooden rails connecting cleanly to next fence post in real perspective!
    if (nextP) {
      c.save();
      c.strokeStyle = '#70492e';
      c.lineCap = 'round';
      for (const hFrac of [0.38, 0.72]) {
        const y0 = p.y - 42 * s * hFrac;
        const y1 = nextP.y - 42 * nextP.scale * 0.92 * hFrac;
        c.lineWidth = Math.max(1.5, 5.5 * s);
        c.strokeStyle = '#5a3a25';
        c.beginPath(); c.moveTo(p.x, y0); c.lineTo(nextP.x, y1); c.stroke();
        c.lineWidth = Math.max(1.0, 3.6 * s);
        c.strokeStyle = '#b98656';
        c.beginPath(); c.moveTo(p.x, y0 - 0.5 * s); c.lineTo(nextP.x, y1 - 0.5 * nextP.scale); c.stroke();
      }
      c.restore();
    }
    c.save();
    c.translate(p.x, p.y);
    c.scale(s, s);
    if (stamp(c, 'mourao')) { c.restore(); return; }
    c.fillStyle = '#9e6b40'; c.strokeStyle = '#4e3322'; c.lineWidth = 2.4;
    c.beginPath(); c.roundRect(-6, -46, 12, 46, 3); c.fill(); c.stroke();
    c.fillStyle = '#c89563';
    c.fillRect(-4, -44, 4, 42);
    c.restore();
  }

  function drawYardGate(c, x, y, s, withRibbons, time, minimal) {
    c.save();
    c.translate(x, y);
    c.scale(s, s);
    if (!stamp(c, 'porteira')) {
      // Main rustic gate post + half-open wooden gate leaf swinging welcomingly outward!
      c.fillStyle = '#9e6b40'; c.strokeStyle = '#4e3322'; c.lineWidth = 2.6;
      c.beginPath(); c.roundRect(-9, -62, 16, 62, 4); c.fill(); c.stroke();
      c.fillStyle = '#cc9966'; c.beginPath(); c.roundRect(-12, -66, 22, 8, 3); c.fill(); c.stroke();
      c.fillStyle = '#b98452'; c.lineWidth = 2.2;
      for (const y0 of [-48, -22]) { c.beginPath(); c.roundRect(-56, y0, 46, 7, 2); c.fill(); c.stroke(); }
      for (const px of [-52, -40, -28]) { c.beginPath(); c.roundRect(px, -54, 7, 46, 2); c.fill(); c.stroke(); }
    }
    // Fitas de Carnaval balançando na porteira
    if (withRibbons) {
      ['#f26a6b', '#fbd55c', '#57c29f', '#66a8e8', '#d97cc4'].forEach((color, i) => {
        const rx = -52 + i * 10.5;
        const sway = minimal ? 2 : Math.sin(time * 2.6 + i * 0.9) * 5;
        c.lineCap = 'round';
        for (const [tone, width] of [['rgba(70, 38, 52, 0.55)', 5], [color, 3.4]]) {
          c.strokeStyle = tone; c.lineWidth = width;
          c.beginPath(); c.moveTo(rx, -49); c.quadraticCurveTo(rx - sway * 0.6, -30, rx + sway, -10); c.stroke();
        }
        ellipse(c, rx, -49, 3.4, 3, color);
      });
    }
    c.restore();
  }

  function drawReed(c, x, y, s, time, minimal, seed) {
    c.save();
    c.translate(x, y);
    c.scale(s, s);
    const sway = minimal ? 0 : Math.sin(time * 1.6 + seed) * 0.045;
    c.rotate(sway);
    if (stamp(c, 'taboa')) { c.restore(); return; }
    const blades = [[-14, -46, -24], [-6, -58, -10], [3, -62, 6], [12, -52, 20], [19, -40, 28]];
    for (let i = 0; i < blades.length; i++) {
      const [bx, by, tx] = blades[i];
      c.strokeStyle = i % 2 ? '#4d8f66' : '#3a7858';
      c.lineWidth = 3.4; c.lineCap = 'round';
      c.beginPath(); c.moveTo(bx * 0.3, 0); c.quadraticCurveTo(bx * 0.8, by * 0.5, tx, by); c.stroke();
    }
    // Cozy cattail (taboa) tops
    for (const [cx, cy] of [[-7, -50], [7, -55]]) {
      c.fillStyle = '#6e472d'; c.strokeStyle = '#3f281a'; c.lineWidth = 1.4;
      c.beginPath(); c.ellipse(cx, cy, 4.2, 11, cx < 0 ? -0.14 : 0.12, 0, TAU); c.fill(); c.stroke();
    }
    c.restore();
  }

  function drawCapybara(c, x, y, s, z, time, minimal, hop = 0) {
    // Brief gentle animal action: calmly lifts its head as Sereno approaches!
    const img = HAS_CAPYBARA_WEBP ? getImg('assets/cenario/capivara.webp') : null;
    const lookUp = minimal ? 0.25 : smoothstep(0.28, 0.62, z) * (1 - smoothstep(0.92, 1.15, z) * 0.4);
    c.save();
    c.translate(x, y - hop * 12 * s);
    c.scale(s, s);
    if (img) {
      // Gentle head-lift tilt on approved gouache capybara sprite (320x256, feet anchored at 0.955 -> y = 0!)
      const tilt = -lookUp * 0.085 + (minimal ? 0 : Math.sin(time * 2.2) * 0.014 * lookUp);
      c.rotate(tilt);
      c.drawImage(img, -48, -74, 96, 77);
    } else {
      // Adorable warm gouache Canvas fallback
      c.fillStyle = '#8b6344'; c.strokeStyle = '#473121'; c.lineWidth = 2.4;
      c.beginPath(); c.ellipse(4, -22, 32, 19, 0, 0, TAU); c.fill(); c.stroke();
      for (const lx of [-16, -2, 14, 26]) {
        c.fillStyle = '#735037'; c.beginPath(); c.roundRect(lx - 4, -14, 8, 14, 3); c.fill(); c.stroke();
      }
      c.save();
      c.translate(-20, -28 - lookUp * 6);
      c.rotate(-lookUp * 0.22);
      c.fillStyle = '#996f4d';
      c.beginPath(); c.roundRect(-22, -16, 30, 22, 9); c.fill(); c.stroke();
      ellipse(c, -2, -16, 4.5, 4.5, '#735037');
      ellipse(c, -9, -8, 2.2, 2.2, '#281d17');
      ellipse(c, -19, -4, 3.2, 2.2, '#3d2a20');
      c.restore();
    }
    c.restore();
  }

  // Bem-te-vi pousado num mourão: quando o jogador chega perto, vira para o lago, sobe e vai embora voando.
  // O voo depende só da profundidade, então congela na pausa e nunca salta de lugar.
  function drawLakeBird(c, w, h, item, z, time, minimal, project) {
    const img = HAS_BIRD_WEBP ? getImg('assets/cenario/passaro.webp') : null;
    const base = project(w, h, z, item.lane);
    const s = base.scale * item.scale;
    c.save();
    c.translate(base.x, base.y);
    c.scale(s, s);
    c.scale(0.86, 0.74);
    if (!stamp(c, 'mourao')) {
      c.fillStyle = '#9e6b40'; c.strokeStyle = '#4e3322'; c.lineWidth = 2.4;
      c.beginPath(); c.roundRect(-6, -46, 12, 46, 3); c.fill(); c.stroke();
    }
    c.restore();

    const flight = minimal ? 0 : smoothstep(0.50, 0.80, z);
    const gone = smoothstep(0.82, 1, flight);
    if (gone >= 1) return;
    const air = project(w, h, Math.max(0.04, z - flight * 0.44), item.lane + flight * 1.15);
    const size = air.scale * item.scale * (1 + 0.35 * flight);
    const flap = flight > 0.03 ? Math.sin(time * 15) : 0;
    const lift = 34 + flight * 74 + Math.sin(flight * Math.PI) * 22 + (minimal ? 0 : pokeHop(item.id, time) * 14);
    const turn = 1 - 2 * smoothstep(0.02, 0.12, flight); // o desenho olha para a esquerda; no voo olha para o lago
    c.save();
    c.globalAlpha *= 1 - gone;
    c.translate(air.x - 2 * size, air.y - lift * size);
    c.scale(size * turn, size * (1 + flap * 0.11));
    c.rotate((flight > 0.03 ? -0.16 : 0) + flap * 0.05);
    if (img) {
      c.drawImage(img, -27, -51, 54, 54);
    } else {
      c.fillStyle = '#f2c94c'; c.strokeStyle = '#4a3625'; c.lineWidth = 1.9;
      c.beginPath(); c.ellipse(0, -14, 14, 10, -0.15, 0, TAU); c.fill(); c.stroke();
      ellipse(c, -10, -23, 8, 7.5, '#59412e');
      poly(c, '#3d3028', [[-17, -23], [-24, -21], [-17, -19]]);
    }
    c.restore();
  }

  // Onde cada amigo usa o gorro de Natal e segura a sombrinha de frevo: [x, y, giro, tamanho]
  const WEARING = {
    gorro: { mascote: [4, -106, -0.1, 1.05], triceratopo: [29, -99, 0.1, 0.92], estegossauro: [52, -58, 0.14, 0.62], diplodoco: [54, -104, 0.1, 0.66] },
    sombrinha: { mascote: [38, -56, 0.52, 1], triceratopo: [-68, -30, -0.28, 0.95], estegossauro: [-66, -31, -0.28, 0.95], diplodoco: [-61, -75, -0.2, 0.9] }
  };

  // Dino amigo na beira da trilha: dá pulinhos quando o jogador chega e brinca se receber um toque.
  function drawFriend(c, x, y, s, item, z, time, minimal) {
    const dinos = HOST.SerenoDinos;
    if (!dinos || typeof dinos.drawPortrait !== 'function') return;
    const species = friendSpecies(item.meta.n);
    const t = minimal ? 0 : time;
    const awake = minimal ? 0 : smoothstep(0.26, 0.40, z);
    const beat = Math.abs(Math.sin(t * 4.4 + item.meta.n));
    const hop = beat * 11 * awake + pokeHop(item.id, t) * 20;
    const squash = (1 - beat) * awake * 0.045;
    c.save();
    c.translate(x, y - hop * s);
    // Os retratos olham para a direita; na margem direita o amigo se vira para a trilha
    c.scale((item.side > 0 ? -1 : 1) * s * (1 + squash), s * (1 - squash));
    dinos.drawPortrait(c, 0, 0, 1, species, t);
    const spot = item.meta.wears ? WEARING[item.meta.wears][species] : null;
    if (spot) {
      const breath = t ? Math.sin(t * 2.4) : 0;
      c.rotate(t ? Math.sin(t * 1.15) * 0.012 : 0);
      c.scale(1 - breath * 0.011, 1 + breath * 0.016);
      c.translate(spot[0], spot[1]);
      c.rotate(spot[2] + (item.meta.wears === 'sombrinha' && !minimal ? Math.sin(t * 4.4) * 0.14 : 0));
      c.scale(spot[3], spot[3]);
      stamp(c, item.meta.wears);
    }
    c.restore();
  }

  // Vitória-régia boiando no lago
  function drawLilyPad(c, x, y, s, time, minimal, flower) {
    c.save();
    c.translate(x, y + (minimal ? 0 : Math.sin(time * 0.9 + x * 0.02) * 1.2 * s));
    c.scale(s, s);
    ellipse(c, 0, 1.6, 29, 9.8, 'rgba(24, 74, 78, 0.28)');
    ellipse(c, 0, 0, 27, 9, '#2f6f57');
    ellipse(c, 0, -1.4, 25, 7.8, '#6fae78');
    ellipse(c, -5, -2.4, 15, 4.2, 'rgba(188, 222, 150, 0.45)');
    c.strokeStyle = 'rgba(38, 92, 72, 0.5)'; c.lineWidth = 0.9;
    for (let i = 0; i < 7; i++) {
      const a = i / 7 * TAU + 0.3;
      c.beginPath(); c.moveTo(0, -1.4); c.lineTo(Math.cos(a) * 22, -1.4 + Math.sin(a) * 6.6); c.stroke();
    }
    if (flower) {
      for (const [px, py, a] of [[-6, -7, -0.7], [6, -7, 0.7], [-3.4, -9.4, -0.3], [3.4, -9.4, 0.3], [0, -10, 0]]) {
        ellipse(c, px, py, 3.1, 6.4, '#b9587f', a);
        ellipse(c, px, py, 2.3, 5.5, '#ffc4d8', a);
      }
      ellipse(c, 0, -5.4, 2.6, 2, '#ffd764');
    }
    c.restore();
  }

  // Placa dos cem metros. Também vira figurinha no caderno, por isso fica separada da pista.
  function drawMilestone(c, meters) {
    if (!stamp(c, 'placa')) return false;
    const text = String(meters);
    c.save();
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.lineJoin = 'round';
    c.font = '900 ' + (text.length > 3 ? 27 : 32) + 'px ui-rounded, "Arial Rounded MT Bold", "Trebuchet MS", system-ui, sans-serif';
    c.lineWidth = 5;
    c.strokeStyle = 'rgba(255, 240, 206, 0.85)';
    c.strokeText(text, 0, -64.5, 66);
    c.fillStyle = '#4c3020';
    c.fillText(text, 0, -64.5, 66);
    c.restore();
    return true;
  }

  function drawPost(c, height) {
    c.save();
    c.scale(0.9, height / 48);
    if (!stamp(c, 'mourao')) { c.fillStyle = '#9e6b40'; c.fillRect(-6, -46, 12, 46); }
    c.restore();
  }

  function drawCritter(c, x, y, s, item, z, time, minimal) {
    const t = minimal ? 0 : time, seed = item.at * 0.7;
    const hop = minimal ? 0 : pokeHop(item.id, time);
    c.save();
    c.translate(x, y);
    c.scale(s, s);
    if (item.kind === 'jabuti') {
      if (item.side < 0) c.scale(-1, 1);
      c.translate(t ? Math.sin(t * 0.9) * 3 : 0, -hop * 9);
      c.rotate(t ? Math.sin(t * 3.4) * 0.028 : 0);
      stamp(c, 'jabuti');
    } else if (item.kind === 'tucano' || item.kind === 'corujinha') {
      drawPost(c, 40);
      if (item.side < 0) c.scale(-1, 1);
      const nod = t ? Math.pow(Math.max(0, Math.sin(t * 1.1 + seed)), 6) : 0;
      c.translate(item.kind === 'tucano' ? 2 : 0, -38 - hop * 15);
      c.rotate(item.kind === 'tucano' ? nod * 0.14 : Math.sin(t * 0.8) * 0.05 + nod * 0.12);
      stamp(c, item.kind);
    } else if (item.kind === 'patinhos') {
      // A mãe na frente e dois filhotes atrás, na mesma água
      for (const [key, dx, dy, size, phase] of [['patinho', 62, -13, 0.5, 2.2], ['patinho', 40, -6, 0.54, 1.1], ['pata', 0, 0, 1, 0]]) {
        const bob = t ? Math.sin(t * 2.1 + phase) * 1.6 : 0;
        c.save();
        c.translate(dx + (t ? Math.sin(t * 0.7 + phase) * 4 : 0), dy);
        c.globalAlpha *= 0.55;
        c.strokeStyle = '#eefbf4';
        c.lineWidth = 2;
        c.beginPath(); c.ellipse(2, 1, 28 * size, 5.5 * size, 0, 0.1, Math.PI - 0.1); c.stroke();
        c.globalAlpha /= 0.55;
        c.translate(0, bob - hop * (key === 'pata' ? 10 : 14));
        c.scale(size, size);
        c.rotate(t ? Math.sin(t * 2.1 + phase + 0.6) * 0.04 : 0);
        stamp(c, key);
        c.restore();
      }
    } else if (item.kind === 'sapinho') {
      drawLilyPad(c, 0, 0, 1.12, time, true, false);
      // Um pulinho quando o jogador chega perto
      const leap = minimal ? 0 : Math.sin(Math.PI * smoothstep(0.46, 0.60, z));
      const puff = t ? Math.sin(t * 5.2) * 0.022 : 0;
      c.translate(0, -3 - Math.max(leap * 20, hop * 18));
      c.scale(1 + puff, 1 - puff);
      stamp(c, 'sapinho');
    }
    c.restore();
  }

  // Capim e florzinhas dos dois lados. Ficam no chão, atrás de todo mundo, e nunca entram nas faixas.
  function drawTufts(c, w, h, distance, project, night) {
    const img = getImg(TUFTS.file);
    if (!img) return;
    const { w: cw, h: ch, foot, px, step, odds } = TUFTS;
    c.save();
    c.globalAlpha = 1 - 0.32 * night;
    for (let k = Math.floor((distance + 53) / step); k * step > Math.max(1, distance - 16); k--) {
      const at = k * step, z = depthAt(distance, at);
      for (const side of [-1, 1]) {
        const seed = k * 2 + (side > 0 ? 1 : 0), r = hash01(seed * 53 + 11);
        if (r < 0.22 || (side > 0 && lakeAmountAt(at) > 0.04) || familyNear(at, side, 2.6, 2.6)) continue;
        const p = project(w, h, z, side * (1.68 + hash01(seed * 29 + 3) * 2.1));
        const s = p.scale * (0.72 + 0.5 * hash01(seed * 17 + 7));
        if (p.x < -cw * s || p.x > w + cw * s) continue;
        const pick = hash01(seed * 83 + 29);
        const cell = odds.findIndex(limit => pick < limit);
        c.drawImage(img, cell * cw * px, 0, cw * px, ch * px, p.x - cw * s / 2, p.y - foot * s, cw * s, ch * s);
      }
    }
    c.restore();
  }

  function drawIpeTree(c, x, y, s, pink) {
    // Memorable Brazilian golden-flowering Ipê Amarelo ("Adiante aparece uma árvore diferente")
    c.save();
    c.translate(x, y);
    c.scale(s, s);
    if (stamp(c, pink ? 'ipeRosa' : 'ipeAmarelo')) {
      for (const [px, py, a] of [[-38, -1, 0.4], [-25, 3, -0.3], [-9, 4, 0.2], [17, 3, -0.4], [31, 0, 0.5], [44, 3, 0]]) {
        ellipse(c, px, py, 4, 1.9, pink ? '#f7b3cd' : '#fbd24f', a);
      }
      c.restore();
      return;
    }
    // Warm sculpted trunk & branches rooted firmly at (0, 0)
    c.fillStyle = '#785038'; c.strokeStyle = '#402a1d'; c.lineWidth = 2.8;
    c.beginPath();
    c.moveTo(-12, 0);
    c.quadraticCurveTo(-9, -42, -6, -74);
    c.lineTo(7, -74);
    c.quadraticCurveTo(10, -40, 14, 0);
    c.closePath();
    c.fill(); c.stroke();
    // Forking limbs
    c.strokeStyle = '#5a3a28'; c.lineWidth = 6; c.lineCap = 'round';
    c.beginPath(); c.moveTo(-2, -66); c.lineTo(-26, -98); c.moveTo(2, -68); c.lineTo(24, -96); c.stroke();
    // Lush golden-yellow gouache blossom clusters (soft olive outline + warm sunlit crown)
    const clusters = [
      [-32, -96, 32, 24, '#e5a928'],
      [30, -94, 30, 22, '#e2a326'],
      [0, -118, 42, 30, '#f3be34'],
      [-22, -110, 26, 20, '#f8d24c'],
      [20, -108, 25, 19, '#f5c73e'],
      [-4, -128, 28, 18, '#ffe374']
    ];
    for (const [cx, cy, rx, ry, col] of clusters) {
      c.fillStyle = col; c.strokeStyle = '#6e4e1c'; c.lineWidth = 2.2;
      c.beginPath(); c.ellipse(cx, cy, rx, ry, 0, 0, TAU); c.fill(); c.stroke();
    }
    // Scattered sunlit golden petals resting at the base
    for (const [px, py] of [[-24, -2], [-8, 1], [14, -1], [28, 2]]) {
      ellipse(c, px, py, 3.8, 1.8, '#f7d14d');
    }
    c.restore();
  }

  function drawSunflower(c, x, y, s, time, minimal) {
    c.save();
    c.translate(x, y);
    c.scale(s, s);
    if (!minimal) c.rotate(Math.sin(time * 1.4 + x * 0.05) * 0.03);
    if (stamp(c, 'girassol')) { c.restore(); return; }
    c.strokeStyle = '#488255'; c.lineWidth = 4.2; c.lineCap = 'round';
    c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(-3, -26, 2, -52); c.stroke();
    ellipse(c, -9, -22, 9, 4.5, '#6aaa64', -0.45);
    ellipse(c, 10, -30, 9, 4.5, '#6aaa64', 0.45);
    for (let i = 0; i < 10; i++) {
      c.save(); c.translate(2, -54); c.rotate((i * TAU) / 10);
      ellipse(c, 0, -11, 4.2, 7.2, '#f9cc48');
      c.restore();
    }
    ellipse(c, 2, -54, 7.5, 7.5, '#6b4228');
    ellipse(c, 0, -56, 3.2, 2.5, '#8c5a37');
    c.restore();
  }

  function drawShadeCritter(c, x, y, s, hop = 0) {
    // Cozy tiny bunny resting peacefully in the warm shade beside the trees!
    c.save();
    c.translate(x, y - hop * 16 * s);
    c.scale(s, s);
    if (stamp(c, 'coelhinho')) { c.restore(); return; }
    ellipse(c, 4, -10, 14, 10, '#dfd4c0');
    ellipse(c, -8, -17, 8, 7, '#e8dfd0');
    ellipse(c, -5, -27, 2.8, 7.5, '#dfd4c0', 0.25);
    ellipse(c, -10, -26, 2.6, 7.0, '#d2c5ae', -0.15);
    ellipse(c, -11, -18, 1.5, 1.5, '#3b2e26');
    ellipse(c, 18, -11, 4, 4, '#fffaf0');
    c.restore();
  }

  function drawPineTree(c, x, y, s) {
    // Crisp cool-climate pine/araucária-inspired gouache conifer!
    c.save();
    c.translate(x, y);
    c.scale(s, s);
    if (stamp(c, 'pinheiro')) { c.restore(); return; }
    c.fillStyle = '#75523b'; c.strokeStyle = '#3f2b1f'; c.lineWidth = 2.6;
    c.beginPath(); c.roundRect(-10, -48, 20, 48, 4); c.fill(); c.stroke();
    for (const [ty, w, col] of [[-40, 56, '#2f6c5c'], [-78, 46, '#3e806b'], [-114, 34, '#549a7d']]) {
      c.fillStyle = col; c.strokeStyle = '#214c42'; c.lineWidth = 2.6;
      c.beginPath();
      c.moveTo(0, ty - 52);
      c.quadraticCurveTo(w * 0.55, ty - 18, w, ty);
      c.quadraticCurveTo(0, ty + 12, -w, ty);
      c.quadraticCurveTo(-w * 0.55, ty - 18, 0, ty - 52);
      c.fill(); c.stroke();
    }
    c.restore();
  }

  function drawNatalStar(c, x, y, s, time, minimal) {
    c.save();
    c.translate(x, y);
    c.scale(s, s);
    if (stamp(c, 'arco')) { c.restore(); return; }
    // Wooden porch arch announcing the Christmas stretch
    c.fillStyle = '#8b5c3b'; c.strokeStyle = '#472f1f'; c.lineWidth = 2.6;
    c.beginPath(); c.roundRect(-42, -92, 10, 92, 3); c.fill(); c.stroke();
    c.beginPath(); c.roundRect(32, -92, 10, 92, 3); c.fill(); c.stroke();
    c.beginPath(); c.roundRect(-48, -98, 96, 11, 4); c.fill(); c.stroke();
    // Glowing warm golden star hanging in the center (steady warm glow!)
    const g = c.createRadialGradient(0, -68, 4, 0, -68, 34);
    g.addColorStop(0, 'rgba(255, 238, 154, 0.85)');
    g.addColorStop(1, 'rgba(255, 238, 154, 0)');
    c.fillStyle = g; c.beginPath(); c.arc(0, -68, 34, 0, TAU); c.fill();
    c.fillStyle = '#ffe57f'; c.strokeStyle = '#a87028'; c.lineWidth = 2.0;
    c.beginPath();
    for (let i = 0; i < 10; i++) {
      const r = i % 2 === 0 ? 17 : 7.5;
      const a = -Math.PI / 2 + (i * TAU) / 10;
      const px = Math.cos(a) * r, py = -68 + Math.sin(a) * r;
      if (i === 0) c.moveTo(px, py); else c.lineTo(px, py);
    }
    c.closePath(); c.fill(); c.stroke();
    c.restore();
  }

  function drawNatalGarland(c, x, y, s) {
    c.save();
    c.translate(x, y);
    c.scale(s, s);
    if (stamp(c, 'guirlanda')) { c.restore(); return; }
    // Fence posts + lush pine garland draped with red bow & warm steady fairy dots!
    c.fillStyle = '#92613b'; c.strokeStyle = '#4a3120'; c.lineWidth = 2.2;
    c.beginPath(); c.roundRect(-34, -46, 10, 46, 3); c.fill(); c.stroke();
    c.beginPath(); c.roundRect(24, -46, 10, 46, 3); c.fill(); c.stroke();
    c.strokeStyle = '#2d6e4e'; c.lineWidth = 10; c.lineCap = 'round';
    c.beginPath(); c.moveTo(-29, -38); c.quadraticCurveTo(0, -18, 29, -38); c.stroke();
    c.strokeStyle = '#479465'; c.lineWidth = 5;
    c.beginPath(); c.moveTo(-29, -39); c.quadraticCurveTo(0, -20, 29, -39); c.stroke();
    for (const [lx, ly] of [[-18, -32], [0, -27], [18, -32]]) {
      ellipse(c, lx, ly, 4.5, 4.5, 'rgba(255, 232, 146, 0.55)');
      ellipse(c, lx, ly, 2.2, 2.2, '#fff5b8');
    }
    // Red festive ribbon bow
    ellipse(c, -4, -39, 5, 3.2, '#d44c4c', -0.3);
    ellipse(c, 4, -39, 5, 3.2, '#d44c4c', 0.3);
    ellipse(c, 0, -39, 2.6, 2.6, '#f06e6e');
    c.restore();
  }

  function drawNatalHouse(c, x, y, s) {
    c.save();
    c.translate(x, y);
    c.scale(s, s);
    if (stamp(c, 'casinha')) { c.restore(); return; }
    // Cozy storybook cottage with steady warm lit windows & continuous warm eave lights!
    c.fillStyle = '#f3dfc0'; c.strokeStyle = '#5a4030'; c.lineWidth = 2.6;
    c.beginPath(); c.roundRect(-48, -68, 96, 68, 5); c.fill(); c.stroke();
    // Terracotta-red gable roof
    c.fillStyle = '#b95547'; c.strokeStyle = '#5c2c24'; c.lineWidth = 2.8;
    c.beginPath(); c.moveTo(-58, -66); c.lineTo(0, -112); c.lineTo(58, -66); c.closePath(); c.fill(); c.stroke();
    // Cozy glowing windows & wooden door
    c.fillStyle = '#8b593a'; c.beginPath(); c.roundRect(-10, -36, 20, 36, 4); c.fill(); c.stroke();
    for (const wx of [-32, 22]) {
      const wg = c.createRadialGradient(wx + 6, -42, 2, wx + 6, -42, 20);
      wg.addColorStop(0, 'rgba(255, 232, 140, 0.65)'); wg.addColorStop(1, 'rgba(255, 232, 140, 0)');
      c.fillStyle = wg; c.beginPath(); c.arc(wx + 6, -42, 20, 0, TAU); c.fill();
      c.fillStyle = '#ffe794'; c.strokeStyle = '#6d4c34'; c.lineWidth = 2;
      c.beginPath(); c.roundRect(wx, -52, 14, 18, 3); c.fill(); c.stroke();
    }
    // Steady warm golden fairy lights along eaves (zero flashing!)
    for (let i = -48; i <= 48; i += 12) {
      ellipse(c, i, -64, 5, 5, 'rgba(255, 234, 146, 0.50)');
      ellipse(c, i, -64, 2.3, 2.3, '#fff6c2');
    }
    c.restore();
  }

  function drawCarnavalBanner(c, x, y, s, time, minimal) {
    c.save();
    c.translate(x, y);
    c.scale(s, s);
    const wave = minimal ? 0 : Math.sin(time * 2.8) * 3.5;
    c.save();
    c.transform(1, 0, wave * -0.006, 1, 0, 0);
    const painted = stamp(c, 'estandarte');
    c.restore();
    if (painted) { c.restore(); return; }
    c.fillStyle = '#9a6842'; c.strokeStyle = '#4c3221'; c.lineWidth = 2.4;
    c.fillRect(-3.5, -104, 7, 104); c.strokeRect(-3.5, -104, 7, 104);
    // Colorful bloquinho estandarte (banner)
    c.fillStyle = '#ee6870'; c.strokeStyle = '#6b2a34'; c.lineWidth = 2.2;
    c.beginPath();
    c.moveTo(-24, -98); c.lineTo(24, -98);
    c.lineTo(24 + wave * 0.5, -52); c.lineTo(wave, -38); c.lineTo(-24 + wave * 0.5, -52);
    c.closePath(); c.fill(); c.stroke();
    // Sun & festive stripes inside banner
    ellipse(c, wave * 0.3, -76, 11, 11, '#fde068');
    c.fillStyle = '#4eb89a'; c.fillRect(-20 + wave * 0.3, -60, 40, 6);
    c.restore();
  }

  function drawCarnavalPlaza(c, x, y, s, time, minimal) {
    c.save();
    c.translate(x, y);
    c.scale(s, s);
    // Warm sunlit sidewalk terrace (o dino com a sombrinha de frevo dança por cima)
    ellipse(c, 0, 1, 66, 14, '#b99a72');
    ellipse(c, 0, -0.6, 64, 13, '#e6d3ae');
    // Colorful confetti concentrated STRICTLY inside the roadside plaza (frozen in minimal!)
    const confCols = ['#f46b6b', '#fce166', '#5ac49e', '#65a8ec', '#e382c8'];
    for (let i = 0; i < 20; i++) {
      const cx = (hash01(i * 19 + 5) - 0.5) * 118;
      const baseY = -22 - hash01(i * 37 + 9) * 104;
      const cy = minimal ? baseY : (baseY + ((time * 18 + i * 9) % 44) - 22);
      ellipse(c, cx, cy, 2.8, 1.8, confCols[i % confCols.length], i * 0.7);
    }
    c.restore();
  }

  function drawRoadsideProps(c, w, h, distance, time, art, minimal, project, state, opts) {
    const st = state || getState(distance);
    const props = getVisibleProps(distance, opts);
    const stretch = st.shadowStretch;
    drawTufts(c, w, h, distance, project, st.nightMix);

    for (const item of props) {
      const z = depthAt(distance, item.at);
      if (z < 0.04 || z > 1.38) continue;
      const p = project(w, h, z, item.lane);
      const s = p.scale * item.scale;
      if (s <= 0.01) continue;

      // Grounded contact shadow moving in exact lockstep with trunk/base/feet!
      const shW = (item.kind === 'natalHouse' ? 58 : item.kind === 'natalStar' ? 48
                 : item.kind === 'friend' ? 42
                 : item.kind === 'tree' || item.kind === 'ipeTree' || item.kind === 'pineTree' ? 36
                 : item.kind === 'bush' || item.kind === 'capivara' ? 28
                 : item.kind === 'jabuti' || item.kind === 'milestone' ? 34
                 : item.kind === 'fencePost' || item.kind === 'tucano' || item.kind === 'corujinha' ? 10 : 20) * s;
      if (!['vitoria', 'carnavalPlaza', 'patinhos', 'sapinho'].includes(item.kind)) {
        drawShadow(c, p.x, p.y, shW, Math.max(2, shW * 0.18), stretch, item.side);
      }

      // Draw each landmark kind
      if (item.kind === 'fencePost') {
        let nextP = null;
        if (item.meta?.hasRail) {
          const nz = depthAt(distance, item.meta.nextAt);
          if (nz >= 0.02) nextP = project(w, h, nz, item.lane);
        }
        drawFencePost(c, p, s, nextP);
      } else if (item.kind === 'yardGate') {
        drawYardGate(c, p.x, p.y, s, false, time, minimal);
      } else if (item.kind === 'carnavalGate') {
        drawYardGate(c, p.x, p.y, s, true, time, minimal);
      } else if (item.kind === 'reed') {
        drawReed(c, p.x, p.y, s, time, minimal, item.meta?.swaySeed || 0);
      } else if (item.kind === 'capivara') {
        drawCapybara(c, p.x, p.y, s, z, time, minimal, minimal ? 0 : pokeHop(item.id, time));
      } else if (item.kind === 'passaro') {
        drawLakeBird(c, w, h, item, z, time, minimal, project);
      } else if (item.kind === 'friend') {
        drawFriend(c, p.x, p.y, s, item, z, time, minimal);
      } else if (item.kind === 'milestone') {
        c.save(); c.translate(p.x, p.y); c.scale(s, s); drawMilestone(c, item.meta.meters); c.restore();
      } else if (CRITTER_KINDS.has(item.kind)) {
        drawCritter(c, p.x, p.y, s, item, z, time, minimal);
      } else if (item.kind === 'vitoria') {
        drawLilyPad(c, p.x, p.y, s, time, minimal, item.meta?.flower);
      } else if (item.kind === 'ipeTree') {
        drawIpeTree(c, p.x, p.y, s, item.meta?.rosa);
      } else if (item.kind === 'sunflower') {
        drawSunflower(c, p.x, p.y, s, time, minimal);
      } else if (item.kind === 'shadeCritter') {
        drawShadeCritter(c, p.x, p.y, s, minimal ? 0 : pokeHop(item.id, time));
      } else if (item.kind === 'pineTree') {
        drawPineTree(c, p.x, p.y, s);
      } else if (item.kind === 'natalStar') {
        drawNatalStar(c, p.x, p.y, s, time, minimal);
      } else if (item.kind === 'natalGarland') {
        drawNatalGarland(c, p.x, p.y, s);
      } else if (item.kind === 'natalHouse') {
        drawNatalHouse(c, p.x, p.y, s);
      } else if (item.kind === 'carnavalBanner') {
        drawCarnavalBanner(c, p.x, p.y, s, time, minimal);
      } else if (item.kind === 'carnavalPlaza') {
        drawCarnavalPlaza(c, p.x, p.y, s, time, minimal);
      } else {
        // Gouache botanical sprites via window.SerenoCatsProps (tree, palm, bush, fern, flower)
        if (HOST.SerenoCatsProps && typeof HOST.SerenoCatsProps.drawProp === 'function') {
          const ok = HOST.SerenoCatsProps.drawProp(c, p.x, p.y, s, item.kind, 0);
          if (ok !== false) continue;
        }
        if (art && typeof art.prop === 'function') {
          art.prop(c, p.x, p.y, s, (item.kind === 'tree' || item.kind === 'bush') ? 'fern' : item.kind, 0);
        }
      }
    }

    // Gentle night fireflies along outer meadow grass (NEVER over the 3 lanes; 0 in minimal mode!)
    if (!minimal && st.palette.fireflyAlpha > 0.08) {
      c.save();
      for (let i = 0; i < 8; i++) {
        const side = i % 2 === 0 ? -1 : 1;
        const fz = 0.30 + (i / 8) * 0.65;
        const fp = project(w, h, fz, side * (2.05 + (i % 3) * 0.35));
        const fx = fp.x + Math.sin(time * (0.9 + i * 0.12) + i * 2.1) * 14 * fp.scale;
        const fy = fp.y - 26 * fp.scale + Math.cos(time * (0.75 + i * 0.1) + i) * 9 * fp.scale;
        const pulse = 0.35 + 0.65 * Math.pow(0.5 + 0.5 * Math.sin(time * 2.1 + i * 1.7), 2);
        c.globalAlpha = st.palette.fireflyAlpha * pulse * 0.88;
        const r = Math.max(2, 3.6 * fp.scale);
        ellipse(c, fx, fy, r * 2.6, r * 2.6, 'rgba(255, 244, 152, 0.36)');
        ellipse(c, fx, fy, r, r, '#fff9c4');
      }
      c.restore();
    }
  }

  // Bicho ou dino amigo debaixo do dedo (x, y na tela), com folga de tamanho para mãos pequenas
  function tapAt(x, y, w, h, distance, project) {
    let found = null;
    for (const item of getVisibleProps(distance)) {
      const tap = item.meta && item.meta.tap;
      const z = depthAt(distance, item.at);
      if (!tap || z < 0.2 || z > 1.25) continue;
      if (item.kind === 'passaro' && z > 0.62 && !runtimeInfo.minimal) continue; // já saiu voando
      const p = project(w, h, z, item.lane), s = p.scale * item.scale;
      const rx = Math.max(34, tap[0] * s), ry = Math.max(38, tap[1] * s * 0.62);
      const dx = (x - p.x) / rx, dy = (y - (p.y - tap[1] * s * 0.5)) / ry;
      if (dx * dx + dy * dy <= 1) found = { id: item.id, kind: item.kind, at: item.at, lane: item.lane, height: tap[1] * item.scale };
    }
    return found;
  }

  // Figurinha de cada bicho que já chegou perto o bastante para ser visto
  const STICKERS = { capivara: 'capivara', passaro: 'bem-te-vi', shadeCritter: 'coelhinho', jabuti: 'jabuti', tucano: 'tucano', corujinha: 'corujinha', patinhos: 'patinhos', sapinho: 'sapinho' };
  function seenAt(distance) {
    const seen = [];
    for (const item of getVisibleProps(distance)) {
      const z = depthAt(distance, item.at);
      if (STICKERS[item.kind] && z > 0.6 && z < 1.05) seen.push(STICKERS[item.kind]);
    }
    return seen;
  }

  function poke(id, time) {
    pokes.set(id, Number(time) || 0);
  }

  function preload() {
    if (!HOST.SerenoAssets || typeof HOST.SerenoAssets.preload !== 'function') {
      return Promise.resolve([]);
    }
    return HOST.SerenoAssets.preload(EXTRA_ASSETS);
  }

  // Trigger non-blocking preload when loaded in browser
  if (HOST && HOST.SerenoAssets) preload();

  const api = {
    HORIZON_SPAN,
    PLACE_CYCLE,
    TIME_CYCLE,
    CLIMATE_CYCLE,
    FEST_CYCLE,
    THEMES: VALID_THEMES.slice(),
    ASSETS: EXTRA_ASSETS.slice(),
    ENC_FIRST,
    ENC_STEP,
    depthAt,
    getState,
    lakeAmountAt,
    shoreLaneAt,
    gapMoment,
    friendSpecies,
    setHero,
    tapAt,
    poke,
    seenAt,
    stickerOf: kind => STICKERS[kind] || null,
    drawMilestone,
    getVisibleProps,
    jumpTo,
    clearTheme,
    getActiveTheme: () => themeOverride,
    setEncounterMeters,
    reset,
    update,
    drawBackdrop,
    drawRoadsideProps,
    preload
  };

  if (typeof window !== 'undefined') {
    window.SerenoWorld = api;
  }
  if (typeof globalThis !== 'undefined') {
    globalThis.SerenoWorld = api;
  }
})();
