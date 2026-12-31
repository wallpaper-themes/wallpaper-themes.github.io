/*!
 * Time Variation · 液态玻璃三主题 (守岸人 / 春日野穹 / 白艺术 Miku)
 * Zero-Lag 60FPS Wallpaper Engine Web Engine (GPL-3.0-or-later)
 */
(() => {
  'use strict';

  /* ---------- 常量与主题元数据 ---------- */
  const THEME_ORDER = ['shorekeeper_morning', 'sora_noon', 'miku_whiteart'];

  const THEMES = {
    shorekeeper_morning: {
      id: 'shorekeeper_morning',
      name: '守岸人 · 晨光自拍',
      shortName: '晨光 · 守岸人',
      swatch: '#89c4ff',
      enTitle: 'SHOREKEEPER DAWN',
      greeting: '晨光微熹 · 守岸人',
      quote1: '晨光微熹 · 守岸人',
      quote2: '愿第一缕海岸晨光，温柔落进你的梦里。',
      accentRgb: [152, 206, 255],
      accent2Rgb: [212, 168, 255],
      autoLayout: { x: 84, y: 34, align: 'flex-end', textAlign: 'right' },
      hasVideo: true,
      videoId: 'vid-shorekeeper',
      particleMode: 'morning_mote',
      barColor: '#98ceff'
    },
    sora_noon: {
      id: 'sora_noon',
      name: '春日野穹 · 午间休憩',
      shortName: '午间 · 春日野穹',
      swatch: '#ffc882',
      enTitle: 'SORA NOONLIGHT',
      greeting: '午后暖阳 · 春日野穹',
      quote1: '午后暖阳 · 春日野穹',
      quote2: '微风轻拂窗棂，此刻恰好适合小憩片刻。',
      accentRgb: [255, 204, 132],
      accent2Rgb: [255, 166, 118],
      autoLayout: { x: 84.5, y: 27, align: 'flex-end', textAlign: 'right' },
      hasVideo: true,
      videoId: 'vid-sora',
      particleMode: 'noon_pollen',
      barColor: '#ffcc84'
    },
    miku_whiteart: {
      id: 'miku_whiteart',
      name: '白艺术 · Miku',
      shortName: '白艺术 · Miku',
      swatch: '#e6ecf5',
      enTitle: 'MIKU WHITE ART',
      greeting: '纯白花影 · 初音未来',
      quote1: '纯白花影 · 初音未来',
      quote2: '在无瑕的斜光与白花间，静听风的回响。',
      accentRgb: [222, 232, 248],
      accent2Rgb: [186, 204, 228],
      autoLayout: { x: 83.5, y: 50, align: 'flex-end', textAlign: 'right' },
      hasVideo: false,
      videoId: null,
      particleMode: 'white_petal',
      barColor: '#e2ecfa'
    }
  };

  const PHASE_INFO = {
    dawn:    { label: 'DAWN',    cn: '破晓', tint: 'radial-gradient(ellipse 95% 80% at 22% 18%, rgba(255, 188, 152, 0.24), rgba(112, 132, 196, 0.14) 68%, rgba(16, 24, 48, 0.18))' },
    morning: { label: 'MORNING', cn: '晨光', tint: 'radial-gradient(ellipse 90% 80% at 26% 14%, rgba(186, 224, 255, 0.20), rgba(120, 178, 240, 0.06) 65%, rgba(10, 20, 38, 0.08))' },
    noon:    { label: 'NOON',    cn: '午间', tint: 'radial-gradient(ellipse 92% 82% at 50% 10%, rgba(255, 228, 176, 0.18), rgba(255, 200, 138, 0.06) 65%, rgba(36, 24, 14, 0.06))' },
    sunset:  { label: 'SUNSET',  cn: '暮色', tint: 'radial-gradient(ellipse 94% 84% at 78% 24%, rgba(255, 148, 108, 0.28), rgba(132, 92, 146, 0.16) 62%, rgba(18, 14, 34, 0.26))' },
    night:   { label: 'NIGHT',   cn: '静夜', tint: 'radial-gradient(ellipse 95% 90% at 50% 30%, rgba(44, 62, 108, 0.22), rgba(14, 20, 42, 0.42) 68%, rgba(8, 12, 26, 0.56))' }
  };

  const WEEKDAYS_SHORT = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];
  const WEEKDAYS_SPACED = ['S U N', 'M O N', 'T U E', 'W E D', 'T H U', 'F R I', 'S A T'];

  /* ---------- 状态 ---------- */
  const isWE = typeof window.wallpaperRegisterAudioListener === 'function'
            || typeof window.wallpaperRequestRandomFileForProperty === 'function'
            || navigator.userAgent.indexOf('Valve Steam') !== -1;

  const state = {
    mode: 'auto_24h',          // auto_24h | day_night_gradient | manual | demo_cycle
    manualTheme: 'shorekeeper_morning',
    activeTheme: 'shorekeeper_morning',
    lightingMood: 'auto',      // auto | dawn | morning | noon | sunset | night
    morningHour: 5,
    noonHour: 11,
    eveningHour: 17,
    tintIntensity: 48,         // 0..100
    quality: 'ultra',          // ultra | balanced | eco
    source: 'video',           // video | static
    showDock: true,
    showFps: false,

    widgetEnabled: true,
    widgetStyle: 'compact_pill', // compact_pill (默认放大版) | liquid_glass_card | editorial_minimal
    capsuleGlide: true,          // 12h / 24h 竖向时间滑移（节能模式同样平滑生效）
    showTimeRail: true,          // 显示右侧竖向时间滑轨
    autoLayout: true,
    widgetX: 90,
    widgetY: 48,
    widgetScale: 100,
    widgetOpacity: 97,
    clock24h: true,
    clockLayout: 'inline',     // inline | stacked
    showSeconds: true,
    showDate: true,
    showCalendar: true,
    showMedia: true,
    customText1: '',
    customText2: '',

    particleDensity: 100,      // 0..180
    parallaxStrength: 80,      // 0..160
    mouseTrail: true,
    clickRipple: true,
    audioEnabled: true,
    audioStyle: 'arc_bottom',
    audioScale: 100,
    audioOpacity: 78,
    audioSensitivity: 1.35,
    audioWidgetBar: true,
    veilAlpha: 0,              // 0..50

    // 运行时控制
    isPaused: false,
    drawerExpanded: false,
    scrubHour: null,           // 拖动时间轴预览时的虚拟小时
    demoTimer: 0,
    demoIndex: 0,
    currentPhase: 'morning',
    lastCalendarKey: '',
    lastClockSecond: -1,
    lastThemeApplied: '',
    lastLayoutApplied: '',
    media: {
      title: '',
      artist: '',
      cover: null,
      playing: false,
      position: 0,
      duration: 0
    }
  };

  /* ---------- DOM 缓存 ---------- */
  const $ = (id) => document.getElementById(id);
  const body = document.body;
  const dom = {
    stage: $('stage'),
    sceneRig: $('scene-rig'),
    vidShorekeeper: $('vid-shorekeeper'),
    vidSora: $('vid-sora'),
    tintLayer: $('time-tint-layer'),
    fxCanvas: $('fx-canvas'),
    vizCanvas: $('viz-canvas'),
    miniAudioCanvas: $('mini-audio-canvas'),
    statusBadges: $('status-badges'),
    themeBadgeDot: $('theme-badge-dot'),
    themeBadgeText: $('theme-badge-text'),
    modeBadgeTag: $('mode-badge-tag'),
    phaseBadgeText: $('phase-badge-text'),
    fpsBadge: $('fps-badge'),
    fpsValue: $('fps-value'),
    widgetStage: $('widget-stage'),
    widgetRoot: $('widget-root'),
    cpYear: $('cp-year'),
    cpCycleTag: $('cp-cycle-tag'),
    cpHh: $('cp-hh'),
    cpMm: $('cp-mm'),
    cpSec: $('cp-sec'),
    cpWeek: $('cp-week'),
    cpDate: $('cp-date'),
    timeRail: $('time-rail'),
    timeRailFill: $('time-rail-fill'),
    timeRailDot: $('time-rail-dot'),
    timeRailTicks: $('time-rail-ticks'),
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
    btnModeGradient: $('btn-mode-gradient'),
    btnModeDemo: $('btn-mode-demo'),
    btnToggleCalendar: $('btn-toggle-calendar'),
    btnToggleGlide: $('btn-toggle-glide'),
    btnResumeLive: $('btn-resume-live'),
    sliderPosX: $('slider-pos-x'),
    sliderPosY: $('slider-pos-y'),
    labelPosX: $('label-pos-x'),
    labelPosY: $('label-pos-y')
  };

  const themeLayers = {
    shorekeeper_morning: document.querySelector('[data-theme-layer="shorekeeper_morning"]'),
    sora_noon: document.querySelector('[data-theme-layer="sora_noon"]'),
    miku_whiteart: document.querySelector('[data-theme-layer="miku_whiteart"]')
  };

  const fxCtx = dom.fxCanvas.getContext('2d');
  const vizCtx = dom.vizCanvas.getContext('2d');
  const miniCtx = dom.miniAudioCanvas.getContext('2d');

  /* ---------- 预烘焙离屏精灵（运行期零 shadowBlur / 零 radialGradient） ---------- */
  function makeOrbSprite(r, g, b, size = 64, hardCore = false) {
    const c = document.createElement('canvas');
    c.width = c.height = size;
    const ctx = c.getContext('2d');
    const mid = size / 2;
    const grad = ctx.createRadialGradient(mid, mid, 0, mid, mid, mid);
    if (hardCore) {
      grad.addColorStop(0, 'rgba(255,255,255,1)');
      grad.addColorStop(0.22, `rgba(${r},${g},${b},0.85)`);
      grad.addColorStop(0.55, `rgba(${r},${g},${b},0.20)`);
      grad.addColorStop(1, `rgba(${r},${g},${b},0)`);
    } else {
      grad.addColorStop(0, `rgba(${r},${g},${b},0.92)`);
      grad.addColorStop(0.35, `rgba(${r},${g},${b},0.42)`);
      grad.addColorStop(0.75, `rgba(${r},${g},${b},0.08)`);
      grad.addColorStop(1, `rgba(${r},${g},${b},0)`);
    }
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
    return c;
  }

  function makeStarSprite(r, g, b, size = 64) {
    const c = document.createElement('canvas');
    c.width = c.height = size;
    const ctx = c.getContext('2d');
    const m = size / 2;
    const glow = ctx.createRadialGradient(m, m, 0, m, m, m * 0.72);
    glow.addColorStop(0, 'rgba(255,255,255,0.95)');
    glow.addColorStop(0.3, `rgba(${r},${g},${b},0.45)`);
    glow.addColorStop(1, `rgba(${r},${g},${b},0)`);
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, size, size);

    ctx.fillStyle = 'rgba(255,255,255,0.95)';
    ctx.beginPath();
    ctx.moveTo(m, m - size * 0.40);
    ctx.quadraticCurveTo(m + 2.5, m - 2.5, m + size * 0.40, m);
    ctx.quadraticCurveTo(m + 2.5, m + 2.5, m, m + size * 0.40);
    ctx.quadraticCurveTo(m - 2.5, m + 2.5, m - size * 0.40, m);
    ctx.quadraticCurveTo(m - 2.5, m - 2.5, m, m - size * 0.40);
    ctx.closePath();
    ctx.fill();
    return c;
  }

  function makePetalSprite(size = 48) {
    const c = document.createElement('canvas');
    c.width = c.height = size;
    const ctx = c.getContext('2d');
    ctx.translate(size / 2, size / 2);
    ctx.rotate(-0.4);
    const g = ctx.createRadialGradient(-2, -3, 1, 0, 0, size * 0.44);
    g.addColorStop(0, 'rgba(255,255,255,0.95)');
    g.addColorStop(0.65, 'rgba(232,238,248,0.68)');
    g.addColorStop(1, 'rgba(210,220,235,0.12)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(0, -size * 0.36);
    ctx.bezierCurveTo(size * 0.28, -size * 0.18, size * 0.24, size * 0.22, 0, size * 0.34);
    ctx.bezierCurveTo(-size * 0.24, size * 0.22, -size * 0.28, -size * 0.18, 0, -size * 0.36);
    ctx.fill();
    return c;
  }

  const SPRITES = {
    blueOrb: makeOrbSprite(156, 212, 255, 64, true),
    violetStar: makeStarSprite(216, 178, 255, 64),
    amberOrb: makeOrbSprite(255, 210, 142, 64, true),
    creamOrb: makeOrbSprite(255, 240, 208, 64, false),
    whitePetal: makePetalSprite(48),
    silverStar: makeStarSprite(230, 238, 255, 64)
  };

  /* ---------- 舞台 16:9 锁定尺寸与 画布 HiDPI 缩放 ---------- */
  let stageW = window.innerWidth;
  let stageH = window.innerHeight;
  let dpr = 1, rigZoom = 1, spectrumIdle = false;

  function resizeStage() {
    stageW = Math.max(320, window.innerWidth);
    stageH = Math.max(240, window.innerHeight);
    const targetAspect = 16 / 9;
    const viewAspect = stageW / stageH;
    let rigW, rigH;
    if (viewAspect >= targetAspect) {
      rigW = stageW;
      rigH = stageW / targetAspect;
    } else {
      rigH = stageH;
      rigW = stageH * targetAspect;
    }
    document.documentElement.style.setProperty('--rig-w', `${rigW.toFixed(1)}px`);
    document.documentElement.style.setProperty('--rig-h', `${rigH.toFixed(1)}px`);

    const capDpr = state.quality === 'balanced' ? 1.0 : 1.5;
    dpr = Math.min(window.devicePixelRatio || 1, capDpr);

    const eco = state.quality === 'eco';
    const vizOn = !eco && state.audioEnabled && state.audioStyle !== 'none';
    // 留足弧线峰值、描边和双层波形的范围，侧边和圆环沿用全屏坐标。
    const scale = state.audioScale / 100;
    let top = 0, bottom = stageH;
    if (state.audioStyle === 'arc_bottom') {
      top = Math.max(0, Math.floor(stageH * 0.86 - 76 * scale - 12));
    } else if (['classic_bars','wave_ocean','minimal_line','mirror_wave'].includes(state.audioStyle)) {
      top = Math.max(0, Math.floor(stageH - 119 - 88 * scale));
    } else if (state.audioStyle === 'top_curtain') {
      bottom = Math.min(stageH, Math.ceil(78 * scale + 8));
    }
    const height = bottom - top;
    const vizDpr = Math.min(window.devicePixelRatio || 1, state.quality === 'balanced' ? 1.25 : 2,
      Math.sqrt(8294400 / (stageW * height)));
    dom.vizCanvas.style.top = top + 'px';
    dom.vizCanvas.style.height = height + 'px';
    dom.vizCanvas.style.display = vizOn ? '' : 'none';
    function fit(canvas, w, h) {
      if (canvas.width !== w) canvas.width = w;
      if (canvas.height !== h) canvas.height = h;
    }
    fit(dom.fxCanvas, eco ? 1 : Math.round(rigW * dpr), eco ? 1 : Math.round(rigH * dpr));
    fit(dom.vizCanvas, vizOn ? Math.round(stageW * vizDpr) : 1, vizOn ? Math.round(height * vizDpr) : 1);
    fxCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    vizCtx.setTransform(vizDpr, 0, 0, vizDpr, 0, -top * vizDpr);
    spectrumIdle = false;
    if (eco) miniCtx.clearRect(0, 0, dom.miniAudioCanvas.width, dom.miniAudioCanvas.height);
    const strength = eco ? 0 : state.parallaxStrength / 100;
    rigZoom = strength > 0.01 ? 1 + Math.max((18 * strength + 2) / rigW, (10 * strength + 2) / rigH) : 1;
    if (strength <= 0.01) {
      dom.sceneRig.style.transform = 'translate3d(-50%, -50%, 0)';
      for (const name of ['tx','ty','rx','ry']) document.documentElement.style.removeProperty('--widget-' + name);
    }
    fxW = rigW;
    fxH = rigH;
  }

  let fxW = 1920;
  let fxH = 1080;

  /* ---------- 粒子池 / 鼠标尾迹 / 点击涟漪（零每帧分配） ---------- */
  const MAX_PARTICLES = 90;
  const particles = new Array(MAX_PARTICLES);
  const trails = [];
  const ripples = [];

  function initParticles() {
    for (let i = 0; i < MAX_PARTICLES; i++) {
      particles[i] = {
        x: Math.random() * 1920,
        y: Math.random() * 1080,
        vx: (Math.random() - 0.5) * 18,
        vy: -8 - Math.random() * 18,
        size: 10 + Math.random() * 24,
        alpha: 0.25 + Math.random() * 0.55,
        phase: Math.random() * Math.PI * 2,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 0.9,
        kind: i % 3
      };
    }
  }

  function stepAndDrawParticles(dt, nowSec, audioBass) {
    fxCtx.clearRect(0, 0, fxW, fxH);
    const theme = state.activeTheme;
    const densityFactor = (state.particleDensity / 100) * (state.quality === 'balanced' ? 0.55 : 1.0);
    const activeCount = Math.max(0, Math.min(MAX_PARTICLES, Math.round(52 * densityFactor)));
    const sx = fxW / 1920;
    const sy = fxH / 1080;
    const boost = 1 + audioBass * 0.65;

    for (let i = 0; i < activeCount; i++) {
      const p = particles[i];
      if (theme === 'shorekeeper_morning') {
        p.x += (p.vx * 0.55 + Math.sin(nowSec * 0.55 + p.phase) * 9) * dt;
        p.y += (p.vy * 0.72) * dt * boost;
        if (p.y < -40) { p.y = 1110; p.x = Math.random() * 1920; }
        if (p.x < -40) p.x = 1950;
        if (p.x > 1960) p.x = -30;
        const tw = 0.55 + 0.45 * Math.sin(nowSec * 1.9 + p.phase);
        const sp = p.kind === 0 ? SPRITES.violetStar : SPRITES.blueOrb;
        const sz = p.size * (p.kind === 0 ? 0.95 : 1.0) * sx;
        fxCtx.globalAlpha = p.alpha * tw * 0.78;
        fxCtx.drawImage(sp, p.x * sx - sz / 2, p.y * sy - sz / 2, sz, sz);
      } else if (theme === 'sora_noon') {
        p.x += (10 + Math.sin(nowSec * 0.45 + p.phase) * 14) * dt;
        p.y += (p.vy * 0.42 + Math.cos(nowSec * 0.35 + p.phase) * 6) * dt * boost;
        if (p.y < -40) { p.y = 1110; p.x = Math.random() * 1920; }
        if (p.x > 1960) p.x = -30;
        const tw = 0.60 + 0.40 * Math.sin(nowSec * 1.4 + p.phase);
        const sp = p.kind === 0 ? SPRITES.creamOrb : SPRITES.amberOrb;
        const sz = p.size * 1.15 * sx;
        fxCtx.globalAlpha = p.alpha * tw * 0.74;
        fxCtx.drawImage(sp, p.x * sx - sz / 2, p.y * sy - sz / 2, sz, sz);
      } else {
        // 白艺术 Miku：飘落花瓣与微光尘埃
        p.x += (18 + Math.sin(nowSec * 0.7 + p.phase) * 16) * dt;
        p.y += (24 + Math.abs(p.vy) * 0.65) * dt * boost;
        p.rot += p.vrot * dt;
        if (p.y > 1120) { p.y = -40; p.x = Math.random() * 1920; }
        if (p.x > 1960) p.x = -30;
        if (p.kind === 0) {
          const tw = 0.55 + 0.45 * Math.sin(nowSec * 2.1 + p.phase);
          const sz = p.size * 0.9 * sx;
          fxCtx.globalAlpha = p.alpha * tw * 0.85;
          fxCtx.drawImage(SPRITES.silverStar, p.x * sx - sz / 2, p.y * sy - sz / 2, sz, sz);
        } else {
          const sz = p.size * 1.1 * sx;
          fxCtx.save();
          fxCtx.translate(p.x * sx, p.y * sy);
          fxCtx.rotate(p.rot);
          fxCtx.globalAlpha = p.alpha * 0.72;
          fxCtx.drawImage(SPRITES.whitePetal, -sz / 2, -sz / 2, sz, sz);
          fxCtx.restore();
        }
      }
    }

    // 鼠标尾迹
    if (state.mouseTrail && trails.length > 0) {
      const sp = theme === 'sora_noon' ? SPRITES.amberOrb
               : theme === 'miku_whiteart' ? SPRITES.silverStar
               : SPRITES.blueOrb;
      for (let i = trails.length - 1; i >= 0; i--) {
        const t = trails[i];
        t.life -= dt;
        if (t.life <= 0) { trails.splice(i, 1); continue; }
        t.x += t.vx * dt;
        t.y += t.vy * dt;
        const k = t.life / t.maxLife;
        const sz = t.size * k;
        fxCtx.globalAlpha = k * 0.72;
        fxCtx.drawImage(sp, t.x - sz / 2, t.y - sz / 2, sz, sz);
      }
    }

    // 点击涟漪
    if (state.clickRipple && ripples.length > 0) {
      const [ar, ag, ab] = THEMES[theme].accentRgb;
      for (let i = ripples.length - 1; i >= 0; i--) {
        const r = ripples[i];
        r.life -= dt;
        if (r.life <= 0) { ripples.splice(i, 1); continue; }
        const k = 1 - r.life / r.maxLife;
        const rad = 16 + k * 140;
        fxCtx.globalAlpha = (1 - k) * 0.65;
        fxCtx.strokeStyle = `rgb(${ar},${ag},${ab})`;
        fxCtx.lineWidth = Math.max(1, (1 - k) * 3.0);
        fxCtx.beginPath();
        fxCtx.arc(r.x, r.y, rad, 0, Math.PI * 2);
        fxCtx.stroke();
      }
    }

    fxCtx.globalAlpha = 1;
  }

  /* ---------- 音频频谱系统（10 款高清暗底描边风格 + 迷你条） ---------- */
  const AUDIO_BINS = 64;
  const audioSmooth = new Float32Array(AUDIO_BINS);
  const audioTarget = new Float32Array(AUDIO_BINS);
  let hasExternalAudio = false;
  let lastAudioTime = 0;

  function handleAudioSamples(samples) {
    if ((!Array.isArray(samples) && !ArrayBuffer.isView(samples)) || samples.length < 32) return;
    const half = samples.length >> 1;
    let energy = 0;
    for (let i = 0; i < AUDIO_BINS; i++) {
      const idx = Math.min(half - 1, Math.floor((i / AUDIO_BINS) * half));
      const v = ((samples[idx] || 0) + (samples[idx + half] || 0)) * 0.5;
      const weighted = Math.min(1.2, Math.max(0, v * state.audioSensitivity * (1 + i * 0.012)));
      audioTarget[i] = weighted;
      energy += weighted;
    }
    if (energy > 0.06) {
      hasExternalAudio = true;
      lastAudioTime = performance.now();
    }
  }

  if (typeof window.wallpaperRegisterAudioListener === 'function') {
    window.wallpaperRegisterAudioListener(handleAudioSamples);
  }

  function updateAudioSmooth(dt, nowSec) {
    const age = performance.now() - lastAudioTime;
    const idleFallback = !isWE && age > 2000;
    let bass = 0;
    for (let i = 0; i < AUDIO_BINS; i++) {
      let target = audioTarget[i];
      if (idleFallback) {
        // 浏览器独立预览时柔和模拟律动；Wallpaper Engine 内无音频时静默归零
        target = 0.08 + 0.14 * Math.abs(Math.sin(nowSec * 1.8 + i * 0.28)) * Math.max(0.2, Math.sin(nowSec * 0.5 + i * 0.08));
      } else if (age > 1200) {
        target = 0;
      }
      const rate = target > audioSmooth[i] ? 16 : 6.5;
      audioSmooth[i] += (target - audioSmooth[i]) * Math.min(1, dt * rate);
      if (i < 10) bass += audioSmooth[i];
    }
    return bass / 10;
  }

  function drawAudioVisualizers() {
    const silent = isWE && audioSmooth.every(v => v < 0.0001);
    if (silent && spectrumIdle) return;
    spectrumIdle = silent;
    if (state.audioEnabled && state.audioStyle !== 'none') vizCtx.clearRect(0, 0, stageW, stageH);
    const theme = THEMES[state.activeTheme];
    const barCol = theme.barColor;

    // 迷你频谱条（位于桌面时钟组件下方）
    if (state.audioWidgetBar && state.widgetEnabled && state.widgetStyle !== 'compact_pill') {
      const mw = dom.miniAudioCanvas.width;
      const mh = dom.miniAudioCanvas.height;
      miniCtx.clearRect(0, 0, mw, mh);
      const count = 28;
      const step = mw / count;
      miniCtx.fillStyle = barCol;
      for (let i = 0; i < count; i++) {
        const val = Math.min(1, audioSmooth[Math.floor((i / count) * 44)]);
        const h = Math.max(2, val * (mh - 2));
        const x = i * step + 1.5;
        const y = mh - h;
        miniCtx.globalAlpha = 0.42 + val * 0.56;
        miniCtx.beginPath();
        if (miniCtx.roundRect) {
          miniCtx.roundRect(x, y, Math.max(2, step - 3.5), h, 2);
        } else {
          miniCtx.rect(x, y, Math.max(2, step - 3.5), h);
        }
        miniCtx.fill();
      }
      miniCtx.globalAlpha = 1;
    }

    if (!state.audioEnabled || state.audioStyle === 'none' || state.quality === 'eco') return;

    const alpha = Math.max(0.08, Math.min(1, state.audioOpacity / 100));
    const scale = state.audioScale / 100;
    vizCtx.save();
    vizCtx.globalAlpha = alpha;
    vizCtx.lineCap = 'round';
    vizCtx.lineJoin = 'round';

    const style = state.audioStyle;
    const strokeDark = 'rgba(10, 14, 24, 0.52)';

    if (style === 'arc_bottom') {
      const cx = stageW * 0.5;
      const cy = stageH + stageH * 0.44;
      const baseR = stageH * 0.58;
      const n = 56;
      const span = Math.PI * 0.42;
      for (let i = 0; i < n; i++) {
        const t = i / (n - 1);
        const ang = -Math.PI / 2 + (t - 0.5) * span;
        const val = Math.min(1, audioSmooth[Math.floor(t * 48)]);
        const len = (6 + val * 76 * scale);
        const x1 = cx + Math.cos(ang) * baseR;
        const y1 = cy + Math.sin(ang) * baseR;
        const x2 = cx + Math.cos(ang) * (baseR + len);
        const y2 = cy + Math.sin(ang) * (baseR + len);
        vizCtx.strokeStyle = strokeDark;
        vizCtx.lineWidth = 6;
        vizCtx.beginPath(); vizCtx.moveTo(x1, y1); vizCtx.lineTo(x2, y2); vizCtx.stroke();
        vizCtx.strokeStyle = barCol;
        vizCtx.lineWidth = 3;
        vizCtx.beginPath(); vizCtx.moveTo(x1, y1); vizCtx.lineTo(x2, y2); vizCtx.stroke();
      }
    } else if (style === 'classic_bars') {
      const n = 48;
      const totalW = Math.min(stageW * 0.72, 920 * scale);
      const startX = (stageW - totalW) / 2;
      const baseY = stageH - 84;
      const step = totalW / n;
      for (let i = 0; i < n; i++) {
        const val = Math.min(1, audioSmooth[i % 48]);
        const h = Math.max(3, val * 88 * scale);
        const x = startX + i * step + step * 0.2;
        const w = Math.max(3, step * 0.58);
        vizCtx.fillStyle = strokeDark;
        vizCtx.fillRect(x - 1, baseY - h - 1, w + 2, h + 2);
        vizCtx.fillStyle = barCol;
        vizCtx.fillRect(x, baseY - h, w, h);
      }
    } else if (style === 'wave_ocean' || style === 'minimal_line') {
      const baseY = stageH - 86;
      const layers = style === 'wave_ocean' ? 2 : 1;
      for (let l = 0; l < layers; l++) {
        vizCtx.beginPath();
        const pts = 64;
        for (let i = 0; i < pts; i++) {
          const x = (i / (pts - 1)) * stageW;
          const v = audioSmooth[Math.floor((i / pts) * 48)] || 0;
          const env = Math.sin((i / (pts - 1)) * Math.PI);
          const y = baseY - v * (68 - l * 18) * scale * env - l * 6;
          if (i === 0) vizCtx.moveTo(x, y); else vizCtx.lineTo(x, y);
        }
        vizCtx.strokeStyle = strokeDark;
        vizCtx.lineWidth = l === 0 ? 5.5 : 3.5;
        vizCtx.stroke();
        vizCtx.strokeStyle = barCol;
        vizCtx.lineWidth = l === 0 ? 2.6 : 1.6;
        vizCtx.stroke();
      }
    } else if (style === 'dual_sides' || style === 'side_left' || style === 'side_right') {
      const n = 36;
      const hSpan = stageH * 0.56;
      const startY = (stageH - hSpan) / 2;
      const step = hSpan / n;
      const drawLeft = style === 'dual_sides' || style === 'side_left';
      const drawRight = style === 'dual_sides' || style === 'side_right';
      for (let i = 0; i < n; i++) {
        const val = Math.min(1, audioSmooth[Math.floor((i / n) * 46)]);
        const len = Math.max(4, val * 74 * scale);
        const y = startY + i * step;
        if (drawLeft) {
          vizCtx.strokeStyle = strokeDark; vizCtx.lineWidth = 6;
          vizCtx.beginPath(); vizCtx.moveTo(14, y); vizCtx.lineTo(14 + len, y); vizCtx.stroke();
          vizCtx.strokeStyle = barCol; vizCtx.lineWidth = 3;
          vizCtx.beginPath(); vizCtx.moveTo(14, y); vizCtx.lineTo(14 + len, y); vizCtx.stroke();
        }
        if (drawRight) {
          vizCtx.strokeStyle = strokeDark; vizCtx.lineWidth = 6;
          vizCtx.beginPath(); vizCtx.moveTo(stageW - 14, y); vizCtx.lineTo(stageW - 14 - len, y); vizCtx.stroke();
          vizCtx.strokeStyle = barCol; vizCtx.lineWidth = 3;
          vizCtx.beginPath(); vizCtx.moveTo(stageW - 14, y); vizCtx.lineTo(stageW - 14 - len, y); vizCtx.stroke();
        }
      }
    } else if (style === 'top_curtain') {
      const n = 52;
      const step = stageW / n;
      for (let i = 0; i < n; i++) {
        const val = Math.min(1, audioSmooth[Math.floor((i / n) * 48)]);
        const len = Math.max(4, val * 78 * scale);
        const x = i * step + step * 0.5;
        vizCtx.strokeStyle = strokeDark; vizCtx.lineWidth = 5;
        vizCtx.beginPath(); vizCtx.moveTo(x, 0); vizCtx.lineTo(x, len); vizCtx.stroke();
        vizCtx.strokeStyle = barCol; vizCtx.lineWidth = 2.5;
        vizCtx.beginPath(); vizCtx.moveTo(x, 0); vizCtx.lineTo(x, len); vizCtx.stroke();
      }
    } else if (style === 'mirror_wave') {
      const cy = stageH - 110;
      const n = 52;
      const totalW = Math.min(stageW * 0.68, 860 * scale);
      const startX = (stageW - totalW) / 2;
      const step = totalW / n;
      for (let i = 0; i < n; i++) {
        const val = Math.min(1, audioSmooth[Math.floor((i / n) * 48)]);
        const h = Math.max(2, val * 44 * scale);
        const x = startX + i * step + step * 0.5;
        vizCtx.strokeStyle = strokeDark; vizCtx.lineWidth = 6;
        vizCtx.beginPath(); vizCtx.moveTo(x, cy - h); vizCtx.lineTo(x, cy + h); vizCtx.stroke();
        vizCtx.strokeStyle = barCol; vizCtx.lineWidth = 3;
        vizCtx.beginPath(); vizCtx.moveTo(x, cy - h); vizCtx.lineTo(x, cy + h); vizCtx.stroke();
      }
    } else if (style === 'halo_ring') {
      const cx = stageW * 0.5;
      const cy = stageH * 0.5;
      const r = Math.min(stageW, stageH) * 0.30 * scale;
      const n = 64;
      for (let i = 0; i < n; i++) {
        const ang = (i / n) * Math.PI * 2 - Math.PI / 2;
        const val = Math.min(1, audioSmooth[Math.floor((i / n) * 48)]);
        const len = 5 + val * 58 * scale;
        const x1 = cx + Math.cos(ang) * r;
        const y1 = cy + Math.sin(ang) * r;
        const x2 = cx + Math.cos(ang) * (r + len);
        const y2 = cy + Math.sin(ang) * (r + len);
        vizCtx.strokeStyle = strokeDark; vizCtx.lineWidth = 5;
        vizCtx.beginPath(); vizCtx.moveTo(x1, y1); vizCtx.lineTo(x2, y2); vizCtx.stroke();
        vizCtx.strokeStyle = barCol; vizCtx.lineWidth = 2.4;
        vizCtx.beginPath(); vizCtx.moveTo(x1, y1); vizCtx.lineTo(x2, y2); vizCtx.stroke();
      }
    }

    vizCtx.restore();
  }

  /* ---------- 单视频生命周期控制（杜绝后台双视频解码卡顿！） ---------- */
  function syncVideoPlayback() {
    const canPlayVideo = state.source === 'video' && state.quality !== 'eco' && !state.isPaused && !document.hidden;
    const videos = [
      { theme: 'shorekeeper_morning', el: dom.vidShorekeeper },
      { theme: 'sora_noon', el: dom.vidSora }
    ];
    for (const v of videos) {
      if (!v.el) continue;
      if (canPlayVideo && state.activeTheme === v.theme) {
        if (v.el.preload === 'none') {
          v.el.preload = 'metadata';
          v.el.load();
        }
        const p = v.el.play();
        if (p && typeof p.catch === 'function') p.catch(() => {});
      } else {
        try { v.el.pause(); } catch (_) {}
      }
    }
  }

  /* ---------- 24 小时时间流转 (Time Variation) 引擎 ---------- */
  function normalizeHour(h, fallback) {
    const n = parseInt(h, 10);
    if (Number.isNaN(n)) return fallback;
    return ((n % 24) + 24) % 24;
  }

  function hourToTheme(hour) {
    const m = normalizeHour(state.morningHour, 5);
    const n = normalizeHour(state.noonHour, 11);
    const e = normalizeHour(state.eveningHour, 17);
    const h = ((hour % 24) + 24) % 24;
    if (m < n && n < e) {
      if (h >= m && h < n) return 'shorekeeper_morning';
      if (h >= n && h < e) return 'sora_noon';
      return 'miku_whiteart';
    }
    // 自定义乱序容错
    const stops = [
      { h: m, t: 'shorekeeper_morning' },
      { h: n, t: 'sora_noon' },
      { h: e, t: 'miku_whiteart' }
    ].sort((a, b) => a.h - b.h);
    let picked = stops[stops.length - 1].t;
    for (const s of stops) {
      if (h >= s.h) picked = s.t;
    }
    return picked;
  }

  function hourToPhase(hour) {
    const h = ((hour % 24) + 24) % 24;
    if (h >= 5 && h < 7.5) return 'dawn';
    if (h >= 7.5 && h < 11) return 'morning';
    if (h >= 11 && h < 16.5) return 'noon';
    if (h >= 16.5 && h < 19.5) return 'sunset';
    return 'night';
  }

  function getEffectiveHour() {
    if (state.scrubHour !== null) return state.scrubHour;
    const now = new Date();
    return now.getHours() + now.getMinutes() / 60 + now.getSeconds() / 3600;
  }

  function formatHourHHMM(hour) {
    const h = Math.floor(((hour % 24) + 24) % 24);
    const m = Math.floor((((hour % 1) + 1) % 1) * 60);
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
  }

  function buildTimelineSegments() {
    const m = normalizeHour(state.morningHour, 5);
    const n = normalizeHour(state.noonHour, 11);
    const e = normalizeHour(state.eveningHour, 17);
    const segs = [];
    const step = 0.5;
    let curTheme = hourToTheme(0);
    let start = 0;
    for (let h = step; h <= 24; h += step) {
      const t = h < 24 ? hourToTheme(h) : null;
      if (t !== curTheme) {
        segs.push({ theme: curTheme, start, end: h });
        if (t !== null) { curTheme = t; start = h; }
      }
    }
    dom.timelineSegments.innerHTML = segs.map((s) => {
      const left = (s.start / 24) * 100;
      const width = ((s.end - s.start) / 24) * 100;
      const col = THEMES[s.theme].swatch;
      return `<div class="tl-seg" style="left:${left}%;width:${width}%;background:linear-gradient(180deg, ${col}cc, ${col}66)" title="${THEMES[s.theme].name} (${formatHourHHMM(s.start)}–${formatHourHHMM(s.end)})"></div>`;
    }).join('');

    dom.timelineLegend.innerHTML = [
      { id: 'shorekeeper_morning', label: `晨光·守岸人 (${String(m).padStart(2,'0')}:00 起)`, target: m + 2 },
      { id: 'sora_noon', label: `午间·春日野穹 (${String(n).padStart(2,'0')}:00 起)`, target: n + 2 },
      { id: 'miku_whiteart', label: `白艺术·Miku (${String(e).padStart(2,'0')}:00 起)`, target: e + 2 }
    ].map((item) => `
      <span class="tl-legend-item" data-jump-hour="${item.target % 24}">
        <span class="tl-legend-dot" style="background:${THEMES[item.id].swatch}"></span>
        <span>${item.label}</span>
      </span>
    `).join('');

    dom.timelineLegend.querySelectorAll('[data-jump-hour]').forEach((el) => {
      el.addEventListener('click', () => {
        const h = parseFloat(el.getAttribute('data-jump-hour'));
        state.scrubHour = h;
        dom.btnResumeLive.classList.remove('hidden');
        applyTimeAndTheme();
      });
    });
  }

  function applyThemeVisuals(themeId) {
    const t = THEMES[themeId] || THEMES.shorekeeper_morning;
    body.setAttribute('data-theme', themeId);
    for (const id of THEME_ORDER) {
      if (themeLayers[id]) {
        themeLayers[id].classList.toggle('active', id === themeId);
      }
    }

    document.querySelectorAll('.theme-chip').forEach((chip) => {
      chip.classList.toggle('active', chip.getAttribute('data-theme') === themeId);
    });

    dom.themeBadgeText.textContent = t.name;
    dom.themeBadgeDot.style.background = t.swatch;
    dom.greetingText.textContent = t.greeting;
    dom.greetingEn.textContent = t.enTitle;
    dom.customText1.textContent = state.customText1.trim() || t.quote1;
    dom.customText2.textContent = state.customText2.trim() || t.quote2;

    // 排版自适应
    applyWidgetLayout();
    syncVideoPlayback();
    spectrumIdle = false;
    state.lastThemeApplied = themeId;
  }

  /* ---------- 12h / 24h 竖向时间滑轨与胶囊定位（节能模式同样平滑滑移！） ---------- */
  const GLIDE_TOP_PCT = 14;
  const GLIDE_BOTTOM_PCT = 82;

  function renderTimeRailTicks() {
    if (!dom.timeRailTicks) return;
    const ticks = state.clock24h
      ? [
          { pct: 0, label: '00' },
          { pct: 25, label: '06' },
          { pct: 50, label: '12' },
          { pct: 75, label: '18' },
          { pct: 100, label: '24' }
        ]
      : [
          { pct: 0, label: '00' },
          { pct: 50, label: '06' },
          { pct: 100, label: '12' }
        ];
    dom.timeRailTicks.innerHTML = ticks
      .map((tk) => `<span class="time-rail-tick" style="top:${tk.pct}%">${tk.label}</span>`)
      .join('');
  }

  function computeVerticalGlideY(hour) {
    const cycle = state.clock24h ? 24 : 12;
    const norm = (((hour % cycle) + cycle) % cycle) / cycle;
    return {
      progress: norm,
      yPct: GLIDE_TOP_PCT + norm * (GLIDE_BOTTOM_PCT - GLIDE_TOP_PCT)
    };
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

  function applyWidgetLayout(effectiveHour) {
    const t = THEMES[state.activeTheme] || THEMES.shorekeeper_morning;
    const h = typeof effectiveHour === 'number' ? effectiveHour : getEffectiveHour();
    const isCapsule = state.widgetStyle === 'compact_pill';
    const glideActive = isCapsule && state.capsuleGlide;

    // 胶囊模式下：X 轴始终可自由调节；Y 轴开启滑移时随时间上下走，关闭时按 widgetY 固定
    // 其他两种模式（液态卡片/极简文字）：开启自动排版时跟主题走，关闭时 X/Y 均可自由调节
    let x = isCapsule ? state.widgetX : (state.autoLayout ? t.autoLayout.x : state.widgetX);
    let y = isCapsule
      ? (glideActive ? computeVerticalGlideY(h).yPct : state.widgetY)
      : (state.autoLayout ? t.autoLayout.y : state.widgetY);

    const align = (!isCapsule && state.autoLayout) ? t.autoLayout.align : (x < 45 ? 'flex-start' : x > 55 ? 'flex-end' : 'center');
    const textAlign = (!isCapsule && state.autoLayout) ? t.autoLayout.textAlign : (x < 45 ? 'left' : x > 55 ? 'right' : 'center');

    const { progress } = computeVerticalGlideY(h);

    const root = document.documentElement;
    root.style.setProperty('--widget-x', `${x}%`);
    root.style.setProperty('--widget-y', `${y.toFixed(2)}%`);
    root.style.setProperty('--widget-scale', String(state.widgetScale / 100));
    root.style.setProperty('--widget-opacity', String(state.widgetOpacity / 100));
    root.style.setProperty('--widget-align', align);
    root.style.setProperty('--widget-text-align', textAlign);

    if (dom.timeRail) {
      const showRail = state.widgetEnabled && glideActive && state.showTimeRail;
      dom.timeRail.classList.toggle('hidden', !showRail);
      dom.timeRail.classList.toggle('side-left', x < 45);
      if (showRail) {
        const pct = `${(progress * 100).toFixed(2)}%`;
        dom.timeRailFill.style.height = pct;
        dom.timeRailDot.style.top = pct;
      }
    }
    syncPositionSliders();
  }

  function applyTimeAndTheme() {
    const h = getEffectiveHour();
    const phase = state.lightingMood === 'auto' ? hourToPhase(h) : state.lightingMood;
    state.currentPhase = phase;
    body.setAttribute('data-phase', phase);

    const pInfo = PHASE_INFO[phase] || PHASE_INFO.morning;
    document.documentElement.style.setProperty('--tint-bg', pInfo.tint);
    const tintMul = state.mode === 'day_night_gradient' ? 1.18 : 0.72;
    document.documentElement.style.setProperty('--tint-opacity', String(Math.min(1, (state.tintIntensity / 100) * tintMul)));

    dom.phaseBadgeText.textContent = pInfo.label;
    dom.calPhaseMini.textContent = pInfo.cn;

    let nextTheme = state.activeTheme;
    if (state.mode === 'auto_24h' || state.mode === 'day_night_gradient') {
      nextTheme = hourToTheme(h);
    } else if (state.mode === 'manual') {
      nextTheme = state.manualTheme;
    } else if (state.mode === 'demo_cycle') {
      nextTheme = THEME_ORDER[state.demoIndex % THEME_ORDER.length];
    }

    const modeLabel = state.scrubHour !== null ? 'PREVIEW'
                    : state.mode === 'auto_24h' ? '24H AUTO'
                    : state.mode === 'day_night_gradient' ? 'GRADIENT'
                    : state.mode === 'demo_cycle' ? 'DEMO'
                    : 'MANUAL';
    dom.modeBadgeTag.textContent = modeLabel;
    dom.dockModeText.textContent = state.mode === 'auto_24h' ? '24h'
                                 : state.mode === 'day_night_gradient' ? '渐变'
                                 : state.mode === 'demo_cycle' ? '轮播'
                                 : '手动';

    // 时间轴指针
    const pct = (((h % 24) + 24) % 24) / 24 * 100;
    dom.timelineNeedle.style.left = `${pct.toFixed(2)}%`;
    const hhmm = formatHourHHMM(h);
    dom.timelineNeedleLabel.textContent = hhmm;
    dom.timelineReadout.textContent = `${state.scrubHour !== null ? '预览' : '实时'} · ${hhmm} (${pInfo.cn})`;

    // 模式按钮高亮
    [dom.btnModeAuto, dom.btnModeGradient, dom.btnModeDemo].forEach((b) => {
      if (b) b.classList.toggle('active', b.getAttribute('data-mode') === state.mode);
    });

    if (nextTheme !== state.lastThemeApplied) {
      state.activeTheme = nextTheme;
      applyThemeVisuals(nextTheme);
    } else {
      applyWidgetLayout(h);
    }
  }

  /* ---------- 时钟与月历 ---------- */
  function renderCalendar(now) {
    const y = now.getFullYear();
    const m = now.getMonth();
    const d = now.getDate();
    const key = `${y}-${m}-${d}`;
    if (key === state.lastCalendarKey) return;
    state.lastCalendarKey = key;

    dom.calTitle.textContent = `${y}年${m + 1}月`;
    const firstDay = new Date(y, m, 1).getDay();
    const daysInMonth = new Date(y, m + 1, 0).getDate();
    const prevDays = new Date(y, m, 0).getDate();

    const cells = [];
    for (let i = firstDay - 1; i >= 0; i--) {
      cells.push(`<div class="cal-cell muted">${prevDays - i}</div>`);
    }
    for (let day = 1; day <= daysInMonth; day++) {
      cells.push(`<div class="cal-cell${day === d ? ' today' : ''}">${day}</div>`);
    }
    const rem = (7 - (cells.length % 7)) % 7;
    for (let n = 1; n <= rem; n++) {
      cells.push(`<div class="cal-cell muted">${n}</div>`);
    }
    dom.calGrid.innerHTML = cells.join('');
  }

  function updateClock() {
    const now = new Date();
    const sec = now.getSeconds();
    if (sec === state.lastClockSecond && state.scrubHour === null) return;
    state.lastClockSecond = sec;

    let displayHour24 = now.getHours();
    let displayMin = now.getMinutes();
    let displaySec = sec;
    if (state.scrubHour !== null) {
      const wrapped = ((state.scrubHour % 24) + 24) % 24;
      displayHour24 = Math.floor(wrapped);
      displayMin = Math.floor((wrapped - displayHour24) * 60);
      displaySec = 0;
    }

    let h = displayHour24;
    let ampm = '';
    if (!state.clock24h) {
      ampm = h >= 12 ? 'PM' : 'AM';
      h = h % 12 || 12;
    }
    const hh = String(h).padStart(2, '0');
    const mm = String(displayMin).padStart(2, '0');
    const ss = String(displaySec).padStart(2, '0');

    dom.clockHh.textContent = hh;
    dom.clockMm.textContent = mm;
    dom.clockSec.textContent = `${ss}s`;
    dom.clockSec.classList.toggle('hidden', !state.showSeconds);
    dom.clockAmpm.textContent = ampm;
    dom.clockAmpm.classList.toggle('hidden', state.clock24h);

    dom.cpHh.textContent = hh;
    dom.cpMm.textContent = mm;
    if (dom.cpSec) {
      dom.cpSec.textContent = ss;
      dom.cpSec.classList.toggle('hidden', !state.showSeconds);
    }
    if (dom.cpCycleTag) {
      dom.cpCycleTag.textContent = state.clock24h ? '24H' : ampm;
    }
    dom.cpYear.textContent = String(now.getFullYear());
    dom.cpWeek.textContent = WEEKDAYS_SHORT[now.getDay()];
    dom.cpDate.textContent = `${String(now.getMonth() + 1).padStart(2, '0')}.${String(now.getDate()).padStart(2, '0')}`;

    dom.dateText.textContent = `${now.getFullYear()}年${now.getMonth() + 1}月${now.getDate()}日`;
    dom.weekText.textContent = WEEKDAYS_SPACED[now.getDay()];

    renderCalendar(now);
    applyTimeAndTheme();
  }

  /* ---------- UI 同步 ---------- */
  function syncUIVisibility() {
    body.setAttribute('data-quality', state.quality);
    body.setAttribute('data-source', state.source);
    body.setAttribute('data-widget-style', state.widgetStyle);
    dom.widgetClock.setAttribute('data-layout', state.clockLayout);

    dom.widgetStage.classList.toggle('hidden', !state.widgetEnabled);
    dom.widgetDateRow.classList.toggle('hidden', !state.showDate);
    dom.widgetCalendar.classList.toggle('hidden', !state.showCalendar);
    dom.widgetAudioWrap.classList.toggle('hidden', !state.audioWidgetBar);
    dom.liquidDock.classList.toggle('hidden', !state.showDock);
    dom.fpsBadge.classList.toggle('hidden', !state.showFps);
    document.documentElement.style.setProperty('--veil-alpha', String(state.veilAlpha / 100));

    document.querySelectorAll('[data-quality]').forEach((el) => {
      if (el.tagName === 'BUTTON') el.classList.toggle('active', el.getAttribute('data-quality') === state.quality);
    });
    document.querySelectorAll('[data-widget-style]').forEach((el) => {
      if (el.tagName === 'BUTTON') el.classList.toggle('active', el.getAttribute('data-widget-style') === state.widgetStyle);
    });
    document.querySelectorAll('[data-source]').forEach((el) => {
      if (el.tagName === 'BUTTON') el.classList.toggle('active', el.getAttribute('data-source') === state.source);
    });
    document.querySelectorAll('[data-cycle]').forEach((el) => {
      if (el.tagName === 'BUTTON') el.classList.toggle('active', el.getAttribute('data-cycle') === (state.clock24h ? '24h' : '12h'));
    });
    if (dom.btnToggleGlide) dom.btnToggleGlide.classList.toggle('active', state.capsuleGlide);
    dom.btnToggleCalendar.classList.toggle('active', state.showCalendar);

    renderTimeRailTicks();
    applyWidgetLayout();
    resizeStage();
    scheduleLoop();
    syncVideoPlayback();
    updateMediaCard();
  }

  /* ---------- 媒体播放卡片 (Wallpaper Engine Media Listeners) ---------- */
  function updateMediaCard() {
    const show = state.showMedia && Boolean(state.media.title);
    dom.widgetMedia.classList.toggle('hidden', !show);
    if (!show) return;
    dom.mediaTitle.textContent = state.media.title || '—';
    dom.mediaArtist.textContent = state.media.artist || '';
    dom.mediaStateLabel.textContent = state.media.playing ? 'NOW PLAYING' : 'PAUSED';
    if (state.media.cover) {
      dom.mediaCover.src = state.media.cover;
      dom.mediaCover.classList.remove('hidden');
    } else {
      dom.mediaCover.classList.add('hidden');
    }
    const pct = state.media.duration > 0 ? Math.min(100, (state.media.position / state.media.duration) * 100) : 0;
    dom.mediaProgressFill.style.width = `${pct.toFixed(1)}%`;
  }

  if (typeof window.wallpaperRegisterMediaPropertiesListener === 'function') {
    window.wallpaperRegisterMediaPropertiesListener((ev) => {
      state.media.title = ev.title || '';
      state.media.artist = ev.artist || '';
      updateMediaCard();
    });
  }
  if (typeof window.wallpaperRegisterMediaPlaybackListener === 'function') {
    window.wallpaperRegisterMediaPlaybackListener((ev) => {
      state.media.playing = ev.state === 1;
      updateMediaCard();
    });
  }
  if (typeof window.wallpaperRegisterMediaThumbnailListener === 'function') {
    window.wallpaperRegisterMediaThumbnailListener((ev) => {
      state.media.cover = ev.thumbnail || null;
      updateMediaCard();
    });
  }
  if (typeof window.wallpaperRegisterMediaTimelineListener === 'function') {
    window.wallpaperRegisterMediaTimelineListener((ev) => {
      state.media.position = ev.position || 0;
      state.media.duration = ev.duration || 0;
      updateMediaCard();
    });
  }

  /* ---------- 交互事件：底部胶囊 / 时间轴拖动 / 鼠标景深视差 ---------- */
  let pointerX = 0.5;
  let pointerY = 0.5;
  let smoothPX = 0.5;
  let smoothPY = 0.5;
  let lastTrailAt = 0;

  window.addEventListener('pointermove', (e) => {
    pointerX = Math.max(0, Math.min(1, e.clientX / Math.max(1, window.innerWidth)));
    pointerY = Math.max(0, Math.min(1, e.clientY / Math.max(1, window.innerHeight)));
    const now = performance.now();
    if (state.mouseTrail && state.quality !== 'eco' && now - lastTrailAt > 26 && trails.length < 28) {
      lastTrailAt = now;
      const rect = dom.fxCanvas.getBoundingClientRect();
      trails.push({
        x: ((e.clientX - rect.left) / Math.max(1, rect.width)) * fxW,
        y: ((e.clientY - rect.top) / Math.max(1, rect.height)) * fxH,
        vx: (Math.random() - 0.5) * 18,
        vy: -10 - Math.random() * 14,
        size: 16 + Math.random() * 14,
        life: 0.55,
        maxLife: 0.55
      });
    }
  }, { passive: true });

  dom.stage.addEventListener('pointerdown', (e) => {
    if (e.target.closest('#liquid-dock')) return;
    if (!state.clickRipple || state.quality === 'eco' || ripples.length >= 6) return;
    const rect = dom.fxCanvas.getBoundingClientRect();
    ripples.push({
      x: ((e.clientX - rect.left) / Math.max(1, rect.width)) * fxW,
      y: ((e.clientY - rect.top) / Math.max(1, rect.height)) * fxH,
      life: 0.72,
      maxLife: 0.72
    });
  });

  // 主题按钮点击
  document.querySelectorAll('.theme-chip').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.getAttribute('data-theme');
      if (!THEMES[id]) return;
      state.mode = 'manual';
      state.manualTheme = id;
      state.scrubHour = null;
      dom.btnResumeLive.classList.add('hidden');
      applyTimeAndTheme();
    });
  });

  // 抽屉开关
  function setDrawerExpanded(expanded) {
    state.drawerExpanded = expanded;
    dom.dockDrawer.classList.toggle('collapsed', !expanded);
    dom.liquidDock.classList.toggle('expanded', expanded);
  }
  dom.btnDrawerToggle.addEventListener('click', () => setDrawerExpanded(!state.drawerExpanded));
  dom.btnDrawerClose.addEventListener('click', () => setDrawerExpanded(false));

  // 快速模式切换
  dom.btnQuickMode.addEventListener('click', () => {
    const order = ['auto_24h', 'day_night_gradient', 'demo_cycle', 'manual'];
    const idx = (order.indexOf(state.mode) + 1) % order.length;
    state.mode = order[idx];
    state.scrubHour = null;
    state.demoTimer = 0;
    dom.btnResumeLive.classList.add('hidden');
    applyTimeAndTheme();
  });

  [dom.btnModeAuto, dom.btnModeGradient, dom.btnModeDemo].forEach((b) => {
    b.addEventListener('click', () => {
      state.mode = b.getAttribute('data-mode');
      state.scrubHour = null;
      state.demoTimer = 0;
      dom.btnResumeLive.classList.add('hidden');
      applyTimeAndTheme();
    });
  });

  // 抽屉内画质/风格/源/月历按钮
  document.querySelectorAll('button[data-quality]').forEach((b) => {
    b.addEventListener('click', () => { state.quality = b.getAttribute('data-quality'); syncUIVisibility(); });
  });
  document.querySelectorAll('button[data-widget-style]').forEach((b) => {
    b.addEventListener('click', () => { state.widgetStyle = b.getAttribute('data-widget-style'); syncUIVisibility(); });
  });
  document.querySelectorAll('button[data-source]').forEach((b) => {
    b.addEventListener('click', () => { state.source = b.getAttribute('data-source'); syncUIVisibility(); });
  });
  document.querySelectorAll('button[data-cycle]').forEach((b) => {
    b.addEventListener('click', () => {
      state.clock24h = b.getAttribute('data-cycle') === '24h';
      state.lastClockSecond = -1;
      syncUIVisibility();
      updateClock();
    });
  });
  if (dom.btnToggleGlide) {
    dom.btnToggleGlide.addEventListener('click', () => {
      state.capsuleGlide = !state.capsuleGlide;
      syncUIVisibility();
    });
  }
  if (dom.sliderPosX) {
    dom.sliderPosX.addEventListener('input', () => {
      state.widgetX = Number(dom.sliderPosX.value);
      if (state.widgetStyle !== 'compact_pill') state.autoLayout = false;
      applyWidgetLayout();
    });
  }
  if (dom.sliderPosY) {
    dom.sliderPosY.addEventListener('input', () => {
      if (state.widgetStyle === 'compact_pill' && state.capsuleGlide) return;
      state.widgetY = Number(dom.sliderPosY.value);
      if (state.widgetStyle !== 'compact_pill') state.autoLayout = false;
      applyWidgetLayout();
    });
  }
  dom.btnToggleCalendar.addEventListener('click', () => { state.showCalendar = !state.showCalendar; syncUIVisibility(); });
  dom.btnResumeLive.addEventListener('click', () => {
    state.scrubHour = null;
    state.lastClockSecond = -1;
    dom.btnResumeLive.classList.add('hidden');
    updateClock();
  });

  // 交互式 24 小时时间轴拖动
  let scrubbing = false;
  function updateScrubFromEvent(e) {
    const rect = dom.timelineTrack.getBoundingClientRect();
    const t = Math.max(0, Math.min(1, (e.clientX - rect.left) / Math.max(1, rect.width)));
    state.scrubHour = t * 24;
    if (state.mode === 'manual') state.mode = 'auto_24h';
    dom.btnResumeLive.classList.remove('hidden');
    updateClock();
  }
  dom.timelineTrack.addEventListener('pointerdown', (e) => {
    scrubbing = true;
    dom.timelineTrack.setPointerCapture(e.pointerId);
    updateScrubFromEvent(e);
  });
  dom.timelineTrack.addEventListener('pointermove', (e) => {
    if (scrubbing) updateScrubFromEvent(e);
  });
  dom.timelineTrack.addEventListener('pointerup', () => { scrubbing = false; });
  dom.timelineTrack.addEventListener('pointercancel', () => { scrubbing = false; });

  /* ---------- Wallpaper Engine 属性监听 ---------- */
  function readBool(p, key, cur) {
    return p[key] && typeof p[key].value === 'boolean' ? p[key].value : cur;
  }
  function readVal(p, key, cur) {
    return p[key] && p[key].value !== undefined ? p[key].value : cur;
  }

  let fpsLimit = 60, nextFrameMs = 0;
  window.wallpaperPropertyListener = {
    applyGeneralProperties(props) {
      fpsLimit = Math.max(1, Math.min(60, Number(props?.fps) || 60));
      nextFrameMs = 0;
    },
    applyUserProperties(props) {
      if (!props) return;
      state.mode = readVal(props, 'time_mode', state.mode);
      state.manualTheme = readVal(props, 'manual_theme', state.manualTheme);
      state.lightingMood = readVal(props, 'lighting_mood', state.lightingMood);
      state.morningHour = normalizeHour(readVal(props, 'morning_hour', state.morningHour), 5);
      state.noonHour = normalizeHour(readVal(props, 'noon_hour', state.noonHour), 11);
      state.eveningHour = normalizeHour(readVal(props, 'evening_hour', state.eveningHour), 17);
      state.tintIntensity = Number(readVal(props, 'tint_intensity', state.tintIntensity));
      state.quality = readVal(props, 'quality_mode', state.quality);
      state.source = readVal(props, 'render_source', state.source);
      state.showDock = readBool(props, 'show_liquid_dock', state.showDock);
      state.showFps = readBool(props, 'fps_enabled', state.showFps);

      state.widgetEnabled = readBool(props, 'widget_enabled', state.widgetEnabled);
      state.widgetStyle = readVal(props, 'widget_style', state.widgetStyle);
      state.capsuleGlide = readBool(props, 'capsule_time_glide', state.capsuleGlide);
      state.showTimeRail = readBool(props, 'show_time_rail', state.showTimeRail);
      state.autoLayout = readBool(props, 'theme_auto_layout', state.autoLayout);
      state.widgetX = Number(readVal(props, 'widget_x', state.widgetX));
      state.widgetY = Number(readVal(props, 'widget_y', state.widgetY));
      state.widgetScale = Number(readVal(props, 'widget_scale', state.widgetScale));
      state.widgetOpacity = Number(readVal(props, 'widget_opacity', state.widgetOpacity));
      state.clock24h = readBool(props, 'clock_24h', state.clock24h);
      state.clockLayout = readVal(props, 'clock_layout', state.clockLayout);
      state.showSeconds = readBool(props, 'show_seconds', state.showSeconds);
      state.showDate = readBool(props, 'show_date', state.showDate);
      state.showCalendar = readBool(props, 'show_calendar', state.showCalendar);
      state.showMedia = readBool(props, 'media_card_enabled', state.showMedia);
      state.customText1 = String(readVal(props, 'custom_text_1', state.customText1) || '');
      state.customText2 = String(readVal(props, 'custom_text_2', state.customText2) || '');

      state.particleDensity = Number(readVal(props, 'particle_density', state.particleDensity));
      state.parallaxStrength = Number(readVal(props, 'parallax_strength', state.parallaxStrength));
      state.mouseTrail = readBool(props, 'mouse_trail_enabled', state.mouseTrail);
      state.clickRipple = readBool(props, 'click_ripple_enabled', state.clickRipple);
      state.audioEnabled = readBool(props, 'audio_bar_enabled', state.audioEnabled);
      state.audioStyle = readVal(props, 'audio_bar_style', state.audioStyle);
      state.audioScale = Number(readVal(props, 'audio_bar_scale', state.audioScale));
      state.audioOpacity = Number(readVal(props, 'audio_bar_opacity', state.audioOpacity));
      state.audioSensitivity = Number(readVal(props, 'audio_bar_sensitivity', state.audioSensitivity));
      state.audioWidgetBar = readBool(props, 'audio_widget_bar', state.audioWidgetBar);
      state.veilAlpha = Number(readVal(props, 'veil_alpha', state.veilAlpha));

      buildTimelineSegments();
      syncUIVisibility();
      applyTimeAndTheme();
      const curT = THEMES[state.activeTheme];
      dom.customText1.textContent = state.customText1.trim() || curT.quote1;
      dom.customText2.textContent = state.customText2.trim() || curT.quote2;
      state.lastClockSecond = -1;
      updateClock();
    },
    setPaused(paused) {
      state.isPaused = Boolean(paused);
      body.classList.toggle('we-paused', state.isPaused);
      syncVideoPlayback();
      if (!state.isPaused && state.quality !== 'eco') scheduleLoop();
    }
  };

  /* ---------- 主渲染循环（支持 60FPS / 30FPS 限帧 / Eco 零 rAF / 暂停休眠） ---------- */
  let rafId = 0;
  let lastFrameMs = 0;
  let fpsCount = 0;
  let fpsWindowStart = performance.now();

  function tick(nowMs) {
    rafId = 0;
    if (state.isPaused || document.hidden || state.quality === 'eco') return;

    const minInterval = 1000 / Math.min(fpsLimit, state.quality === 'balanced' ? 30 : 60);
    if (lastFrameMs && nowMs + 0.5 < nextFrameMs) {
      rafId = requestAnimationFrame(tick);
      return;
    }
    nextFrameMs = (lastFrameMs && nowMs - nextFrameMs < minInterval ? nextFrameMs : nowMs) + minInterval;
    const dt = lastFrameMs ? Math.min(0.1, (nowMs - lastFrameMs) / 1000) : 0.016;
    lastFrameMs = nowMs;
    const nowSec = nowMs * 0.001;

    // 演示轮播计时
    if (state.mode === 'demo_cycle' && state.scrubHour === null) {
      state.demoTimer += dt;
      if (state.demoTimer >= 12) {
        state.demoTimer = 0;
        state.demoIndex = (state.demoIndex + 1) % THEME_ORDER.length;
        applyTimeAndTheme();
      }
    }

    // 阻尼鼠标景深微视差
    const ease = Math.min(1, dt * 6);
    smoothPX += (pointerX - smoothPX) * ease;
    smoothPY += (pointerY - smoothPY) * ease;
    const pStr = state.parallaxStrength / 100;
    if (pStr > 0.01) {
      const dx = (smoothPX - 0.5) * -18 * pStr;
      const dy = (smoothPY - 0.5) * -10 * pStr;
      dom.sceneRig.style.transform = `translate3d(calc(-50% + ${dx.toFixed(1)}px), calc(-50% + ${dy.toFixed(1)}px), 0) scale(${rigZoom})`;
      const wtx = (smoothPX - 0.5) * 8 * pStr;
      const wty = (smoothPY - 0.5) * 5 * pStr;
      const rx = (smoothPY - 0.5) * -4 * pStr;
      const ry = (smoothPX - 0.5) * 5 * pStr;
      document.documentElement.style.setProperty('--widget-tx', `${wtx.toFixed(1)}px`);
      document.documentElement.style.setProperty('--widget-ty', `${wty.toFixed(1)}px`);
      document.documentElement.style.setProperty('--widget-rx', `${rx.toFixed(2)}deg`);
      document.documentElement.style.setProperty('--widget-ry', `${ry.toFixed(2)}deg`);
    }

    const bass = updateAudioSmooth(dt, nowSec);
    stepAndDrawParticles(dt, nowSec, bass);
    drawAudioVisualizers();

    if (state.showFps) {
      fpsCount++;
      if (nowMs - fpsWindowStart >= 500) {
        const fps = Math.round((fpsCount * 1000) / (nowMs - fpsWindowStart));
        dom.fpsValue.textContent = `${fps} FPS`;
        fpsCount = 0;
        fpsWindowStart = nowMs;
      }
    }

    rafId = requestAnimationFrame(tick);
  }

  function scheduleLoop() {
    if (!rafId && !state.isPaused && !document.hidden && state.quality !== 'eco') {
      lastFrameMs = 0;
      rafId = requestAnimationFrame(tick);
    }
  }

  document.addEventListener('visibilitychange', () => {
    syncVideoPlayback();
    if (!document.hidden && !state.isPaused && state.quality !== 'eco') scheduleLoop();
  });

  window.addEventListener('resize', resizeStage, { passive: true });

  /* ---------- 初始化（支持 ?webpreview=1 纯静态网页展示模式，零 404 加载） ---------- */
  const urlParams = new URLSearchParams(window.location.search);
  if (urlParams.get('webpreview') === '1' || window.location.hostname.endsWith('github.io')) {
    state.source = 'static';
  }
  initParticles();
  buildTimelineSegments();
  renderTimeRailTicks();
  resizeStage();
  applyTimeAndTheme();
  applyThemeVisuals(state.activeTheme);
  syncUIVisibility();
  updateClock();
  setInterval(() => { if (!state.isPaused && !document.hidden) updateClock(); }, 500);
  scheduleLoop();
})();
