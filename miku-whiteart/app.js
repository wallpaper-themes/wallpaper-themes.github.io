/*!
 * 白花十四行诗｜初音于五色光阴中静立 — Five-Hue Sonnet · Liquid Glass
 * 5 张原生 4K 离线精调色 .webp 连续平滑渐变 | 12h/24h 竖向时间滑轨胶囊 (GPL-3.0-or-later)
 */
(() => {
  'use strict';

  const MOOD_ORDER = ['dawn_blue', 'pure_white', 'golden_yellow', 'dusk_violet', 'night_blackpurple'];

  const MOODS = {
    dawn_blue: {
      id: 'dawn_blue',
      name: '白花诗篇 · 晨曦雾蓝',
      shortName: '清晨蓝',
      phaseCn: '晨蓝',
      swatch: '#7fb8f0',
      enTitle: 'MISTY DAWN BLUE',
      greeting: '晨曦雾蓝 · 花露初音',
      quote1: '白花十四行诗 · 晨曦',
      quote2: '薄雾轻染苍蓝，第一缕晨曦唤醒沉睡的花影。',
      accentRgb: [132, 196, 255],
      barColor: '#84c4ff',
      anchorHour: 6.25,
      jumpHour: 6.25
    },
    pure_white: {
      id: 'pure_white',
      name: '白花诗篇 · 晴昼纯白',
      shortName: '朝阳白',
      phaseCn: '纯白',
      swatch: '#f0f4fc',
      enTitle: 'PURE WHITE ART',
      greeting: '晴昼白花 · 纯吟初音',
      quote1: '白花十四行诗 · 晴昼',
      quote2: '在无瑕的斜光与白花间，静听风与旋律的回响。',
      accentRgb: [228, 236, 250],
      barColor: '#e4ecfa',
      anchorHour: 10.5,
      jumpHour: 10.5
    },
    golden_yellow: {
      id: 'golden_yellow',
      name: '白花诗篇 · 琥珀流金',
      shortName: '暖阳金',
      phaseCn: '暖金',
      swatch: '#f0c46c',
      enTitle: 'GOLDEN AFTERNOON',
      greeting: '琥珀流金 · 午后初音',
      quote1: '白花十四行诗 · 午后',
      quote2: '金色日光穿透云层，将此刻定格成温柔琥珀。',
      accentRgb: [255, 208, 118],
      barColor: '#ffd076',
      anchorHour: 15.5,
      jumpHour: 15.5
    },
    dusk_violet: {
      id: 'dusk_violet',
      name: '白花诗篇 · 紫岚轻纱',
      shortName: '暮光紫',
      phaseCn: '暮紫',
      swatch: '#b88ce0',
      enTitle: 'TWILIGHT VIOLET',
      greeting: '紫岚轻纱 · 暮色初音',
      quote1: '白花十四行诗 · 暮色',
      quote2: '黄昏染上藕紫与微粉，白花渐入梦境的轮廓。',
      accentRgb: [212, 166, 248],
      barColor: '#d4a6f8',
      anchorHour: 18.75,
      jumpHour: 18.75
    },
    night_blackpurple: {
      id: 'night_blackpurple',
      name: '白花诗篇 · 幽紫月华',
      shortName: '暗夜黑紫',
      phaseCn: '黑紫',
      swatch: '#6b42c4',
      enTitle: 'OBSIDIAN NIGHT',
      greeting: '幽紫月华 · 静夜初音',
      quote1: '白花十四行诗 · 静夜',
      quote2: '月华轻落瓷白发梢，黑紫薄纱藏住整夜星辉。',
      accentRgb: [186, 142, 255],
      barColor: '#ba8eff',
      anchorHour: 23.0,
      jumpHour: 23.0
    }
  };

  // 连续 24 小时关键帧节点（含首尾衔接）：实现无缝跨午夜渐变！
  const KEYFRAMES = [
    { h: 0.0,  mood: 'night_blackpurple' },
    { h: 4.5,  mood: 'night_blackpurple' },
    { h: 6.2,  mood: 'dawn_blue' },
    { h: 7.4,  mood: 'dawn_blue' },
    { h: 9.2,  mood: 'pure_white' },
    { h: 12.8, mood: 'pure_white' },
    { h: 14.5, mood: 'golden_yellow' },
    { h: 16.8, mood: 'golden_yellow' },
    { h: 18.4, mood: 'dusk_violet' },
    { h: 19.8, mood: 'dusk_violet' },
    { h: 21.5, mood: 'night_blackpurple' },
    { h: 24.0, mood: 'night_blackpurple' }
  ];

  const WEEKDAYS_SHORT = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];
  const WEEKDAYS_SPACED = ['S U N', 'M O N', 'T U E', 'W E D', 'T H U', 'F R I', 'S A T'];

  const isWE = typeof window.wallpaperRegisterAudioListener === 'function'
            || typeof window.wallpaperRequestRandomFileForProperty === 'function'
            || navigator.userAgent.indexOf('Valve Steam') !== -1;

  const params = new URLSearchParams(location.search);
  const requestedQuality = params.get('quality');
  const validFPS = value => Number.isFinite(+value) && +value > 0;
  let fpsLimit = validFPS(params.get('fps')) ? Math.max(1, Math.min(240, +params.get('fps'))) : 120;
  const sceneRig = document.getElementById('scene-rig');
  let nextFrameMs = 0, transformDirty = true;
  function setRate(value) {
    if (!validFPS(value)) return;
    fpsLimit = Math.max(1, Math.min(240, +value));
    nextFrameMs = 0;
    document.body.classList.toggle('low-rate', fpsLimit <= 24);
    if (fpsLimit <= 24) sceneRig.style.removeProperty('transform');
    transformDirty = true;
  }
  setRate(fpsLimit);

  const state = {
    mode: 'auto_24h',            // auto_24h | demo_cycle | manual
    manualMood: 'pure_white',
    activeMood: 'pure_white',
    quality: ['eco', 'balanced'].includes(requestedQuality) ? requestedQuality : 'ultra',            // ultra | balanced | eco
    showDock: true,
    showFps: params.get('showfps') === '1',

    widgetEnabled: true,
    widgetStyle: 'compact_pill', // compact_pill | liquid_glass_card | editorial_minimal
    capsuleGlide: true,
    showTimeRail: true,
    autoLayout: true,
    widgetX: 90,
    widgetY: 48,
    widgetScale: 100,
    widgetOpacity: 97,
    clock24h: true,
    clockLayout: 'inline',
    showSeconds: true,
    showDate: true,
    showCalendar: true,
    showMedia: true,
    customText1: '',
    customText2: '',

    particleDensity: 100,
    parallaxStrength: 80,
    mouseTrail: true,
    clickRipple: true,
    audioEnabled: true,
    audioStyle: 'arc_bottom',
    audioScale: 100,
    audioOpacity: 78,
    audioSensitivity: 1.35,
    audioWidgetBar: true,
    veilAlpha: 0,

    isPaused: false,
    drawerExpanded: false,
    scrubHour: null,
    demoTimer: 0,
    demoIndex: 0,
    lastCalendarKey: '',
    lastClockSecond: -1,
    lastMoodApplied: '',
    media: { title: '', artist: '', cover: null, playing: false, position: 0, duration: 0 }
  };

  const $ = (id) => document.getElementById(id);
  const body = document.body;
  const dom = {
    stage: $('stage'),
    sceneRig,
    fxCanvas: $('fx-canvas'),
    vizCanvas: $('viz-canvas'),
    miniAudioCanvas: $('mini-audio-canvas'),
    moodBadgeDot: $('mood-badge-dot'),
    moodBadgeText: $('mood-badge-text'),
    modeBadgeTag: $('mode-badge-tag'),
    fpsBadge: $('fps-badge'),
    fpsValue: $('fps-value'),
    widgetStage: $('widget-stage'),
    timeRail: $('time-rail'),
    timeRailFill: $('time-rail-fill'),
    timeRailDot: $('time-rail-dot'),
    timeRailTicks: $('time-rail-ticks'),
    cpYear: $('cp-year'),
    cpCycleTag: $('cp-cycle-tag'),
    cpHh: $('cp-hh'),
    cpMm: $('cp-mm'),
    cpSec: $('cp-sec'),
    cpWeek: $('cp-week'),
    cpDate: $('cp-date'),
    greetingText: $('greeting-text'),
    greetingEn: $('greeting-en'),
    widgetClock: $('widget-clock'),
    clockHh: $('clock-hh'),
    clockMm: $('clock-mm'),
    clockSec: $('clock-sec'),
    clockAmpm: $('clock-ampm'),
    widgetAudioWrap: $('widget-audio-wrap'),
    widgetDateRow: $('widget-date-row'),
    dateText: $('date-text'),
    weekText: $('week-text'),
    widgetCalendar: $('widget-calendar'),
    calTitle: $('cal-title'),
    calPhaseMini: $('cal-phase-mini'),
    calGrid: $('cal-grid'),
    customText1: $('custom-text-1'),
    customText2: $('custom-text-2'),
    widgetMedia: $('widget-media'),
    mediaCover: $('media-cover'),
    mediaStateLabel: $('media-state-label'),
    mediaTitle: $('media-title'),
    mediaArtist: $('media-artist'),
    mediaProgressFill: $('media-progress-fill'),
    liquidDock: $('liquid-dock'),
    dockDrawer: $('dock-drawer'),
    timelineReadout: $('timeline-readout'),
    timelineTrack: $('timeline-track'),
    timelineSegments: $('timeline-segments'),
    timelineNeedle: $('timeline-needle'),
    timelineNeedleLabel: $('timeline-needle-label'),
    timelineLegend: $('timeline-legend'),
    btnDrawerToggle: $('btn-drawer-toggle'),
    btnDrawerClose: $('btn-drawer-close'),
    btnQuickMode: $('btn-quick-mode'),
    dockModeText: $('dock-mode-text'),
    btnModeAuto: $('btn-mode-auto'),
    btnModeDemo: $('btn-mode-demo'),
    btnToggleGlide: $('btn-toggle-glide'),
    btnToggleCalendar: $('btn-toggle-calendar'),
    btnResumeLive: $('btn-resume-live'),
    sliderPosX: $('slider-pos-x'),
    sliderPosY: $('slider-pos-y'),
    labelPosX: $('label-pos-x'),
    labelPosY: $('label-pos-y')
  };

  const layerEls = {};
  for (const id of MOOD_ORDER) {
    layerEls[id] = $(`layer-${id}`);
  }

  const fxCtx = dom.fxCanvas.getContext('2d');
  const vizCtx = dom.vizCanvas.getContext('2d');
  const miniCtx = dom.miniAudioCanvas.getContext('2d');

  /* ---------- 预烘焙离屏粒子精灵 ---------- */
  function makeOrb(r, g, b, size = 64) {
    const c = document.createElement('canvas'); c.width = c.height = size;
    const ctx = c.getContext('2d'); const m = size / 2;
    const g2 = ctx.createRadialGradient(m, m, 0, m, m, m);
    g2.addColorStop(0, 'rgba(255,255,255,0.96)');
    g2.addColorStop(0.28, `rgba(${r},${g},${b},0.78)`);
    g2.addColorStop(0.7, `rgba(${r},${g},${b},0.16)`);
    g2.addColorStop(1, `rgba(${r},${g},${b},0)`);
    ctx.fillStyle = g2; ctx.fillRect(0, 0, size, size); return c;
  }

  function makeStar(r, g, b, size = 64) {
    const c = document.createElement('canvas'); c.width = c.height = size;
    const ctx = c.getContext('2d'); const m = size / 2;
    const g2 = ctx.createRadialGradient(m, m, 0, m, m, m * 0.72);
    g2.addColorStop(0, 'rgba(255,255,255,0.95)');
    g2.addColorStop(0.32, `rgba(${r},${g},${b},0.48)`);
    g2.addColorStop(1, `rgba(${r},${g},${b},0)`);
    ctx.fillStyle = g2; ctx.fillRect(0, 0, size, size);
    ctx.fillStyle = 'rgba(255,255,255,0.96)';
    ctx.beginPath();
    ctx.moveTo(m, m - size * 0.39);
    ctx.quadraticCurveTo(m + 2.5, m - 2.5, m + size * 0.39, m);
    ctx.quadraticCurveTo(m + 2.5, m + 2.5, m, m + size * 0.39);
    ctx.quadraticCurveTo(m - 2.5, m + 2.5, m - size * 0.39, m);
    ctx.quadraticCurveTo(m - 2.5, m - 2.5, m, m - size * 0.39);
    ctx.fill();
    return c;
  }

  function makePetal(r, g, b, size = 48) {
    const c = document.createElement('canvas'); c.width = c.height = size;
    const ctx = c.getContext('2d');
    ctx.translate(size / 2, size / 2); ctx.rotate(-0.4);
    const gr = ctx.createRadialGradient(-2, -3, 1, 0, 0, size * 0.44);
    gr.addColorStop(0, 'rgba(255,255,255,0.96)');
    gr.addColorStop(0.65, `rgba(${r},${g},${b},0.72)`);
    gr.addColorStop(1, `rgba(${r},${g},${b},0.10)`);
    ctx.fillStyle = gr;
    ctx.beginPath();
    ctx.moveTo(0, -size * 0.36);
    ctx.bezierCurveTo(size * 0.28, -size * 0.18, size * 0.24, size * 0.22, 0, size * 0.34);
    ctx.bezierCurveTo(-size * 0.24, size * 0.22, -size * 0.28, -size * 0.18, 0, -size * 0.36);
    ctx.fill();
    return c;
  }

  const SPRITES = {
    dawn_blue:         { petal: makePetal(166, 212, 255), star: makeStar(132, 196, 255), orb: makeOrb(162, 214, 255) },
    pure_white:        { petal: makePetal(234, 240, 250), star: makeStar(232, 238, 255), orb: makeOrb(240, 245, 255) },
    golden_yellow:     { petal: makePetal(255, 224, 152), star: makeStar(255, 212, 118), orb: makeOrb(255, 218, 132) },
    dusk_violet:       { petal: makePetal(232, 188, 246), star: makeStar(212, 166, 248), orb: makeOrb(226, 178, 244) },
    night_blackpurple: { petal: makePetal(186, 146, 255), star: makeStar(198, 156, 255), orb: makeOrb(156, 108, 248) }
  };

  /* ---------- 舞台尺寸与画布 ---------- */
  let stageW = window.innerWidth, stageH = window.innerHeight, fxW = 1920, fxH = 1080;

  let audioIdle = false, rigScale = 1, fxDirty = true;
  let rightEdgeCtx = null;
  function fitCanvas(ctx, left, top, width, height, ratio) {
    const c = ctx.canvas;
    const w = Math.max(1, Math.round(width * ratio));
    const h = Math.max(1, Math.round(height * ratio));
    if (c.width !== w) c.width = w;
    if (c.height !== h) c.height = h;
    if (c !== dom.miniAudioCanvas) {
      Object.assign(c.style, {display: ratio ? 'block' : 'none', left: left + 'px', top: top + 'px',
        width: width + 'px', height: height + 'px'});
    }
    // Derive the exact scale after rounding: at fractional DPI no edge pixel is left uncleared.
    ctx.setTransform(w / width, 0, 0, h / height, -left * w / width, -top * h / height);
  }

  function resizeStage() {
    stageW = Math.max(1, window.innerWidth);
    stageH = Math.max(1, window.innerHeight);
    fxW = Math.max(stageW, stageH * 16 / 9);
    fxH = Math.max(stageH, stageW * 9 / 16);
    const root = document.documentElement.style;
    root.setProperty('--rig-w', fxW + 'px');
    root.setProperty('--rig-h', fxH + 'px');
    const active = state.quality !== 'eco';
    const strength = active ? state.parallaxStrength / 100 : 0;
    rigScale = strength > 0.01
      ? Math.max(1, (stageW + 18 * strength + 2) / fxW, (stageH + 10 * strength + 2) / fxH) : 1;
    dom.sceneRig.classList.toggle('fixed-rig', strength <= 0.01);
    if (strength <= 0.01) {
      dom.sceneRig.style.removeProperty('transform');
      widgetBox.style.removeProperty('transform');
    }
    transformDirty = true;
    if (!state.mouseTrail || !active) trails.length = 0;
    if (!state.clickRipple || !active) ripples.length = 0;
    // Only the visible portion of a 16:9 world needs backing pixels. Include parallax margins.
    const padX = Math.ceil(9 * strength) + 2, padY = Math.ceil(5 * strength) + 2;
    const x = Math.max(0, Math.floor((fxW - stageW) / 2) - padX);
    const y = Math.max(0, Math.floor((fxH - stageH) / 2) - padY);
    const w = fxW - 2 * x, h = fxH - 2 * y;
    const ratio = window.devicePixelRatio || 1;
    const balanced = state.quality === 'balanced';
    const particleDpr = Math.min(ratio, balanced ? 1 : 2, Math.sqrt(8294400 / (w * h)));
    fitCanvas(fxCtx, x, y, w, h, active ? particleDpr : 0);
    fxDirty = true;

    // Scope the spectrum to the amplitude envelope, including caps and stroke margins.
    const scale = state.audioScale / 100, style = state.audioStyle;
    let left = 0, top = 0, width = stageW, height = stageH;
    if (style === 'arc_bottom') {
      left = Math.max(0, Math.floor(stageW / 2 - (stageH * 0.58 + 6 + 76 * scale) * Math.sin(Math.PI * 0.21) - 5));
      top = Math.max(0, Math.floor(stageH * 0.86 - 12 - 76 * scale));
      width -= 2 * left;
      height -= top;
    } else if (['wave_ocean','minimal_line','classic_bars','mirror_wave'].includes(style)) {
      top = Math.max(0, Math.floor(stageH - 120 - 90 * scale));
      height -= top;
      if (style === 'classic_bars' || style === 'mirror_wave') {
        left = Math.max(0, Math.floor((stageW - 920 * scale) / 2) - 8);
        width -= 2 * left;
      }
    } else if (style === 'top_curtain') {
      height = Math.min(stageH, Math.ceil(10 + 78 * scale));
    } else if (style === 'side_left' || style === 'side_right' || style === 'dual_sides') {
      top = Math.max(0, Math.floor(stageH * 0.22) - 5);
      height -= 2 * top;
      width = Math.min(stageW, Math.ceil(24 + 74 * scale));
      if (style === 'side_right') left = stageW - width;
    } else if (style === 'halo_ring') {
      const radius = Math.ceil(Math.min(stageW, stageH) * 0.30 * scale + 58 * scale + 10);
      left = Math.max(0, Math.floor(stageW / 2) - radius);
      top = Math.max(0, Math.floor(stageH / 2) - radius);
      width -= 2 * left;
      height -= 2 * top;
    }
    const visible = active && state.audioEnabled && style !== 'none';
    const sharp = Math.min(ratio, balanced ? 1.25 : 2);
    fitCanvas(vizCtx, left, top, width, height, visible ? Math.min(sharp, Math.sqrt(8294400 / (width * height))) : 0);
    // A pair of narrow buffers avoids allocating every pixel between the two side meters.
    if (visible && style === 'dual_sides') {
      if (!rightEdgeCtx) {
        const right = document.createElement('canvas');
        right.id = 'viz-canvas-right';
        right.className = 'viz-canvas';
        right.setAttribute('aria-hidden', 'true');
        dom.vizCanvas.after(right);
        rightEdgeCtx = right.getContext('2d');
      }
      fitCanvas(rightEdgeCtx, stageW - width, top, width, height, sharp);
    } else if (rightEdgeCtx) {
      rightEdgeCtx.canvas.width = rightEdgeCtx.canvas.height = 1;
      rightEdgeCtx.canvas.remove();
      rightEdgeCtx = null;
    }
    const miniActive = active && state.widgetEnabled && state.audioWidgetBar && state.widgetStyle !== 'compact_pill';
    fitCanvas(miniCtx, 0, 0, 224, 22, miniActive ? sharp : 0);
    audioIdle = false;
    measureWidget();
  }

  /* ---------- 粒子 / 尾迹 / 涟漪 ---------- */
  const MAX_PARTICLES = 84;
  const particles = [];
  const trails = [];
  const ripples = [];

  for (let i = 0; i < MAX_PARTICLES; i++) {
    particles.push({
      x: Math.random() * 1920, y: Math.random() * 1080,
      vx: 10 + Math.random() * 18, vy: 16 + Math.random() * 20,
      size: 12 + Math.random() * 22, alpha: 0.28 + Math.random() * 0.56,
      phase: Math.random() * Math.PI * 2, rot: Math.random() * Math.PI * 2,
      vrot: (Math.random() - 0.5) * 0.9, kind: i % 3
    });
  }

  function stepAndDrawParticles(dt, nowSec, bass) {
    const moving = state.particleDensity > 0 || trails.length > 0 || ripples.length > 0;
    if (!moving && !fxDirty) return;
    fxDirty = moving;
    fxCtx.clearRect(0, 0, fxW, fxH);
    const set = SPRITES[state.activeMood] || SPRITES.pure_white;
    const density = (state.particleDensity / 100) * (state.quality === 'balanced' ? 0.55 : 1.0);
    const count = Math.max(0, Math.min(MAX_PARTICLES, Math.round(52 * density)));
    const sx = fxW / 1920, sy = fxH / 1080;
    const boost = 1 + bass * 0.65;
    const isNight = state.activeMood === 'night_blackpurple';

    for (let i = 0; i < count; i++) {
      const p = particles[i];
      p.x += (p.vx * 0.7 + Math.sin(nowSec * 0.65 + p.phase) * 14) * dt;
      p.y += (isNight ? -p.vy * 0.52 : p.vy * 0.85) * dt * boost;
      p.rot += p.vrot * dt;
      if (p.y > 1120) { p.y = -40; p.x = Math.random() * 1920; }
      if (p.y < -40) { p.y = 1120; p.x = Math.random() * 1920; }
      if (p.x > 1960) p.x = -30;

      if (p.kind === 0) {
        const tw = 0.5 + 0.5 * Math.sin(nowSec * 2.0 + p.phase);
        const sz = p.size * 0.95 * sx;
        fxCtx.globalAlpha = p.alpha * tw * (isNight ? 0.95 : 0.80);
        fxCtx.drawImage(set.star, p.x * sx - sz / 2, p.y * sy - sz / 2, sz, sz);
      } else if (p.kind === 1) {
        const sz = p.size * 1.12 * sx;
        fxCtx.save();
        fxCtx.translate(p.x * sx, p.y * sy);
        fxCtx.rotate(p.rot);
        fxCtx.globalAlpha = p.alpha * (isNight ? 0.68 : 0.74);
        fxCtx.drawImage(set.petal, -sz / 2, -sz / 2, sz, sz);
        fxCtx.restore();
      } else {
        const tw = 0.55 + 0.45 * Math.sin(nowSec * 1.3 + p.phase);
        const sz = p.size * 1.15 * sx;
        fxCtx.globalAlpha = p.alpha * tw * (isNight ? 0.82 : 0.56);
        fxCtx.drawImage(set.orb, p.x * sx - sz / 2, p.y * sy - sz / 2, sz, sz);
      }
    }

    if (state.mouseTrail) {
      for (let i = trails.length - 1; i >= 0; i--) {
        const t = trails[i]; t.life -= dt;
        if (t.life <= 0) { trails.splice(i, 1); continue; }
        t.x += t.vx * dt; t.y += t.vy * dt;
        const k = t.life / t.maxLife;
        const sz = t.size * k;
        fxCtx.globalAlpha = k * 0.78;
        fxCtx.drawImage(set.star, t.x - sz / 2, t.y - sz / 2, sz, sz);
      }
    }

    if (state.clickRipple) {
      const [ar, ag, ab] = MOODS[state.activeMood].accentRgb;
      for (let i = ripples.length - 1; i >= 0; i--) {
        const r = ripples[i]; r.life -= dt;
        if (r.life <= 0) { ripples.splice(i, 1); continue; }
        const k = 1 - r.life / r.maxLife;
        fxCtx.globalAlpha = (1 - k) * 0.68;
        fxCtx.strokeStyle = `rgb(${ar},${ag},${ab})`;
        fxCtx.lineWidth = Math.max(1, (1 - k) * 3.0);
        fxCtx.beginPath();
        fxCtx.arc(r.x, r.y, 16 + k * 145, 0, Math.PI * 2);
        fxCtx.stroke();
      }
    }
    fxCtx.globalAlpha = 1;
  }

  /* ---------- 音频频谱 ---------- */
  const arcX = new Float32Array(56), arcY = new Float32Array(56), arcBins = new Uint8Array(56);
  for (let i = 0; i < 56; i++) {
    const angle = -Math.PI / 2 + (i / 55 - 0.5) * Math.PI * 0.42;
    arcX[i] = Math.cos(angle);
    arcY[i] = Math.sin(angle);
    arcBins[i] = Math.floor(i * 48 / 55);
  }
  const haloX = new Float32Array(64), haloY = new Float32Array(64);
  for (let i = 0; i < 64; i++) {
    const angle = i * Math.PI / 32 - Math.PI / 2;
    haloX[i] = Math.cos(angle);
    haloY[i] = Math.sin(angle);
  }
  const AUDIO_BINS = 64;
  const audioSmooth = new Float32Array(AUDIO_BINS);
  const audioTarget = new Float32Array(AUDIO_BINS);
  let lastAudioTime = 0;

  if (typeof window.wallpaperRegisterAudioListener === 'function') {
    window.wallpaperRegisterAudioListener((samples) => {
      if (state.isPaused || document.hidden || state.quality === 'eco' || !samples || samples.length < 32) return;
      const half = samples.length >> 1;
      let energy = 0;
      for (let i = 0; i < AUDIO_BINS; i++) {
        const idx = Math.min(half - 1, Math.floor((i / AUDIO_BINS) * half));
        const v = ((samples[idx] || 0) + (samples[idx + half] || 0)) * 0.5;
        const w = Math.min(1.2, Math.max(0, v * state.audioSensitivity * (1 + i * 0.012)));
        audioTarget[i] = w; energy += w;
      }
      if (energy > 0.06) { lastAudioTime = performance.now(); audioIdle = false; }
    });
  }

  function updateAudioSmooth(dt, nowSec) {
    const age = performance.now() - lastAudioTime;
    const idleFallback = !isWE && age > 2000;
    const attack = -Math.expm1(-16 * dt), decay = -Math.expm1(-6.5 * dt);
    let bass = 0;
    for (let i = 0; i < AUDIO_BINS; i++) {
      let target = audioTarget[i];
      if (idleFallback) {
        target = 0.08 + 0.14 * Math.abs(Math.sin(nowSec * 1.8 + i * 0.28)) * Math.max(0.2, Math.sin(nowSec * 0.5 + i * 0.08));
      } else if (age > 1200) target = 0;
      audioSmooth[i] += (target - audioSmooth[i]) * (target > audioSmooth[i] ? attack : decay);
      if (i < 10) bass += audioSmooth[i];
    }
    return bass / 10;
  }

  function drawAudio() {
    if (state.audioEnabled && state.audioStyle !== 'none') vizCtx.clearRect(0, 0, stageW, stageH);
    const barCol = MOODS[state.activeMood].barColor;

    if (state.audioWidgetBar && state.widgetEnabled && state.widgetStyle !== 'compact_pill') {
      const mw = 224, mh = 22;
      miniCtx.clearRect(0, 0, mw, mh);
      const n = 28, step = mw / n;
      miniCtx.fillStyle = barCol;
      for (let i = 0; i < n; i++) {
        const val = Math.min(1, audioSmooth[Math.floor((i / n) * 44)]);
        const h = Math.max(2, val * (mh - 2));
        miniCtx.globalAlpha = 0.45 + val * 0.54;
        miniCtx.fillRect(i * step + 1.5, mh - h, Math.max(2, step - 3.5), h);
      }
      miniCtx.globalAlpha = 1;
    }

    if (!state.audioEnabled || state.audioStyle === 'none' || state.quality === 'eco') return;
    vizCtx.save();
    vizCtx.globalAlpha = Math.max(0.08, Math.min(1, state.audioOpacity / 100));
    vizCtx.lineCap = 'round';
    const scale = state.audioScale / 100;
    const dark = 'rgba(10, 8, 22, 0.56)';
    const style = state.audioStyle;

    if (style === 'arc_bottom') {
      const cx = stageW * 0.5, cy = stageH * 1.44, baseR = stageH * 0.58;
      vizCtx.beginPath();
      for (let i = 0; i < 56; i++) {
        const dx = arcX[i], dy = arcY[i];
        const len = 6 + Math.min(1, audioSmooth[arcBins[i]]) * 74 * scale;
        vizCtx.moveTo(cx + dx * baseR, cy + dy * baseR);
        vizCtx.lineTo(cx + dx * (baseR + len), cy + dy * (baseR + len));
      }
      vizCtx.strokeStyle = dark; vizCtx.lineWidth = 6; vizCtx.stroke();
      vizCtx.strokeStyle = barCol; vizCtx.lineWidth = 3; vizCtx.stroke();
    } else if (style === 'classic_bars') {
      const n = 48, totalW = Math.min(stageW * 0.72, 920 * scale), startX = (stageW - totalW) / 2, baseY = stageH - 84, step = totalW / n;
      for (let i = 0; i < n; i++) {
        const h = Math.max(3, Math.min(1, audioSmooth[i % 48]) * 88 * scale);
        const x = startX + i * step + step * 0.2, w = Math.max(3, step * 0.58);
        vizCtx.fillStyle = dark; vizCtx.fillRect(x - 1, baseY - h - 1, w + 2, h + 2);
        vizCtx.fillStyle = barCol; vizCtx.fillRect(x, baseY - h, w, h);
      }
    } else if (style === 'wave_ocean' || style === 'minimal_line') {
      const baseY = stageH - 86, layers = style === 'wave_ocean' ? 2 : 1;
      for (let l = 0; l < layers; l++) {
        vizCtx.beginPath();
        for (let i = 0; i < 64; i++) {
          const x = (i / 63) * stageW;
          const v = audioSmooth[Math.floor((i / 64) * 48)] || 0;
          const env = Math.sin((i / 63) * Math.PI);
          const y = baseY - v * (68 - l * 18) * scale * env - l * 6;
          if (i === 0) vizCtx.moveTo(x, y); else vizCtx.lineTo(x, y);
        }
        vizCtx.strokeStyle = dark; vizCtx.lineWidth = l === 0 ? 5.5 : 3.5; vizCtx.stroke();
        vizCtx.strokeStyle = barCol; vizCtx.lineWidth = l === 0 ? 2.6 : 1.6; vizCtx.stroke();
      }
    } else if (style === 'dual_sides' || style === 'side_left' || style === 'side_right') {
      // Both edges show the same data. Reuse the path with a reflected transform.
      const path = new Path2D();
      const span = stageH * 0.56, startY = (stageH - span) / 2;
      for (let i = 0; i < 36; i++) {
        const len = Math.max(4, Math.min(1, audioSmooth[Math.floor(i * 46 / 36)]) * 74 * scale);
        const y = startY + i * span / 36;
        path.moveTo(14, y); path.lineTo(14 + len, y);
      }
      if (style === 'side_right') { vizCtx.translate(stageW, 0); vizCtx.scale(-1, 1); }
      vizCtx.strokeStyle = dark; vizCtx.lineWidth = 6; vizCtx.stroke(path);
      vizCtx.strokeStyle = barCol; vizCtx.lineWidth = 3; vizCtx.stroke(path);
      if (rightEdgeCtx) {
        const right = rightEdgeCtx;
        right.clearRect(0, 0, stageW, stageH);
        right.save();
        right.translate(stageW, 0); right.scale(-1, 1);
        right.globalAlpha = vizCtx.globalAlpha;
        right.lineCap = 'round';
        right.strokeStyle = dark; right.lineWidth = 6; right.stroke(path);
        right.strokeStyle = barCol; right.lineWidth = 3; right.stroke(path);
        right.restore();
      }
    } else if (style === 'top_curtain' || style === 'mirror_wave') {
      const curtain = style === 'top_curtain';
      const span = curtain ? stageW : Math.min(stageW * 0.68, 860 * scale);
      const cy = stageH - 110;
      vizCtx.beginPath();
      for (let i = 0; i < 52; i++) {
        const value = Math.min(1, audioSmooth[Math.floor(i * 48 / 52)]);
        const x = (stageW - span) * 0.5 + (i + 0.5) * span / 52;
        const length = curtain ? Math.max(4, value * 78 * scale) : Math.max(2, value * 44 * scale);
        vizCtx.moveTo(x, curtain ? 0 : cy - length);
        vizCtx.lineTo(x, curtain ? length : cy + length);
      }
      vizCtx.strokeStyle = dark; vizCtx.lineWidth = curtain ? 5 : 6; vizCtx.stroke();
      vizCtx.strokeStyle = barCol; vizCtx.lineWidth = curtain ? 2.5 : 3; vizCtx.stroke();
    } else if (style === 'halo_ring') {
      const cx = stageW * 0.5, cy = stageH * 0.5, r = Math.min(stageW, stageH) * 0.30 * scale;
      vizCtx.beginPath();
      for (let i = 0; i < 64; i++) {
        const dx = haloX[i], dy = haloY[i];
        const len = 5 + Math.min(1, audioSmooth[Math.floor(i * 0.75)]) * 58 * scale;
        vizCtx.moveTo(cx + dx * r, cy + dy * r);
        vizCtx.lineTo(cx + dx * (r + len), cy + dy * (r + len));
      }
      vizCtx.strokeStyle = dark; vizCtx.lineWidth = 5; vizCtx.stroke();
      vizCtx.strokeStyle = barCol; vizCtx.lineWidth = 2.4; vizCtx.stroke();
    }
    vizCtx.restore();
  }

  /* ---------- 五色连续融合插值引擎（零滤镜，纯 GPU 4K 图层 opacity） ---------- */
  function computeMoodWeights(hour) {
    const h = ((hour % 24) + 24) % 24;
    const weights = {};
    for (const id of MOOD_ORDER) weights[id] = 0;

    if (state.mode === 'manual') {
      weights[state.manualMood] = 1;
      return { weights, dominant: state.manualMood };
    }
    if (state.mode === 'demo_cycle') {
      const m = MOOD_ORDER[state.demoIndex % MOOD_ORDER.length];
      weights[m] = 1;
      return { weights, dominant: m };
    }

    for (let i = 0; i < KEYFRAMES.length - 1; i++) {
      const a = KEYFRAMES[i], b = KEYFRAMES[i + 1];
      if (h >= a.h && h <= b.h) {
        const span = Math.max(0.0001, b.h - a.h);
        const t = (h - a.h) / span;
        // smoothstep 柔和过渡
        const s = t * t * (3 - 2 * t);
        if (a.mood === b.mood) {
          weights[a.mood] = 1;
          return { weights, dominant: a.mood };
        }
        weights[a.mood] = 1 - s;
        weights[b.mood] = s;
        return { weights, dominant: s < 0.5 ? a.mood : b.mood };
      }
    }
    weights.night_blackpurple = 1;
    return { weights, dominant: 'night_blackpurple' };
  }

  function getEffectiveHour() {
    if (state.scrubHour !== null) return state.scrubHour;
    const now = new Date();
    return now.getHours() + now.getMinutes() / 60 + now.getSeconds() / 3600;
  }

  function formatHHMM(hour) {
    const h = Math.floor(((hour % 24) + 24) % 24);
    const m = Math.floor((((hour % 1) + 1) % 1) * 60);
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
  }

  /* ---------- 12h / 24h 竖向时间滑轨与胶囊定位（节能模式同样平滑移动！） ---------- */
  const GLIDE_TOP_PCT = 14;
  const GLIDE_BOTTOM_PCT = 82;

  function renderTimeRailTicks() {
    const ticks = state.clock24h
      ? [{ p: 0, l: '00' }, { p: 25, l: '06' }, { p: 50, l: '12' }, { p: 75, l: '18' }, { p: 100, l: '24' }]
      : [{ p: 0, l: '00' }, { p: 50, l: '06' }, { p: 100, l: '12' }];
    dom.timeRailTicks.innerHTML = ticks.map((t) => `<span class="time-rail-tick" style="top:${t.p}%">${t.l}</span>`).join('');
  }

  function syncPositionSliders() {
    const isCapsule = state.widgetStyle === 'compact_pill';
    const yLockedToTime = isCapsule && state.capsuleGlide;
    if (dom.sliderPosX) {
      dom.sliderPosX.value = String(Math.round(state.widgetX));
      dom.sliderPosX.disabled = !isCapsule && state.autoLayout;
    }
    if (dom.labelPosX) {
      dom.labelPosX.textContent = (!isCapsule && state.autoLayout) ? '自动' : `${Math.round(state.widgetX)}%`;
    }
    if (dom.sliderPosY) {
      dom.sliderPosY.value = String(Math.round(state.widgetY));
      dom.sliderPosY.disabled = yLockedToTime || (!isCapsule && state.autoLayout);
    }
    if (dom.labelPosY) {
      dom.labelPosY.textContent = yLockedToTime ? '随时间' : ((!isCapsule && state.autoLayout) ? '自动' : `${Math.round(state.widgetY)}%`);
    }
  }

  const widgetBox = document.getElementById('widget-root');
  let widgetWidth = 0, widgetHeight = 0;
  function measureWidget() {
    widgetWidth = widgetBox.offsetWidth;
    widgetHeight = widgetBox.offsetHeight;
    applyWidgetLayout(getEffectiveHour());
  }
  if (window.ResizeObserver) new ResizeObserver(measureWidget).observe(widgetBox);
  function safeWidgetPosition(x, y, compact, gliding) {
    const autoX = state.autoLayout && (!compact || state.widgetX === 90);
    const autoY = compact ? gliding : state.autoLayout;
    const rail = gliding && state.showTimeRail;
    const left = rail && x < 45 ? 46 : 16;
    const right = rail && x >= 45 ? 46 : 16;
    const top = 62, bottom = state.showDock ? 94 : 16;
    let scale = Math.max(0.1, state.widgetScale / 100);
    if (autoX && widgetWidth) scale = Math.min(scale, Math.max(0.1, (stageW - left - right) / widgetWidth));
    if (autoY && widgetHeight) scale = Math.min(scale, Math.max(0.1, (stageH - top - bottom) / widgetHeight));
    const hw = widgetWidth * scale / 2, hh = widgetHeight * scale / 2;
    if (autoX) x = Math.max(left + hw, Math.min(stageW - right - hw, stageW * x / 100)) * 100 / stageW;
    if (autoY) y = Math.max(top + hh, Math.min(stageH - bottom - hh, stageH * y / 100)) * 100 / stageH;
    return {x, y, scale};
  }

  function applyWidgetLayout(hour) {
    const cycle = state.clock24h ? 24 : 12;
    const progress = (((hour % cycle) + cycle) % cycle) / cycle;
    const isCapsule = state.widgetStyle === 'compact_pill';
    const glide = isCapsule && state.capsuleGlide;
    // 胶囊模式下：X 轴始终可自由调节；Y 轴开启滑移时随时间上下走，关闭时按 widgetY 固定
    let x = isCapsule ? state.widgetX : (state.autoLayout ? 82 : state.widgetX);
    let y = isCapsule
      ? (glide ? GLIDE_TOP_PCT + progress * (GLIDE_BOTTOM_PCT - GLIDE_TOP_PCT) : state.widgetY)
      : (state.autoLayout ? 50 : state.widgetY);

    const fitted = safeWidgetPosition(x, y, isCapsule, glide);
    x = fitted.x;
    y = fitted.y;
    const root = document.documentElement;
    root.style.setProperty('--widget-x', `${x}%`);
    root.style.setProperty('--widget-y', `${y.toFixed(2)}%`);
    root.style.setProperty('--widget-scale', String(fitted.scale));
    root.style.setProperty('--widget-opacity', String(state.widgetOpacity / 100));

    const showRail = state.widgetEnabled && glide && state.showTimeRail;
    dom.timeRail.classList.toggle('hidden', !showRail);
    dom.timeRail.classList.toggle('side-left', x < 45);
    if (showRail) {
      const pct = `${(progress * 100).toFixed(2)}%`;
      dom.timeRailFill.style.height = pct;
      dom.timeRailDot.style.top = pct;
    }
    syncPositionSliders();
  }

  function buildTimeline() {
    dom.timelineSegments.innerHTML = `<div class="tl-seg" style="left:0;width:100%;background:linear-gradient(90deg, #2a1854 0%, #2a1854 19%, #7fb8f0 27%, #f0f4fc 40%, #f0f4fc 54%, #f0c46c 64%, #b88ce0 77%, #4b2b90 90%, #2a1854 100%)"></div>`;
    dom.timelineLegend.innerHTML = MOOD_ORDER.map((id) => {
      const m = MOODS[id];
      return `<span class="tl-legend-item" data-jump-hour="${m.jumpHour}"><span class="tl-legend-dot" style="background:${m.swatch}"></span><span>${m.shortName}</span></span>`;
    }).join('');
    dom.timelineLegend.querySelectorAll('[data-jump-hour]').forEach((el) => {
      el.addEventListener('click', () => {
        state.scrubHour = parseFloat(el.getAttribute('data-jump-hour'));
        if (state.mode === 'manual') state.mode = 'auto_24h';
        dom.btnResumeLive.classList.remove('hidden');
        updateClock();
      });
    });
  }

  function applyMoodsAndTime() {
    const h = getEffectiveHour();
    const { weights, dominant } = computeMoodWeights(h);
    if (state.activeMood !== dominant) audioIdle = false;
    state.activeMood = dominant;
    // Source-over compositing requires an opaque base to avoid a dark midpoint.
    let cumulative = 0;

    for (const id of MOOD_ORDER) {
      const el = layerEls[id];
      if (!el) continue;
      const w = weights[id] || 0;
      el.style.transition = state.scrubHour !== null ? 'none' : 'opacity 0.9s ease';
      cumulative += w;
      el.style.opacity = (id === MOOD_ORDER[0] ? 1 : cumulative ? w / cumulative : 0).toFixed(4);
    }

    const m = MOODS[dominant];
    body.setAttribute('data-mood', dominant);
    document.querySelectorAll('.theme-chip').forEach((chip) => {
      chip.classList.toggle('active', chip.getAttribute('data-mood') === dominant);
    });

    dom.moodBadgeDot.style.background = m.swatch;
    dom.moodBadgeText.textContent = m.name;
    dom.greetingText.textContent = m.greeting;
    dom.greetingEn.textContent = m.enTitle;
    dom.calPhaseMini.textContent = m.phaseCn;
    dom.customText1.textContent = state.customText1.trim() || m.quote1;
    dom.customText2.textContent = state.customText2.trim() || m.quote2;

    const modeTag = state.scrubHour !== null ? 'PREVIEW'
                  : state.mode === 'auto_24h' ? '24H GRADIENT'
                  : state.mode === 'demo_cycle' ? 'DEMO'
                  : 'MANUAL';
    dom.modeBadgeTag.textContent = modeTag;
    dom.dockModeText.textContent = state.mode === 'auto_24h' ? '24h' : state.mode === 'demo_cycle' ? '轮播' : '手动';
    dom.btnModeAuto.classList.toggle('active', state.mode === 'auto_24h');
    dom.btnModeDemo.classList.toggle('active', state.mode === 'demo_cycle');

    const pct = (((h % 24) + 24) % 24) / 24 * 100;
    dom.timelineNeedle.style.left = `${pct.toFixed(2)}%`;
    const hhmm = formatHHMM(h);
    dom.timelineNeedleLabel.textContent = hhmm;
    dom.timelineReadout.textContent = `${state.scrubHour !== null ? '预览' : '实时'} · ${hhmm} (${m.shortName})`;

    applyWidgetLayout(h);
    state.lastMoodApplied = dominant;
  }

  /* ---------- 时钟与月历 ---------- */
  function renderCalendar(now) {
    const y = now.getFullYear(), mo = now.getMonth(), d = now.getDate();
    const key = `${y}-${mo}-${d}`;
    if (key === state.lastCalendarKey) return;
    state.lastCalendarKey = key;
    dom.calTitle.textContent = `${y}年${mo + 1}月`;
    const first = new Date(y, mo, 1).getDay();
    const days = new Date(y, mo + 1, 0).getDate();
    const prev = new Date(y, mo, 0).getDate();
    const cells = [];
    for (let i = first - 1; i >= 0; i--) cells.push(`<div class="cal-cell muted">${prev - i}</div>`);
    for (let day = 1; day <= days; day++) cells.push(`<div class="cal-cell${day === d ? ' today' : ''}">${day}</div>`);
    const rem = (7 - (cells.length % 7)) % 7;
    for (let n = 1; n <= rem; n++) cells.push(`<div class="cal-cell muted">${n}</div>`);
    dom.calGrid.innerHTML = cells.join('');
  }

  function updateClock() {
    if (state.isPaused || document.hidden) return;
    const now = new Date();
    const sec = now.getSeconds();
    if (sec === state.lastClockSecond && state.scrubHour === null) return;
    state.lastClockSecond = sec;

    let h24 = now.getHours(), min = now.getMinutes(), dispSec = sec;
    if (state.scrubHour !== null) {
      const w = ((state.scrubHour % 24) + 24) % 24;
      h24 = Math.floor(w); min = Math.floor((w - h24) * 60); dispSec = 0;
    }

    let h = h24, ampm = '';
    if (!state.clock24h) { ampm = h >= 12 ? 'PM' : 'AM'; h = h % 12 || 12; }
    const hh = String(h).padStart(2, '0'), mm = String(min).padStart(2, '0'), ss = String(dispSec).padStart(2, '0');

    dom.clockHh.textContent = hh; dom.clockMm.textContent = mm;
    dom.clockSec.textContent = `${ss}s`; dom.clockSec.classList.toggle('hidden', !state.showSeconds);
    dom.clockAmpm.textContent = ampm; dom.clockAmpm.classList.toggle('hidden', state.clock24h);

    dom.cpHh.textContent = hh; dom.cpMm.textContent = mm;
    dom.cpSec.textContent = ss; dom.cpSec.classList.toggle('hidden', !state.showSeconds);
    dom.cpCycleTag.textContent = state.clock24h ? '24H' : ampm;
    dom.cpYear.textContent = String(now.getFullYear());
    dom.cpWeek.textContent = WEEKDAYS_SHORT[now.getDay()];
    dom.cpDate.textContent = `${String(now.getMonth() + 1).padStart(2, '0')}.${String(now.getDate()).padStart(2, '0')}`;
    dom.dateText.textContent = `${now.getFullYear()}年${now.getMonth() + 1}月${now.getDate()}日`;
    dom.weekText.textContent = WEEKDAYS_SPACED[now.getDay()];

    renderCalendar(now);
    applyMoodsAndTime();
  }

  function syncUI() {
    body.setAttribute('data-quality', state.quality);
    body.setAttribute('data-widget-style', state.widgetStyle);
    dom.widgetClock.setAttribute('data-layout', state.clockLayout);
    dom.widgetStage.classList.toggle('hidden', !state.widgetEnabled);
    dom.widgetDateRow.classList.toggle('hidden', !state.showDate);
    dom.widgetCalendar.classList.toggle('hidden', !state.showCalendar);
    dom.widgetAudioWrap.classList.toggle('hidden', !state.audioWidgetBar);
    dom.liquidDock.classList.toggle('hidden', !state.showDock);
    dom.fpsBadge.classList.toggle('hidden', !state.showFps);
    document.documentElement.style.setProperty('--veil-alpha', String(state.veilAlpha / 100));

    document.querySelectorAll('button[data-quality]').forEach((b) => b.classList.toggle('active', b.getAttribute('data-quality') === state.quality));
    document.querySelectorAll('button[data-widget-style]').forEach((b) => b.classList.toggle('active', b.getAttribute('data-widget-style') === state.widgetStyle));
    document.querySelectorAll('button[data-cycle]').forEach((b) => b.classList.toggle('active', b.getAttribute('data-cycle') === (state.clock24h ? '24h' : '12h')));
    dom.btnToggleGlide.classList.toggle('active', state.capsuleGlide);
    dom.btnToggleCalendar.classList.toggle('active', state.showCalendar);

    renderTimeRailTicks();
    resizeStage();
    applyMoodsAndTime();
    updateMediaCard();
    syncPlayback();
  }

  /* ---------- 媒体卡片 ---------- */
  function updateMediaCard() {
    const show = state.showMedia && Boolean(state.media.title);
    dom.widgetMedia.classList.toggle('hidden', !show);
    if (!show) return;
    dom.mediaTitle.textContent = state.media.title || '—';
    dom.mediaArtist.textContent = state.media.artist || '';
    dom.mediaStateLabel.textContent = state.media.playing ? 'NOW PLAYING' : 'PAUSED';
    if (state.media.cover) { dom.mediaCover.src = state.media.cover; dom.mediaCover.classList.remove('hidden'); }
    else dom.mediaCover.classList.add('hidden');
    const pct = state.media.duration > 0 ? Math.min(100, (state.media.position / state.media.duration) * 100) : 0;
    dom.mediaProgressFill.style.width = `${pct.toFixed(1)}%`;
  }
  if (typeof window.wallpaperRegisterMediaPropertiesListener === 'function') {
    window.wallpaperRegisterMediaPropertiesListener((ev) => { state.media.title = ev.title || ''; state.media.artist = ev.artist || ''; updateMediaCard(); });
  }
  if (typeof window.wallpaperRegisterMediaPlaybackListener === 'function') {
    window.wallpaperRegisterMediaPlaybackListener((ev) => { state.media.playing = ev.state === 1; updateMediaCard(); });
  }
  if (typeof window.wallpaperRegisterMediaThumbnailListener === 'function') {
    window.wallpaperRegisterMediaThumbnailListener((ev) => { state.media.cover = ev.thumbnail || null; updateMediaCard(); });
  }
  if (typeof window.wallpaperRegisterMediaTimelineListener === 'function') {
    window.wallpaperRegisterMediaTimelineListener((ev) => { state.media.position = ev.position || 0; state.media.duration = ev.duration || 0; updateMediaCard(); });
  }

  /* ---------- 交互绑定 ---------- */
  let pointerX = 0.5, pointerY = 0.5, smoothPX = 0.5, smoothPY = 0.5, lastTrailAt = 0;
  window.addEventListener('pointermove', (e) => {
    if (state.isPaused || document.hidden) return;
    pointerX = Math.max(0, Math.min(1, e.clientX / Math.max(1, window.innerWidth)));
    pointerY = Math.max(0, Math.min(1, e.clientY / Math.max(1, window.innerHeight)));
    const now = performance.now();
    if (state.mouseTrail && state.quality !== 'eco' && now - lastTrailAt > 26 && trails.length < 28) {
      lastTrailAt = now;
      const r = dom.sceneRig.getBoundingClientRect();
      trails.push({ x: ((e.clientX - r.left) / Math.max(1, r.width)) * fxW, y: ((e.clientY - r.top) / Math.max(1, r.height)) * fxH, vx: (Math.random() - 0.5) * 18, vy: -10 - Math.random() * 14, size: 16 + Math.random() * 14, life: 0.55, maxLife: 0.55 });
    }
  }, { passive: true });

  dom.stage.addEventListener('pointerdown', (e) => {
    if (state.isPaused || document.hidden) return;
    if (e.target.closest('#liquid-dock') || !state.clickRipple || state.quality === 'eco' || ripples.length >= 6) return;
    const r = dom.sceneRig.getBoundingClientRect();
    ripples.push({ x: ((e.clientX - r.left) / Math.max(1, r.width)) * fxW, y: ((e.clientY - r.top) / Math.max(1, r.height)) * fxH, life: 0.72, maxLife: 0.72 });
  });

  document.querySelectorAll('.theme-chip').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.mode = 'manual';
      state.manualMood = btn.getAttribute('data-mood');
      state.scrubHour = null;
      dom.btnResumeLive.classList.add('hidden');
      applyMoodsAndTime();
    });
  });

  const setDrawer = (open) => { state.drawerExpanded = open; dom.dockDrawer.classList.toggle('collapsed', !open); dom.liquidDock.classList.toggle('expanded', open); };
  dom.btnDrawerToggle.addEventListener('click', () => setDrawer(!state.drawerExpanded));
  dom.btnDrawerClose.addEventListener('click', () => setDrawer(false));

  dom.btnQuickMode.addEventListener('click', () => {
    const order = ['auto_24h', 'demo_cycle', 'manual'];
    state.mode = order[(order.indexOf(state.mode) + 1) % order.length];
    state.scrubHour = null; state.demoTimer = 0; dom.btnResumeLive.classList.add('hidden');
    applyMoodsAndTime();
  });
  dom.btnModeAuto.addEventListener('click', () => { state.mode = 'auto_24h'; state.scrubHour = null; dom.btnResumeLive.classList.add('hidden'); applyMoodsAndTime(); });
  dom.btnModeDemo.addEventListener('click', () => { state.mode = 'demo_cycle'; state.scrubHour = null; state.demoTimer = 0; dom.btnResumeLive.classList.add('hidden'); applyMoodsAndTime(); });

  document.querySelectorAll('button[data-quality]').forEach((b) => b.addEventListener('click', () => { state.quality = b.getAttribute('data-quality'); syncUI(); }));
  document.querySelectorAll('button[data-widget-style]').forEach((b) => b.addEventListener('click', () => { state.widgetStyle = b.getAttribute('data-widget-style'); syncUI(); }));
  document.querySelectorAll('button[data-cycle]').forEach((b) => b.addEventListener('click', () => { state.clock24h = b.getAttribute('data-cycle') === '24h'; state.lastClockSecond = -1; syncUI(); updateClock(); }));
  dom.btnToggleGlide.addEventListener('click', () => { state.capsuleGlide = !state.capsuleGlide; syncUI(); });
  if (dom.sliderPosX) {
    dom.sliderPosX.addEventListener('input', () => {
      state.widgetX = Number(dom.sliderPosX.value);
      if (state.widgetStyle !== 'compact_pill') state.autoLayout = false;
      applyWidgetLayout(getEffectiveHour());
    });
  }
  if (dom.sliderPosY) {
    dom.sliderPosY.addEventListener('input', () => {
      if (state.widgetStyle === 'compact_pill' && state.capsuleGlide) return;
      state.widgetY = Number(dom.sliderPosY.value);
      if (state.widgetStyle !== 'compact_pill') state.autoLayout = false;
      applyWidgetLayout(getEffectiveHour());
    });
  }
  dom.btnToggleCalendar.addEventListener('click', () => { state.showCalendar = !state.showCalendar; syncUI(); });
  dom.btnResumeLive.addEventListener('click', () => { state.scrubHour = null; state.lastClockSecond = -1; dom.btnResumeLive.classList.add('hidden'); updateClock(); });

  let scrubbing = false;
  function scrub(e) {
    const rect = dom.timelineTrack.getBoundingClientRect();
    state.scrubHour = Math.max(0, Math.min(1, (e.clientX - rect.left) / Math.max(1, rect.width))) * 24;
    if (state.mode === 'manual') state.mode = 'auto_24h';
    dom.btnResumeLive.classList.remove('hidden');
    updateClock();
  }
  dom.timelineTrack.addEventListener('pointerdown', (e) => { scrubbing = true; dom.timelineTrack.setPointerCapture(e.pointerId); scrub(e); });
  dom.timelineTrack.addEventListener('pointermove', (e) => { if (scrubbing) scrub(e); });
  dom.timelineTrack.addEventListener('pointerup', () => { scrubbing = false; });
  dom.timelineTrack.addEventListener('pointercancel', () => { scrubbing = false; });

  /* ---------- Wallpaper Engine 属性监听 ---------- */
  const readB = (p, k, c) => (p[k] && typeof p[k].value === 'boolean' ? p[k].value : c);
  const readV = (p, k, c) => (p[k] && p[k].value !== undefined ? p[k].value : c);

  window.wallpaperPropertyListener = {
    applyGeneralProperties(p) {
      setRate(p?.fps);
    },
    applyUserProperties(p) {
      if (!p) return;
      state.mode = readV(p, 'time_mode', state.mode);
      state.manualMood = readV(p, 'manual_mood', state.manualMood);
      state.quality = readV(p, 'quality_mode', state.quality);
      state.showDock = readB(p, 'show_liquid_dock', state.showDock);
      state.showFps = readB(p, 'fps_enabled', state.showFps);
      state.widgetEnabled = readB(p, 'widget_enabled', state.widgetEnabled);
      state.widgetStyle = readV(p, 'widget_style', state.widgetStyle);
      state.capsuleGlide = readB(p, 'capsule_time_glide', state.capsuleGlide);
      state.showTimeRail = readB(p, 'show_time_rail', state.showTimeRail);
      state.autoLayout = readB(p, 'theme_auto_layout', state.autoLayout);
      state.widgetX = Number(readV(p, 'widget_x', state.widgetX));
      state.widgetY = Number(readV(p, 'widget_y', state.widgetY));
      state.widgetScale = Number(readV(p, 'widget_scale', state.widgetScale));
      state.widgetOpacity = Number(readV(p, 'widget_opacity', state.widgetOpacity));
      state.clock24h = readB(p, 'clock_24h', state.clock24h);
      state.clockLayout = readV(p, 'clock_layout', state.clockLayout);
      state.showSeconds = readB(p, 'show_seconds', state.showSeconds);
      state.showDate = readB(p, 'show_date', state.showDate);
      state.showCalendar = readB(p, 'show_calendar', state.showCalendar);
      state.showMedia = readB(p, 'media_card_enabled', state.showMedia);
      state.customText1 = String(readV(p, 'custom_text_1', state.customText1) || '');
      state.customText2 = String(readV(p, 'custom_text_2', state.customText2) || '');
      state.particleDensity = Number(readV(p, 'particle_density', state.particleDensity));
      state.parallaxStrength = Number(readV(p, 'parallax_strength', state.parallaxStrength));
      state.mouseTrail = readB(p, 'mouse_trail_enabled', state.mouseTrail);
      state.clickRipple = readB(p, 'click_ripple_enabled', state.clickRipple);
      state.audioEnabled = readB(p, 'audio_bar_enabled', state.audioEnabled);
      state.audioStyle = readV(p, 'audio_bar_style', state.audioStyle);
      state.audioOpacity = Number(readV(p, 'audio_bar_opacity', state.audioOpacity));
      state.audioScale = Number(readV(p, 'audio_bar_scale', state.audioScale));
      state.audioSensitivity = Number(readV(p, 'audio_bar_sensitivity', state.audioSensitivity));
      state.audioWidgetBar = readB(p, 'audio_widget_bar', state.audioWidgetBar);
      state.veilAlpha = Number(readV(p, 'veil_alpha', state.veilAlpha));
      state.lastClockSecond = -1;
      syncUI();
      updateClock();
    },
    setPaused(paused) {
      state.isPaused = Boolean(paused);
      syncPlayback();
    }
  };

  /* ---------- 主循环（Eco 模式仅停 rAF，保留 setInterval 胶囊竖向滑移！） ---------- */
  let rafId = 0, lastFrameMs = 0, fpsCount = 0, fpsWindowStart = performance.now(), elapsedSec = 0;
  function tick(nowMs) {
    rafId = 0;
    if (state.isPaused || document.hidden || state.quality === 'eco') return;
    const minInterval = 1000 / (state.quality === 'balanced' ? Math.min(30, fpsLimit) : fpsLimit);
    if (lastFrameMs && nowMs + 0.5 < nextFrameMs) {
      rafId = requestAnimationFrame(tick); return;
    }
    nextFrameMs = (lastFrameMs && nowMs - nextFrameMs < minInterval ? nextFrameMs : nowMs) + minInterval;
    const dt = lastFrameMs
      ? Math.min(Math.max(100, minInterval * 1.5), Math.max(0, nowMs - lastFrameMs)) / 1000
      : Math.min(1 / 60, minInterval / 1000);
    lastFrameMs = nowMs;
    elapsedSec += dt;
    const nowSec = elapsedSec;

    const ps = state.parallaxStrength / 100;
    if (ps > 0.01 && (transformDirty || smoothPX !== pointerX || smoothPY !== pointerY)) {
      const ease = -Math.expm1(-6 * dt);
      smoothPX += (pointerX - smoothPX) * ease;
      smoothPY += (pointerY - smoothPY) * ease;
      if (Math.abs(pointerX - smoothPX) < 0.0005) smoothPX = pointerX;
      if (Math.abs(pointerY - smoothPY) < 0.0005) smoothPY = pointerY;
      const dx = (smoothPX - 0.5) * ps, dy = (smoothPY - 0.5) * ps;
      if (fpsLimit > 24) dom.sceneRig.style.transform = `translate3d(calc(-50% + ${(-18 * dx).toFixed(2)}px), calc(-50% + ${(-10 * dy).toFixed(2)}px), 0) scale(${rigScale})`;
      // Keep pointer updates local to the widget instead of changing inherited page styles.
      widgetBox.style.transform =
        `translate3d(calc(-50% + ${(dx * 8).toFixed(2)}px), calc(-50% + ${(dy * 5).toFixed(2)}px), 0) ` +
        `scale(var(--widget-scale)) rotateX(${(dy * -4).toFixed(2)}deg) rotateY(${(dx * 5).toFixed(2)}deg)`;
      transformDirty = false;
    }

    const bass = audioIdle ? 0 : updateAudioSmooth(dt, nowSec);
    stepAndDrawParticles(dt, nowSec, bass);
    if (!audioIdle) {
      if (isWE && performance.now() - lastAudioTime > 1200 && audioSmooth.every(v => v < 0.0001)) {
        audioSmooth.fill(0);
        audioIdle = true;
      }
      drawAudio();
    }

    if (state.showFps) {
      fpsCount++;
      if (nowMs - fpsWindowStart >= 500) {
        dom.fpsValue.textContent = `${Math.round((fpsCount * 1000) / (nowMs - fpsWindowStart))} FPS`;
        fpsCount = 0; fpsWindowStart = nowMs;
      }
    }
    rafId = requestAnimationFrame(tick);
  }
  function scheduleLoop() {
    if (!rafId && !state.isPaused && !document.hidden && state.quality !== 'eco') {
      lastFrameMs = nextFrameMs = fpsCount = 0;
      fpsWindowStart = performance.now();
      rafId = requestAnimationFrame(tick);
    }
  }
  let demoClock = 0;
  function clockPulse() {
    if (state.isPaused || document.hidden) return;
    const now = performance.now();
    if (state.mode === 'demo_cycle' && state.scrubHour === null && demoClock) {
      state.demoTimer += (now - demoClock) / 1000;
      if (state.demoTimer >= 8) {
        const steps = Math.floor(state.demoTimer / 8);
        state.demoTimer %= 8;
        state.demoIndex = (state.demoIndex + steps) % MOOD_ORDER.length;
        applyMoodsAndTime();
      }
    }
    demoClock = now;
    updateClock();
  }
  function syncPlayback() {
    const suspended = state.isPaused || document.hidden;
    body.classList.toggle('we-paused', suspended);
    if (suspended) demoClock = 0;
    else if (!demoClock) demoClock = performance.now();
    if (suspended || state.quality === 'eco' || !state.showFps) {
      dom.fpsValue.textContent = '— FPS';
      fpsCount = 0; fpsWindowStart = performance.now();
    }
    if (suspended || state.quality === 'eco') {
      if (rafId) cancelAnimationFrame(rafId);
      rafId = 0;
    } else {
      scheduleLoop();
    }
  }
  document.addEventListener('visibilitychange', syncPlayback);
  window.addEventListener('resize', resizeStage, { passive: true });

  buildTimeline();
  renderTimeRailTicks();
  syncUI();
  updateClock();
  setInterval(clockPulse, 500);
  scheduleLoop();
})();
