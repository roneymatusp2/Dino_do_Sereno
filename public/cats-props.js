/* Illustrated gouache cats (Tom, Montana, Nebraska, Gatinhos, Carona, TomColo)
 * and trail/forest props (leaf, rock, log, palm, tree, fern, bush, flower).
 * Uses window.SerenoAssets with immediate Canvas 2D gouache fallbacks.
 * Never mirrors any cat sprite horizontally so real-photo markings stay on the right side!
 */
(() => {
  'use strict';

  const ASSETS = {
    tomRetrato: 'assets/gatos/tom-retrato.webp',
    tomCorpo: 'assets/gatos/tom-corpo.webp',
    tomColo: 'assets/gatos/tom-colo.webp',
    montanaRetrato: 'assets/gatos/montana-retrato.webp',
    montanaCorpo: 'assets/gatos/montana-corpo.webp',
    nebraskaRetrato: 'assets/gatos/nebraska-retrato.webp',
    nebraskaCorpo: 'assets/gatos/nebraska-corpo.webp',
    aspirador: 'assets/gatos/aspirador.webp',
    leaf: 'assets/cenario/leaf.webp',
    rock: 'assets/cenario/rock.webp',
    log: 'assets/cenario/log.webp',
    palm: 'assets/cenario/palmeira.webp',
    tree: 'assets/cenario/arvore-copa.webp',
    fern: 'assets/cenario/samambaia.webp',
    bush: 'assets/cenario/arbusto-flor.webp',
    flower: 'assets/cenario/flor.webp'
  };

  const PRIORITY_PATHS = [
    ASSETS.tomCorpo,
    ASSETS.montanaCorpo,
    ASSETS.nebraskaCorpo,
    ASSETS.aspirador,
    ASSETS.leaf,
    ASSETS.rock,
    ASSETS.log,
    ASSETS.palm,
    ASSETS.tree,
    ASSETS.fern,
    ASSETS.bush,
    ASSETS.flower
  ];

  const ALL_PATHS = Object.values(ASSETS);

  function getImg(key) {
    const path = ASSETS[key];
    if (!path || !window.SerenoAssets || typeof window.SerenoAssets.get !== 'function') return null;
    return window.SerenoAssets.get(path);
  }

  function preload() {
    if (!window.SerenoAssets || typeof window.SerenoAssets.preload !== 'function') {
      return Promise.resolve([]);
    }
    const p1 = window.SerenoAssets.preload(PRIORITY_PATHS);
    const p2 = window.SerenoAssets.preload(ALL_PATHS);
    return Promise.all([p1, p2]);
  }

  // --- Shared immediate gouache Canvas 2D fallback primitives ---
  function oval(ctx, x, y, rx, ry, fill, stroke, w = 1.6) {
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = w; ctx.stroke(); }
  }

  function fallbackCatHead(ctx, who, x, y, r) {
    ctx.save();
    ctx.translate(x, y);
    const s = r / 24;
    ctx.scale(s, s);
    const coat = who === 'Montana' ? '#c5b293' : who === 'Nebraska' ? '#2c2727' : '#292c30';
    const ink = who === 'Montana' ? '#4a3a2f' : '#242b2d';
    // Ears
    ctx.fillStyle = coat; ctx.strokeStyle = ink; ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-19, -8); ctx.lineTo(-22, -29); ctx.lineTo(-7, -18);
    ctx.moveTo(19, -8); ctx.lineTo(22, -29); ctx.lineTo(7, -18);
    ctx.fill(); ctx.stroke();
    oval(ctx, 0, 0, 22, 19, coat, ink, 2.2);
    if (who === 'Tom') {
      // White muzzle + wedges beside black bridge + left-side black mustache (viewer's left!)
      ctx.fillStyle = '#fbf4e6';
      ctx.beginPath();
      ctx.moveTo(-20, 4); ctx.lineTo(-7, -2); ctx.lineTo(-4, 4); ctx.lineTo(4, 4);
      ctx.lineTo(7, -2); ctx.lineTo(20, 4); ctx.quadraticCurveTo(16, 19, 0, 19);
      ctx.quadraticCurveTo(-16, 19, -20, 4); ctx.fill();
      oval(ctx, -4.5, 8.5, 4.2, 2.6, '#222428');
      oval(ctx, 0, 5.5, 3, 2, '#1f2125');
    } else if (who === 'Montana') {
      ctx.strokeStyle = '#3d3228'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(-5, -16); ctx.lineTo(-3, -7); ctx.moveTo(5, -16); ctx.lineTo(3, -7); ctx.stroke();
      oval(ctx, 0, 8, 12, 8, '#f5ebd8');
      oval(ctx, 0, 5.5, 3.2, 2.2, '#cc745a', '#4a3a2f', 1);
    } else {
      // Nebraska: golden blaze on viewer's RIGHT of nose bridge, right brow & right chin tip!
      ctx.fillStyle = '#ebb061';
      ctx.beginPath(); ctx.ellipse(2.5, -2, 3.2, 10, 0.05, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(10, -11, 5.5, 3.2, 0.15, 0, Math.PI * 2); ctx.fill();
      oval(ctx, 3, 13, 4, 2.5, '#fae5ba');
      oval(ctx, 0, 5.5, 2.8, 2, '#221e1f');
    }
    const eyeCol = who === 'Montana' ? '#9bc084' : who === 'Nebraska' ? '#a8c8a2' : '#bdd178';
    oval(ctx, -9, -4, 4.2, 3.5, eyeCol, '#202222', 1.1);
    oval(ctx, 9, -4, 4.2, 3.5, eyeCol, '#202222', 1.1);
    oval(ctx, -9, -4, 1.5, 2.6, '#1b1f20');
    oval(ctx, 9, -4, 1.5, 2.6, '#1b1f20');
    ctx.restore();
  }

  function fallbackCatBody(ctx, who) {
    const coat = who === 'Montana' ? '#c2af90' : who === 'Nebraska' ? '#2c2727' : '#292c30';
    const ink = who === 'Montana' ? '#4a3a2f' : '#242b2d';
    if (who === 'Tom') {
      oval(ctx, 4, -26, 26, 15, coat, ink, 2.2);
      oval(ctx, -14, -22, 11, 14, '#fbf4e6');
      for (const px of [-20, -4, 14, 26]) oval(ctx, px, -4, 6, 4, '#fbf4e6', ink, 1.5);
      fallbackCatHead(ctx, 'Tom', -15, -54, 22);
    } else {
      oval(ctx, 0, -28, 20, 26, coat, ink, 2.2);
      if (who === 'Nebraska') oval(ctx, 1, -34, 11, 11, '#ebb061');
      oval(ctx, -7, -3, 6.5, 3.8, coat, ink, 1.5);
      oval(ctx, 7, -3, 6.5, 3.8, who === 'Nebraska' ? '#f2c275' : coat, ink, 1.5);
      fallbackCatHead(ctx, who, 0, -64, 22);
    }
  }

  function drawLidarTurret(ctx, x, y, sc, t) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(sc, sc);
    // Soft shadow under raised LiDAR puck
    oval(ctx, 0, 2.5, 13.5, 4.6, 'rgba(16, 20, 24, 0.34)');
    // Cylindrical dark charcoal turret walls
    ctx.fillStyle = '#31393e';
    ctx.strokeStyle = '#20262a';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-12.5, -5);
    ctx.lineTo(-12.5, 1.2);
    ctx.ellipse(0, 1.2, 12.5, 4.2, 0, Math.PI, 0, true);
    ctx.lineTo(12.5, -5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Sunlit top cap
    const capG = ctx.createLinearGradient(-12, -8, 12, -2);
    capG.addColorStop(0, '#636d72');
    capG.addColorStop(0.55, '#464f54');
    capG.addColorStop(1, '#2f363a');
    oval(ctx, 0, -5, 12.5, 4.2, capG, '#20262a', 1.3);
    oval(ctx, 0, -5, 6.5, 2.0, '#363f44');
    // Subtle pulsing ice-blue indicator LEDs right in front of turret (frozen at t === 0)
    const pulse = t ? (0.72 + 0.28 * Math.sin(t * 3.2)) : 0.82;
    ctx.globalAlpha = pulse;
    for (const [lx, ly] of [[2, 7.2], [11, 5.8]]) {
      const g = ctx.createRadialGradient(lx, ly, 0.4, lx, ly, 4.2);
      g.addColorStop(0, 'rgba(182, 246, 255, 0.95)');
      g.addColorStop(1, 'rgba(116, 210, 232, 0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(lx, ly, 4.2, 0, Math.PI * 2); ctx.fill();
      oval(ctx, lx, ly, 1.5, 0.85, '#ebfdff');
    }
    ctx.restore();
  }

  function drawVacuumDeck(ctx, x, y, w, h, t) {
    const img = getImg('aspirador');
    if (img) {
      ctx.drawImage(img, x - w * 0.5, y - h * 0.82, w, h);
    } else {
      ctx.save();
      ctx.translate(x, y);
      oval(ctx, 0, -10, w * 0.45, h * 0.28, '#8a9191', '#293236', 2);
      oval(ctx, 0, -16, w * 0.45, h * 0.26, '#3c4449', '#293236', 2);
      ctx.restore();
    }
    // Live subtle LED shimmer overlay when animated (frozen at t === 0)
    if (t) {
      const glow = 0.20 + 0.18 * Math.sin(t * 3.4);
      ctx.save();
      ctx.globalAlpha = glow;
      ctx.fillStyle = '#9feef9';
      ctx.beginPath(); ctx.ellipse(x + w * 0.08, y - h * 0.34, w * 0.14, h * 0.10, 0, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
  }

  // Draw individual cat sprite with subtle, non-mirroring storybook liveliness when t !== 0
  function drawSoloCat(ctx, who, t, opts) {
    const closeup = Boolean(opts?.closeup);
    const live = t !== 0;

    if (closeup) {
      const key = who === 'Montana' ? 'montanaRetrato' : who === 'Nebraska' ? 'nebraskaRetrato' : 'tomRetrato';
      const img = getImg(key);
      ctx.save();
      if (live) {
        const breath = 1 + Math.sin(t * 2.4) * 0.014;
        ctx.translate(0, -56);
        ctx.scale(breath, 2 - breath);
        ctx.rotate(Math.sin(t * 1.6) * 0.022);
        ctx.translate(0, 56);
      }
      if (img) {
        ctx.drawImage(img, -55, -110, 110, 110);
      } else {
        fallbackCatHead(ctx, who, 0, -56, 40);
      }
      ctx.restore();
      return;
    }

    const key = who === 'Montana' ? 'montanaCorpo' : who === 'Nebraska' ? 'nebraskaCorpo' : 'tomCorpo';
    const img = getImg(key);
    ctx.save();
    if (live) {
      if (who === 'Tom') {
        const trot = Math.abs(Math.sin(t * 4.2));
        const sway = Math.sin(t * 4.2) * 0.024;
        ctx.translate(0, -trot * 2.8);
        ctx.rotate(sway);
      } else {
        const phase = who === 'Nebraska' ? t + 0.9 : t;
        const breath = Math.sin(phase * 2.2) * 0.015;
        const tilt = Math.sin(phase * 1.45) * 0.022;
        ctx.scale(1 - breath * 0.6, 1 + breath);
        ctx.rotate(tilt);
      }
    }
    if (img) {
      // Bottom of paws sits at ~96.5% of the 360x360 sprite -> y+3 anchors paws right on y=0!
      const size = who === 'Tom' ? 98 : 96;
      ctx.drawImage(img, -size * 0.5, -size + 3.2, size, size);
    } else {
      fallbackCatBody(ctx, who);
    }
    ctx.restore();
  }

  function drawGatinhos(ctx, t, opts) {
    const closeup = Boolean(opts?.closeup);
    const live = t !== 0;

    if (closeup) {
      // Crisp 3-cat family badge inside #face (110x110): Montana & Nebraska over vacuum + Tom!
      const mon = getImg('montanaRetrato');
      const neb = getImg('nebraskaRetrato');
      const tom = getImg('tomRetrato');
      drawVacuumDeck(ctx, 10, -4, 82, 38, 0);
      if (mon) ctx.drawImage(mon, -36, -104, 56, 56);
      else fallbackCatHead(ctx, 'Montana', -8, -74, 20);
      if (neb) ctx.drawImage(neb, 4, -104, 54, 54);
      else fallbackCatHead(ctx, 'Nebraska', 31, -74, 20);
      if (tom) ctx.drawImage(tom, -54, -64, 60, 60);
      else fallbackCatHead(ctx, 'Tom', -24, -34, 21);
      return;
    }

    const hum = live ? Math.sin(t * 2.8) * 1.3 : 0;
    const tilt = live ? Math.sin(t * 1.7) * 0.016 : 0;

    // 1. Robot vacuum on the right (matching Photo 01!)
    ctx.save();
    ctx.translate(20, hum);
    // Subtle soft air-glide shimmer beneath vacuum bumper when live (frozen at t === 0)
    if (live) {
      const breeze = 0.16 + 0.10 * Math.sin(t * 4.0);
      ctx.save();
      ctx.globalAlpha = breeze;
      oval(ctx, 0, 1, 52, 9, '#fff2c2');
      ctx.restore();
    }
    drawVacuumDeck(ctx, 0, 2, 102, 48, t);

    // 2. Montana sitting on LEFT of vacuum, Nebraska sitting on RIGHT (exact Photo 01 layout!)
    const mon = getImg('montanaCorpo');
    const neb = getImg('nebraskaCorpo');

    // Soft contact shadows on top of vacuum lid
    oval(ctx, -18, -20, 17, 4.5, 'rgba(16, 20, 24, 0.30)');
    oval(ctx, 18, -20, 17, 4.5, 'rgba(16, 20, 24, 0.30)');

    ctx.save();
    ctx.translate(-17, -19);
    if (live) ctx.rotate(tilt);
    if (mon) ctx.drawImage(mon, -33, -64, 66, 66);
    else { ctx.scale(0.68, 0.68); fallbackCatBody(ctx, 'Montana'); }
    ctx.restore();

    ctx.save();
    ctx.translate(19, -19);
    if (live) ctx.rotate(-tilt * 0.9);
    if (neb) ctx.drawImage(neb, -33, -64, 66, 66);
    else { ctx.scale(0.68, 0.68); fallbackCatBody(ctx, 'Nebraska'); }
    ctx.restore();

    // 3. Raised LiDAR turret puck cleanly in front of Montana & Nebraska's paws (Photo 01!)
    drawLidarTurret(ctx, 2, -14, 1.0, t);
    ctx.restore();

    // 4. Tom walking happily alongside on foot on the left!
    const tom = getImg('tomCorpo');
    ctx.save();
    const tomBob = live ? Math.abs(Math.sin(t * 4.4)) * 2.6 : 0;
    const tomSway = live ? Math.sin(t * 4.4) * 0.028 : 0;
    ctx.translate(-46, 1 - tomBob);
    ctx.rotate(tomSway);
    if (tom) ctx.drawImage(tom, -37, -72, 74, 74);
    else { ctx.scale(0.72, 0.72); fallbackCatBody(ctx, 'Tom'); }
    ctx.restore();
  }

  function drawCarona(ctx, t, opts) {
    const closeup = Boolean(opts?.closeup);
    const live = t !== 0;

    if (closeup) {
      // Adorable close-up for #face: Nebraska peeking over Tom's shoulder!
      const tom = getImg('tomRetrato');
      const neb = getImg('nebraskaRetrato');
      if (neb) ctx.drawImage(neb, -4, -112, 62, 62);
      else fallbackCatHead(ctx, 'Nebraska', 26, -80, 22);
      if (tom) ctx.drawImage(tom, -56, -80, 78, 78);
      else fallbackCatHead(ctx, 'Tom', -18, -42, 28);
      return;
    }

    const tom = getImg('tomCorpo');
    const neb = getImg('nebraskaCorpo');
    const stepBob = live ? Math.abs(Math.sin(t * 4.2)) * 2.4 : 0;
    const stepSway = live ? Math.sin(t * 4.2) * 0.022 : 0;

    ctx.save();
    ctx.translate(0, -stepBob);
    ctx.rotate(stepSway);

    // 1. Tom walking cheerfully (head on left, plush arched back spanning x ~ +4..+32!)
    if (tom) ctx.drawImage(tom, -49, -95, 98, 98);
    else fallbackCatBody(ctx, 'Tom');

    // 2. Nebraska perched securely right on Tom's plush back (tightly synced to Tom's stride!)
    const nebBob = live ? Math.sin(t * 4.2 - 0.35) * 0.55 : 0;
    const nebTilt = live ? Math.sin(t * 2.1) * 0.020 : 0;
    // Soft grounded shadow on Tom's black fur under Nebraska's paws
    oval(ctx, 13, -44, 15.5, 4.4, 'rgba(14, 16, 18, 0.38)');
    ctx.save();
    ctx.translate(13, -42 + nebBob);
    ctx.rotate(nebTilt);
    if (neb) ctx.drawImage(neb, -29, -56, 58, 58);
    else { ctx.scale(0.60, 0.60); fallbackCatBody(ctx, 'Nebraska'); }
    ctx.restore();

    ctx.restore();
  }

  function drawTomColo(ctx, t, opts) {
    const closeup = Boolean(opts?.closeup);
    const live = t !== 0;

    if (closeup) {
      drawSoloCat(ctx, 'Tom', t, opts);
      return;
    }

    const img = getImg('tomColo');
    ctx.save();
    if (live) {
      // Gentle cozy purring breath when t !== 0 (frozen in Minimal Motion)
      const purr = Math.sin(t * 2.5);
      ctx.scale(1 + purr * 0.015, 1 - purr * 0.014);
    }
    if (img) {
      ctx.drawImage(img, -48, -77, 96, 80);
    } else {
      oval(ctx, 8, -22, 34, 17, '#292c30', '#242b2d', 2);
      oval(ctx, -18, -10, 14, 7, '#fbf4e6', '#242b2d', 1.6);
      fallbackCatHead(ctx, 'Tom', -16, -42, 20);
    }
    // Delicate warm purr shimmer curves above Tom's back when animated
    if (live) {
      const p = (t * 0.8) % 1;
      ctx.globalAlpha = Math.sin(p * Math.PI) * 0.55;
      ctx.strokeStyle = '#fff0b2';
      ctx.lineWidth = 1.6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(16, -54 - p * 8, 5, -2.3, -0.8);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawCat(ctx, x, y, s = 1, name = 'Tom', t = 0, opts) {
    if (!ctx) return false;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    let ok = true;
    if (name === 'Tom') {
      drawSoloCat(ctx, 'Tom', t, opts);
    } else if (name === 'Montana') {
      drawSoloCat(ctx, 'Montana', t, opts);
    } else if (name === 'Nebraska') {
      drawSoloCat(ctx, 'Nebraska', t, opts);
    } else if (name === 'Gatinhos' || name === 'Brásca') {
      drawGatinhos(ctx, t, opts);
    } else if (name === 'Carona') {
      drawCarona(ctx, t, opts);
    } else if (name === 'TomColo') {
      drawTomColo(ctx, t, opts);
    } else {
      ok = false;
    }
    ctx.restore();
    return ok;
  }

  // --- Trail & Forest Props (leaf, rock, log, palm, tree, fern, bush, flower) ---
  function drawPropFallback(ctx, kind, t) {
    if (kind === 'leaf') {
      if (t) ctx.rotate(Math.sin(t * 3) * 0.065);
      const g = ctx.createLinearGradient(-20, -48, 22, 0);
      g.addColorStop(0, '#d9ef62'); g.addColorStop(0.5, '#59be5a'); g.addColorStop(1, '#1f7b52');
      ctx.fillStyle = g; ctx.strokeStyle = '#1e4234'; ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(-6, -2); ctx.quadraticCurveTo(-26, -14, -20, -34);
      ctx.quadraticCurveTo(-12, -48, 20, -52); ctx.quadraticCurveTo(22, -24, 10, -10);
      ctx.quadraticCurveTo(2, -1, -6, -2); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = '#eef8a6'; ctx.lineWidth = 2.0;
      ctx.beginPath(); ctx.moveTo(-6, -2); ctx.quadraticCurveTo(4, -26, 17, -48); ctx.stroke();
      return true;
    }
    if (kind === 'rock') {
      ctx.fillStyle = '#8b948e'; ctx.strokeStyle = '#33403d'; ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(-40, -4); ctx.quadraticCurveTo(-40, -28, -14, -40);
      ctx.quadraticCurveTo(14, -44, 34, -24); ctx.quadraticCurveTo(42, -10, 36, -2);
      ctx.lineTo(-34, -2); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#7cb868';
      ctx.beginPath(); ctx.ellipse(-6, -32, 22, 9, -0.15, 0, Math.PI * 2); ctx.fill();
      return true;
    }
    if (kind === 'log') {
      ctx.fillStyle = '#8e5a36'; ctx.strokeStyle = '#422f24'; ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.roundRect(-38, -32, 70, 30, 10); ctx.fill(); ctx.stroke();
      oval(ctx, 29, -17, 11, 15, '#e9c182', '#422f24', 2.4);
      oval(ctx, 29, -17, 5.5, 8, null, '#9c6a3f', 1.4);
      return true;
    }
    if (kind === 'bush') {
      oval(ctx, 0, -24, 38, 24, '#4d966c', '#295443', 2.2);
      oval(ctx, -14, -30, 20, 15, '#7cc078');
      oval(ctx, -12, -26, 4, 4, '#f6a89b');
      oval(ctx, 12, -32, 3.8, 3.8, '#fbe28c');
      return true;
    }
    if (kind === 'tree') {
      ctx.fillStyle = '#8c5d3c'; ctx.strokeStyle = '#463024'; ctx.lineWidth = 2.4;
      ctx.fillRect(-10, -72, 20, 72); ctx.strokeRect(-10, -72, 20, 72);
      oval(ctx, 0, -96, 48, 38, '#4e9671', '#29483b', 2.4);
      oval(ctx, -14, -108, 28, 22, '#95ca7d');
      return true;
    }
    return false;
  }

  function drawProp(ctx, x, y, s = 1, kind = 'rock', t = 0) {
    if (!ctx) return false;
    const handled = kind === 'leaf' || kind === 'rock' || kind === 'log' ||
      kind === 'palm' || kind === 'tree' || kind === 'fern' || kind === 'bush' || kind === 'flower';
    if (!handled) return false;

    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    const img = getImg(kind);
    if (img) {
      if (kind === 'leaf') {
        // High-contrast collectible leaf with inviting warm halo & delicate star glint (frozen at t === 0)
        const pulse = t ? (1 + Math.sin(t * 2.8) * 0.04) : 1;
        if (t) ctx.rotate(Math.sin(t * 2.6) * 0.065);
        ctx.save();
        ctx.globalAlpha = t ? (0.36 + 0.14 * Math.sin(t * 3.1)) : 0.30;
        const glow = ctx.createRadialGradient(0, -28, 4, 0, -28, 38);
        glow.addColorStop(0, '#fff6b2');
        glow.addColorStop(0.55, 'rgba(255, 244, 168, 0.36)');
        glow.addColorStop(1, 'rgba(255, 244, 168, 0)');
        ctx.fillStyle = glow;
        ctx.beginPath(); ctx.arc(0, -28, 38, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
        const sz = 62 * pulse;
        ctx.drawImage(img, -sz * 0.5, -sz + 4, sz, sz);
        // Subtle sunlit sparkle dot near upper-left dewdrop when animated (frozen at t === 0)
        if (t) {
          const sp = 0.45 + 0.55 * Math.pow(0.5 + 0.5 * Math.sin(t * 3.8), 2);
          ctx.save();
          ctx.globalAlpha = sp * 0.85;
          ctx.translate(-7, -37);
          ctx.fillStyle = '#fffbe0';
          ctx.beginPath();
          ctx.moveTo(0, -5.5); ctx.quadraticCurveTo(0.8, -0.8, 5.5, 0);
          ctx.quadraticCurveTo(0.8, 0.8, 0, 5.5); ctx.quadraticCurveTo(-0.8, 0.8, -5.5, 0);
          ctx.quadraticCurveTo(-0.8, -0.8, 0, -5.5);
          ctx.fill();
          ctx.restore();
        }
      } else if (kind === 'rock') {
        // Grounded mossy boulder — bottom of stone sits at 93% of 300x256
        ctx.drawImage(img, -48, -76, 96, 82);
      } else if (kind === 'log') {
        // Grounded fallen forest log — bottom of bark sits at 93% of 300x256
        ctx.drawImage(img, -50, -79, 100, 85);
      } else if (kind === 'palm') {
        ctx.drawImage(img, -96, -184, 192, 194);
      } else if (kind === 'tree') {
        ctx.drawImage(img, -88, -184, 176, 188);
      } else if (kind === 'fern') {
        ctx.drawImage(img, -44, -66, 88, 70);
      } else if (kind === 'bush') {
        ctx.drawImage(img, -48, -70, 96, 74);
      } else if (kind === 'flower') {
        ctx.drawImage(img, -28, -52, 56, 56);
      }
      ctx.restore();
      return true;
    }

    // Immediate gouache fallback while WebPs decode (return false for legacy art.js palm/fern/flower)
    const drew = drawPropFallback(ctx, kind, t);
    ctx.restore();
    return drew;
  }

  // Trigger non-blocking preload immediately when module loads
  preload();

  window.SerenoCatsProps = { drawCat, drawProp, preload };
})();
