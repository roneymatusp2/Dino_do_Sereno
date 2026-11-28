/* Playable solo robot vacuum mode ("Robô aspirador") for Dino do Sereno.
 * Exposes window.SerenoRobo:
 *   - Solo robot vacuum runner & portrait using the familiar assets/gatos/aspirador.webp
 *     (no cats riding on top; the Gatinhos scene stays separate as a family encounter!),
 *     with an instant gouache vector fallback while WebP decodes.
 *   - Live Canvas 2D animation over/under the chassis (100% frozen when minimal === true,
 *     paused === true, or time === 0): rotating dual side brushes, gentle turquoise front
 *     LED ring/status glow, subtle lane-change lean, soft suction pulse, and grounded y = 0 shadow.
 *   - Legible gouache mess trail ('crumbs', 'dust', 'dryleaves' — visually distinct from the
 *     green collectible leaf), starting right in front on lane 0 (at: 11) so the game explains
 *     itself with zero text, automatic proximity suction with converging debris particles,
 *     sparkling clean trail patches, exact 1x counter/audio callback, and full pause freezing.
 */
(() => {
  'use strict';

  const TAU = Math.PI * 2;
  const ASSET_PATH = 'assets/gatos/aspirador.webp';
  const MESS_TYPES = Object.freeze(['crumbs', 'dust', 'dryleaves']);

  const CONSTANTS = Object.freeze({
    SUCTION_REACH_Z: 2.8,
    SUCTION_REACH_LANE: 0.55,
    SUCTION_DURATION: 0.38,
    CLEAN_PATCH_DURATION: 1.65,
    CULL_BEHIND_METERS: 14,
    INITIAL_NEXT_ROW_AT: 36,
    DEFAULT_ROW_STEP: 9.5
  });

  const clamp = (n, a, b) => Math.min(b, Math.max(a, n));
  const lerp = (a, b, t) => a + (b - a) * t;
  const easeInCubic = t => t * t * t;
  const easeOutQuad = t => 1 - (1 - t) * (1 - t);

  let nextMessSeq = 1;
  let fallbackImgEntry = null;

  function makeRng(seed) {
    let s = (Number(seed) >>> 0) || 1;
    return () => {
      s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
      return s / 4294967296;
    };
  }

  function getGlobal() {
    return typeof window !== 'undefined' ? window : globalThis;
  }

  function getVacuumImage() {
    const g = getGlobal();
    const loader = g.SerenoAssets;
    if (loader && typeof loader.get === 'function') {
      const img = loader.get(ASSET_PATH);
      if (img && img.complete && img.naturalWidth > 0) return img;
      return null;
    }
    if (typeof Image === 'function') {
      if (!fallbackImgEntry) {
        const img = new Image();
        fallbackImgEntry = { img, ready: false };
        img.onload = () => { fallbackImgEntry.ready = true; };
        img.src = ASSET_PATH;
      }
      if (fallbackImgEntry.ready && fallbackImgEntry.img.naturalWidth > 0) {
        return fallbackImgEntry.img;
      }
    }
    return null;
  }

  function preload() {
    const g = getGlobal();
    const loader = g.SerenoAssets;
    if (loader && typeof loader.preload === 'function') {
      return Promise.resolve(loader.preload([ASSET_PATH], 'high'));
    }
    getVacuumImage();
    return Promise.resolve([]);
  }

  // --- Safe Canvas 2D gouache primitives ---
  function drawEllipse(ctx, x, y, rx, ry, fill, stroke, lineWidth = 1.6, rot = 0) {
    if (!(rx > 0 && ry > 0)) return;
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, rot, 0, TAU);
    if (fill) {
      ctx.fillStyle = fill;
      ctx.fill();
    }
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = lineWidth;
      ctx.stroke();
    }
  }

  function drawSparkleStar(ctx, x, y, r, fill, alpha = 1, rot = 0) {
    if (!(r > 0.25 && alpha > 0.01)) return;
    ctx.save();
    ctx.globalAlpha *= alpha;
    ctx.translate(x, y);
    if (rot) ctx.rotate(rot);
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.moveTo(0, -r);
    ctx.quadraticCurveTo(r * 0.16, -r * 0.16, r, 0);
    ctx.quadraticCurveTo(r * 0.16, r * 0.16, 0, r);
    ctx.quadraticCurveTo(-r * 0.16, r * 0.16, -r, 0);
    ctx.quadraticCurveTo(-r * 0.16, -r * 0.16, 0, -r);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // --- Robot vacuum chassis fallback (faithful gouache match to assets/gatos/aspirador.webp) ---
  function drawVacuumChassisFallback(ctx, w, h) {
    const rx = w * 0.455;
    const ry = h * 0.345;
    const cyTop = -h * 0.50;
    const cyBot = -h * 0.22;

    // 1. Metallic warm-silver front bumper skirt
    const skirtGrad = ctx.createLinearGradient(-rx, cyBot, rx, cyBot);
    skirtGrad.addColorStop(0, '#c8c4b4');
    skirtGrad.addColorStop(0.28, '#bab8aa');
    skirtGrad.addColorStop(0.62, '#8b908b');
    skirtGrad.addColorStop(1, '#4f5759');

    ctx.fillStyle = skirtGrad;
    ctx.strokeStyle = '#242c30';
    ctx.lineWidth = 2.1;
    ctx.beginPath();
    ctx.moveTo(-rx, cyTop);
    ctx.lineTo(-rx, cyBot);
    ctx.ellipse(0, cyBot, rx, ry, 0, Math.PI, 0, true);
    ctx.lineTo(rx, cyTop);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Front-left dark sensor notch & front-right optical bumper strip (matches aspirador.webp)
    ctx.fillStyle = '#2d363b';
    ctx.fillRect(-rx * 0.86, cyBot - 1.5, rx * 0.11, 7.2);
    ctx.fillStyle = '#333d42';
    ctx.strokeStyle = '#60696b';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.ellipse(rx * 0.28, cyBot + ry * 0.72, rx * 0.20, 3.0, -0.05, 0, TAU);
    ctx.fill();
    ctx.stroke();

    // 2. Dark charcoal-slate gouache top disc with warm sunlit upper-left wash
    const topGrad = ctx.createRadialGradient(-rx * 0.34, cyTop - ry * 0.32, 3, 0, cyTop, rx * 1.15);
    topGrad.addColorStop(0, '#727873');
    topGrad.addColorStop(0.42, '#474f52');
    topGrad.addColorStop(0.82, '#30383c');
    topGrad.addColorStop(1, '#232a2e');
    drawEllipse(ctx, 0, cyTop, rx, ry, topGrad, '#222a2e', 2.2);

    // Subtle concentric gouache lid seam + sunlit upper arc
    drawEllipse(ctx, 0, cyTop, rx * 0.90, ry * 0.85, null, 'rgba(26, 32, 36, 0.52)', 1.2);
    ctx.strokeStyle = 'rgba(218, 214, 194, 0.44)';
    ctx.lineWidth = 1.9;
    ctx.beginPath();
    ctx.ellipse(0, cyTop, rx * 0.87, ry * 0.81, 0, Math.PI * 1.07, Math.PI * 1.58);
    ctx.stroke();

    // Soft painterly gouache texture dabs on top lid
    for (const [dx, dy, drx, dry, col] of [
      [-18, -4, 7, 2.6, 'rgba(182, 184, 170, 0.16)'],
      [-6, -9, 6, 2.2, 'rgba(165, 168, 158, 0.14)'],
      [17, -6, 8, 2.8, 'rgba(28, 34, 38, 0.22)'],
      [25, 2, 6, 2.2, 'rgba(22, 27, 30, 0.24)'],
      [-26, 2, 6, 2.1, 'rgba(194, 192, 176, 0.15)']
    ]) {
      drawEllipse(ctx, dx, cyTop + dy, drx, dry, col);
    }

    // Center dark pad beneath raised LiDAR turret
    drawEllipse(ctx, 1.5, cyTop + 2.5, rx * 0.26, ry * 0.28, '#2b3236');
  }

  // --- Raised cylindrical LiDAR puck (clean top — NO cats!) ---
  function drawLidarTurret(ctx, x, y, sc, animT, suction, frozen) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(sc, sc);

    // Soft contact shadow onto the vacuum lid
    drawEllipse(ctx, 0, 2.6, 14.2, 4.9, 'rgba(14, 18, 22, 0.36)');

    // Cylindrical dark charcoal turret wall
    ctx.fillStyle = '#31393e';
    ctx.strokeStyle = '#1f2529';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-13, -5.2);
    ctx.lineTo(-13, 1.2);
    ctx.ellipse(0, 1.2, 13, 4.4, 0, Math.PI, 0, true);
    ctx.lineTo(13, -5.2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Subtle turquoise sensor window glint sliding calmly inside the turret wall
    const scanAngle = frozen ? 0.45 : (animT * 2.2);
    const glintX = Math.sin(scanAngle) * 7.8;
    const glintAlpha = frozen ? 0.36 : (0.38 + 0.24 * Math.cos(scanAngle) + suction * 0.28);
    ctx.save();
    ctx.globalAlpha = clamp(glintAlpha, 0.12, 0.9);
    drawEllipse(ctx, glintX, -0.5, 3.2, 1.2, '#7ceef5');
    ctx.restore();

    // Sunlit top cap
    const capGrad = ctx.createLinearGradient(-12, -8.5, 12, -1.5);
    capGrad.addColorStop(0, '#6a7479');
    capGrad.addColorStop(0.55, '#464f54');
    capGrad.addColorStop(1, '#2c3337');
    drawEllipse(ctx, 0, -5.2, 13, 4.4, capGrad, '#1f2529', 1.3);
    drawEllipse(ctx, 0, -5.2, 6.8, 2.1, '#374046');

    ctx.restore();
  }

  // --- Side spinning sweeper brush (flat on ground plane under bumper) ---
  function drawSideBrush(ctx, x, y, angle, suction, frozen) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(1, 0.38); // Ground perspective foreshortening

    // Soft motion sweep disc hint when actively spinning
    if (!frozen) {
      ctx.save();
      ctx.globalAlpha = 0.14 + suction * 0.18;
      ctx.fillStyle = suction > 0.1 ? '#b2f7ef' : '#3a4246';
      ctx.beginPath();
      ctx.arc(0, 0, 17 + suction * 2.2, 0, TAU);
      ctx.fill();
      ctx.restore();
    }

    ctx.rotate(angle);
    ctx.lineCap = 'round';
    for (let i = 0; i < 3; i++) {
      const a = (i * TAU) / 3;
      const cos = Math.cos(a), sin = Math.sin(a);
      const len = 17.5 + (suction > 0.05 && !frozen ? 1.5 : 0);
      // Main bristle arm
      ctx.strokeStyle = '#283034';
      ctx.lineWidth = 2.7;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(cos * len, sin * len);
      ctx.stroke();

      // Secondary flared bristle hairs at tip
      ctx.strokeStyle = '#48545a';
      ctx.lineWidth = 1.5;
      for (const spread of [-0.22, 0.22]) {
        const ca = Math.cos(a + spread), sa = Math.sin(a + spread);
        ctx.beginPath();
        ctx.moveTo(cos * 6, sin * 6);
        ctx.lineTo(ca * (len - 1.2), sa * (len - 1.2));
        ctx.stroke();
      }
      // Subtle light tip so rotation reads clearly over sandy dirt
      ctx.fillStyle = suction > 0.15 ? '#c8fff7' : '#d6dcd4';
      ctx.beginPath();
      ctx.arc(cos * len, sin * len, 1.9, 0, TAU);
      ctx.fill();
    }

    // Center brush hub
    ctx.fillStyle = '#4d575c';
    ctx.strokeStyle = '#1f2629';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.arc(0, 0, 3.6, 0, TAU);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // --- Front turquoise LED ring & twin status lights ---
  function drawFrontLedRing(ctx, w, h, animT, suction, frozen) {
    const breathe = frozen ? 0.78 : (0.68 + 0.24 * Math.sin(animT * 3.4));
    const power = clamp(breathe + suction * 0.35, 0.35, 1);
    const ledCore = suction > 0.2 ? '#e6fffb' : '#ebfdff';
    const ledGlow = suction > 0.2 ? 'rgba(110, 248, 224, 0.92)' : 'rgba(112, 224, 242, 0.88)';
    const ledFade = 'rgba(112, 224, 242, 0)';

    ctx.save();
    // 1. Soft curved front turquoise LED rim arc along upper-front bevel
    ctx.strokeStyle = suction > 0.2 ? '#78f5df' : '#6eddf0';
    ctx.lineWidth = (2.1 + suction * 1.1);
    ctx.lineCap = 'round';
    ctx.globalAlpha = 0.36 + power * 0.44;
    ctx.beginPath();
    ctx.ellipse(0, -h * 0.42, w * 0.40, h * 0.28, 0, Math.PI * 0.14, Math.PI * 0.86);
    ctx.stroke();

    // Inner bright highlight filament on front center arc
    ctx.strokeStyle = '#d8feff';
    ctx.lineWidth = 1.15;
    ctx.globalAlpha = 0.45 + power * 0.40;
    ctx.beginPath();
    ctx.ellipse(0, -h * 0.42, w * 0.40, h * 0.28, 0, Math.PI * 0.32, Math.PI * 0.68);
    ctx.stroke();

    // 2. Twin signature turquoise-ice status LEDs in front of the LiDAR turret
    ctx.globalAlpha = power;
    for (const [lx, ly] of [[w * 0.032, -h * 0.365], [w * 0.115, -h * 0.388]]) {
      const r = 5.4 + suction * 2.4;
      const g = ctx.createRadialGradient(lx, ly, 0.5, lx, ly, r);
      g.addColorStop(0, ledGlow);
      g.addColorStop(1, ledFade);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(lx, ly, r, 0, TAU);
      ctx.fill();
      drawEllipse(ctx, lx, ly, 2.0, 1.15, ledCore);
    }
    ctx.restore();
  }

  // --- Under-chassis cleaning glow ring & intake air arcs during suction ---
  function drawSuctionHalo(ctx, w, h, animT, suction, frozen) {
    if (!(suction > 0.02)) return;
    ctx.save();
    const wave = frozen ? 0.5 : (0.5 + 0.5 * Math.sin(animT * 10));
    const rx = w * (0.50 + 0.07 * suction + (frozen ? 0 : 0.02 * wave));
    const ry = h * (0.28 + 0.05 * suction);

    // Soft glowing floor aura
    const aura = ctx.createRadialGradient(0, -2, rx * 0.2, 0, -2, rx * 1.15);
    aura.addColorStop(0, `rgba(146, 248, 236, ${(0.34 * suction).toFixed(3)})`);
    aura.addColorStop(0.65, `rgba(116, 232, 240, ${(0.22 * suction).toFixed(3)})`);
    aura.addColorStop(1, 'rgba(116, 232, 240, 0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.ellipse(0, -2, rx * 1.15, ry * 1.35, 0, 0, TAU);
    ctx.fill();

    // Crisp turquoise cleaning ring around front intake
    ctx.strokeStyle = '#9cf8ef';
    ctx.lineWidth = 2.2;
    ctx.globalAlpha = clamp(0.45 + 0.42 * suction, 0, 0.9);
    ctx.beginPath();
    ctx.ellipse(0, -1, rx * 0.96, ry * 0.94, 0, -Math.PI * 0.08, Math.PI * 1.08);
    ctx.stroke();

    // Delicate inward airflow wisps when animated (hidden when frozen/minimal)
    if (!frozen) {
      ctx.strokeStyle = 'rgba(222, 255, 250, 0.72)';
      ctx.lineWidth = 1.6;
      ctx.lineCap = 'round';
      for (const side of [-1, 1]) {
        const phase = (animT * 2.6 + (side > 0 ? 0.5 : 0)) % 1;
        const a = Math.sin(phase * Math.PI) * suction;
        if (a < 0.04) continue;
        ctx.globalAlpha = a * 0.75;
        const sx = side * (w * 0.54 - phase * w * 0.26);
        const sy = 10 - phase * 11;
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.quadraticCurveTo(sx * 0.6, sy - 5, sx * 0.25, -4);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  function normalizeState(state) {
    if (!state) return {};
    if (typeof state === 'number') return { laneVel: state };
    return state;
  }

  // --- 1. Playable runner renderer: drawRunner(ctx, x, y, s, time, jump, state) ---
  function drawRunner(ctx, x, y, s = 1, time = 0, jump = 0, rawState = null) {
    if (!ctx) return false;
    const st = normalizeState(rawState);
    const minimal = Boolean(st.minimal);
    const paused = Boolean(st.paused);
    const t = Math.max(0, Number(time) || 0);
    const frozen = minimal || paused || t === 0;
    const animT = frozen ? 0 : t;
    const air = clamp(Number(jump) || 0, 0, 1);

    const suctionRaw = typeof st.suction === 'number'
      ? st.suction
      : (typeof st.suctionPulse === 'number'
        ? st.suctionPulse
        : (typeof st.suctionIntensity === 'number'
          ? st.suctionIntensity
          : (st.suctionActive || st.activeSuction ? 0.85 : 0)));
    const suction = clamp(suctionRaw, 0, 1);

    const laneTiltRaw = typeof st.tilt === 'number'
      ? st.tilt
      : (typeof st.laneVel === 'number'
        ? st.laneVel * 0.085
        : (typeof st.laneDelta === 'number' ? st.laneDelta * 0.11 : 0));
    const tilt = frozen ? 0 : clamp(laneTiltRaw, -0.13, 0.13);

    const bump = frozen ? 0 : clamp(Number(st.bump) || 0, 0, 1);
    const bumpX = bump > 0 ? Math.sin(animT * 36) * 2.6 * bump : 0;

    const W = 108;
    const H = 51;

    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // Grounded contact shadow anchored strictly at y = 0 (softens cleanly during jump)
    if (!st.skipShadow) {
      const shAlpha = 0.24 * (1 - air * 0.82);
      const shScale = 1 - air * 0.22;
      if (shAlpha > 0.02) {
        drawEllipse(ctx, 0, 0, 52 * shScale, 12 * shScale, `rgba(38, 44, 42, ${shAlpha.toFixed(3)})`);
      }
    }

    // Suction halo & cleaning ring around the ground plane
    drawSuctionHalo(ctx, W, H, animT, suction, frozen);

    // Subtle chassis motion (hum, gentle suction pulse, light banking tilt while changing lanes)
    const humY = frozen ? 0 : Math.sin(animT * 7.2) * 0.65 * (1 - air);
    const pulse = frozen ? 0 : suction * (0.032 + 0.036 * Math.sin(animT * 14));
    const sx = 1 + pulse;
    const sy = 1 - pulse * 0.55;

    ctx.save();
    ctx.translate(bumpX, humY);
    if (tilt) {
      ctx.translate(0, -14);
      ctx.rotate(tilt);
      ctx.translate(0, 14);
    }
    ctx.scale(sx, sy);

    // Dual spinning side brushes tucked under the front-left & front-right bumper
    const brushAngle = frozen ? 0.35 : animT * (5.2 + suction * 2.6);
    drawSideBrush(ctx, -W * 0.38, -7.2, brushAngle, suction, frozen);
    drawSideBrush(ctx, W * 0.38, -7.2, -brushAngle + 0.55, suction, frozen);

    // Main vacuum body (reuses familiar assets/gatos/aspirador.webp or identical gouache fallback)
    const img = getVacuumImage();
    if (img) {
      ctx.drawImage(img, -W * 0.5, -H * 0.88, W, H);
    } else {
      drawVacuumChassisFallback(ctx, W, H);
    }

    // Raised LiDAR turret puck (solo — no cats on top!)
    drawLidarTurret(ctx, 1.5, -H * 0.49, 0.94, animT, suction, frozen);

    // Soft turquoise front LED ring & signature dual lights
    drawFrontLedRing(ctx, W, H, animT, suction, frozen);

    // Cheerful clean sparkles around the front rim during suction (silent-friendly feedback!)
    if (suction > 0.08) {
      const spOffsets = [
        [-34, -22, 5.2, 0],
        [35, -20, 4.8, 1.4],
        [0, -44, 6.2, 2.7],
        [-18, -38, 4.0, 4.1]
      ];
      for (const [ox, oy, rad, ph] of spOffsets) {
        const lift = frozen ? 0 : ((animT * 1.9 + ph) % 1) * 9;
        const tw = frozen ? 0.85 : (0.35 + 0.65 * Math.sin(((animT * 2.4 + ph) % 1) * Math.PI));
        drawSparkleStar(ctx, ox, oy - lift, rad * (0.65 + 0.35 * suction), '#eafffb', tw * suction);
      }
    }

    ctx.restore();
    ctx.restore();
    return true;
  }

  // --- 2. Portrait renderer for picker & home hero: drawPortrait(ctx, x, y, s, time, opts) ---
  function drawPortrait(ctx, x, y, s = 1, time = 0, opts = null) {
    if (!ctx) return false;
    const minimal = typeof opts === 'boolean' ? opts : Boolean(opts && opts.minimal);
    const t = Math.max(0, Number(time) || 0);
    const frozen = minimal || t === 0;
    const animT = frozen ? 0 : t;

    const W = 122;
    const H = 58;

    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // Grounded shadow on y = 0
    drawEllipse(ctx, 0, 0, 58, 13.5, 'rgba(38, 48, 46, 0.24)');

    // Soft inviting turquoise clean aura under the hero vacuum
    const aura = ctx.createRadialGradient(0, -14, 8, 0, -14, 66);
    aura.addColorStop(0, 'rgba(138, 244, 236, 0.28)');
    aura.addColorStop(0.65, 'rgba(138, 244, 236, 0.10)');
    aura.addColorStop(1, 'rgba(138, 244, 236, 0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.ellipse(0, -14, 66, 30, 0, 0, TAU);
    ctx.fill();

    // Gentle living idle breath (frozen when minimal or time === 0)
    const breath = frozen ? 0 : Math.sin(animT * 2.4) * 0.015;
    const sway = frozen ? 0 : Math.sin(animT * 1.4) * 0.018;

    ctx.save();
    ctx.rotate(sway);
    ctx.scale(1 - breath * 0.5, 1 + breath);

    // Side brushes sweeping gently
    const brushAngle = frozen ? 0.42 : animT * 3.6;
    drawSideBrush(ctx, -W * 0.38, -8, brushAngle, 0.25, frozen);
    drawSideBrush(ctx, W * 0.38, -8, -brushAngle + 0.6, 0.25, frozen);

    const img = getVacuumImage();
    if (img) {
      ctx.drawImage(img, -W * 0.5, -H * 0.88, W, H);
    } else {
      drawVacuumChassisFallback(ctx, W, H);
    }

    drawLidarTurret(ctx, 1.8, -H * 0.49, 1.06, animT, 0.22, frozen);
    drawFrontLedRing(ctx, W, H, animT, 0.22, frozen);
    ctx.restore();

    // Storybook clean sparkles floating calmly above the robot (fills portrait silhouette & signals cleaning!)
    const stars = [
      { x: -34, y: -64, r: 7.2, ph: 0.2, col: '#fff9cf' },
      { x: 28, y: -72, r: 8.6, ph: 1.8, col: '#c4fff7' },
      { x: 2, y: -86, r: 5.8, ph: 3.1, col: '#ffffff' },
      { x: 46, y: -50, r: 5.0, ph: 4.4, col: '#fff5b8' }
    ];
    for (const st of stars) {
      const dy = frozen ? 0 : Math.sin(animT * 2.2 + st.ph) * 2.8;
      const sc = frozen ? 0.92 : (0.72 + 0.32 * Math.sin(animT * 3.1 + st.ph));
      const a = frozen ? 0.84 : (0.58 + 0.38 * (0.5 + 0.5 * Math.sin(animT * 2.8 + st.ph)));
      drawSparkleStar(ctx, st.x, st.y + dy, st.r * sc, st.col, a);
    }

    ctx.restore();
    return true;
  }

  // --- 3. Mess trail generation ---
  function buildMessPieces(messType, seed) {
    const rng = makeRng(seed);
    const pieces = [];

    if (messType === 'crumbs') {
      const colors = ['#f6cd72', '#df933e', '#c27029', '#ffe79e', '#d68235'];
      const count = 10;
      for (let i = 0; i < count; i++) {
        const angle = (i / count) * TAU + (rng() - 0.5) * 0.5;
        const dist = (i < 3 ? 0.16 : 0.42 + rng() * 0.58);
        pieces.push({
          ox: Math.cos(angle) * 26 * dist + (rng() - 0.5) * 5,
          oy: Math.sin(angle) * 9.5 * dist - 2.2,
          rx: 3.4 + rng() * 3.8,
          ry: 2.3 + rng() * 2.6,
          rot: rng() * TAU,
          col: colors[i % colors.length],
          hi: i % 2 === 0 ? '#fff3c4' : '#f7d88b',
          order: rng(),
          spin: (rng() - 0.5) * 4.5
        });
      }
    } else if (messType === 'dust') {
      const colors = ['#b6b4c8', '#9896ad', '#d1d0e0', '#848299', '#c2c0d4'];
      const count = 7;
      for (let i = 0; i < count; i++) {
        const angle = (i / count) * TAU + (rng() - 0.5) * 0.45;
        const dist = i === 0 ? 0.08 : (0.35 + rng() * 0.62);
        pieces.push({
          ox: Math.cos(angle) * 25 * dist,
          oy: Math.sin(angle) * 8.5 * dist - 4.8,
          r: 6.2 + rng() * 5.2,
          rot: rng() * TAU,
          col: colors[i % colors.length],
          hi: '#eae9f4',
          wisp: i % 2 === 0,
          order: rng(),
          spin: (rng() - 0.5) * 3.2
        });
      }
    } else {
      // 'dryleaves': flat curled russet/caramel dry leaves (clearly distinct from bright green collectible leaf!)
      const colors = ['#b9632e', '#9c4c22', '#cf8438', '#86401c', '#c67332'];
      const count = 5;
      for (let i = 0; i < count; i++) {
        const angle = (i / count) * TAU + (rng() - 0.5) * 0.55;
        const dist = i === 0 ? 0.14 : (0.48 + rng() * 0.48);
        pieces.push({
          ox: Math.cos(angle) * 26 * dist,
          oy: Math.sin(angle) * 9 * dist - 2.5,
          len: 10.5 + rng() * 4.5,
          wid: 5.0 + rng() * 2.2,
          rot: (rng() - 0.5) * 2.4,
          col: colors[i % colors.length],
          vein: '#ebc892',
          order: rng(),
          spin: (rng() - 0.5) * 4.2
        });
      }
      // A few tiny dry leaf crumble bits
      for (let k = 0; k < 4; k++) {
        pieces.push({
          crumbBit: true,
          ox: (rng() - 0.5) * 46,
          oy: (rng() - 0.5) * 14 - 1.5,
          rx: 2.3 + rng() * 1.6,
          ry: 1.5 + rng() * 1.0,
          rot: rng() * TAU,
          col: k % 2 === 0 ? '#a85626' : '#c97e38',
          order: rng(),
          spin: (rng() - 0.5) * 5
        });
      }
    }

    return pieces;
  }

  function buildCleanSparkles(seed) {
    const rng = makeRng(seed + 7919);
    const out = [];
    const cols = ['#ffffff', '#c0fff7', '#fff7c2', '#e2fffc', '#ffffff'];
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * TAU + rng() * 0.6;
      const dist = 0.28 + rng() * 0.68;
      out.push({
        ox: Math.cos(a) * 27 * dist,
        oy: Math.sin(a) * 10 * dist - 4 - rng() * 8,
        r: 4.4 + rng() * 3.8,
        col: cols[i % cols.length],
        phase: rng() * TAU
      });
    }
    return out;
  }

  function createMessItem(at, lane = 0, messType = 'crumbs', seed = null) {
    const type = MESS_TYPES.includes(messType) ? messType : MESS_TYPES[0];
    const clampedLane = clamp(Math.round(Number(lane) || 0), -1, 1);
    const itemSeed = seed != null ? (Number(seed) >>> 0) : ((nextMessSeq * 2654435761) >>> 0);
    const id = `mess-${nextMessSeq++}`;
    return {
      id,
      kind: 'mess',
      messType: type,
      at: Number(at) || 0,
      lane: clampedLane,
      seed: itemSeed,
      state: 'idle',          // 'idle' | 'sucking' | 'cleaned'
      cleaned: false,
      done: false,
      suctionProgress: 0,
      cleanAge: 0,
      cleanAlpha: 0,
      pullDxLane: 0,
      pullDz: 0,
      pieces: buildMessPieces(type, itemSeed),
      sparkles: buildCleanSparkles(itemSeed)
    };
  }

  // First mess right in front on lane 0 (at: 11) so the game explains itself automatically,
  // followed by neighboring lanes (at: 19 lane: 1, at: 27 lane: -1) showing all 3 gouache mess types!
  function createInitialMess() {
    return [
      createMessItem(11, 0, 'crumbs', 1011),
      createMessItem(19, 1, 'dust', 2019),
      createMessItem(27, -1, 'dryleaves', 3027)
    ];
  }

  function nextRowSpacing(rowIndex = 0) {
    const idx = Math.max(0, Math.floor(Number(rowIndex) || 0));
    return 9 + (idx % 3) * 1.1; // Calm toddler-friendly 9.0..11.2 m rhythm
  }

  // Spawns the next mess row without colliding with any nearby obstacles or existing mess items.
  function spawnRow(at, rowIndex = 0, existing = []) {
    const posAt = Number(at) || CONSTANTS.INITIAL_NEXT_ROW_AT;
    const idx = Math.max(0, Math.floor(Number(rowIndex) || 0));
    const list = Array.isArray(existing) ? existing : [];

    // Avoid any lane already holding an obstacle or mess within ±4.5 m
    const blocked = new Set();
    let lastMessLane = null;
    let lastMessAt = -Infinity;

    for (const o of list) {
      if (!o || typeof o.at !== 'number') continue;
      if (Math.abs(o.at - posAt) < 4.5 && typeof o.lane === 'number') {
        blocked.add(Math.round(o.lane));
      }
      if (o.kind === 'mess' && o.at > lastMessAt && o.at < posAt) {
        lastMessAt = o.at;
        lastMessLane = Math.round(o.lane);
      }
    }

    const allLanes = [-1, 0, 1];
    let candidates = allLanes.filter(l => !blocked.has(l));
    if (!candidates.length) candidates = allLanes.slice();

    // Prefer moving to a different lane from the previous mess for playful weaving
    const weavePattern = [0, 1, -1, 1, 0, -1, 0, -1, 1];
    const preferred = weavePattern[idx % weavePattern.length];
    let chosenLane;

    if (candidates.includes(preferred) && preferred !== lastMessLane) {
      chosenLane = preferred;
    } else {
      const different = candidates.filter(l => l !== lastMessLane);
      const pool = different.length ? different : candidates;
      chosenLane = pool[idx % pool.length];
    }

    const messType = MESS_TYPES[(idx + 1) % MESS_TYPES.length];
    const seed = ((Math.floor(posAt * 13) + idx * 977 + 4099) >>> 0);
    return [createMessItem(posAt, chosenLane, messType, seed)];
  }

  // --- 4. Suction & clean-patch simulation (strictly frozen when paused or dt <= 0) ---
  function getSuctionState(messList) {
    if (!Array.isArray(messList)) {
      return { activeSuction: false, suctionIntensity: 0, suckingCount: 0, cleanedVisibleCount: 0 };
    }
    let suctionIntensity = 0;
    let suckingCount = 0;
    let cleanedVisibleCount = 0;

    for (const item of messList) {
      if (!item) continue;
      if (item.state === 'sucking') {
        suckingCount++;
        const p = clamp(Number(item.suctionProgress) || 0, 0, 1);
        const bell = Math.max(0.55 * (1 - p), Math.sin(clamp(p, 0.08, 0.96) * Math.PI));
        if (bell > suctionIntensity) suctionIntensity = bell;
      } else if (item.state === 'cleaned') {
        cleanedVisibleCount++;
        const tailAge = Number(item.cleanAge) || 0;
        if (tailAge < 0.24) {
          const tail = 0.34 * (1 - tailAge / 0.24);
          if (tail > suctionIntensity) suctionIntensity = tail;
        }
      }
    }

    suctionIntensity = clamp(suctionIntensity, 0, 1);
    return {
      activeSuction: suctionIntensity > 0.01,
      suctionIntensity,
      suckingCount,
      cleanedVisibleCount
    };
  }

  function updateMess(messList, state, dt, callbacks = null) {
    if (!Array.isArray(messList)) {
      return { messList: [], cleanedCount: 0, cleanedItems: [], activeSuction: false, suctionIntensity: 0 };
    }

    // Pause or zero-dt freezes EVERYTHING (messes, suction progress, clean patches, and counter!)
    if (!state || state.paused || !(dt > 0)) {
      const snap = getSuctionState(messList);
      return {
        messList,
        cleanedCount: 0,
        cleanedItems: [],
        activeSuction: snap.activeSuction,
        suctionIntensity: snap.suctionIntensity
      };
    }

    const stepDt = Math.min(Number(dt) || 0, 0.1);
    const distance = Number(state.distance) || 0;
    const visualLane = typeof state.visualLane === 'number'
      ? state.visualLane
      : (Number(state.lane) || 0);

    const cleanedItems = [];

    for (let i = 0; i < messList.length; i++) {
      const item = messList[i];
      if (!item) continue;

      if (item.state === 'idle' && !item.cleaned) {
        const distDelta = Math.abs(item.at - distance);
        const laneDelta = Math.abs(item.lane - visualLane);
        if (distDelta < CONSTANTS.SUCTION_REACH_Z && laneDelta <= CONSTANTS.SUCTION_REACH_LANE) {
          item.state = 'sucking';
          item.cleaned = true;
          item.done = true;
          item.suctionProgress = 0;
          item.cleanAge = 0;
          item.cleanAlpha = 0.25;
          item.pullDxLane = visualLane - item.lane;
          item.pullDz = distance - item.at;
          cleanedItems.push(item);

          if (callbacks && typeof callbacks.onCleaned === 'function') {
            callbacks.onCleaned(item);
          }
          if (callbacks && typeof callbacks.onSuctionStart === 'function') {
            callbacks.onSuctionStart(item);
          }
        }
      } else if (item.state === 'sucking') {
        item.suctionProgress = clamp((item.suctionProgress || 0) + stepDt / CONSTANTS.SUCTION_DURATION, 0, 1);
        item.pullDxLane = visualLane - item.lane;
        item.pullDz = distance - item.at;
        item.cleanAlpha = clamp(item.suctionProgress * 1.25, 0.25, 1);

        if (item.suctionProgress >= 1) {
          item.state = 'cleaned';
          item.cleanAge = 0;
          item.cleanAlpha = 1;
          if (callbacks && typeof callbacks.onSuctionComplete === 'function') {
            callbacks.onSuctionComplete(item);
          }
        }
      } else if (item.state === 'cleaned') {
        item.cleanAge = (item.cleanAge || 0) + stepDt;
        const norm = clamp(item.cleanAge / CONSTANTS.CLEAN_PATCH_DURATION, 0, 1);
        item.cleanAlpha = norm < 0.52 ? 1 : clamp(1 - (norm - 0.52) / 0.48, 0, 1);
      }
    }

    // Prune mess items far behind the robot or fully faded clean patches (in-place!)
    for (let i = messList.length - 1; i >= 0; i--) {
      const item = messList[i];
      if (!item) {
        messList.splice(i, 1);
        continue;
      }
      const farBehind = item.at < distance - CONSTANTS.CULL_BEHIND_METERS;
      const patchFinished = item.state === 'cleaned' && item.cleanAge >= CONSTANTS.CLEAN_PATCH_DURATION;
      if (farBehind || patchFinished) {
        messList.splice(i, 1);
      }
    }

    const snap = getSuctionState(messList);
    return {
      messList,
      cleanedCount: cleanedItems.length,
      cleanedItems,
      activeSuction: snap.activeSuction,
      suctionIntensity: snap.suctionIntensity
    };
  }

  // --- 5. Mess & clean-patch rendering: drawMess(ctx, item, p, time, minimal, opts) ---
  function drawCleanPatch(ctx, item, animT, minimal) {
    const alpha = clamp(Number(item.cleanAlpha) || 0, 0, 1);
    if (!(alpha > 0.01)) return;

    ctx.save();
    ctx.globalAlpha *= alpha;

    // Bright freshly-cleaned oval on the dirt path
    const cleanGrad = ctx.createRadialGradient(0, -1, 4, 0, -1, 38);
    cleanGrad.addColorStop(0, 'rgba(255, 251, 226, 0.72)');
    cleanGrad.addColorStop(0.55, 'rgba(222, 252, 240, 0.36)');
    cleanGrad.addColorStop(1, 'rgba(182, 246, 236, 0)');
    ctx.fillStyle = cleanGrad;
    ctx.beginPath();
    ctx.ellipse(0, -1, 38, 14.5, 0, 0, TAU);
    ctx.fill();

    // Expanding soft clean ring during suction / early clean state
    const ringT = item.state === 'sucking'
      ? clamp(item.suctionProgress || 0, 0, 1)
      : clamp(1 + (item.cleanAge || 0) * 1.4, 1, 1.45);
    if (ringT < 1.35) {
      const ringAlpha = clamp(1 - Math.max(0, ringT - 0.55) / 0.8, 0, 0.75);
      ctx.strokeStyle = '#b4fff4';
      ctx.lineWidth = 1.9;
      ctx.globalAlpha = alpha * ringAlpha;
      ctx.beginPath();
      ctx.ellipse(0, -1, 18 + ringT * 22, 6.5 + ringT * 8.2, 0, 0, TAU);
      ctx.stroke();
    }

    // Crisp storybook clean sparkles rising/twinkling over the freshly cleaned ground
    ctx.globalAlpha = alpha;
    const sparkles = Array.isArray(item.sparkles) ? item.sparkles : [];
    const ageLift = minimal ? 0 : Math.min(12, (item.cleanAge || 0) * 9);
    for (const sp of sparkles) {
      const tw = minimal ? 0.9 : (0.45 + 0.55 * (0.5 + 0.5 * Math.sin(animT * 6.2 + sp.phase)));
      const bob = minimal ? 0 : Math.sin(animT * 3.8 + sp.phase) * 2.2;
      drawSparkleStar(ctx, sp.ox, sp.oy - ageLift + bob, sp.r * (0.72 + 0.34 * tw), sp.col, tw);
    }

    ctx.restore();
  }

  function drawSinglePiece(ctx, messType, pc, px, py, scale, rot) {
    if (!(scale > 0.04)) return;
    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(rot);
    ctx.scale(scale, scale);

    if (messType === 'crumbs') {
      // Toasted golden cookie/bread crumb with crisp dark-caramel outline & warm sunlit dab
      drawEllipse(ctx, 0, 0, pc.rx, pc.ry, pc.col, '#5a3316', 1.45);
      drawEllipse(ctx, -pc.rx * 0.25, -pc.ry * 0.28, pc.rx * 0.45, pc.ry * 0.38, pc.hi);
    } else if (messType === 'dust') {
      // Fluffy storybook dust bunny tuft (cool lavender-pearl cloud with soft contour)
      const r = pc.r;
      ctx.fillStyle = pc.col;
      ctx.strokeStyle = '#47455a';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(-r * 0.36, 0, r * 0.62, 0, TAU);
      ctx.arc(r * 0.36, 0.4, r * 0.56, 0, TAU);
      ctx.arc(0, -r * 0.32, r * 0.64, 0, TAU);
      ctx.fill();
      ctx.stroke();

      // Inner plush highlight puff (covers inner stroke seams for cohesive cloud look)
      ctx.fillStyle = pc.col;
      ctx.beginPath();
      ctx.ellipse(0, -r * 0.05, r * 0.68, r * 0.48, 0, 0, TAU);
      ctx.fill();
      drawEllipse(ctx, -r * 0.14, -r * 0.30, r * 0.36, r * 0.24, pc.hi);

      if (pc.wisp) {
        ctx.strokeStyle = '#6c6a82';
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.arc(r * 0.58, -r * 0.25, r * 0.28, -1.2, 1.3);
        ctx.stroke();
      }
    } else if (pc.crumbBit) {
      // Tiny dry-leaf crumble flake
      drawEllipse(ctx, 0, 0, pc.rx, pc.ry, pc.col, '#4a2410', 1.1);
    } else {
      // Flat curled russet/caramel dry autumn leaf lying flat on the trail (distinct from upright green leaf!)
      const L = pc.len;
      const W = pc.wid;
      ctx.fillStyle = pc.col;
      ctx.strokeStyle = '#472210';
      ctx.lineWidth = 1.45;
      ctx.beginPath();
      ctx.moveTo(-L, 0);
      ctx.quadraticCurveTo(-L * 0.2, -W * 1.15, L, -W * 0.15);
      ctx.quadraticCurveTo(L * 0.15, W * 1.15, -L, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Delicate pale dry midrib vein
      ctx.strokeStyle = pc.vein;
      ctx.lineWidth = 1.05;
      ctx.beginPath();
      ctx.moveTo(-L * 0.8, 0);
      ctx.quadraticCurveTo(0, -W * 0.18, L * 0.72, -W * 0.12);
      ctx.stroke();
    }

    ctx.restore();
  }

  function drawMess(ctx, item, p, time = 0, minimal = false, opts = null) {
    if (!ctx || !item || !p) return false;
    const s = Number(p.scale) || 0;
    if (!(s > 0.01)) return false;

    const t = Math.max(0, Number(time) || 0);
    const frozen = Boolean(minimal) || t === 0;
    const animT = frozen ? 0 : t;

    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.scale(s, s);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // Always draw the freshly-cleaned glowing ground patch whenever sucking or cleaned
    if (item.state === 'sucking' || item.state === 'cleaned') {
      drawCleanPatch(ctx, item, animT, Boolean(minimal));
    }

    if (item.state === 'cleaned') {
      ctx.restore();
      return true;
    }

    const sucking = item.state === 'sucking';
    const prog = sucking ? clamp(Number(item.suctionProgress) || 0, 0, 1) : 0;

    // Ground contrast shadow under the mess pile (fades away cleanly as the robot sweeps it up!)
    const shadowFade = sucking ? Math.max(0, 1 - prog * 1.55) : 1;
    if (shadowFade > 0.02) {
      const shadowCol = item.messType === 'dust'
        ? `rgba(60, 56, 74, ${(0.22 * shadowFade).toFixed(3)})`
        : `rgba(82, 52, 24, ${(0.24 * shadowFade).toFixed(3)})`;
      drawEllipse(ctx, 0, 1.2, 33, 12, shadowCol);
    }

    // Target pull point in local (unscaled) coordinates aimed toward the robot's front brush!
    let targetX = 0;
    let targetY = 14;
    if (sucking) {
      if (opts && opts.robotPoint && typeof opts.robotPoint.x === 'number' && typeof opts.robotPoint.y === 'number') {
        targetX = (opts.robotPoint.x - p.x) / s;
        targetY = (opts.robotPoint.y - p.y) / s - 9;
      } else {
        targetX = clamp(Number(item.pullDxLane) || 0, -0.8, 0.8) * 124;
        targetY = 18 - clamp(Number(item.pullDz) || 0, -3, 3) * 6.5;
      }
    }

    // Subtle converging suction air streams while pulling debris into the brush
    if (sucking && !minimal && prog < 0.88) {
      const streamAlpha = Math.sin(clamp(prog / 0.88, 0, 1) * Math.PI) * 0.65;
      ctx.save();
      ctx.strokeStyle = '#d4fff8';
      ctx.lineWidth = 1.7;
      ctx.globalAlpha = streamAlpha;
      for (const side of [-1, 1]) {
        const sx = side * 24 * (1 - prog * 0.5);
        const sy = -4 * (1 - prog * 0.5);
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.quadraticCurveTo((sx + targetX) * 0.5 + side * 6, (sy + targetY) * 0.5 - 6, targetX, targetY);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Draw each piece of the mess (either resting cleanly on the ground or swirling into the brush!)
    const pieces = Array.isArray(item.pieces) ? item.pieces : [];
    for (const pc of pieces) {
      if (!sucking) {
        // Gentle idle fuzz settle for dust bunnies only when animated; zero jitter in minimal/paused
        const dustBob = (!frozen && item.messType === 'dust')
          ? Math.sin(animT * 2.1 + pc.order * TAU) * 0.45
          : 0;
        drawSinglePiece(ctx, item.messType, pc, pc.ox, pc.oy + dustBob, 1, pc.rot);
      } else {
        // Staggered convergence into the robot brush so the pile breaks apart piece-by-piece!
        const delay = pc.order * 0.24;
        const localT = clamp((prog - delay) / (1 - delay), 0, 1);
        const pull = minimal ? easeOutQuad(localT) : easeInCubic(localT);
        const arcLift = minimal ? 0 : Math.sin(localT * Math.PI) * 9.5;
        const px = lerp(pc.ox, targetX, pull);
        const py = lerp(pc.oy, targetY, pull) - arcLift;
        const sc = clamp(1 - easeInCubic(localT) * 0.94, 0, 1);
        const rot = minimal ? pc.rot : (pc.rot + pc.spin * localT * 1.4);
        drawSinglePiece(ctx, item.messType, pc, px, py, sc, rot);
      }
    }

    ctx.restore();
    return true;
  }

  // Trigger non-blocking preload right away if SerenoAssets is already loaded
  if (typeof window !== 'undefined' && window.SerenoAssets) {
    preload();
  }

  const api = {
    id: 'robo-aspirador',
    name: 'Robô aspirador',
    assetPath: ASSET_PATH,
    MESS_TYPES,
    CONSTANTS,
    preload,
    drawRunner,
    drawPortrait,
    createInitialMess,
    createMessItem,
    spawnRow,
    nextRowSpacing,
    updateMess,
    drawMess,
    getSuctionState
  };

  getGlobal().SerenoRobo = api;
})();
