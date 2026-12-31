(() => {
  'use strict';

  const ART_W = 1920;
  const ART_H = 1080;
  // Normalized anchor positions matching cover.jpg composition
  const PORTAL_ANCHOR = { x: 0.422, y: 0.495 };
  const PRISM_ANCHOR = { x: 0.79, y: 0.502 };

  const reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  let inEngine = typeof window.wallpaperRegisterAudioListener === 'function' ||
    typeof window.wallpaperRegisterMediaStatusListener === 'function' ||
    /WallpaperEngine/i.test(navigator.userAgent);
  let paused = false, pending = 0, fps = 60, nextFrame = 0, video = null;
  const suspended = () => paused || document.hidden;
  const state = {
    parallax: !reducedMotion,
    particles: true,
    formulas: true,
    clock: false,
    panelOpen: false
  };

  // DOM references
  const stage = document.getElementById('stage');
  const artworkWrap = document.getElementById('artwork-wrap');
  const artworkEl = document.getElementById('artwork');
  const canvas = document.getElementById('fx-canvas');
  const ctx = canvas.getContext('2d');

  const controlShell = document.getElementById('control-shell');
  const controlToggle = document.getElementById('control-toggle');
  const controlPanel = document.getElementById('control-panel');
  const btnParallax = document.getElementById('toggle-parallax');
  const btnParticles = document.getElementById('toggle-particles');
  const btnFormulas = document.getElementById('toggle-formulas');
  const btnClock = document.getElementById('toggle-clock');
  const btnFullscreen = document.getElementById('toggle-fullscreen');
  const fullscreenLabel = document.getElementById('fullscreen-label');

  const glassClock = document.getElementById('glass-clock');
  const clockHm = document.getElementById('clock-hm');
  const clockSec = document.getElementById('clock-sec');
  const clockDate = document.getElementById('clock-date');
  const clockWeek = document.getElementById('clock-week');

  // Viewport & DPR metrics
  let vw = window.innerWidth;
  let vh = window.innerHeight;
  let dpr = Math.min(window.devicePixelRatio || 1, 2);

  // Pointer normalized coordinates [-1, 1] and viewport pixels
  const pointer = {
    tx: 0,
    ty: 0,
    cx: 0,
    cy: 0,
    px: vw * 0.5,
    py: vh * 0.5,
    vx: 0,
    vy: 0,
    active: false,
    lastMove: -10000
  };

  // Smoothed parallax state
  const view = {
    rx: 0,
    ry: 0,
    tx: 0,
    ty: 0,
    scale: 1.032
  };

  // Utilities
  function rand(min, max) {
    return min + Math.random() * (max - min);
  }

  function clamp(v, min, max) {
    return v < min ? min : v > max ? max : v;
  }

  function resize() {
    vw = window.innerWidth;
    vh = window.innerHeight;
    const fx = state.particles || state.formulas;
    canvas.style.display = fx ? 'block' : 'none';
    dpr = fx ? Math.min(window.devicePixelRatio || 1, 2,
      Math.sqrt(8294400 / Math.max(1, vw * vh))) : 0;
    if (!fx) {
      canvas.width = canvas.height = 1;
      return;
    }
    canvas.width = Math.max(1, Math.floor(vw * dpr));
    canvas.height = Math.max(1, Math.floor(vh * dpr));
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  // Compute object-fit: cover mapped box for the artwork so canvas anchors match the image
  function getArtworkRect() {
    const posX = vw <= 720 ? 0.62 : 0.54;
    const posY = vw <= 720 ? 0.45 : 0.46;
    const frameW = vw * (state.parallax ? 1.08 : 1);
    const frameH = vh * (state.parallax ? 1.08 : 1);
    const frameLeft = (vw - frameW) / 2;
    const frameTop = (vh - frameH) / 2;

    const imgAspect = ART_W / ART_H;
    const boxAspect = frameW / frameH;
    let drawW;
    let drawH;

    if (boxAspect > imgAspect) {
      drawW = frameW;
      drawH = frameW / imgAspect;
    } else {
      drawH = frameH;
      drawW = frameH * imgAspect;
    }

    const offsetX = frameLeft + (frameW - drawW) * posX + view.tx * 0.92;
    const offsetY = frameTop + (frameH - drawH) * posY + view.ty * 0.92;

    return {
      x: offsetX,
      y: offsetY,
      w: drawW,
      h: drawH
    };
  }

  // ---------------- Particles & Prism Shimmer ----------------
  const HEX_PALETTE = [
    [159, 240, 224], // mint cyan
    [245, 216, 150], // starlight gold
    [194, 168, 255], // luminous violet
    [240, 167, 209], // soft prism rose
    [152, 208, 255]  // ice blue
  ];

  const haloParticles = [];
  const hexPrisms = [];
  const twinkles = [];
  const cursorSparks = [];

  function initParticles() {
    haloParticles.length = 0;
    hexPrisms.length = 0;
    twinkles.length = 0;

    // Orbital & drifting golden-violet particles centered around the starlight halo
    const haloCount = vw < 720 ? 48 : 82;
    for (let i = 0; i < haloCount; i++) {
      const band = Math.random();
      haloParticles.push({
        angle: rand(0, Math.PI * 2),
        radius: band < 0.58 ? rand(0.055, 0.165) : rand(0.165, 0.42),
        speed: (band < 0.58 ? rand(0.09, 0.24) : rand(0.03, 0.085)) * (Math.random() < 0.25 ? -1 : 1),
        radialDrift: rand(-0.008, 0.008),
        size: band < 0.58 ? rand(1.1, 3.0) : rand(0.9, 2.4),
        phase: rand(0, Math.PI * 2),
        hueType: Math.random(), // <0.52 gold, <0.82 violet, else rose/cyan
        alpha: rand(0.32, 0.88),
        depth: rand(0.4, 1.35)
      });
    }

    // Iridescent floating hexagonal prism facets (echoing the held crystal & C60 motif)
    const hexCount = vw < 720 ? 11 : 19;
    for (let i = 0; i < hexCount; i++) {
      const nearPrism = i < Math.floor(hexCount * 0.58);
      const colorA = HEX_PALETTE[Math.floor(Math.random() * HEX_PALETTE.length)];
      const colorB = HEX_PALETTE[(Math.floor(Math.random() * (HEX_PALETTE.length - 1)) + 1) % HEX_PALETTE.length];
      hexPrisms.push({
        nearPrism,
        ax: nearPrism ? PRISM_ANCHOR.x + rand(-0.14, 0.14) : rand(0.06, 0.94),
        ay: nearPrism ? PRISM_ANCHOR.y + rand(-0.22, 0.22) : rand(0.1, 0.88),
        radius: nearPrism ? rand(9, 24) : rand(10, 28),
        rot: rand(0, Math.PI * 2),
        rotSpeed: rand(-0.18, 0.18),
        driftX: rand(8, 26),
        driftY: rand(10, 28),
        speedX: rand(0.22, 0.52),
        speedY: rand(0.2, 0.48),
        phase: rand(0, Math.PI * 2),
        colorA,
        colorB,
        baseAlpha: nearPrism ? rand(0.18, 0.4) : rand(0.09, 0.24),
        depth: rand(0.65, 1.55)
      });
    }

    // Ambient cosmic 4-point star twinkles
    const twinkleCount = vw < 720 ? 22 : 36;
    for (let i = 0; i < twinkleCount; i++) {
      twinkles.push({
        x: rand(0.03, 0.97),
        y: rand(0.04, 0.94),
        size: rand(3.5, 9.5),
        phase: rand(0, Math.PI * 2),
        speed: rand(0.7, 1.9),
        gold: Math.random() < 0.62,
        depth: rand(0.3, 1.0)
      });
    }
  }

  function spawnCursorSpark(x, y) {
    if (!state.particles || cursorSparks.length > 42) return;
    const isGold = Math.random() < 0.55;
    const color = isGold
      ? [255, 224, 152]
      : HEX_PALETTE[Math.floor(Math.random() * HEX_PALETTE.length)];
    cursorSparks.push({
      x: x + rand(-8, 8),
      y: y + rand(-8, 8),
      vx: rand(-20, 20) + pointer.vx * 0.08,
      vy: rand(-28, 12) + pointer.vy * 0.06,
      life: 1,
      decay: rand(1.15, 2.1),
      size: rand(1.4, 3.6),
      color,
      hex: Math.random() < 0.28
    });
  }

  // ---------------- Translucent Riemann Zeta Formulas ----------------
  // Placed thoughtfully in open cosmic areas so Carbon's face/eyes stay completely clear
  const FORMULA_DEFS = [
    {
      id: 'dirichlet',
      type: 'dirichlet',
      nx: 0.145,
      ny: 0.295,
      size: 20,
      alpha: 0.34,
      depth: 0.72,
      color: '248, 226, 174',
      phase: 0.4,
      rot: -0.025
    },
    {
      id: 'euler',
      type: 'text',
      text: '∏ₚ (1 − p⁻ˢ)⁻¹',
      nx: 0.205,
      ny: 0.705,
      size: 18,
      alpha: 0.28,
      depth: 0.92,
      color: '234, 212, 255',
      phase: 1.7,
      rot: 0.018
    },
    {
      id: 'critical',
      type: 'text',
      text: 'Re(s) = ½',
      nx: 0.365,
      ny: 0.215,
      size: 19,
      alpha: 0.33,
      depth: 1.15,
      color: '255, 226, 162',
      phase: 2.5,
      rot: -0.015
    },
    {
      id: 'functional',
      type: 'text',
      text: 'ζ(s) = 2ˢ πˢ⁻¹ sin(πs/2) Γ(1−s) ζ(1−s)',
      nx: 0.225,
      ny: 0.145,
      size: 15,
      alpha: 0.25,
      depth: 0.56,
      color: '242, 220, 182',
      phase: 3.3,
      rot: -0.012
    },
    {
      id: 'zero1',
      type: 'text',
      text: 'ζ(½ + 14.134725i) = 0',
      nx: 0.355,
      ny: 0.815,
      size: 14,
      alpha: 0.24,
      depth: 1.24,
      color: '188, 228, 245',
      phase: 4.1,
      rot: 0.01
    },
    {
      id: 'basel',
      type: 'text',
      text: 'ζ(2) = π²/6',
      nx: 0.895,
      ny: 0.225,
      size: 17,
      alpha: 0.27,
      depth: 0.88,
      color: '204, 192, 255',
      phase: 5.0,
      rot: 0.025
    },
    {
      id: 'zero2',
      type: 'text',
      text: 'ρ = ½ + i·21.022040',
      nx: 0.885,
      ny: 0.775,
      size: 13.5,
      alpha: 0.22,
      depth: 1.05,
      color: '176, 242, 228',
      phase: 0.9,
      rot: -0.02
    }
  ];

  // ---------------- Drawing Helpers ----------------
  function drawHexPath(x, y, radius, rotation) {
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = rotation + (i * Math.PI) / 3;
      const px = x + Math.cos(a) * radius;
      const py = y + Math.sin(a) * radius;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
  }

  function drawFourPointStar(x, y, r, colorStr) {
    const inner = r * 0.22;
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      const rad = i % 2 === 0 ? r : inner;
      const px = x + Math.cos(a) * rad;
      const py = y + Math.sin(a) * rad;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fillStyle = colorStr;
    ctx.fill();
  }

  function drawPrismRefractionSweep(rect, t) {
    const px = rect.x + rect.w * PRISM_ANCHOR.x;
    const py = rect.y + rect.h * PRISM_ANCHOR.y;
    const scaleUnit = Math.min(rect.w, rect.h);
    const radius = scaleUnit * 0.16;

    // Soft rotating iridescent prism halo over the held crystal
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    ctx.translate(px, py);
    ctx.rotate(Math.sin(t * 0.28) * 0.18 - 0.35);

    const sweep = Math.sin(t * 0.72);
    const gx = sweep * radius * 0.75;
    const grad = ctx.createLinearGradient(gx - radius, -radius * 0.6, gx + radius, radius * 0.6);
    grad.addColorStop(0, 'rgba(159, 240, 224, 0)');
    grad.addColorStop(0.32, 'rgba(159, 240, 224, 0.13)');
    grad.addColorStop(0.5, 'rgba(255, 232, 178, 0.2)');
    grad.addColorStop(0.68, 'rgba(240, 167, 209, 0.13)');
    grad.addColorStop(1, 'rgba(185, 164, 255, 0)');

    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.ellipse(0, 0, radius * 1.15, radius * 0.62, 0, 0, Math.PI * 2);
    ctx.fill();

    // Crisp hairline hexagon refraction ring pulsing gently
    const ringAlpha = 0.13 + 0.08 * Math.sin(t * 1.15);
    const ringR = radius * (0.58 + 0.06 * Math.sin(t * 0.8));
    drawHexPath(0, 0, ringR, t * 0.16);
    const strokeGrad = ctx.createLinearGradient(-ringR, -ringR, ringR, ringR);
    strokeGrad.addColorStop(0, `rgba(159, 240, 224, ${ringAlpha})`);
    strokeGrad.addColorStop(0.5, `rgba(255, 234, 182, ${ringAlpha * 1.15})`);
    strokeGrad.addColorStop(1, `rgba(240, 167, 209, ${ringAlpha})`);
    ctx.strokeStyle = strokeGrad;
    ctx.lineWidth = 1.15;
    ctx.stroke();

    // Inner specular star glint at crystal face
    const glintAlpha = 0.28 + 0.35 * Math.pow(Math.max(0, Math.sin(t * 1.45)), 3);
    drawFourPointStar(
      Math.cos(t * 0.4) * radius * 0.08,
      Math.sin(t * 0.5) * radius * 0.06,
      radius * (0.09 + 0.06 * glintAlpha),
      `rgba(255, 250, 235, ${glintAlpha})`
    );
    ctx.restore();
  }

  function drawPortalOrbitalShimmer(rect, t) {
    const ox = rect.x + rect.w * PORTAL_ANCHOR.x;
    const oy = rect.y + rect.h * PORTAL_ANCHOR.y;
    const rBase = Math.min(rect.w, rect.h) * 0.165;

    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    ctx.translate(ox, oy);

    // Subtle pulsing golden halo glow
    const glowR = rBase * (1.28 + 0.05 * Math.sin(t * 0.95));
    const glow = ctx.createRadialGradient(0, 0, rBase * 0.12, 0, 0, glowR);
    glow.addColorStop(0, 'rgba(255, 242, 204, 0.18)');
    glow.addColorStop(0.45, 'rgba(255, 204, 122, 0.08)');
    glow.addColorStop(0.75, 'rgba(176, 146, 255, 0.05)');
    glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, glowR, 0, Math.PI * 2);
    ctx.fill();

    // Two delicate counter-rotating shimmer arcs
    for (let i = 0; i < 2; i++) {
      const rr = rBase * (i === 0 ? 0.92 : 1.18);
      const start = t * (i === 0 ? 0.24 : -0.17) + i * 2.1;
      const span = i === 0 ? 1.35 : 1.05;
      ctx.beginPath();
      ctx.arc(0, 0, rr, start, start + span);
      ctx.strokeStyle = i === 0
        ? 'rgba(255, 224, 152, 0.28)'
        : 'rgba(196, 174, 255, 0.22)';
      ctx.lineWidth = i === 0 ? 1.25 : 0.95;
      ctx.lineCap = 'round';
      ctx.stroke();
    }

    ctx.restore();
  }

  function renderParticles(rect, t, dt) {
    drawPortalOrbitalShimmer(rect, t);
    drawPrismRefractionSweep(rect, t);

    const ox = rect.x + rect.w * PORTAL_ANCHOR.x;
    const oy = rect.y + rect.h * PORTAL_ANCHOR.y;
    const scaleUnit = Math.min(rect.w, rect.h);

    ctx.save();
    ctx.globalCompositeOperation = 'screen';

    // Golden-violet starlight halo particles
    for (let i = 0; i < haloParticles.length; i++) {
      const p = haloParticles[i];
      p.angle += p.speed * dt;
      const rMod = p.radius + Math.sin(t * 0.6 + p.phase) * 0.015;
      const dist = rMod * scaleUnit * 1.12;
      let px = ox + Math.cos(p.angle) * dist + pointer.cx * 16 * p.depth;
      let py = oy + Math.sin(p.angle) * dist * 0.92 + pointer.cy * 12 * p.depth;

      // Subtle cursor repulsion/attraction ripple
      if (pointer.active) {
        const dx = px - pointer.px;
        const dy = py - pointer.py;
        const d2 = dx * dx + dy * dy;
        if (d2 < 180 * 180 && d2 > 1) {
          const d = Math.sqrt(d2);
          const push = (1 - d / 180) * 14;
          px += (dx / d) * push;
          py += (dy / d) * push;
        }
      }

      const flicker = 0.55 + 0.45 * Math.sin(t * 1.9 + p.phase);
      const a = p.alpha * flicker;
      let rgb;
      if (p.hueType < 0.52) rgb = '255, 222, 146';
      else if (p.hueType < 0.82) rgb = '192, 166, 255';
      else if (p.hueType < 0.92) rgb = '242, 168, 212';
      else rgb = '158, 240, 226';

      const g = ctx.createRadialGradient(px, py, 0, px, py, p.size * 3.1);
      g.addColorStop(0, `rgba(255, 252, 244, ${a})`);
      g.addColorStop(0.35, `rgba(${rgb}, ${a * 0.72})`);
      g.addColorStop(1, `rgba(${rgb}, 0)`);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(px, py, p.size * 3.1, 0, Math.PI * 2);
      ctx.fill();
    }

    // Floating iridescent hexagonal prisms
    for (let i = 0; i < hexPrisms.length; i++) {
      const h = hexPrisms[i];
      h.rot += h.rotSpeed * dt;
      const baseX = h.nearPrism ? rect.x + rect.w * h.ax : vw * h.ax;
      const baseY = h.nearPrism ? rect.y + rect.h * h.ay : vh * h.ay;
      let x = baseX + Math.sin(t * h.speedX + h.phase) * h.driftX + pointer.cx * 22 * h.depth;
      let y = baseY + Math.cos(t * h.speedY + h.phase * 1.3) * h.driftY + pointer.cy * 16 * h.depth;

      let proximityBoost = 0;
      if (pointer.active) {
        const dx = x - pointer.px;
        const dy = y - pointer.py;
        const dist = Math.hypot(dx, dy);
        if (dist < 170) {
          proximityBoost = (1 - dist / 170) * 0.34;
          x += (dx / (dist || 1)) * proximityBoost * 18;
          y += (dy / (dist || 1)) * proximityBoost * 14;
        }
      }

      const breath = 0.65 + 0.35 * Math.sin(t * 1.1 + h.phase);
      const a = Math.min(0.75, h.baseAlpha * breath + proximityBoost);
      const r = h.radius * (0.94 + 0.08 * Math.sin(t * 0.8 + h.phase));

      ctx.save();
      ctx.translate(x, y);
      drawHexPath(0, 0, r, h.rot);

      const grad = ctx.createLinearGradient(-r, -r, r, r);
      const [r1, g1, b1] = h.colorA;
      const [r2, g2, b2] = h.colorB;
      grad.addColorStop(0, `rgba(${r1}, ${g1}, ${b1}, ${a * 0.42})`);
      grad.addColorStop(0.5, `rgba(255, 250, 240, ${a * 0.14})`);
      grad.addColorStop(1, `rgba(${r2}, ${g2}, ${b2}, ${a * 0.38})`);
      ctx.fillStyle = grad;
      ctx.fill();

      ctx.strokeStyle = `rgba(${r1}, ${g1}, ${b1}, ${a * 0.92})`;
      ctx.lineWidth = 0.9 + proximityBoost * 1.1;
      ctx.stroke();

      // Inner facet highlight
      drawHexPath(0, 0, r * 0.56, -h.rot * 0.6);
      ctx.strokeStyle = `rgba(255, 248, 232, ${a * 0.35})`;
      ctx.lineWidth = 0.6;
      ctx.stroke();
      ctx.restore();
    }

    // Cosmic 4-point star twinkles
    for (let i = 0; i < twinkles.length; i++) {
      const s = twinkles[i];
      const wave = Math.sin(t * s.speed + s.phase);
      if (wave < 0.15) continue;
      const intensity = Math.pow((wave - 0.15) / 0.85, 2);
      const x = vw * s.x + pointer.cx * 10 * s.depth;
      const y = vh * s.y + pointer.cy * 8 * s.depth;
      const color = s.gold
        ? `rgba(255, 236, 186, ${intensity * 0.72})`
        : `rgba(214, 206, 255, ${intensity * 0.66})`;
      drawFourPointStar(x, y, s.size * (0.45 + 0.55 * intensity), color);
    }

    // Cursor micro-sparks
    for (let i = cursorSparks.length - 1; i >= 0; i--) {
      const sp = cursorSparks[i];
      sp.life -= sp.decay * dt;
      if (sp.life <= 0) {
        cursorSparks.splice(i, 1);
        continue;
      }
      sp.x += sp.vx * dt;
      sp.y += sp.vy * dt;
      const damping = Math.pow(0.96, 60 * dt);
      sp.vx *= damping;
      sp.vy *= damping;

      const [r, g, b] = sp.color;
      if (sp.hex) {
        drawHexPath(sp.x, sp.y, sp.size * (1.2 + (1 - sp.life) * 0.8), sp.life * 2.2);
        ctx.strokeStyle = `rgba(${r}, ${g}, ${b}, ${sp.life * 0.7})`;
        ctx.lineWidth = 0.9;
        ctx.stroke();
      } else {
        ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${sp.life * 0.8})`;
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, sp.size * sp.life, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    ctx.restore();
  }

  function renderFormulas(t) {
    const mobileScale = vw < 720 ? 0.68 : vw < 1100 ? 0.86 : 1;

    ctx.save();
    ctx.textBaseline = 'middle';

    for (let i = 0; i < FORMULA_DEFS.length; i++) {
      const f = FORMULA_DEFS[i];
      // Skip crowded outer formulas on narrow mobile viewports
      if (vw < 640 && (f.id === 'functional' || f.id === 'basel' || f.id === 'zero2')) continue;

      const baseX = vw * f.nx;
      const baseY = vh * f.ny;
      const floatX = Math.sin(t * 0.42 + f.phase) * 7;
      const floatY = Math.cos(t * 0.34 + f.phase * 1.4) * 9;

      // Cursor response: gentle magnetic parallax shift + soft illumination
      let hoverX = 0;
      let hoverY = 0;
      let hoverGlow = 0;
      if (pointer.active) {
        const dx = baseX - pointer.px;
        const dy = baseY - pointer.py;
        const dist = Math.hypot(dx, dy);
        if (dist < 240) {
          const factor = 1 - dist / 240;
          hoverGlow = factor * 0.28;
          hoverX = (-dx / (dist || 1)) * factor * 10;
          hoverY = (-dy / (dist || 1)) * factor * 8;
        }
      }

      const x = baseX + floatX + pointer.cx * 26 * f.depth + hoverX;
      const y = baseY + floatY + pointer.cy * 18 * f.depth + hoverY;
      const pulse = 0.84 + 0.16 * Math.sin(t * 0.65 + f.phase);
      const alpha = clamp(f.alpha * pulse + hoverGlow, 0, 0.78);
      const fontSize = Math.round(f.size * mobileScale);

      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(f.rot + Math.sin(t * 0.25 + f.phase) * 0.008);
      ctx.shadowColor = `rgba(${f.color}, ${alpha * 0.85})`;
      ctx.shadowBlur = 12 + hoverGlow * 28;
      ctx.fillStyle = `rgba(${f.color}, ${alpha})`;

      if (f.type === 'dirichlet') {
        // Stylized stacked summation: ζ(s) = Σ_{n=1}^∞ 1/nˢ
        ctx.textAlign = 'left';
        ctx.font = `italic ${fontSize}px "Cambria Math", "STIX Two Math", Georgia, "Times New Roman", serif`;
        ctx.fillText('ζ(s) =', -fontSize * 3.1, 0);

        ctx.font = `${Math.round(fontSize * 1.48)}px "Cambria Math", "STIX Two Math", Georgia, serif`;
        ctx.textAlign = 'center';
        ctx.fillText('Σ', fontSize * 0.35, fontSize * 0.04);

        ctx.font = `${Math.round(fontSize * 0.58)}px "Cambria Math", "STIX Two Math", Georgia, serif`;
        ctx.fillText('∞', fontSize * 0.35, -fontSize * 0.88);
        ctx.fillText('n=1', fontSize * 0.35, fontSize * 0.96);

        ctx.textAlign = 'left';
        ctx.font = `italic ${fontSize}px "Cambria Math", "STIX Two Math", Georgia, "Times New Roman", serif`;
        ctx.fillText('1/nˢ', fontSize * 1.08, 0);
      } else {
        ctx.textAlign = 'center';
        ctx.font = `italic ${fontSize}px "Cambria Math", "STIX Two Math", Georgia, "Times New Roman", serif`;
        ctx.fillText(f.text, 0, 0);
      }

      ctx.restore();
    }

    ctx.restore();
  }

  // ---------------- Minimal Translucent Glass Clock ----------------
  const WEEKDAYS = ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六'];
  let clockTimer = null;

  function pad2(n) {
    return n < 10 ? '0' + n : String(n);
  }

  function updateClock() {
    const now = new Date();
    clockHm.textContent = `${pad2(now.getHours())}:${pad2(now.getMinutes())}`;
    clockSec.textContent = pad2(now.getSeconds());
    clockDate.textContent = `${now.getFullYear()}年${pad2(now.getMonth() + 1)}月${pad2(now.getDate())}日`;
    clockWeek.textContent = WEEKDAYS[now.getDay()];
  }

  function syncClockTimer() {
    if (state.clock && !suspended()) {
      updateClock();
      if (!clockTimer) {
        clockTimer = window.setInterval(updateClock, 1000);
      }
      glassClock.classList.remove('is-hidden');
    } else {
      glassClock.classList.add('is-hidden');
      if (clockTimer) {
        window.clearInterval(clockTimer);
        clockTimer = null;
      }
    }
  }

  // ---------------- Controls & Accessibility ----------------
  function setSwitchUI(btn, on) {
    btn.setAttribute('aria-checked', on ? 'true' : 'false');
  }

  function setPanelOpen(open) {
    state.panelOpen = open;
    controlToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    controlPanel.hidden = !open;
  }

  function toggleFullscreen() {
    if (!document.fullscreenElement) {
      const req = document.documentElement.requestFullscreen;
      if (typeof req === 'function') {
        req.call(document.documentElement).catch(() => {});
      }
    } else if (typeof document.exitFullscreen === 'function') {
      document.exitFullscreen().catch(() => {});
    }
  }

  function syncFullscreenUI() {
    const isFs = Boolean(document.fullscreenElement);
    btnFullscreen.setAttribute('aria-pressed', isFs ? 'true' : 'false');
    fullscreenLabel.textContent = isFs ? '退出全屏' : '全屏';
  }

  controlToggle.addEventListener('click', (e) => {
    e.stopPropagation();
    setPanelOpen(!state.panelOpen);
  });

  document.addEventListener('click', (e) => {
    if (state.panelOpen && !controlShell.contains(e.target)) {
      setPanelOpen(false);
    }
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && state.panelOpen) {
      setPanelOpen(false);
      controlToggle.focus();
    } else if ((e.key === 'f' || e.key === 'F') && !e.ctrlKey && !e.metaKey && !e.altKey) {
      if (!inEngine) toggleFullscreen();
    }
  });

  btnParallax.addEventListener('click', () => {
    state.parallax = !state.parallax;
    syncRender();
    setSwitchUI(btnParallax, state.parallax);
  });

  btnParticles.addEventListener('click', () => {
    state.particles = !state.particles;
    syncRender();
    setSwitchUI(btnParticles, state.particles);
    if (!state.particles) cursorSparks.length = 0;
  });

  btnFormulas.addEventListener('click', () => {
    state.formulas = !state.formulas;
    syncRender();
    setSwitchUI(btnFormulas, state.formulas);
  });

  btnClock.addEventListener('click', () => {
    state.clock = !state.clock;
    setSwitchUI(btnClock, state.clock);
    syncClockTimer();
  });

  btnFullscreen.addEventListener('click', () => {
    toggleFullscreen();
  });

  document.addEventListener('fullscreenchange', syncFullscreenUI);

  // ---------------- Pointer Tracking ----------------
  let lastSparkTime = 0;

  function onPointerMove(clientX, clientY) {
    if (suspended() || !(state.particles || state.formulas || state.parallax)) return;
    const now = performance.now();
    pointer.vx = clientX - pointer.px;
    pointer.vy = clientY - pointer.py;
    pointer.px = clientX;
    pointer.py = clientY;
    pointer.tx = clamp((clientX / Math.max(1, vw)) * 2 - 1, -1, 1);
    pointer.ty = clamp((clientY / Math.max(1, vh)) * 2 - 1, -1, 1);
    pointer.active = true;
    pointer.lastMove = now;

    if (now - lastSparkTime > 48 && Math.hypot(pointer.vx, pointer.vy) > 4) {
      spawnCursorSpark(clientX, clientY);
      lastSparkTime = now;
    }
  }

  window.addEventListener('pointermove', (e) => {
    onPointerMove(e.clientX, e.clientY);
  }, { passive: true });

  stage.addEventListener('pointerleave', () => {
    pointer.active = false;
    pointer.tx = 0;
    pointer.ty = 0;
  });

  window.addEventListener('resize', () => {
    resize();
    initParticles();
  });

  // Initial UI sync
  setSwitchUI(btnParallax, state.parallax);
  setSwitchUI(btnParticles, state.particles);
  setSwitchUI(btnFormulas, state.formulas);
  setSwitchUI(btnClock, state.clock);
  syncClockTimer();
  syncFullscreenUI();

  // ---------------- Main Animation Loop ----------------
  let lastFrame = performance.now();

  function schedule() {
    if (!pending && !suspended() && (state.parallax || state.particles || state.formulas)) {
      pending = requestAnimationFrame(frame);
    }
  }

  function syncRender() {
    document.body.classList.toggle('paused', suspended());
    document.body.classList.toggle('fixed', !state.parallax);
    if (!state.parallax) {
      artworkWrap.style.transform = 'none';
      Object.assign(view, {tx: 0, ty: 0, rx: 0, ry: 0, scale: 1});
    }
    resize();
    syncClockTimer();
    if (suspended()) {
      if (pending) cancelAnimationFrame(pending);
      pending = 0;
      video?.pause();
      return;
    }
    if (video && video.paused && !video.error) {
      video.play().catch(() => document.body.classList.remove('playing'));
    }
    nextFrame = 0;
    lastFrame = performance.now();
    schedule();
  }

  function frame(now) {
    pending = 0;
    if (suspended()) return;
    schedule();
    if (now + 0.5 < nextFrame) return;
    const interval = 1000 / fps;
    nextFrame = (now - nextFrame >= interval ? now : nextFrame) + interval;
    const dt = Math.min(0.05, Math.max(0.001, (now - lastFrame) / 1000));
    lastFrame = now;
    const t = now * 0.001;

    // Gentle idle breathing when mouse is stationary or away
    const idleFactor = clamp((now - pointer.lastMove - 1600) / 1800, 0, 1);
    const breathTx = Math.sin(t * 0.42) * 5.2;
    const breathTy = Math.cos(t * 0.56) * 4.4;
    const breathRx = Math.sin(t * 0.48) * 0.85;
    const breathRy = Math.cos(t * 0.36) * 1.15;
    const breathScale = 1.032 + Math.sin(t * 0.55) * 0.0085;

    let targetCx = pointer.tx;
    let targetCy = pointer.ty;
    if (!pointer.active || idleFactor > 0.99) {
      targetCx = pointer.active ? pointer.tx * (1 - idleFactor * 0.45) : 0;
      targetCy = pointer.active ? pointer.ty * (1 - idleFactor * 0.45) : 0;
    }

    // Smooth damped lerp for canvas & parallax
    const lerpSpeed = 1 - Math.pow(0.045, dt);
    pointer.cx += ((state.parallax ? targetCx : 0) - pointer.cx) * lerpSpeed;
    pointer.cy += ((state.parallax ? targetCy : 0) - pointer.cy) * lerpSpeed;

    const targetTx = state.parallax ? -pointer.cx * 18 + breathTx * (0.45 + 0.55 * idleFactor) : 0;
    const targetTy = state.parallax ? -pointer.cy * 13 + breathTy * (0.45 + 0.55 * idleFactor) : 0;
    const targetRy = state.parallax ? pointer.cx * 3.1 + breathRy * (0.4 + 0.6 * idleFactor) : 0;
    const targetRx = state.parallax ? -pointer.cy * 2.4 + breathRx * (0.4 + 0.6 * idleFactor) : 0;
    const targetScale = state.parallax ? breathScale : 1;

    view.tx += (targetTx - view.tx) * lerpSpeed;
    view.ty += (targetTy - view.ty) * lerpSpeed;
    view.rx += (targetRx - view.rx) * lerpSpeed;
    view.ry += (targetRy - view.ry) * lerpSpeed;
    view.scale += (targetScale - view.scale) * lerpSpeed;

    if (state.parallax) artworkWrap.style.transform =
      `translate3d(${view.tx.toFixed(2)}px, ${view.ty.toFixed(2)}px, 0px) ` +
      `rotateX(${view.rx.toFixed(3)}deg) rotateY(${view.ry.toFixed(3)}deg) ` +
      `scale(${view.scale.toFixed(4)})`;

    // Canvas FX rendering
    if (state.particles || state.formulas) {
      ctx.clearRect(0, 0, vw, vh);
      const rect = getArtworkRect();
      if (state.formulas) {
        renderFormulas(t);
      }
      if (state.particles) {
        renderParticles(rect, t, dt);
      }
    }

  }

  function setupEngine() {
    if (video) return;
    inEngine = true;
    document.body.classList.add('engine');
    state.particles = state.parallax = state.formulas = false;
    video = document.createElement('video');
    video.className = 'artwork loop';
    video.loop = video.muted = video.playsInline = true;
    video.addEventListener('playing', () => document.body.classList.add('playing'));
    video.addEventListener('error', () => document.body.classList.remove('playing'));
    video.src = './assets/loop.webm';
    artworkEl.after(video);
  }

  window.wallpaperPropertyListener = {
    applyGeneralProperties(props) {
      if (props.fps) fps = clamp(Number(props.fps) || 30, 1, 60);
      if (!video) { setupEngine(); syncRender(); }
    },
    applyUserProperties(props) {
      setupEngine();
      for (const key of ['clock', 'particles', 'formulas']) {
        if (props[key]) state[key] = Boolean(props[key].value);
      }
      syncRender();
    },
    setPaused(value) {
      paused = Boolean(value);
      syncRender();
    }
  };
  document.addEventListener('visibilitychange', syncRender);
  if (inEngine) setupEngine();
  initParticles();
  syncRender();
})();
