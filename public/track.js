/* Illustrated gouache forest & continuous journey track renderer.
 * Preserves window.dinoTrackPoint(w, h, z, lane) projection identically!
 * Delegates continuous traveling margins (quintal -> floresta -> lago, dia/tarde/noite,
 * calor/frio, natal/carnaval, capivara & passaro) to window.SerenoWorld when loaded,
 * eliminating the static-margin treadmill while keeping camera & horizon calm.
 */
(() => {
  'use strict';

  const TAU = Math.PI * 2;
  const mod = (n, span) => ((n % span) + span) % span;
  const lerp = (a, b, n) => a + (b - a) * n;

  // PRESERVED IDENTICALLY: projection & 3-lane track geometry
  function project(w, h, z, lane) {
    const depth = Math.max(0, z);
    const grow = 0.13 * depth + 0.87 * Math.pow(depth, 1.58);
    const hzn = h * 0.305;
    const y = hzn + (h * 0.85 - hzn) * Math.pow(depth, 1.62);
    const breadth = Math.min(w * 0.46, h * 0.70);
    const half = lerp(Math.min(w * 0.019, h * 0.025), breadth, grow);
    const x = w * 0.5 + Math.sin(Math.min(1, depth) * Math.PI) * Math.min(w, h) * 0.025;
    return {
      x: x + lane * half * (2 / 3),
      y,
      scale: Math.min(w * 0.00215, h * 0.00188) * (0.046 + grow * 0.954)
    };
  }

  function ellipse(c, x, y, rx, ry, fill, angle = 0) {
    if (rx <= 0 || ry <= 0) return;
    c.fillStyle = fill;
    c.beginPath();
    c.ellipse(x, y, rx, ry, angle, 0, TAU);
    c.fill();
  }

  // Subtle warm filtered sunlight shafts (fades gently at dusk/night, frozen in minimal mode)
  function drawFilteredSunlight(c, w, h, time, minimal, daylight) {
    if (daylight <= 0.05) return;
    const breath = minimal ? 0.5 : (0.5 + 0.5 * Math.sin(time * 0.55));
    const baseAlpha = (0.036 + breath * 0.024) * daylight;
    c.save();
    for (const [xTop, xBot, spread, phase] of [
      [w * 0.14, w * 0.34, w * 0.11, 0],
      [w * 0.44, w * 0.66, w * 0.13, 1.8],
      [w * 0.72, w * 0.94, w * 0.10, 3.3]
    ]) {
      const localA = minimal
        ? baseAlpha
        : (0.030 + 0.028 * (0.5 + 0.5 * Math.sin(time * 0.48 + phase))) * daylight;
      const g = c.createLinearGradient(xTop, 0, xBot, h * 0.76);
      g.addColorStop(0, 'rgba(255, 240, 178, ' + (localA * 1.2).toFixed(3) + ')');
      g.addColorStop(0.55, 'rgba(255, 240, 178, ' + (localA * 0.5).toFixed(3) + ')');
      g.addColorStop(1, 'rgba(255, 240, 178, 0)');
      c.fillStyle = g;
      c.beginPath();
      c.moveTo(xTop - spread * 0.45, 0);
      c.lineTo(xTop + spread * 0.45, 0);
      c.lineTo(xBot + spread * 0.85, h * 0.76);
      c.lineTo(xBot - spread * 0.85, h * 0.76);
      c.closePath();
      c.fill();
    }
    c.restore();
  }

  // Gentle sand marks tied deterministically to distance (frozen in minimal mode to calm ground flicker; freeze on pause!)
  function drawSandMarks(c, w, h, distance, nightMix, minimal) {
    const travel = minimal ? 0 : (distance * 0.009);
    const darkMark = nightMix > 0.5 ? 'rgba(66, 78, 92, 0.18)' : 'rgba(140, 102, 76, 0.14)';
    const lightMark = nightMix > 0.5 ? 'rgba(232, 242, 255, 0.22)' : 'rgba(255, 231, 193, 0.29)';
    for (let i = 0; i < 9; i++) {
      const depth = mod(travel + i * 0.1097, 0.99);
      const lane = mod(i * 0.8661, 2.32) - 1.16;
      const p = project(w, h, depth, lane);
      const fade = Math.min(1, depth / 0.18, (0.99 - depth) / 0.29);
      c.globalAlpha = fade;
      ellipse(c, p.x, p.y, (2.2 + (i % 3)) * p.scale, 1.1 * p.scale, i % 2 ? darkMark : lightMark);
    }
    c.globalAlpha = 1;
  }

  // Minimal fallback backdrop if world-journey.js hasn't loaded yet
  function drawFallbackBackdrop(c, w, h) {
    const sky = c.createLinearGradient(0, 0, 0, h * 0.42);
    sky.addColorStop(0, '#78cfd2'); sky.addColorStop(0.55, '#b8e3d0'); sky.addColorStop(1, '#f8d5a2');
    c.fillStyle = sky; c.fillRect(0, 0, w, h * 0.46);
    const ground = c.createLinearGradient(0, h * 0.28, 0, h);
    ground.addColorStop(0, '#8bc17f'); ground.addColorStop(0.4, '#6bae7d'); ground.addColorStop(1, '#3b7968');
    c.fillStyle = ground; c.fillRect(0, h * 0.29, w, h * 0.72);
    c.beginPath();
    for (let i = 0; i <= 24; i++) {
      const pt = project(w, h, lerp(0, 1.34, i / 24), -1.52);
      if (i === 0) c.moveTo(pt.x, pt.y); else c.lineTo(pt.x, pt.y);
    }
    for (let i = 24; i >= 0; i--) {
      const pt = project(w, h, lerp(0, 1.34, i / 24), 1.52);
      c.lineTo(pt.x, pt.y);
    }
    c.closePath(); c.fillStyle = '#e8c28d'; c.fill();
  }

  function draw(c, w, h, distance = 0, time = 0, art, minimal = false) {
    if (!(w > 0 && h > 0)) return;
    c.save();
    const host = typeof window !== 'undefined' ? window : globalThis;
    const world = host.SerenoWorld || null;
    const homeMode = distance === 0;

    if (world && typeof world.drawBackdrop === 'function') {
      const st = world.drawBackdrop(c, w, h, distance, minimal ? 0 : time, minimal, project);
      // Soft ground travel cues along the 3-lane dirt surface
      drawSandMarks(c, w, h, distance, st.nightMix, minimal);
      // Real traveling roadside trees, fences, gates, reeds, lake animals & festival landmarks!
      world.drawRoadsideProps(c, w, h, distance, minimal ? 0 : time, art, minimal, project, st, { homeMode });
      // Subtle warm sunlight shafts (frozen in minimal mode, fades out at night)
      drawFilteredSunlight(c, w, h, minimal ? 0 : time, minimal, st.dayMix + st.duskMix * 0.5);

      // Delicate upper-valley sunlit pollen motes (strictly disabled in minimal mode or night!)
      if (!minimal && st.dayMix > 0.25) {
        const m = Math.min(w, h);
        for (let i = 0; i < 6; i++) {
          const bx = w * (0.12 + ((i * 0.163) % 0.78));
          const by = h * (0.21 + (i % 3) * 0.064);
          const mx = bx + Math.sin(time * (0.34 + i * 0.05) + i * 1.9) * m * 0.015;
          const my = by + Math.cos(time * (0.28 + i * 0.04) + i * 1.3) * m * 0.009;
          const a = (0.14 + 0.16 * (0.5 + 0.5 * Math.sin(time * 0.9 + i * 2.1))) * st.dayMix;
          const r = m * (0.0024 + (i % 2) * 0.0011);
          c.globalAlpha = a;
          ellipse(c, mx, my, r * 2.1, r * 2.1, 'rgba(255, 240, 178, 0.42)');
          ellipse(c, mx, my, r, r, '#fff9d6');
        }
        c.globalAlpha = 1;
      }
    } else {
      drawFallbackBackdrop(c, w, h);
      drawSandMarks(c, w, h, distance, 0, minimal);
    }

    c.restore();
  }

  const host = typeof window !== 'undefined' ? window : globalThis;
  host.dinoTrackPoint = project;
  host.drawDinoTrack = draw;
})();
