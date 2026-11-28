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

  const EXTRA_ASSETS = [
    'assets/cenario/palmeira.webp',
    'assets/cenario/arvore-copa.webp',
    'assets/cenario/samambaia.webp',
    'assets/cenario/arbusto-flor.webp',
    'assets/cenario/flor.webp',
    ...(HAS_CAPYBARA_WEBP ? ['assets/cenario/capivara.webp'] : []),
    ...(HAS_BIRD_WEBP ? ['assets/cenario/passaro.webp'] : [])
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
  let runtimeInfo = { distance: 0, minimal: false, paused: false, hasEncounter: false, activeEncounterZ: 0 };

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
    runtimeInfo = { distance: 0, minimal: false, paused: false, hasEncounter: false, activeEncounterZ: 0 };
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
      activeEncounterZ: Number(info && info.activeEncounterZ) || 0
    };
    return runtimeInfo;
  }

  function setEncounterMeters(list) {
    if (!Array.isArray(list)) { encounterMeters = []; return; }
    encounterMeters = list.filter(x => x && typeof x.at === 'number');
  }

  function depthAt(distance, at) {
    return 1 + (distance - at) / HORIZON_SPAN;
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
    const lakeAmt = ov === 'lago' ? 1
      : ov === 'frio' ? Math.max(0.85, lagoW)
      : ov === 'quintal' ? 0
      : clamp(bandWeight(dist, PLACE_CYCLE, 134, 228, 22), 0, 1);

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
  function adjustLaneForEncounter(at, side, baseLane, isTall) {
    if (!isTall || !encounterMeters.length) return baseLane;
    for (const enc of encounterMeters) {
      if (enc.side === side && Math.abs(enc.at - at) < 9) {
        return side * Math.max(Math.abs(baseLane), 3.05);
      }
    }
    return baseLane;
  }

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
      const tall = kind === 'tree' || kind === 'palm' || kind === 'pineTree' || kind === 'natalHouse' || kind === 'carnavalBanner';
      const finalLane = adjustLaneForEncounter(at, side, lane, tall);
      list.push({ id, at, side, lane: finalLane, kind, scale, meta: meta || null });
    }

    // Generate deterministic slots every 7 meters along the road
    const STEP = 7;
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
        const isGateSpot = (inLap >= 17 && inLap <= 23) || (themeOverride === 'quintal' && slot === 3);
        if (isGateSpot) {
          // Open rustic wooden yard gate on left margin (lane ±1.94 so Mamãe stands cleanly in front of the fence!)
          pushProp('gate-' + slot, atPost, -1, -1.94, 'yardGate', 0.96, { open: true });
          pushProp('fpost-r-' + slot, atPost, 1, 1.94, 'fencePost', 0.92, { hasRail: true, nextAt: atPost + STEP });
          pushProp('bush-r-' + slot, atPost + 2.5, 1, 2.46, 'bush', 0.78);
        } else if (inLap <= 50 || themeOverride === 'quintal') {
          const isLastPost = inLap >= 43 && inLap <= 50 && themeOverride !== 'quintal';
          pushProp('fpost-l-' + slot, atPost, -1, -1.94, 'fencePost', 0.92, { hasRail: !isLastPost, nextAt: atPost + STEP });
          pushProp('fpost-r-' + slot, atPost, 1, 1.94, 'fencePost', 0.92, { hasRail: !isLastPost, nextAt: atPost + STEP });
          // Cozy backyard trees & flowers behind the wooden fence
          if (slot % 2 === 0) {
            pushProp('ytree-l-' + slot, atPost + 1.5, -1, -(2.52 + rA * 0.5), rB > 0.4 ? 'tree' : 'palm', 0.88 + rA * 0.16);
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
        // Right side: shimmering water edge lined with reeds & occasional lakeside flower/bush
        pushProp('reed-r-' + slot, baseAt + rA * 2.4, 1, 1.74 + rB * 0.22, 'reed', 0.78 + rC * 0.28, { swaySeed: slot });
        if (slot % 3 === 0) {
          pushProp('reed2-r-' + slot, baseAt + 3.2, 1, 1.88 + rA * 0.25, 'reed', 0.66 + rB * 0.22, { swaySeed: slot + 9 });
        }
        // Left side: asymmetric open/shaded riverside canopy (trees, palms, ferns)
        const leftOpen = Math.sin(slot * 0.55 + lap * 1.7) > 0.35;
        if (!leftOpen) {
          const leftKind = st.coolMix > 0.5 ? 'pineTree' : (rA > 0.42 ? 'palm' : 'tree');
          pushProp('ltree-l-' + slot, baseAt + rB * 2.5, -1, -(2.32 + rC * 0.65), leftKind, 0.86 + rA * 0.22);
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
          pushProp('ipe-landmark-' + slot, baseAt + 1.2, -1, -2.28, 'ipeTree', 1.05);
        } else if (denseLeft) {
          const kindL = st.coolMix > 0.5 ? 'pineTree' : (rA > 0.46 ? 'tree' : 'palm');
          pushProp('ftree-l-' + slot, baseAt + rB * 2.5, -1, -(2.32 + rC * 0.75), kindL, 0.84 + rA * 0.26);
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
            const kindR = st.coolMix > 0.5 ? 'pineTree' : (rB > 0.46 ? 'palm' : 'tree');
            pushProp('ftree-r-' + slot, baseAt + rC * 2.6, 1, 2.34 + rA * 0.75, kindR, 0.84 + rB * 0.26);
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
          pushProp('sunflw-' + slot, baseAt + 1.4, sSide, sSide * 1.92, 'sunflower', 0.84 + rA * 0.16);
        }
        if (slot % 6 === 1) {
          pushProp('critter-' + slot, baseAt + 4.2, -1, -2.18, 'shadeCritter', 0.78);
        }
      }

      // === 5. NATAL DECORATIONS (Star on porch -> garland fences -> warm house lights!) ===
      if (st.natalMix >= 0.5) {
        const nPhase = themeOverride === 'natal' ? mod(baseAt, 84) : mod(baseAt - 330, 105);
        if (nPhase >= 7 && nPhase < 15) {
          // 1) Porch star announces the Christmas stretch!
          pushProp('natal-star-' + slot, baseAt + 1, -1, -2.05, 'natalStar', 0.98);
        } else if (nPhase >= 21 && nPhase < 56) {
          // 2) Pine garlands with red bows along the fences!
          const gSide = slot % 2 === 0 ? -1 : 1;
          pushProp('natal-garland-' + slot, baseAt, gSide, gSide * 1.82, 'natalGarland', 0.94);
        } else if (nPhase >= 56 && nPhase < 70) {
          // 3) Cozy house with warm steady fairy lights!
          pushProp('natal-house-' + slot, baseAt + 1, -1, -2.42, 'natalHouse', 1.04);
        }
      }

      // === 6. CARNAVAL DECORATIONS (Ribbons on gate -> bloquinho banners -> dancer & plaza confetti!) ===
      if (st.carnavalMix >= 0.5) {
        const cPhase = themeOverride === 'carnaval' ? mod(baseAt, 84) : mod(baseAt - 495, 105);
        if (cPhase >= 7 && cPhase < 15) {
          // 1) Colorful fluttering ribbons on the garden gate!
          pushProp('carn-gate-' + slot, baseAt + 1, -1, -1.86, 'carnavalGate', 0.98);
        } else if (cPhase >= 21 && cPhase < 49) {
          // 2) Bloquinho banners & streamers along the square!
          const bSide = slot % 2 === 0 ? 1 : -1;
          pushProp('carn-banner-' + slot, baseAt, bSide, bSide * 2.02, 'carnavalBanner', 0.96);
        } else if (cPhase >= 49 && cPhase < 64) {
          // 3) Sidewalk dancer & plaza-concentrated confetti!
          pushProp('carn-plaza-' + slot, baseAt + 1, -1, -2.18, 'carnavalPlaza', 1.02);
        }
      }
    }

    // === 7. BRIEF ANIMAL MOMENTS AT THE LAKE (placed strictly in quiet intervals between 38+44k family encounters!) ===
    // Encounters occur at 38, 82, 126, 170, 214, 258...
    // Capivara at lap*240 + 150 (24m after 126, 20m before 170!) and Pássaro at lap*240 + 192 (22m after 170, 22m before 214!)
    const lapMin = Math.max(0, Math.floor((minAt - 20) / PLACE_CYCLE));
    const lapMax = Math.floor((maxAt + 20) / PLACE_CYCLE);
    for (let lap = lapMin; lap <= lapMax; lap++) {
      const capAt = themeOverride === 'lago' && lap === 0 ? 24 : (lap * PLACE_CYCLE + 150);
      const birdAt = themeOverride === 'lago' && lap === 0 ? 58 : (lap * PLACE_CYCLE + 192);
      pushProp('capivara-' + lap, capAt, 1, 2.06, 'capivara', 0.98, { kind: 'capivara' });
      pushProp('passaro-' + lap, birdAt, 1, 2.12, 'passaro', 0.94, { kind: 'passaro' });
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
    if (pal.moonAlpha > 0.05) {
      const mx = w * 0.26, my = h * 0.135, mr = m * 0.048;
      c.save();
      c.globalAlpha = pal.moonAlpha;
      const mg = c.createRadialGradient(mx, my, mr * 0.5, mx, my, mr * 3.2);
      mg.addColorStop(0, 'rgba(232, 244, 255, 0.42)');
      mg.addColorStop(1, 'rgba(232, 244, 255, 0)');
      c.fillStyle = mg;
      c.beginPath(); c.arc(mx, my, mr * 3.2, 0, TAU); c.fill();
      // Soft crescent moon drawn cleanly via arc
      c.fillStyle = '#fff8dc';
      c.beginPath(); c.arc(mx, my, mr, 0, TAU); c.fill();
      c.fillStyle = pal.skyTop;
      c.beginPath(); c.arc(mx + mr * 0.42, my - mr * 0.16, mr * 0.84, 0, TAU); c.fill();
      c.restore();
    }

    // Calm sky clouds
    drawCloud(c, w * 0.20, h * 0.120, m * 0.28, pal);
    drawCloud(c, w * 0.52, h * 0.072, m * 0.14, pal);
    drawCloud(c, w * 0.86, h * 0.108, m * 0.22, pal);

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

    // 5. Shimmering lake water expanding naturally along the right bank as lakeAmt rises (0 -> 1)!
    //    Always shows the gentle distant valley stream; expands smoothly into the full Beira do Lago!
    const lake = st.lakeAmt;
    c.save();
    const wGrad = c.createLinearGradient(w * 0.58, h * 0.29, w, h * 0.88);
    wGrad.addColorStop(0, pal.waterTop);
    wGrad.addColorStop(1, pal.waterBot);
    c.fillStyle = wGrad;
    if (lake > 0.04) {
      // Full lakeside water opening smoothly along right margin (lane ~ 1.72..5.0)
      c.globalAlpha = clamp(lake * 1.15, 0, 1);
      c.beginPath();
      const topY = h * lerp(0.34, 0.302, lake);
      const nearY = h * lerp(0.44, 1.02, lake);
      c.moveTo(w * 1.02, topY);
      const steps = 16;
      for (let i = 0; i <= steps; i++) {
        const z = lerp(0.06, lerp(0.45, 1.32, lake), i / steps);
        const p = project(w, h, z, lerp(2.65, 1.66, lake));
        c.lineTo(p.x, p.y);
      }
      c.lineTo(w * 1.02, nearY);
      c.closePath();
      c.fill();

      // Gentle water shimmer lines (frozen when minimal === true)
      c.strokeStyle = pal.waterHi;
      c.lineCap = 'round';
      const rippleShift = minimal ? 0 : Math.sin(time * 1.1) * 4;
      for (let i = 0; i < 12; i++) {
        const rz = 0.16 + (i / 12) * 0.92 * lake;
        const rp = project(w, h, rz, 2.25 + (i % 3) * 0.55);
        if (rp.x > w + 30) continue;
        c.globalAlpha = lake * (0.28 + 0.16 * (i % 2));
        c.lineWidth = Math.max(1.2, 2.2 * rp.scale);
        const rw = (16 + (i % 4) * 9) * rp.scale;
        c.beginPath();
        c.moveTo(rp.x - rw * 0.5 + rippleShift * (i % 2 ? 1 : -0.7), rp.y);
        c.lineTo(rp.x + rw * 0.5 + rippleShift * (i % 2 ? 1 : -0.7), rp.y);
        c.stroke();
      }
    } else {
      // Gentle distant valley stream feeding down from the waterfall
      c.beginPath();
      c.moveTo(w * .68, h * .273);
      c.bezierCurveTo(w * .66, h * .283, w * .80, h * .286, w * .75, h * .296);
      c.bezierCurveTo(w * .72, h * .304, w * .87, h * .302, w * 1.02, h * .330);
      c.lineTo(w * 1.02, h * .350);
      c.bezierCurveTo(w * .94, h * .322, w * .74, h * .318, w * .728, h * .303);
      c.bezierCurveTo(w * .716, h * .296, w * .755, h * .293, w * .735, h * .288);
      c.quadraticCurveTo(w * .64, h * .284, w * .68, h * .273);
      c.fill();
    }
    c.restore();

    // 6. Soft distant mist hovering over the lake in cool/frio stretches (strictly away from 3 lanes!)
    if (st.mistAmt > 0.04) {
      c.save();
      const drift = minimal ? 0 : Math.sin(time * 0.35) * w * 0.014;
      const mx = w * 0.84 + drift, my = h * 0.38;
      const mg = c.createRadialGradient(mx, my, m * 0.02, mx, my, m * 0.28);
      mg.addColorStop(0, 'rgba(235, 246, 245, ' + (st.mistAmt * 0.42).toFixed(3) + ')');
      mg.addColorStop(0.6, 'rgba(224, 240, 242, ' + (st.mistAmt * 0.18).toFixed(3) + ')');
      mg.addColorStop(1, 'rgba(224, 240, 242, 0)');
      c.fillStyle = mg;
      c.beginPath(); c.ellipse(mx, my, m * 0.30, m * 0.11, 0, 0, TAU); c.fill();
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
    // Main rustic gate post + half-open wooden gate leaf swinging welcomingly outward!
    c.fillStyle = '#9e6b40'; c.strokeStyle = '#4e3322'; c.lineWidth = 2.6;
    c.beginPath(); c.roundRect(-9, -62, 16, 62, 4); c.fill(); c.stroke();
    c.fillStyle = '#cc9966'; c.beginPath(); c.roundRect(-12, -66, 22, 8, 3); c.fill(); c.stroke();
    // Open slatted wooden gate leaf angled left
    c.save();
    c.translate(-8, -4);
    c.fillStyle = '#b98452'; c.strokeStyle = '#4e3322'; c.lineWidth = 2.2;
    c.beginPath(); c.roundRect(-48, -44, 46, 7, 2); c.fill(); c.stroke();
    c.beginPath(); c.roundRect(-48, -18, 46, 7, 2); c.fill(); c.stroke();
    for (const px of [-44, -32, -20]) {
      c.beginPath(); c.roundRect(px, -50, 7, 46, 2); c.fill(); c.stroke();
    }
    // Optional Carnaval ribbons fluttering gently on the gate!
    if (withRibbons) {
      const cols = ['#f26a6b', '#fbd55c', '#57c29f', '#66a8e8', '#d97cc4'];
      for (let i = 0; i < 5; i++) {
        const rx = -46 + i * 11;
        const sway = minimal ? 0 : Math.sin(time * 3.1 + i * 0.9) * 5;
        c.strokeStyle = cols[i]; c.lineWidth = 3.2; c.lineCap = 'round';
        c.beginPath(); c.moveTo(rx, -46); c.quadraticCurveTo(rx + sway * 0.5, -24, rx + sway, -4); c.stroke();
      }
    }
    c.restore();
    c.restore();
  }

  function drawReed(c, x, y, s, time, minimal, seed) {
    c.save();
    c.translate(x, y);
    c.scale(s, s);
    const sway = minimal ? 0 : Math.sin(time * 1.6 + seed) * 0.045;
    c.rotate(sway);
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

  function drawCapybara(c, x, y, s, z, time, minimal) {
    // Brief gentle animal action: calmly lifts its head as Sereno approaches!
    const img = HAS_CAPYBARA_WEBP ? getImg('assets/cenario/capivara.webp') : null;
    const quiet = !(runtimeInfo.hasEncounter && runtimeInfo.activeEncounterZ > 0.35 && runtimeInfo.activeEncounterZ < 1.12);
    const lookUp = minimal ? 0.25 : (quiet ? smoothstep(0.28, 0.62, z) * (1 - smoothstep(0.92, 1.15, z) * 0.4) : 0.15);
    c.save();
    c.translate(x, y);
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

  function drawLakeBird(c, x, y, s, z, time, minimal) {
    // Brief graceful story: perched on a lakeside branch -> lifts off in soft arc -> lands near water!
    const img = HAS_BIRD_WEBP ? getImg('assets/cenario/passaro.webp') : null;
    const quiet = !(runtimeInfo.hasEncounter && runtimeInfo.activeEncounterZ > 0.35 && runtimeInfo.activeEncounterZ < 1.12);
    const flight = (minimal || !quiet) ? 0 : smoothstep(0.32, 0.74, z);
    const arcY = Math.sin(flight * Math.PI) * 38;
    const shiftX = flight * 26;
    const flap = (!minimal && flight > 0.05 && flight < 0.95) ? Math.sin(time * 16) * 0.22 : 0;

    c.save();
    c.translate(x, y);
    c.scale(s, s);
    // Rustic lakeside perch branch rooted at (0, 0)
    c.strokeStyle = '#6c4930'; c.lineWidth = 4.5; c.lineCap = 'round';
    c.beginPath(); c.moveTo(-18, 0); c.quadraticCurveTo(-14, -22, -2, -32); c.lineTo(14, -36); c.stroke();

    // Bird traveling cleanly from branch (-2, -34) to water's edge (+24, -4)
    const bx = -2 + shiftX;
    const by = lerp(-34, -4, flight) - arcY;
    c.save();
    c.translate(bx, by);
    c.rotate(flap * 0.35 + (flight > 0.05 && flight < 0.95 ? -0.14 : 0));
    if (img) {
      // 256x256 square sprite with feet anchored at 0.94 -> 54 * 0.94 = 50.8
      c.drawImage(img, -27, -51, 54, 54);
    } else {
      // Cheerful warm gouache bem-te-vi fallback
      c.fillStyle = '#f2c94c'; c.strokeStyle = '#4a3625'; c.lineWidth = 1.9;
      c.beginPath(); c.ellipse(0, -14, 14, 10, -0.15, 0, TAU); c.fill(); c.stroke();
      c.fillStyle = '#6e523a';
      c.beginPath(); c.ellipse(2, -17, 13, 6.5, -0.22 + flap, 0, TAU); c.fill(); c.stroke();
      ellipse(c, -10, -23, 8, 7.5, '#59412e');
      c.fillStyle = '#fff9e6'; c.fillRect(-17, -25, 13, 3);
      ellipse(c, -13, -24, 1.7, 1.7, '#1f1916');
      poly(c, '#3d3028', [[-17, -23], [-24, -21], [-17, -19]]);
    }
    c.restore();
    c.restore();
  }

  function drawIpeTree(c, x, y, s) {
    // Memorable Brazilian golden-flowering Ipê Amarelo ("Adiante aparece uma árvore diferente")
    c.save();
    c.translate(x, y);
    c.scale(s, s);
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

  function drawShadeCritter(c, x, y, s) {
    // Cozy tiny bunny resting peacefully in the warm shade beside the trees!
    c.save();
    c.translate(x, y);
    c.scale(s, s);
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
    // Warm sunlit sidewalk terrace
    ellipse(c, 0, 0, 46, 11, '#dfd0b4');
    // Joyful stylized sidewalk reveler dancing with a colorful umbrella/sombrinha de frevo!
    const bounce = minimal ? 0 : Math.abs(Math.sin(time * 4.2)) * 5;
    const tilt = minimal ? 0 : Math.sin(time * 4.2) * 0.08;
    c.save();
    c.translate(0, -bounce);
    c.rotate(tilt);
    c.fillStyle = '#4389b8'; c.strokeStyle = '#28455c'; c.lineWidth = 2.2;
    c.beginPath(); c.roundRect(-11, -46, 22, 28, 8); c.fill(); c.stroke();
    c.strokeStyle = '#28455c'; c.lineWidth = 3.5; c.lineCap = 'round';
    c.beginPath(); c.moveTo(-6, -18); c.lineTo(-9, -2); c.moveTo(6, -18); c.lineTo(9, -2); c.stroke();
    ellipse(c, 0, -57, 11, 11, '#d89b74');
    // Colorful frevo umbrella held high!
    c.strokeStyle = '#5c4130'; c.lineWidth = 2.4;
    c.beginPath(); c.moveTo(14, -42); c.lineTo(20, -82); c.stroke();
    const uCols = ['#f25f5c', '#ffe066', '#56c29b', '#509ee3'];
    for (let i = 0; i < 4; i++) {
      c.fillStyle = uCols[i];
      c.beginPath();
      c.moveTo(20, -86);
      c.arc(20, -76, 20, Math.PI + i * (Math.PI / 4), Math.PI + (i + 1) * (Math.PI / 4));
      c.closePath(); c.fill();
    }
    c.restore();
    // Colorful confetti concentrated STRICTLY inside the roadside plaza (frozen in minimal!)
    const confCols = ['#f46b6b', '#fce166', '#5ac49e', '#65a8ec', '#e382c8'];
    for (let i = 0; i < 14; i++) {
      const cx = (hash01(i * 19 + 5) - 0.5) * 74;
      const baseY = -12 - hash01(i * 37 + 9) * 62;
      const cy = minimal ? baseY : (baseY + ((time * 18 + i * 9) % 44) - 22);
      ellipse(c, cx, cy, 2.8, 1.8, confCols[i % confCols.length], i * 0.7);
    }
    c.restore();
  }

  function drawRoadsideProps(c, w, h, distance, time, art, minimal, project, state, opts) {
    const st = state || getState(distance);
    const props = getVisibleProps(distance, opts);
    const stretch = st.shadowStretch;

    for (const item of props) {
      const z = depthAt(distance, item.at);
      if (z < 0.04 || z > 1.38) continue;
      const p = project(w, h, z, item.lane);
      const s = p.scale * item.scale;
      if (s <= 0.01) continue;

      // Grounded contact shadow moving in exact lockstep with trunk/base/feet!
      const shW = (item.kind === 'tree' || item.kind === 'ipeTree' || item.kind === 'pineTree' || item.kind === 'natalHouse' ? 36
                 : item.kind === 'bush' || item.kind === 'capivara' || item.kind === 'carnavalPlaza' ? 28
                 : item.kind === 'fencePost' ? 10 : 20) * s;
      drawShadow(c, p.x, p.y, shW, Math.max(2, shW * 0.18), stretch, item.side);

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
        drawCapybara(c, p.x, p.y, s, z, time, minimal);
      } else if (item.kind === 'passaro') {
        drawLakeBird(c, p.x, p.y, s, z, time, minimal);
      } else if (item.kind === 'ipeTree') {
        drawIpeTree(c, p.x, p.y, s);
      } else if (item.kind === 'sunflower') {
        drawSunflower(c, p.x, p.y, s, time, minimal);
      } else if (item.kind === 'shadeCritter') {
        drawShadeCritter(c, p.x, p.y, s);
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
    depthAt,
    getState,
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
