/* Kimi Wallpaper Engine Runtime v4 — Zero-Readback GPU Optimized (GPL-3.0-or-later)
 * Cache sprites and gradients, render the spectrum at display density and
 * step parallax, particle movement and sound response in elapsed time.
 */
(() => {
  'use strict';

  const CFG = Object.assign(
    {
      id: 'kimi-wallpaper',
      themeVariant: 'prism', // 'prism' | 'studio'
      title: 'Kimi Wallpaper',
      defaultFocusX: 50,
      defaultFocusY: 50,
      particlePreset: 'prism',
      accentRgb: '155, 140, 255',
      secondaryRgb: '103, 213, 255',
      particleCount: 40,
      constellationRegion: { minX: 0.46, maxX: 0.99, minY: 0.04, maxY: 0.72 },
      loreItems: [],
      defaults: {},
      greetings: {
        dawn: { zh: '清晨微光', en: 'DAWN' },
        day: { zh: '白昼晴朗', en: 'DAYLIGHT' },
        dusk: { zh: '黄昏暮色', en: 'DUSK' },
        night: { zh: '星夜静谧', en: 'NIGHT' }
      }
    },
    window.KIMI_WALLPAPER_CONFIG || {}
  );

  const DEF = Object.assign(
    {
      widgetX: 74,
      widgetY: 30,
      widgetZ: 0,
      widgetScale: 100,
      widgetBackdrop: 'minimal',
      widgetOpacity: 96,
      clockFont: 'serif',
      clockSize: 76,
      clockColor: '240, 245, 255',
      clockSecColor: '156, 192, 255',
      dateFont: 'clean',
      dateSize: 17,
      dateColor: '202, 216, 255',
      customText1: 'Kimi Wallpaper',
      customText2: '',
      customTextColor: '220, 232, 255',
      customTextSize: 16,
      customTextOpacity: 86,
      mouseTrailColor: '139, 180, 255',
      mouseTrailSize: 5,
      kimiElementsOpacity: 88
    },
    CFG.defaults || {}
  );

  const FONT_STACKS = {
    serif: '"Palatino Linotype", "Book Antiqua", Georgia, "Songti SC", "STSong", serif',
    geometric: '"Bahnschrift", "DIN Alternate", "Segoe UI Variable Display", "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif',
    clean: '-apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif',
    light: '"Segoe UI Light", "Microsoft YaHei UI Light", "PingFang SC", "Segoe UI", sans-serif',
    mono: '"Cascadia Mono", "Consolas", "SFMono-Regular", "Liberation Mono", "Microsoft YaHei", monospace',
    song: '"Songti SC", "STSong", "Noto Serif CJK SC", "SimSun", Georgia, serif'
  };

  // 纯 Alpha 合成调校的昼夜氛围色盘（无需 CSS filter / mix-blend-mode）
  const ATMOSPHERES = CFG.themeVariant === 'studio'
    ? {
        dawn:  { top: [132, 168, 226], mid: [164, 148, 222], bot: [16, 22, 48], alpha: 0.16 },
        day:   { top: [204, 222, 250], mid: [184, 204, 240], bot: [28, 36, 62], alpha: 0.12 },
        dusk:  { top: [228, 142, 108], mid: [158, 98, 208],  bot: [28, 18, 52], alpha: 0.20 },
        night: { top: [64, 56, 152],   mid: [28, 42, 98],    bot: [6, 8, 18],   alpha: 0.10 }
      }
    : {
        dawn:  { top: [164, 142, 228], mid: [218, 158, 212], bot: [18, 24, 62], alpha: 0.17 },
        day:   { top: [166, 208, 255], mid: [134, 168, 246], bot: [24, 42, 92], alpha: 0.14 },
        dusk:  { top: [236, 138, 132], mid: [142, 98, 222],  bot: [20, 14, 56], alpha: 0.20 },
        night: { top: [46, 82, 186],   mid: [82, 56, 168],   bot: [4, 7, 22],   alpha: 0.09 }
      };

  const PERIOD_KEYS = ['dawn', 'day', 'dusk', 'night'];
  const ZH_WEEKDAYS = ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六'];
  const EN_WEEKDAYS = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];

  const IN_WALLPAPER_ENGINE =
    typeof window.wallpaperRegisterAudioListener === 'function' ||
    typeof window.wallpaperRequestRandomFileForProperty === 'function' ||
    typeof window.wallpaperRegisterMediaPropertiesListener === 'function' ||
    navigator.userAgent.includes('WallpaperEngine');

  const root = document.documentElement;
  const body = document.body;
  const mediaLayer = document.getElementById('media-layer');
  const ambientGlow = document.getElementById('ambient-glow');
  const atmosphereLayer = document.getElementById('time-atmosphere') || root;
  const video = document.getElementById('bg-video');
  const fxCanvas = document.getElementById('fx-canvas');
  const fxCtx = fxCanvas.getContext('2d', { alpha: true, desynchronized: true });
  const audioCanvas = document.getElementById('audio-canvas');
  const audioCtx = audioCanvas ? audioCanvas.getContext('2d', { alpha: true }) : null;

  const widgetRoot = document.getElementById('widget-root');
  const widgetGreeting = document.getElementById('widget-greeting');
  const greetingText = document.getElementById('greeting-text');
  const greetingEn = document.getElementById('greeting-en');
  const widgetClock = document.getElementById('widget-clock');
  const clockHm = document.getElementById('clock-hm');
  const clockSec = document.getElementById('clock-sec');
  const clockAmpm = document.getElementById('clock-ampm');
  const widgetDate = document.getElementById('widget-date');
  const dateMain = document.getElementById('date-main');
  const dateSep = document.getElementById('date-sep');
  const dateWeekday = document.getElementById('date-weekday');
  const widgetCustomText = document.getElementById('widget-custom-text');
  const customLine1 = document.getElementById('custom-text-line1');
  const customLine2 = document.getElementById('custom-text-line2');
  const widgetAudioWrap = document.getElementById('widget-audio-wrap');
  const widgetMedia = document.getElementById('widget-media');
  const mediaCover = document.getElementById('media-cover');
  const mediaTitle = document.getElementById('media-title');
  const mediaArtist = document.getElementById('media-artist');
  const mediaStateLabel = document.getElementById('media-state-label');

  // Kimi 专属元素 DOM
  const kimiAstrolabe = document.getElementById('kimi-astrolabe');
  const kimiMoonPhase = document.getElementById('kimi-moon-phase');
  const moonPhaseSvg = document.getElementById('moon-phase-svg');
  const moonPhaseName = document.getElementById('moon-phase-name');
  const moonPhaseIllum = document.getElementById('moon-phase-illum');
  const kimiLoreCard = document.getElementById('kimi-lore-card');
  const loreTag = document.getElementById('lore-tag');
  const loreTitle = document.getElementById('lore-title');
  const loreDesc = document.getElementById('lore-desc');

  const hud = document.getElementById('hud');
  const hudToggle = document.getElementById('hud-toggle');
  const hudPanel = document.getElementById('hud-panel');
  const btnMute = document.getElementById('btn-mute');
  const sliderVolume = document.getElementById('slider-volume');
  const labelVolume = document.getElementById('label-volume');
  const hudHint = document.getElementById('hud-hint');
  const btnToggleWidget = document.getElementById('btn-toggle-widget');
  const btnToggleKimi = document.getElementById('btn-toggle-kimi');
  const btnToggleTrail = document.getElementById('btn-toggle-trail');

  const WEB_PREVIEW = Boolean(window.KIMI_WEB_PREVIEW);

  const query = new URLSearchParams(location.search);
  const requestedFps = Number(query.get('fps'));
  const fixedRate = Number.isFinite(requestedFps) && requestedFps > 0;
  const requestedQuality = query.get('quality');

  const state = {
    motionMode: WEB_PREVIEW ? 'static' : 'dynamic',
    qualityMode: ['ultra', 'balanced', 'eco'].includes(requestedQuality) ? requestedQuality : 'ultra',
    audioMuted: true,
    audioVolume: 35,
    fitMode: 'cover',
    focusX: CFG.defaultFocusX,
    focusY: CFG.defaultFocusY,
    zoomScale: 100,
    veilOpacity: 0,
    ultraParticles: true,
    ultraParallax: true,
    ultraPolish: true,
    showHud: WEB_PREVIEW ? false : !IN_WALLPAPER_ENGINE,
    paused: false,
    fpsLimit: fixedRate ? clamp(requestedFps, 1, 240) : 120,

    // 时间氛围
    timeCycleEnabled: true,
    timeRealtime: true,
    timeDawnHour: 4,
    timeDayHour: 9,
    timeDuskHour: 17,
    timeNightHour: 20,
    timeManualPeriod: '3',
    timeCycleIntensity: 65,

    // 组件总览与 XYZ
    widgetEnabled: true,
    widgetX: DEF.widgetX,
    widgetY: DEF.widgetY,
    widgetZ: DEF.widgetZ,
    widgetScale: DEF.widgetScale,
    widgetBackdrop: DEF.widgetBackdrop,
    widgetOpacity: DEF.widgetOpacity,

    // 时钟与日期
    clockEnabled: true,
    clock24h: true,
    clockSeconds: true,
    clockFont: DEF.clockFont,
    clockSize: DEF.clockSize,
    clockColor: DEF.clockColor,
    clockSecColor: DEF.clockSecColor,
    clockOffsetX: 0,
    clockOffsetY: 0,
    dateEnabled: true,
    weekdayEnabled: true,
    dateFont: DEF.dateFont,
    dateSize: DEF.dateSize,
    dateColor: DEF.dateColor,
    dateOffsetX: 0,
    dateOffsetY: 0,
    greetingEnabled: true,
    greetingBilingual: true,

    // 自定义文字
    customTextEnabled: true,
    customText1: DEF.customText1,
    customText2: DEF.customText2,
    customTextColor: DEF.customTextColor,
    customTextSize: DEF.customTextSize,
    customTextOpacity: DEF.customTextOpacity,
    customTextOffsetX: 0,
    customTextOffsetY: 0,

    // 音频与媒体
    audioBarEnabled: true,
    audioReactScale: 5,
    mediaIntegrationEnabled: true,

    // 鼠标交互
    mouseParallaxStrength: 100,
    mouseTrailEnabled: true,
    mouseTrailStyle: 'theme',
    mouseTrailColor: DEF.mouseTrailColor,
    mouseTrailSize: DEF.mouseTrailSize,
    mouseClickRipple: true,

    // Kimi 专属留白视觉元素
    kimiElementsEnabled: true,
    kimiAstrolabeEnabled: true,
    kimiMoonPhaseEnabled: true,
    kimiLoreEnabled: true,
    kimiConstellationEnabled: true,
    kimiElementsOpacity: DEF.kimiElementsOpacity
  };

  let rafId = null;
  let lastFrameTs = null, nextFrameTs = 0, cadence = 0, lastGradientTs = -Infinity;
  let lastAudioDrawTs = null, nextAudioTs = 0, spectrumIdle = false;
  let spectrumWidth, spectrumHeight, spectrumGradient;
  let fxWidth, fxHeight, fxDirty = false;
  let clockTimer = null;
  let loreTimer = null;
  let loreIndex = 0;
  let lastMoonKey = '';
  let particles = [];
  let constellationNodes = [];
  let glyphs = [];
  let trailPoints = [];
  let ripples = [];
  let lastMouseTs = -Infinity;
  let lastMouseX = -999;
  let lastMouseY = -999;
  let targetNormX = 0;
  let targetNormY = 0;
  let curNormX = 0;
  let curNormY = 0;

  // 缓存上次写入的几何/透明度值，静止时零 DOM 样式写入
  function sizeMediaLayer(zoom) {
    if (!mediaLayer) return;
    // Render the image/video at the final size. A second scale on the moving
    // compositor layer would soften the detail of an already resized frame.
    const dpr = window.devicePixelRatio || 1;
    const x = Math.ceil(innerWidth * (zoom - 1) * dpr / 2) / dpr;
    const y = Math.ceil(innerHeight * (zoom - 1) * dpr / 2) / dpr;
    Object.assign(mediaLayer.style, {
      left: `-${x}px`, top: `-${y}px`,
      width: `${innerWidth + 2 * x}px`, height: `${innerHeight + 2 * y}px`
    });
  }

  let computedWidgetScale = 1;
  let computedWidgetZPx = 0;
  let prevBgX = 9999;
  let prevBgY = 9999;
  let prevAstroX = 9999;
  let prevAstroY = 9999;
  let prevWParX = 9999;
  let prevWParY = 9999;
  let prevTiltX = 9999;
  let prevTiltY = 9999;
  let prevWScale = 9999;
  let prevGlowOpacity = -1;

  // 预渲染离线发光精灵（彻底替代每帧昂贵的 shadowBlur）
  const sprites = {
    accentOrb: null,
    secondaryOrb: null,
    trailOrb: null,
    accentStar: null,
    secondaryStar: null,
    trailColorKey: ''
  };

  function makeOrbSprite(rgb) {
    const c = document.createElement('canvas');
    c.width = 32;
    c.height = 32;
    const g = c.getContext('2d');
    const grad = g.createRadialGradient(16, 16, 0, 16, 16, 16);
    grad.addColorStop(0, `rgba(255, 255, 255, 0.95)`);
    grad.addColorStop(0.24, `rgba(${rgb}, 0.85)`);
    grad.addColorStop(0.58, `rgba(${rgb}, 0.25)`);
    grad.addColorStop(1, `rgba(${rgb}, 0)`);
    g.fillStyle = grad;
    g.fillRect(0, 0, 32, 32);
    return c;
  }

  function makeStarSprite(rgb) {
    const c = document.createElement('canvas');
    c.width = 32;
    c.height = 32;
    const g = c.getContext('2d');
    const glow = g.createRadialGradient(16, 16, 0, 16, 16, 14);
    glow.addColorStop(0, `rgba(${rgb}, 0.55)`);
    glow.addColorStop(1, `rgba(${rgb}, 0)`);
    g.fillStyle = glow;
    g.fillRect(0, 0, 32, 32);
    g.translate(16, 16);
    g.fillStyle = `rgba(255, 255, 255, 0.92)`;
    g.beginPath();
    const r = 11;
    g.moveTo(0, -r);
    g.quadraticCurveTo(0, 0, r, 0);
    g.quadraticCurveTo(0, 0, 0, r);
    g.quadraticCurveTo(0, 0, -r, 0);
    g.quadraticCurveTo(0, 0, 0, -r);
    g.closePath();
    g.fill();
    return c;
  }

  function ensureSprites() {
    if (!sprites.accentOrb) {
      sprites.accentOrb = makeOrbSprite(CFG.accentRgb);
      sprites.secondaryOrb = makeOrbSprite(CFG.secondaryRgb);
      sprites.accentStar = makeStarSprite(CFG.accentRgb);
      sprites.secondaryStar = makeStarSprite(CFG.secondaryRgb);
    }
    const tKey = state.mouseTrailColor || CFG.accentRgb;
    if (sprites.trailColorKey !== tKey) {
      sprites.trailColorKey = tKey;
      sprites.trailOrb = makeOrbSprite(tKey);
    }
  }

  const SPEC_BARS = 32;
  const rawSpectrum = new Float32Array(SPEC_BARS);
  const smoothSpectrum = new Float32Array(SPEC_BARS);
  const peakDots = new Float32Array(SPEC_BARS);
  let audioEnergy = 0;
  let hasExternalAudio = false;
  let lastSignalTs = -Infinity, inputEnergy = 0;
  let demoAudioActive = false;
  let demoMediaActive = false;
  let currentPeriodKey = 'night';
  let mediaInfo = { title: '', artist: '', thumbnail: '', state: 'stopped' };

  const DEMO_MEDIA_COVER = 'data:image/svg+xml;utf8,' + encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96">' +
    '<defs>' +
    '<linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">' +
    '<stop offset="0%" stop-color="#0b1538"/><stop offset="55%" stop-color="#1e1b4b"/><stop offset="100%" stop-color="#312e81"/>' +
    '</linearGradient>' +
    '<linearGradient id="ray" x1="0" y1="0" x2="1" y2="0.4">' +
    '<stop offset="0%" stop-color="#67e8f9" stop-opacity="0.9"/>' +
    '<stop offset="50%" stop-color="#a78bfa" stop-opacity="0.85"/>' +
    '<stop offset="100%" stop-color="#fde68a" stop-opacity="0.8"/>' +
    '</linearGradient>' +
    '</defs>' +
    '<rect width="96" height="96" rx="14" fill="url(#bg)"/>' +
    '<circle cx="34" cy="30" r="14" fill="#dbeafe" opacity="0.9"/>' +
    '<circle cx="39" cy="27" r="12" fill="#0f1742"/>' +
    '<line x1="8" y1="62" x2="48" y2="52" stroke="#f8fafc" stroke-width="1.8" opacity="0.65"/>' +
    '<polygon points="48,50 92,42 92,66 48,56" fill="url(#ray)" opacity="0.72"/>' +
    '<polygon points="48,30 66,64 30,64" fill="rgba(147,197,253,0.16)" stroke="#dbeafe" stroke-width="1.8"/>' +
    '</svg>'
  );

  root.style.setProperty('--accent-rgb', CFG.accentRgb);
  root.style.setProperty('--secondary-rgb', CFG.secondaryRgb);

  function clamp(val, min, max) {
    return Math.min(max, Math.max(min, val));
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function parseHour(val, fallback) {
    const n = parseFloat(val);
    if (!Number.isFinite(n)) return fallback;
    return clamp(n, 0, 23.99);
  }

  function weColorToRgb(val, fallback) {
    if (!val || typeof val !== 'string') return fallback;
    const s = val.trim();
    if (s.startsWith('#') && (s.length === 7 || s.length === 4)) {
      const hex = s.length === 4
        ? s[1] + s[1] + s[2] + s[2] + s[3] + s[3]
        : s.slice(1);
      const r = parseInt(hex.slice(0, 2), 16);
      const g = parseInt(hex.slice(2, 4), 16);
      const b = parseInt(hex.slice(4, 6), 16);
      if (Number.isFinite(r) && Number.isFinite(g) && Number.isFinite(b)) {
        return `${r}, ${g}, ${b}`;
      }
      return fallback;
    }
    const parts = s.replace(/,/g, ' ').split(/\s+/).filter(Boolean).map(Number);
    if (parts.length >= 3 && parts.every(Number.isFinite)) {
      const isNormalized = parts[0] <= 1 && parts[1] <= 1 && parts[2] <= 1 && s.indexOf(',') === -1;
      const r = clamp(Math.round(isNormalized ? parts[0] * 255 : parts[0]), 0, 255);
      const g = clamp(Math.round(isNormalized ? parts[1] * 255 : parts[1]), 0, 255);
      const b = clamp(Math.round(isNormalized ? parts[2] * 255 : parts[2]), 0, 255);
      return `${r}, ${g}, ${b}`;
    }
    return fallback;
  }

  function setHint(text) {
    if (hudHint) hudHint.textContent = text || '';
  }

  // ---------- 直接写入元素 transform/opacity（避免 :root 全局重算） ----------
  function writeMediaTransform(x, y, force = false) {
    if (!mediaLayer) return;
    if (!force && Math.abs(x - prevBgX) < 0.04 && Math.abs(y - prevBgY) < 0.04) return;
    prevBgX = x;
    prevBgY = y;
    mediaLayer.style.transform = `translate3d(${x.toFixed(3)}px, ${y.toFixed(3)}px, 0)`;
  }

  function writeAstroTransform(x, y, force = false) {
    if (!kimiAstrolabe) return;
    if (!force && Math.abs(x - prevAstroX) < 0.04 && Math.abs(y - prevAstroY) < 0.04) return;
    prevAstroX = x;
    prevAstroY = y;
    kimiAstrolabe.style.transform = `translate3d(calc(-50% + ${x.toFixed(2)}px), calc(-50% + ${y.toFixed(2)}px), 0)`;
  }

  function writeWidgetTransform(px, py, tx, ty, sc, force = false) {
    if (!widgetRoot) return;
    if (
      !force &&
      Math.abs(px - prevWParX) < 0.04 &&
      Math.abs(py - prevWParY) < 0.04 &&
      Math.abs(tx - prevTiltX) < 0.03 &&
      Math.abs(ty - prevTiltY) < 0.03 &&
      Math.abs(sc - prevWScale) < 0.0006
    ) {
      return;
    }
    prevWParX = px;
    prevWParY = py;
    prevTiltX = tx;
    prevTiltY = ty;
    prevWScale = sc;
    widgetRoot.style.transform =
      `translate3d(calc(-50% + ${px.toFixed(2)}px), calc(-50% + ${py.toFixed(2)}px), ${computedWidgetZPx.toFixed(1)}px) ` +
      `rotateX(${tx.toFixed(2)}deg) rotateY(${ty.toFixed(2)}deg) scale(${sc.toFixed(4)})`;
  }

  function writeGlowOpacity(op, demo = false) {
    if (!ambientGlow) return;
    // Let the resting glow share the atmosphere's painted layer. Keep an
    // opacity layer for the demo and for live audio until its last pulse fades.
    const pulse = demo || lastSignalTs !== -Infinity || (hasExternalAudio && audioEnergy > 0.02);
    const hint = pulse && op > 0 && state.qualityMode === 'ultra' ? 'opacity' : '';
    if (ambientGlow.style.willChange !== hint) ambientGlow.style.willChange = hint;
    if (Math.abs(op - prevGlowOpacity) < 0.008) return;
    prevGlowOpacity = op;
    ambientGlow.style.opacity = op.toFixed(3);
  }

  // ---------- 时间氛围计算（纯 Alpha 合成） ----------
  function getRealtimePeriodKey(now) {
    const h = now.getHours() + now.getMinutes() / 60;
    const dawn = parseHour(state.timeDawnHour, 4);
    const day = parseHour(state.timeDayHour, 9);
    const dusk = parseHour(state.timeDuskHour, 17);
    const night = parseHour(state.timeNightHour, 20);
    if (h >= dawn && h < day) return 'dawn';
    if (h >= day && h < dusk) return 'day';
    if (h >= dusk && h < night) return 'dusk';
    return 'night';
  }

  function applyAtmosphereValues(atm, strength, periodKey) {
    const s = clamp(strength, 0, 1);
    const topA = (atm.alpha * 0.92 * s).toFixed(3);
    const midA = (atm.alpha * 0.65 * s).toFixed(3);
    const botA = (atm.alpha * 1.05 * s).toFixed(3);
    atmosphereLayer.style.setProperty('--time-top-rgba', `${Math.round(atm.top[0])}, ${Math.round(atm.top[1])}, ${Math.round(atm.top[2])}, ${topA}`);
    atmosphereLayer.style.setProperty('--time-mid-rgba', `${Math.round(atm.mid[0])}, ${Math.round(atm.mid[1])}, ${Math.round(atm.mid[2])}, ${midA}`);
    atmosphereLayer.style.setProperty('--time-bot-rgba', `${Math.round(atm.bot[0])}, ${Math.round(atm.bot[1])}, ${Math.round(atm.bot[2])}, ${botA}`);
    if (body.dataset.period !== periodKey) body.dataset.period = periodKey;
    currentPeriodKey = periodKey;
  }

  function isGradientMode() {
    return state.timeCycleEnabled && !state.timeRealtime && String(state.timeManualPeriod) === '4';
  }

  function updateAtmosphere(now = new Date(), cyclePhase = null) {
    if (!state.timeCycleEnabled || state.timeCycleIntensity <= 0) {
      atmosphereLayer.style.setProperty('--time-top-rgba', '0, 0, 0, 0');
      atmosphereLayer.style.setProperty('--time-mid-rgba', '0, 0, 0, 0');
      atmosphereLayer.style.setProperty('--time-bot-rgba', '0, 0, 0, 0');
      currentPeriodKey = getRealtimePeriodKey(now);
      if (body.dataset.period !== currentPeriodKey) body.dataset.period = currentPeriodKey;
      return;
    }

    const strength = clamp(state.timeCycleIntensity, 0, 100) / 100;
    if (isGradientMode()) {
      const p = cyclePhase !== null ? cyclePhase : ((Date.now() / 1000) % 60) / 60;
      const pos = p * PERIOD_KEYS.length;
      const i0 = Math.floor(pos) % PERIOD_KEYS.length;
      const i1 = (i0 + 1) % PERIOD_KEYS.length;
      const frac = pos - Math.floor(pos);
      const ease = frac * frac * (3 - 2 * frac);
      const a0 = ATMOSPHERES[PERIOD_KEYS[i0]];
      const a1 = ATMOSPHERES[PERIOD_KEYS[i1]];
      applyAtmosphereValues({
        top: [lerp(a0.top[0], a1.top[0], ease), lerp(a0.top[1], a1.top[1], ease), lerp(a0.top[2], a1.top[2], ease)],
        mid: [lerp(a0.mid[0], a1.mid[0], ease), lerp(a0.mid[1], a1.mid[1], ease), lerp(a0.mid[2], a1.mid[2], ease)],
        bot: [lerp(a0.bot[0], a1.bot[0], ease), lerp(a0.bot[1], a1.bot[1], ease), lerp(a0.bot[2], a1.bot[2], ease)],
        alpha: lerp(a0.alpha, a1.alpha, ease)
      }, strength, PERIOD_KEYS[i0]);
      return;
    }

    const key = state.timeRealtime
      ? getRealtimePeriodKey(now)
      : (PERIOD_KEYS[Number(state.timeManualPeriod)] || 'night');
    applyAtmosphereValues(ATMOSPHERES[key], strength, key);
  }

  // ---------- 布局与组件样式同步（仅在用户修改属性时执行） ----------

  // The original panel is sized for a 16:9 desktop. Fit only its default
  // placement. Measure its untransformed box when content changes, never in RAF.
  let panelWidth = 340, panelHeight = 400;
  if (widgetRoot && window.ResizeObserver) {
    new ResizeObserver(([entry]) => {
      const box = entry.borderBoxSize && entry.borderBoxSize[0];
      const w = Math.ceil(box ? box.inlineSize : widgetRoot.offsetWidth);
      const h = Math.ceil(box ? box.blockSize : widgetRoot.offsetHeight);
      if (!w || !h || (w === panelWidth && h === panelHeight)) return;
      panelWidth = w;
      panelHeight = h;
      applyLayoutVars();
    }).observe(widgetRoot);
  }

  function placeWidget() {
    const w = Math.max(1, innerWidth), h = Math.max(1, innerHeight);
    const stacked = w < 640 && w < h;
    const prism = CFG.themeVariant === 'prism';
    let focus = state.focusX;
    if (focus === CFG.defaultFocusX && state.fitMode === 'cover' && w < 1.12 * h) {
      // Keep the original 16:9 subject in the visible crop on narrow displays.
      const source = h * 16 / 9;
      const target = stacked ? 0.5 : (prism ? 0.22 : 0.70);
      focus = 100 * (source * (prism ? 0.19 : 0.56) - w * target) / (source - w);
    }
    root.style.setProperty('--focus-x', `${clamp(focus, 0, 100)}%`);

    let x = clamp(state.widgetX, 0, 100), y = clamp(state.widgetY, 0, 100);
    computedWidgetScale = clamp(state.widgetScale, 50, 160) / 100;
    if (x === DEF.widgetX && y === DEF.widgetY && state.widgetScale === DEF.widgetScale && state.widgetZ === DEF.widgetZ) {
      const side = Math.min(24, w * 0.07);
      const top = Math.min(68, h * 0.20), bottom = Math.min(64, h * 0.18);
      computedWidgetScale = Math.min(1, (w - side * 2) / panelWidth, (h - top - bottom) / panelHeight);
      const halfW = panelWidth * computedWidgetScale / 2;
      const halfH = panelHeight * computedWidgetScale / 2;
      x = clamp(stacked ? w / 2 : x * w / 100, side + halfW, w - side - halfW) * 100 / w;
      y = clamp(stacked ? h * 0.67 : y * h / 100, top + halfH, h - bottom - halfH) * 100 / h;
    }
    root.style.setProperty('--widget-x', `${x}%`);
    root.style.setProperty('--widget-y', `${y}%`);
  }

  function applyLayoutVars() {
    root.style.setProperty('--fit-mode', state.fitMode);
    root.style.setProperty('--focus-y', `${clamp(state.focusY, 0, 100)}%`);

    const pFactor = clamp(state.mouseParallaxStrength, 0, 200) / 100;
    const extraScale = state.qualityMode === 'ultra' && state.ultraParallax && pFactor > 0 ? 1 + Math.max(
      (20 * pFactor + 2) / Math.max(1, innerWidth),
      (14 * pFactor + 2) / Math.max(1, innerHeight)
    ) : 1;
    sizeMediaLayer(Math.max(clamp(state.zoomScale, 100, 135) / 100, extraScale));
    placeWidget();
    computedWidgetZPx = clamp(state.widgetZ, -100, 100) * 2.2;

    root.style.setProperty('--veil-alpha', (clamp(state.veilOpacity, 0, 60) / 100).toFixed(3));

    root.style.setProperty('--widget-z', `${computedWidgetZPx.toFixed(1)}px`);
    root.style.setProperty('--widget-scale', computedWidgetScale.toFixed(3));
    root.style.setProperty('--widget-opacity', (clamp(state.widgetOpacity, 20, 100) / 100).toFixed(2));
    body.dataset.backdrop = state.widgetBackdrop || 'minimal';

    root.style.setProperty('--clock-font', FONT_STACKS[state.clockFont] || FONT_STACKS.clean);
    root.style.setProperty('--clock-size', `${clamp(state.clockSize, 36, 140)}px`);
    root.style.setProperty('--clock-color', state.clockColor);
    root.style.setProperty('--clock-sec-color', state.clockSecColor);
    root.style.setProperty('--clock-ox', `${clamp(state.clockOffsetX, -120, 120)}px`);
    root.style.setProperty('--clock-oy', `${clamp(state.clockOffsetY, -120, 120)}px`);

    root.style.setProperty('--date-font', FONT_STACKS[state.dateFont] || FONT_STACKS.clean);
    root.style.setProperty('--date-size', `${clamp(state.dateSize, 12, 40)}px`);
    root.style.setProperty('--date-color', state.dateColor);
    root.style.setProperty('--date-ox', `${clamp(state.dateOffsetX, -120, 120)}px`);
    root.style.setProperty('--date-oy', `${clamp(state.dateOffsetY, -120, 120)}px`);

    root.style.setProperty('--text-color', state.customTextColor);
    root.style.setProperty('--text-size', `${clamp(state.customTextSize, 12, 42)}px`);
    root.style.setProperty('--text-opacity', (clamp(state.customTextOpacity, 10, 100) / 100).toFixed(2));
    root.style.setProperty('--text-ox', `${clamp(state.customTextOffsetX, -120, 120)}px`);
    root.style.setProperty('--text-oy', `${clamp(state.customTextOffsetY, -120, 120)}px`);

    if (widgetRoot) widgetRoot.classList.toggle('hidden', !state.widgetEnabled);
    if (widgetClock) widgetClock.classList.toggle('hidden', !state.clockEnabled);
    if (clockSec) clockSec.classList.toggle('hidden', !state.clockSeconds);
    if (widgetDate) widgetDate.classList.toggle('hidden', !state.dateEnabled);
    if (dateSep) dateSep.classList.toggle('hidden', !state.weekdayEnabled);
    if (dateWeekday) dateWeekday.classList.toggle('hidden', !state.weekdayEnabled);
    if (widgetGreeting) widgetGreeting.classList.toggle('hidden', !state.greetingEnabled);
    if (greetingEn) greetingEn.classList.toggle('hidden', !state.greetingBilingual);
    if (widgetCustomText) widgetCustomText.classList.toggle('hidden', !state.customTextEnabled || (!state.customText1 && !state.customText2));
    if (customLine1) {
      customLine1.textContent = state.customText1 || '';
      customLine1.classList.toggle('hidden', !state.customText1);
    }
    if (customLine2) {
      customLine2.textContent = state.customText2 || '';
      customLine2.classList.toggle('hidden', !state.customText2);
    }
    if (widgetAudioWrap) {
      widgetAudioWrap.classList.toggle('hidden', !state.audioBarEnabled || state.qualityMode !== 'ultra');
    }

    root.style.setProperty('--kimi-opacity', (clamp(state.kimiElementsOpacity, 20, 100) / 100).toFixed(2));
    if (kimiAstrolabe) {
      kimiAstrolabe.classList.toggle('hidden', !(state.kimiElementsEnabled && state.kimiAstrolabeEnabled));
    }
    if (kimiMoonPhase) {
      kimiMoonPhase.classList.toggle('hidden', !(state.widgetEnabled && state.kimiElementsEnabled && state.kimiMoonPhaseEnabled));
    }
    if (kimiLoreCard) {
      const hasLore = Array.isArray(CFG.loreItems) && CFG.loreItems.length > 0;
      kimiLoreCard.classList.toggle('hidden', !(state.widgetEnabled && state.kimiElementsEnabled && state.kimiLoreEnabled && hasLore));
    }

    // 强制同步一次当前 transform（防止缩放/Z 轴变化后静止没刷新）
    if (state.qualityMode !== 'ultra') {
      if (mediaLayer) mediaLayer.style.transform = 'none';
      if (kimiAstrolabe) kimiAstrolabe.style.transform = 'translate(-50%, -50%)';
      if (widgetRoot) widgetRoot.style.transform = `translate(-50%, -50%) scale(${computedWidgetScale.toFixed(3)})`;
      writeGlowOpacity(state.qualityMode === 'balanced' && state.ultraPolish ? 0.55 : 0);
    } else {
      writeMediaTransform(prevBgX === 9999 ? 0 : prevBgX, prevBgY === 9999 ? 0 : prevBgY, true);
      writeAstroTransform(prevAstroX === 9999 ? 0 : prevAstroX, prevAstroY === 9999 ? 0 : prevAstroY, true);
      writeWidgetTransform(
        prevWParX === 9999 ? 0 : prevWParX,
        prevWParY === 9999 ? 0 : prevWParY,
        prevTiltX === 9999 ? 0 : prevTiltX,
        prevTiltY === 9999 ? 0 : prevTiltY,
        computedWidgetScale,
        true
      );
    }

    ensureSprites();
    updateMediaCard();
  }

  // ---------- 实时天文月相计算（内置软发光渐变，无 drop-shadow 滤镜） ----------
  function getMoonPhaseInfo(date = new Date()) {
    const SYNODIC = 29.530588853;
    const epochMs = Date.UTC(2000, 0, 6, 18, 14, 0);
    const days = (date.getTime() - epochMs) / 86400000;
    const age = ((days % SYNODIC) + SYNODIC) % SYNODIC;
    const phase = age / SYNODIC;
    const illum = Math.round(((1 - Math.cos(phase * Math.PI * 2)) * 0.5) * 100);
    let name = '新月';
    if (phase < 0.03 || phase >= 0.97) name = '新月';
    else if (phase < 0.22) name = '峨眉月';
    else if (phase < 0.28) name = '上弦月';
    else if (phase < 0.47) name = '盈凸月';
    else if (phase < 0.53) name = '满月';
    else if (phase < 0.72) name = '亏凸月';
    else if (phase < 0.78) name = '下弦月';
    else name = '残月';
    return { phase, illum, name };
  }

  function renderMoonPhase(now = new Date()) {
    if (!moonPhaseSvg || !state.kimiElementsEnabled || !state.kimiMoonPhaseEnabled) return;
    const key = `${now.getFullYear()}-${now.getMonth()}-${now.getDate()}-${Math.floor(now.getHours() / 6)}`;
    if (key === lastMoonKey) return;
    lastMoonKey = key;

    const info = getMoonPhaseInfo(now);
    if (moonPhaseName) moonPhaseName.textContent = info.name;
    if (moonPhaseIllum) moonPhaseIllum.textContent = `${info.illum}%`;

    const r = 12;
    const cx = 18;
    const cy = 18;
    const p = info.phase;
    const k = Math.cos(p * Math.PI * 2);
    const rx = Math.abs(k) * r;
    const waxing = p <= 0.5;
    const sweepOuter = waxing ? 1 : 0;
    const sweepInner = k >= 0 ? (waxing ? 0 : 1) : (waxing ? 1 : 0);
    let litPath;
    if (info.illum <= 1) {
      litPath = '';
    } else if (info.illum >= 99) {
      litPath = `M ${cx} ${cy - r} A ${r} ${r} 0 1 1 ${cx} ${cy + r} A ${r} ${r} 0 1 1 ${cx} ${cy - r} Z`;
    } else {
      litPath = `M ${cx} ${cy - r} A ${r} ${r} 0 0 ${sweepOuter} ${cx} ${cy + r} A ${rx.toFixed(2)} ${r} 0 0 ${sweepInner} ${cx} ${cy - r} Z`;
    }

    moonPhaseSvg.innerHTML =
      `<defs>` +
      `<radialGradient id="moonSoftHalo" cx="50%" cy="50%" r="50%"><stop offset="50%" stop-color="rgba(${CFG.accentRgb},0.35)"/><stop offset="100%" stop-color="rgba(${CFG.accentRgb},0)"/></radialGradient>` +
      `<linearGradient id="moonLitGrad" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#f8fbff"/><stop offset="60%" stop-color="#c9dcff"/><stop offset="100%" stop-color="#9cbcff"/></linearGradient>` +
      `</defs>` +
      `<circle cx="${cx}" cy="${cy}" r="18" fill="url(#moonSoftHalo)"/>` +
      `<circle cx="${cx}" cy="${cy}" r="${r}" fill="rgba(18,28,62,0.88)" stroke="rgba(180,206,255,0.48)" stroke-width="0.9"/>` +
      (litPath ? `<path d="${litPath}" fill="url(#moonLitGrad)"/>` : '');
  }

  function renderLoreItem(idx) {
    const items = CFG.loreItems;
    if (!Array.isArray(items) || items.length === 0) return;
    const item = items[((idx % items.length) + items.length) % items.length];
    if (loreTag) loreTag.textContent = item.tag || '';
    if (loreTitle) loreTitle.textContent = item.title || '';
    if (loreDesc) loreDesc.textContent = item.desc || '';
  }

  function syncLoreTimer() {
    if (loreTimer !== null) {
      clearInterval(loreTimer);
      loreTimer = null;
    }
    if (state.paused || document.hidden || !state.widgetEnabled || !state.kimiElementsEnabled || !state.kimiLoreEnabled) return;
    if (!Array.isArray(CFG.loreItems) || CFG.loreItems.length <= 1) return;
    renderLoreItem(loreIndex);
    loreTimer = setInterval(() => {
      loreIndex = (loreIndex + 1) % CFG.loreItems.length;
      renderLoreItem(loreIndex);
    }, 12000);
  }

  function updateMediaCard() {
    if (!widgetMedia) return;
    const show = state.widgetEnabled && state.mediaIntegrationEnabled && Boolean(mediaInfo.title);
    widgetMedia.classList.toggle('hidden', !show);
    if (!show) return;
    if (mediaTitle) mediaTitle.textContent = mediaInfo.title;
    if (mediaArtist) {
      mediaArtist.textContent = mediaInfo.artist || '';
      mediaArtist.classList.toggle('hidden', !mediaInfo.artist);
    }
    if (mediaStateLabel) {
      mediaStateLabel.textContent = mediaInfo.state === 'paused' ? 'PAUSED' : 'NOW PLAYING';
    }
    if (mediaCover) {
      if (mediaInfo.thumbnail) {
        mediaCover.src = mediaInfo.thumbnail;
        mediaCover.classList.remove('hidden');
      } else {
        mediaCover.classList.add('hidden');
      }
    }
  }

  // ---------- 时钟 / 日期 / 问候更新（轻量 1Hz） ----------
  function pad2(n) {
    return String(n).padStart(2, '0');
  }

  function updateClockDom() {
    const now = new Date();
    updateAtmosphere(now);

    if (!state.widgetEnabled) return;

    if (state.clockEnabled && clockHm) {
      let h = now.getHours();
      const isPm = h >= 12;
      if (!state.clock24h) {
        h = h % 12 || 12;
        if (clockAmpm) {
          clockAmpm.textContent = isPm ? 'PM' : 'AM';
          clockAmpm.classList.remove('hidden');
        }
      } else if (clockAmpm) {
        clockAmpm.classList.add('hidden');
      }
      const hm = `${pad2(h)}:${pad2(now.getMinutes())}`;
      if (clockHm.textContent !== hm) clockHm.textContent = hm;
      if (clockSec && state.clockSeconds) {
        clockSec.textContent = pad2(now.getSeconds());
      }
    }

    if (state.dateEnabled && dateMain) {
      const dm = `${now.getFullYear()} · ${pad2(now.getMonth() + 1)} · ${pad2(now.getDate())}`;
      if (dateMain.textContent !== dm) dateMain.textContent = dm;
      if (dateWeekday && state.weekdayEnabled) {
        const d = now.getDay();
        const wd = `${ZH_WEEKDAYS[d]} · ${EN_WEEKDAYS[d]}`;
        if (dateWeekday.textContent !== wd) dateWeekday.textContent = wd;
      }
    }

    if (state.greetingEnabled && greetingText) {
      const g = CFG.greetings[currentPeriodKey] || CFG.greetings.night;
      if (greetingText.textContent !== g.zh) greetingText.textContent = g.zh;
      if (greetingEn && greetingEn.textContent !== g.en) greetingEn.textContent = g.en;
    }

    renderMoonPhase(now);
  }

  function syncClockTimer() {
    if (clockTimer !== null) {
      clearInterval(clockTimer);
      clockTimer = null;
    }
    if (state.paused || document.hidden) return;
    updateClockDom();
    clockTimer = setInterval(updateClockDom, 1000);
  }

  // ---------- 视频音频同步 ----------
  function syncAudio() {
    const vol = clamp(state.audioVolume, 0, 100) / 100;
    const shouldMute = state.audioMuted || state.motionMode === 'static' || state.paused || document.hidden;
    video.volume = vol;
    video.muted = shouldMute;
    if (btnMute) btnMute.textContent = state.audioMuted || vol === 0 ? '🔇' : vol < 0.5 ? '🔉' : '🔊';
    if (sliderVolume) sliderVolume.value = String(Math.round(state.audioVolume));
    if (labelVolume) labelVolume.textContent = `${Math.round(state.audioVolume)}%`;
  }

  function tryPlayVideo() {
    if (state.motionMode !== 'dynamic' || state.paused || document.hidden) return;
    syncAudio();
    const playPromise = video.play();
    if (playPromise && typeof playPromise.catch === 'function') {
      playPromise.catch(() => {
        if (state.paused || document.hidden || state.motionMode === 'static') return;
        if (!video.muted) {
          video.muted = true;
          video.play().catch(() => {});
          setHint('浏览器拦截了自动有声播放，请点击页面或取消静音按钮开启声音。');
        }
      });
    }
  }

  function syncMotionAndQuality() {
    body.dataset.suspended = String(state.paused || document.hidden);
    body.dataset.motion = state.motionMode;
    body.dataset.quality = state.qualityMode;
    body.dataset.polish = state.qualityMode === 'ultra' && state.ultraPolish ? 'on' : 'off';
    if (state.motionMode === 'static') {
      body.dataset.videoReady = 'off';
    } else if (video.readyState >= 2) {
      body.dataset.videoReady = 'on';
    }

    applyLayoutVars();
    updateAtmosphere(new Date());

    if (state.motionMode === 'static' || state.paused || document.hidden) {
      video.pause();
      syncAudio();
    } else {
      tryPlayVideo();
    }

    if (hud) hud.classList.toggle('hidden', !state.showHud);

    updateHudButtons();
    syncClockTimer();
    syncLoreTimer();
    syncFxLoop();
  }

  function updateHudButtons() {
    document.querySelectorAll('.seg-btn[data-action]').forEach((btn) => {
      const action = btn.dataset.action;
      const val = btn.dataset.val;
      let active = false;
      if (action === 'motion') active = state.motionMode === val;
      if (action === 'quality') active = state.qualityMode === val;
      if (action === 'fit') active = state.fitMode === val;
      if (action === 'period') {
        active = val === 'auto'
          ? (state.timeCycleEnabled && state.timeRealtime)
          : (state.timeCycleEnabled && !state.timeRealtime && String(state.timeManualPeriod) === val);
      }
      btn.classList.toggle('active', active);
    });
    if (btnToggleWidget) {
      btnToggleWidget.classList.toggle('active', state.widgetEnabled);
      btnToggleWidget.textContent = state.widgetEnabled ? '组件开' : '组件关';
    }
    if (btnToggleKimi) {
      btnToggleKimi.classList.toggle('active', state.kimiElementsEnabled);
      btnToggleKimi.textContent = state.kimiElementsEnabled ? '星盘开' : '星盘关';
    }
    if (btnToggleTrail) {
      btnToggleTrail.classList.toggle('active', state.mouseTrailEnabled);
      btnToggleTrail.textContent = state.mouseTrailEnabled ? '尾迹开' : '尾迹关';
    }
  }

  function sampleDemoSpectrum(ts) {
    const beat = Math.pow(0.5 + 0.5 * Math.sin(ts * 0.0052), 3);
    const swell = 0.5 + 0.5 * Math.sin(ts * 0.0013);
    let dSum = 0;
    for (let i = 0; i < SPEC_BARS; i++) {
      const norm = i / (SPEC_BARS - 1);
      const env = Math.sin(norm * Math.PI) * 0.72 + 0.28;
      const bass = norm < 0.32 ? beat * (1 - norm / 0.32) * 0.42 : 0;
      const harmonic =
        0.32 +
        0.26 * Math.sin(ts * 0.0042 + i * 0.46) * Math.cos(ts * 0.0021 - i * 0.22) +
        0.16 * Math.sin(ts * 0.0085 - i * 0.71);
      const val = clamp((harmonic * env + bass) * (0.68 + 0.32 * swell), 0.05, 0.96);
      rawSpectrum[i] = val;
      if (i < 12) dSum += val;
    }
    return clamp(dSum / 12, 0, 1);
  }

  // Full-screen particles and text keep CSS coordinates. Limit the effect
  // texture to one 4K surface, independently of the media and clock layers.
  // Only crop empty margins when both the background and constellation
  // are stationary. Retain the original pixel grid. Any pointer effect
  // or unaligned surface uses the full viewport before its first draw.
  let fxScaleX = 1, fxScaleY = 1, fxLeft = 0, fxRight = 0;
  function fitStationaryFx(mouseActive) {
    const narrow = state.motionMode === 'static' && !state.ultraParticles && !state.ultraParallax &&
      state.kimiElementsEnabled && state.kimiConstellationEnabled && !mouseActive &&
      fxScaleX === fxScaleY && fxScaleX === (window.devicePixelRatio || 1) && Number.isInteger(32 * fxScaleX);
    if (!narrow && !fxRight) return;
    const w = fxWidth, h = fxHeight;
    let left = 0, right = w, bottom = h;
    if (narrow) {
      const region = CFG.constellationRegion;
      // Glyphs always rise, then wrap to 10px below the region. Reserve
      // that band from the start. Keep horizontal expansions until the
      // next interaction so a wrap cannot repeatedly shrink and grow it.
      let x0 = region.minX * w, x1 = region.maxX * w, y1 = region.maxY * h + 10;
      for (const v of constellationNodes) {
        x0 = Math.min(x0, v.x);
        x1 = Math.max(x1, v.x);
        y1 = Math.max(y1, v.y);
      }
      for (const v of glyphs) {
        x0 = Math.min(x0, v.x);
        x1 = Math.max(x1, v.x);
      }
      left = Math.max(0, Math.floor((x0 - 40) / 32) * 32);
      right = Math.min(w, Math.ceil((x1 + 40) / 32) * 32);
      bottom = Math.min(h, Math.ceil((y1 + 38) / 32) * 32);
      if (fxRight) {
        left = Math.min(left, fxLeft);
        right = Math.max(right, fxRight);
      }
    }
    const width = Math.round((right - left) * fxScaleX);
    const height = Math.round(bottom * fxScaleY);
    fxRight = narrow ? right : 0;
    if (!narrow) fxCanvas.style.left = fxCanvas.style.width = fxCanvas.style.height = '';
    if (left === fxLeft && width === fxCanvas.width && height === fxCanvas.height) return;
    fxLeft = left;
    const cap = fxCtx.lineCap;
    if (fxCanvas.width !== width) fxCanvas.width = width;
    if (fxCanvas.height !== height) fxCanvas.height = height;
    if (narrow) {
      fxCanvas.style.left = left + 'px';
      fxCanvas.style.width = (right - left) + 'px';
      fxCanvas.style.height = bottom + 'px';
    }
    fxCtx.setTransform(fxScaleX, 0, 0, fxScaleY, -left * fxScaleX, 0);
    fxCtx.lineCap = cap;
  }

  function resizeCanvases() {
    const w = Math.max(1, innerWidth), h = Math.max(1, innerHeight);
    const dpr = window.devicePixelRatio || 1;
    const fxRatio = Math.min(dpr, 2, Math.sqrt(3840 * 2160 / (w * h)));
    const fw = Math.max(1, Math.round(w * fxRatio));
    const fh = Math.max(1, Math.round(h * fxRatio));
    if (fxWidth !== w || fxHeight !== h) particles = [];
    if (!fxRight || fxWidth !== w || fxHeight !== h || fxScaleX !== fw / w || fxScaleY !== fh / h || fxCanvas.width === 1) {
      if (fxRight) fxCanvas.style.left = fxCanvas.style.width = fxCanvas.style.height = '';
      fxLeft = fxRight = 0;
      fxWidth = w;
      fxHeight = h;
      fxScaleX = fw / w;
      fxScaleY = fh / h;
      if (fxCanvas.width !== fw) fxCanvas.width = fw;
      if (fxCanvas.height !== fh) fxCanvas.height = fh;
      fxCtx.setTransform(fxScaleX, 0, 0, fxScaleY, 0, 0);
    }

    if (!audioCanvas || !audioCtx) return;
    // A rotated widget's bounding box includes its tilt. Measure the original
    // spectrum only, and account for widget scale in the backing store.
    const aw = audioCanvas.clientWidth || 280, ah = audioCanvas.clientHeight || 36;
    const ratio = clamp(dpr * computedWidgetScale, 1, 4);
    const pw = Math.round(aw * ratio), ph = Math.round(ah * ratio);
    if (audioCanvas.width !== pw) audioCanvas.width = pw;
    if (audioCanvas.height !== ph) audioCanvas.height = ph;
    audioCtx.setTransform(pw / aw, 0, 0, ph / ah, 0, 0);
    if (aw !== spectrumWidth || ah !== spectrumHeight) {
      spectrumWidth = aw;
      spectrumHeight = ah;
      const grad = audioCtx.createLinearGradient(0, 0, aw, 0);
      if (CFG.themeVariant === 'prism') {
        grad.addColorStop(0, `rgba(${CFG.accentRgb}, 0.15)`);
        grad.addColorStop(0.38, `rgba(${CFG.accentRgb}, 0.90)`);
        grad.addColorStop(0.72, `rgba(${CFG.secondaryRgb}, 0.92)`);
        grad.addColorStop(1, 'rgba(130, 232, 255, 0.95)');
      } else {
        grad.addColorStop(0, `rgba(${CFG.accentRgb}, 0.95)`);
        grad.addColorStop(0.55, 'rgba(132, 168, 255, 0.95)');
        grad.addColorStop(1, `rgba(${CFG.secondaryRgb}, 0.95)`);
      }
      spectrumGradient = grad;
    }
    spectrumIdle = false;
    nextAudioTs = 0;
  }

  function createParticles() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    const count = CFG.particleCount;
    const reg = CFG.constellationRegion || { minX: 0.46, maxX: 0.99, minY: 0.04, maxY: 0.72 };
    particles = [];
    constellationNodes = [];
    for (let i = 0; i < count; i++) {
      const isPrism = CFG.particlePreset === 'prism';
      const inRegion = i < Math.floor(count * 0.56);
      const x = inRegion
        ? (reg.minX + Math.random() * (reg.maxX - reg.minX)) * w
        : Math.random() * w;
      const y = inRegion
        ? (reg.minY + Math.random() * (reg.maxY - reg.minY)) * h
        : Math.random() * h;
      const p = {
        x,
        y,
        r: isPrism ? 1.0 + Math.random() * 2.2 : 1.0 + Math.random() * 2.5,
        vx: (Math.random() - 0.5) * (isPrism ? 0.22 : 0.30),
        vy: isPrism ? -0.10 - Math.random() * 0.24 : -0.15 - Math.random() * 0.32,
        alpha: 0.22 + Math.random() * 0.55,
        phase: Math.random() * Math.PI * 2,
        speed: 0.014 + Math.random() * 0.022,
        useSecondary: Math.random() > 0.55,
        constellation: inRegion
      };
      particles.push(p);
      if (inRegion) constellationNodes.push(p);
    }

    const pool = CFG.themeVariant === 'prism' ? ['♪', '♫', '✦', '◇', '✧'] : ['♪', '◈', '✧', '·'];
    glyphs = [];
    for (let i = 0; i < 10; i++) {
      glyphs.push({
        ch: pool[i % pool.length],
        x: (reg.minX + Math.random() * (reg.maxX - reg.minX)) * w,
        y: (reg.minY + Math.random() * (reg.maxY - reg.minY)) * h,
        vy: -0.16 - Math.random() * 0.20,
        vx: (Math.random() - 0.5) * 0.14,
        size: 11 + Math.random() * 8,
        alpha: 0.14 + Math.random() * 0.24,
        phase: Math.random() * Math.PI * 2,
        speed: 0.014 + Math.random() * 0.018,
        alt: Math.random() > 0.5
      });
    }
  }

  function shouldRunFxLoop() {
    if (state.paused || document.hidden) return false;
    if (state.qualityMode !== 'ultra') return false;
    return (
      state.ultraParticles ||
      state.ultraParallax ||
      state.mouseTrailEnabled ||
      state.mouseClickRipple ||
      (state.kimiElementsEnabled && state.kimiConstellationEnabled) ||
      (state.widgetEnabled && state.audioBarEnabled) ||
      isGradientMode()
    );
  }

  function stopFxLoop() {
    if (rafId !== null) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
    if (state.qualityMode !== 'ultra') {
      if (fxCanvas.width !== 1) fxCanvas.width = fxCanvas.height = 1;
      if (audioCanvas && audioCanvas.width !== 1) audioCanvas.width = audioCanvas.height = 1;
    } else {
      if (fxDirty) fxCtx.clearRect(0, 0, fxWidth, fxHeight);
      if (audioCtx && spectrumWidth) audioCtx.clearRect(0, 0, spectrumWidth, spectrumHeight);
    }
    fxDirty = false;
    trailPoints = [];
    ripples = [];
    writeMediaTransform(0, 0, true);
    writeAstroTransform(0, 0, true);
    writeWidgetTransform(0, 0, 0, 0, computedWidgetScale, true);
    writeGlowOpacity(state.qualityMode === 'balanced' && state.ultraPolish ? 0.55 : 0);
  }

  function syncFxLoop() {
    if (!state.mouseTrailEnabled) trailPoints.length = 0;
    if (!state.mouseClickRipple) ripples.length = 0;
    if (!shouldRunFxLoop()) {
      stopFxLoop();
      return;
    }
    ensureSprites();
    resizeCanvases();
    if (particles.length === 0) createParticles();
    if (rafId === null) {
      lastFrameTs = lastAudioDrawTs = null;
      cadence = nextFrameTs = nextAudioTs = 0;
      rafId = requestAnimationFrame(tickFx);
    }
  }

  function drawAudioVisualizer(ts, dt, demo) {
    const active = hasExternalAudio || demo;
    if (active) {
      const target = demo ? sampleDemoSpectrum(ts) : inputEnergy;
      const retention = demo ? Math.pow(0.72, dt * 0.024) : Math.pow(0.76, dt * 0.030);
      audioEnergy += (target - audioEnergy) * (1 - retention);
    }
    if (!audioCtx || !state.widgetEnabled || !state.audioBarEnabled || spectrumIdle) return;
    if (!active && ts + 0.5 < nextAudioTs) return;
    nextAudioTs = active ? 0 : (ts - nextAudioTs >= 100 ? ts : nextAudioTs) + 100;
    const elapsed = lastAudioDrawTs == null ? dt : Math.max(0, ts - lastAudioDrawTs);
    lastAudioDrawTs = ts;
    const steps = elapsed * (active ? 0.024 : 0.010);
    const response = 1 - Math.pow(active ? 0.70 : 0.86, steps);
    const t = ts * 0.0018;
    let sum = 0;
    let settled = hasExternalAudio && !demo;
    for (let i = 0; i < SPEC_BARS; i++) {
      const target = active
        ? rawSpectrum[i]
        : (0.08 + 0.07 * Math.sin(t + i * 0.42) * Math.sin(t * 0.55 + i * 0.17));
      smoothSpectrum[i] = lerp(smoothSpectrum[i], target, response);
      peakDots[i] = Math.max(smoothSpectrum[i], peakDots[i] - 0.012 * steps);
      if (target > 0 || peakDots[i] >= 0.001) settled = false;
      sum += smoothSpectrum[i];
    }
    if (!active) audioEnergy = (sum / SPEC_BARS) * 0.35;
    if (settled) {
      smoothSpectrum.fill(0);
      peakDots.fill(0);
      spectrumIdle = true;
    }

    const w = spectrumWidth, h = spectrumHeight;
    audioCtx.clearRect(0, 0, w, h);
    if (CFG.themeVariant === 'prism') {
      // 双层描边模拟霓虹柔光，彻底避免 shadowBlur
      const midY = h * 0.72;
      audioCtx.beginPath();
      audioCtx.moveTo(0, midY);
      for (let i = 0; i < SPEC_BARS; i++) {
        const x = (i / (SPEC_BARS - 1)) * w;
        const amp = Math.min(1, smoothSpectrum[i] * 1.65) * (h * 0.62);
        const y = midY - amp;
        if (i === 0) audioCtx.lineTo(x, y);
        else {
          const prevX = ((i - 1) / (SPEC_BARS - 1)) * w;
          const prevAmp = Math.min(1, smoothSpectrum[i - 1] * 1.65) * (h * 0.62);
          audioCtx.quadraticCurveTo((prevX + x) * 0.5, midY - prevAmp, x, y);
        }
      }

      // 外层柔光笔触
      audioCtx.strokeStyle = `rgba(${CFG.accentRgb}, 0.28)`;
      audioCtx.lineWidth = 5;
      audioCtx.stroke();

      // 内层锐利棱镜笔触
      audioCtx.strokeStyle = spectrumGradient;
      audioCtx.lineWidth = 1.7;
      audioCtx.stroke();

      // 镜像微弱倒影线
      audioCtx.beginPath();
      for (let i = 0; i < SPEC_BARS; i++) {
        const x = (i / (SPEC_BARS - 1)) * w;
        const amp = Math.min(1, smoothSpectrum[i] * 1.25) * (h * 0.22);
        const y = midY + amp;
        if (i === 0) audioCtx.moveTo(x, y);
        else audioCtx.lineTo(x, y);
      }
      audioCtx.strokeStyle = `rgba(${CFG.secondaryRgb}, 0.26)`;
      audioCtx.lineWidth = 1;
      audioCtx.stroke();
    } else {
      const gap = 3;
      const barW = Math.max(2, (w - gap * (SPEC_BARS - 1)) / SPEC_BARS);
      const baseLine = h - 3;
      audioCtx.fillStyle = spectrumGradient;
      for (let i = 0; i < SPEC_BARS; i++) {
        const val = clamp(smoothSpectrum[i] * 1.6, 0.04, 1);
        const bh = Math.max(2, val * (h - 7));
        const x = i * (barW + gap);
        audioCtx.fillRect(x, baseLine - bh, barW, bh);
      }
      audioCtx.fillStyle = 'rgba(240, 246, 255, 0.85)';
      for (let i = 0; i < SPEC_BARS; i++) {
        const pv = clamp(peakDots[i] * 1.6, 0.05, 1);
        const py = Math.max(1, baseLine - pv * (h - 7) - 3);
        audioCtx.fillRect(i * (barW + gap), py, barW, 1.5);
      }
    }
  }

  function tickFx(ts) {
    if (!shouldRunFxLoop()) {
      stopFxLoop();
      return;
    }
    rafId = requestAnimationFrame(tickFx);

    // A silent host may stop sending samples altogether. Fade the last
    // signal and return to the low-cost cadence instead of freezing the bars.
    if (lastSignalTs !== -Infinity && ts - lastSignalTs > 450) {
      rawSpectrum.fill(0);
      inputEnergy = 0;
      lastSignalTs = -Infinity;
    }
    const demo = demoAudioActive && !hasExternalAudio && state.widgetEnabled && state.audioBarEnabled;
    const mouseActive = ts - lastMouseTs < 1000 || trailPoints.length || ripples.length;
    const active = fixedRate || mouseActive || demo || lastSignalTs !== -Infinity;
    const capFps = active ? state.fpsLimit : Math.min(18, state.fpsLimit);
    const minDelta = 1000 / capFps;
    if (capFps !== cadence) {
      cadence = capFps;
      nextFrameTs = lastFrameTs == null ? ts : lastFrameTs + minDelta;
      if (kimiAstrolabe) {
        kimiAstrolabe.style.setProperty('--orbit-steps', Math.round(96 * cadence));
        kimiAstrolabe.style.setProperty('--reverse-steps', Math.round(68 * cadence));
      }
    }
    if (ts + 0.5 < nextFrameTs) return;
    nextFrameTs = (ts - nextFrameTs >= minDelta ? ts : nextFrameTs) + minDelta;
    const dt = lastFrameTs == null ? 0 : clamp(ts - lastFrameTs, 0, Math.max(100, minDelta * 1.5));
    lastFrameTs = ts;
    const drift = dt * 0.018;
    const trailStep = dt * 0.030;
    drawAudioVisualizer(ts, dt, demo);

    if (isGradientMode() && ts - lastGradientTs >= 100) {
      lastGradientTs = ts;
      updateAtmosphere(new Date());
    }

    // 1. 鼠标视差与 3D 倾斜（直接写元素 transform，阈值跳过零写入）
    const pFactor = clamp(state.mouseParallaxStrength, 0, 200) / 100;
    const reactFactor = clamp(state.audioReactScale, 0, 15) / 100;
    const wScale = computedWidgetScale * (1 + audioEnergy * reactFactor * 0.85);

    if (state.ultraParallax && pFactor > 0) {
      const follow = 1 - Math.pow(0.86, trailStep);
      curNormX = lerp(curNormX, targetNormX, follow);
      curNormY = lerp(curNormY, targetNormY, follow);
      const depthBoost = 1 + clamp(state.widgetZ, -100, 100) / 140;
      const px = -curNormX * 10 * pFactor, py = -curNormY * 7 * pFactor;
      const dpr = window.devicePixelRatio || 1;
      // At low frame rates and at rest, keep the image on physical pixels.
      if (capFps <= 24 || !mouseActive) {
        writeMediaTransform(Math.round(px * dpr) / dpr, Math.round(py * dpr) / dpr);
      } else {
        writeMediaTransform(px, py);
      }
      writeAstroTransform(curNormX * 5.5 * pFactor, curNormY * 4.0 * pFactor);
      writeWidgetTransform(
        curNormX * 11 * pFactor * depthBoost,
        curNormY * 8 * pFactor * depthBoost,
        -curNormY * 3.8 * Math.min(pFactor, 1.5),
        curNormX * 4.5 * Math.min(pFactor, 1.5),
        wScale
      );
    } else {
      writeMediaTransform(0, 0);
      writeAstroTransform(0, 0);
      writeWidgetTransform(0, 0, 0, 0, wScale);
    }

    // 2. 柔光呼吸层（仅改 opacity，零 mix-blend-mode）
    if (state.ultraPolish) {
      writeGlowOpacity(clamp(0.55 + audioEnergy * 0.45, 0.45, 1), demo);
    } else {
      writeGlowOpacity(0);
    }

    // 3. 全屏 FX Canvas 绘制（零 shadowBlur，全 sprites drawImage）
    const w = fxWidth, h = fxHeight;
    fitStationaryFx(mouseActive);
    if (fxDirty) fxCtx.clearRect(0, 0, w, h);
    fxDirty = state.ultraParticles || (state.kimiElementsEnabled && state.kimiConstellationEnabled) ||
      trailPoints.length > 0 || ripples.length > 0;
    if (!fxDirty) return;

    if (state.kimiElementsEnabled && state.kimiConstellationEnabled) {
      const kAlpha = clamp(state.kimiElementsOpacity, 20, 100) / 100;
      const maxDist = Math.min(138, Math.max(92, w * 0.088));
      const maxDistSq = maxDist * maxDist;
      fxCtx.lineWidth = 0.75;
      fxCtx.strokeStyle = `rgba(${CFG.accentRgb}, ${(0.15 * kAlpha).toFixed(3)})`;
      fxCtx.beginPath();
      for (let i = 0; i < constellationNodes.length; i++) {
        const a = constellationNodes[i];
        for (let j = i + 1; j < constellationNodes.length; j++) {
          const b = constellationNodes[j];
          const dx = a.x - b.x;
          const dy = a.y - b.y;
          if (dx * dx + dy * dy < maxDistSq) {
            fxCtx.moveTo(a.x, a.y);
            fxCtx.lineTo(b.x, b.y);
          }
        }
      }
      fxCtx.stroke();

      const reg = CFG.constellationRegion || { minX: 0.46, maxX: 0.99, minY: 0.04, maxY: 0.72 };
      fxCtx.textAlign = 'center';
      fxCtx.textBaseline = 'middle';
      for (let i = 0; i < glyphs.length; i++) {
        const g = glyphs[i];
        g.x += g.vx * drift;
        g.y += g.vy * drift;
        g.phase += g.speed * drift;
        if (g.y < reg.minY * h - 18) {
          g.y = reg.maxY * h + 10;
          g.x = (reg.minX + Math.random() * (reg.maxX - reg.minX)) * w;
        }
        const tw = 0.48 + 0.52 * Math.sin(g.phase);
        const ga = g.alpha * tw * kAlpha * (1 + audioEnergy * 0.45);
        fxCtx.globalAlpha = clamp(ga, 0.04, 0.9);
        fxCtx.font = `${g.size.toFixed(0)}px "Segoe UI Symbol", "Palatino Linotype", Georgia, sans-serif`;
        fxCtx.fillStyle = `rgb(${g.alt ? CFG.secondaryRgb : CFG.accentRgb})`;
        fxCtx.fillText(g.ch, g.x, g.y);
      }
      fxCtx.globalAlpha = 1;
    }

    if (state.ultraParticles) {
      const boost = 1 + audioEnergy * 0.55;
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        p.x += p.vx * drift;
        p.y += p.vy * drift;
        p.phase += p.speed * drift;
        if (p.y < -12) { p.y = h + 12; p.x = Math.random() * w; }
        if (p.x < -12) p.x = w + 12;
        if (p.x > w + 12) p.x = -12;

        const twinkle = 0.55 + 0.45 * Math.sin(p.phase);
        const a = clamp(p.alpha * twinkle * boost, 0.05, 0.92);
        const sprite = p.useSecondary ? sprites.secondaryOrb : sprites.accentOrb;
        const size = p.r * (6.2 + audioEnergy * 1.6);
        fxCtx.globalAlpha = a;
        fxCtx.drawImage(sprite, p.x - size * 0.5, p.y - size * 0.5, size, size);
      }
      fxCtx.globalAlpha = 1;
    }

    // 鼠标光效尾迹（离线精灵，零 shadowBlur）
    const trailRgb = state.mouseTrailColor || CFG.accentRgb;
    const trailSize = clamp(state.mouseTrailSize, 2, 12);
    if (state.mouseTrailEnabled && trailPoints.length > 0) {
      if (state.mouseTrailStyle === 'ribbon') {
        for (let i = 1; i < trailPoints.length; i++) {
          const p0 = trailPoints[i - 1];
          const p1 = trailPoints[i];
          if (p1.life <= 0) continue;
          fxCtx.beginPath();
          fxCtx.moveTo(p0.x, p0.y);
          fxCtx.lineTo(p1.x, p1.y);
          fxCtx.strokeStyle = `rgba(${trailRgb}, ${(p1.life * 0.72).toFixed(3)})`;
          fxCtx.lineWidth = Math.max(0.8, trailSize * p1.life * 1.15);
          fxCtx.lineCap = 'round';
          fxCtx.stroke();
        }
      } else if (state.mouseTrailStyle === 'halo' && lastMouseX > -100) {
        const recent = trailPoints[trailPoints.length - 1];
        const sz = trailSize * 11;
        fxCtx.globalAlpha = clamp(0.62 * (recent ? recent.life : 0.4), 0, 0.75);
        fxCtx.drawImage(sprites.trailOrb, lastMouseX - sz * 0.5, lastMouseY - sz * 0.5, sz, sz);
        fxCtx.globalAlpha = 1;
      } else {
        for (let i = 0; i < trailPoints.length; i++) {
          const p = trailPoints[i];
          const isStar = CFG.themeVariant === 'prism' && p.sparkle;
          const sprite = isStar
            ? (p.alt ? sprites.secondaryStar : sprites.accentStar)
            : (p.alt ? sprites.secondaryOrb : sprites.trailOrb);
          const sz = isStar ? trailSize * p.life * 4.4 : p.r * p.life * 5.2;
          fxCtx.globalAlpha = clamp(p.life * 0.9, 0.05, 0.95);
          fxCtx.drawImage(sprite, p.x - sz * 0.5, p.y - sz * 0.5, sz, sz);
        }
        fxCtx.globalAlpha = 1;
      }

      for (let i = trailPoints.length - 1; i >= 0; i--) {
        const p = trailPoints[i];
        p.x += p.vx * trailStep;
        p.y += p.vy * trailStep;
        p.life -= (state.mouseTrailStyle === 'ribbon' ? 0.068 : 0.048) * trailStep;
        if (p.life <= 0) trailPoints.splice(i, 1);
      }
    }

    // 点击律动波纹（双层描边，零 shadowBlur）
    for (let i = ripples.length - 1; i >= 0; i--) {
      const rp = ripples[i];
      rp.r += rp.speed * trailStep;
      rp.life -= 0.036 * trailStep;
      if (rp.life <= 0) {
        ripples.splice(i, 1);
        continue;
      }
      fxCtx.beginPath();
      fxCtx.strokeStyle = `rgba(${rp.color}, ${(rp.life * 0.25).toFixed(3)})`;
      fxCtx.lineWidth = Math.max(2, 6 * rp.life);
      fxCtx.arc(rp.x, rp.y, rp.r, 0, Math.PI * 2);
      fxCtx.stroke();

      fxCtx.beginPath();
      fxCtx.strokeStyle = `rgba(${rp.color}, ${(rp.life * 0.78).toFixed(3)})`;
      fxCtx.lineWidth = Math.max(0.9, 1.8 * rp.life);
      fxCtx.arc(rp.x, rp.y, rp.r, 0, Math.PI * 2);
      fxCtx.stroke();

      if (rp.r > 12) {
        fxCtx.beginPath();
        fxCtx.strokeStyle = `rgba(${CFG.secondaryRgb}, ${(rp.life * 0.36).toFixed(3)})`;
        fxCtx.lineWidth = 1;
        fxCtx.arc(rp.x, rp.y, rp.r * 0.68, 0, Math.PI * 2);
        fxCtx.stroke();
      }
    }

  }

  // ---------- 事件监听 ----------
  function markVideoReady() {
    if (WEB_PREVIEW) return;
    video.classList.add('ready');
    if (state.motionMode === 'dynamic') {
      body.dataset.videoReady = 'on';
    }
    setHint('');
  }
  if (!WEB_PREVIEW) {
    video.addEventListener('loadeddata', markVideoReady);
    video.addEventListener('canplay', markVideoReady);
    video.addEventListener('playing', markVideoReady);
    video.addEventListener('error', () => {
      body.dataset.videoReady = 'off';
      setHint('视频解码失败，请确认 assets/video.webm 存在（Wallpaper Engine 网页壁纸需 VP9/Opus WebM 格式）。');
    });
    if (video.readyState >= 2) markVideoReady();
  }

  window.addEventListener('mousemove', (e) => {
    if (state.qualityMode !== 'ultra' || state.paused || document.hidden) return;
    lastMouseTs = performance.now();
    lastMouseX = e.clientX;
    lastMouseY = e.clientY;
    targetNormX = (e.clientX / Math.max(1, window.innerWidth) - 0.5) * 2;
    targetNormY = (e.clientY / Math.max(1, window.innerHeight) - 0.5) * 2;

    if (state.mouseTrailEnabled) {
      const sz = clamp(state.mouseTrailSize, 2, 12);
      trailPoints.push({
        x: e.clientX + (state.mouseTrailStyle === 'theme' ? (Math.random() - 0.5) * 6 : 0),
        y: e.clientY + (state.mouseTrailStyle === 'theme' ? (Math.random() - 0.5) * 6 : 0),
        vx: state.mouseTrailStyle === 'theme' ? (Math.random() - 0.5) * 0.7 : 0,
        vy: state.mouseTrailStyle === 'theme' ? (CFG.themeVariant === 'prism' ? -0.35 - Math.random() * 0.55 : (Math.random() - 0.5) * 0.6) : 0,
        r: sz * (0.45 + Math.random() * 0.45),
        life: 1,
        alt: Math.random() > 0.55,
        sparkle: Math.random() > 0.52
      });
      if (trailPoints.length > 36) trailPoints.shift();
    }
  }, { passive: true });

  window.addEventListener('mousedown', (e) => {
    if (state.qualityMode !== 'ultra' || state.paused || document.hidden || !state.mouseClickRipple) return;
    if (e.target && e.target.closest && e.target.closest('#hud, #preview-console, .preview-back-link')) return;
    lastMouseTs = performance.now();
    ripples.push({
      x: e.clientX,
      y: e.clientY,
      r: 6,
      speed: CFG.themeVariant === 'prism' ? 3.2 : 4.0,
      life: 1,
      color: state.mouseTrailColor || CFG.accentRgb
    });
    if (ripples.length > 5) ripples.shift();
  }, { passive: true });

  window.addEventListener('resize', () => {
    applyLayoutVars();
    if (shouldRunFxLoop()) {
      resizeCanvases();
      createParticles();
    }
  }, { passive: true });

  document.addEventListener('visibilitychange', () => {
    syncMotionAndQuality();
  });

  if (hudToggle && hudPanel) {
    hudToggle.addEventListener('click', () => {
      hudPanel.classList.toggle('collapsed');
    });
  }

  document.querySelectorAll('.seg-btn[data-action]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const action = btn.dataset.action;
      const val = btn.dataset.val;
      if (action === 'motion') state.motionMode = val;
      if (action === 'quality') state.qualityMode = val;
      if (action === 'fit') state.fitMode = val;
      if (action === 'period') {
        state.timeCycleEnabled = true;
        if (val === 'auto') {
          state.timeRealtime = true;
        } else {
          state.timeRealtime = false;
          state.timeManualPeriod = val;
        }
      }
      setHint('');
      syncMotionAndQuality();
    });
  });

  if (kimiLoreCard) {
    kimiLoreCard.addEventListener('click', (e) => {
      e.stopPropagation();
      if (!Array.isArray(CFG.loreItems) || CFG.loreItems.length === 0) return;
      loreIndex = (loreIndex + 1) % CFG.loreItems.length;
      renderLoreItem(loreIndex);
      syncLoreTimer();
    });
  }

  if (btnToggleWidget) {
    btnToggleWidget.addEventListener('click', () => {
      state.widgetEnabled = !state.widgetEnabled;
      syncMotionAndQuality();
    });
  }

  if (btnToggleKimi) {
    btnToggleKimi.addEventListener('click', () => {
      state.kimiElementsEnabled = !state.kimiElementsEnabled;
      syncMotionAndQuality();
    });
  }

  if (btnToggleTrail) {
    btnToggleTrail.addEventListener('click', () => {
      state.mouseTrailEnabled = !state.mouseTrailEnabled;
      syncMotionAndQuality();
    });
  }

  if (btnMute) {
    btnMute.addEventListener('click', () => {
      state.audioMuted = !state.audioMuted;
      setHint('');
      syncAudio();
      if (!state.audioMuted && state.motionMode === 'dynamic') tryPlayVideo();
    });
  }

  if (sliderVolume) {
    sliderVolume.addEventListener('input', () => {
      state.audioVolume = Number(sliderVolume.value);
      if (state.audioVolume > 0 && state.audioMuted) state.audioMuted = false;
      setHint('');
      syncAudio();
      if (!state.audioMuted && state.motionMode === 'dynamic') tryPlayVideo();
    });
  }

  // ---------- Wallpaper Engine 原生属性接口 ----------
  window.wallpaperPropertyListener = {
    applyUserProperties(props) {
      if (!props) return;
      const b = (p) => Boolean(p.value);
      const n = (p) => Number(p.value);

      if (props.motion_mode) state.motionMode = WEB_PREVIEW ? 'static' : props.motion_mode.value;
      if (props.quality_mode) state.qualityMode = props.quality_mode.value;
      if (props.audio_muted) state.audioMuted = b(props.audio_muted);
      if (props.audio_volume) state.audioVolume = n(props.audio_volume);
      if (props.fit_mode) state.fitMode = props.fit_mode.value;
      if (props.focus_x) state.focusX = n(props.focus_x);
      if (props.focus_y) state.focusY = n(props.focus_y);
      if (props.zoom_scale) state.zoomScale = n(props.zoom_scale);
      if (props.veil_opacity) state.veilOpacity = n(props.veil_opacity);
      if (props.ultra_particles) state.ultraParticles = b(props.ultra_particles);
      if (props.ultra_parallax) state.ultraParallax = b(props.ultra_parallax);
      if (props.ultra_polish) state.ultraPolish = b(props.ultra_polish);
      if (props.show_hud) state.showHud = b(props.show_hud);

      if (props.time_cycle_enabled) state.timeCycleEnabled = b(props.time_cycle_enabled);
      if (props.time_realtime) state.timeRealtime = b(props.time_realtime);
      if (props.time_dawn_hour) state.timeDawnHour = parseHour(props.time_dawn_hour.value, 4);
      if (props.time_day_hour) state.timeDayHour = parseHour(props.time_day_hour.value, 9);
      if (props.time_dusk_hour) state.timeDuskHour = parseHour(props.time_dusk_hour.value, 17);
      if (props.time_night_hour) state.timeNightHour = parseHour(props.time_night_hour.value, 20);
      if (props.time_manual_period) state.timeManualPeriod = String(props.time_manual_period.value);
      if (props.time_cycle_intensity) state.timeCycleIntensity = n(props.time_cycle_intensity);

      if (props.widget_enabled) state.widgetEnabled = b(props.widget_enabled);
      if (props.widget_x) state.widgetX = n(props.widget_x);
      if (props.widget_y) state.widgetY = n(props.widget_y);
      if (props.widget_z) state.widgetZ = n(props.widget_z);
      if (props.widget_scale) state.widgetScale = n(props.widget_scale);
      if (props.widget_backdrop) state.widgetBackdrop = props.widget_backdrop.value;
      if (props.widget_opacity) state.widgetOpacity = n(props.widget_opacity);

      if (props.clock_enabled) state.clockEnabled = b(props.clock_enabled);
      if (props.clock_24h) state.clock24h = b(props.clock_24h);
      if (props.clock_seconds) state.clockSeconds = b(props.clock_seconds);
      if (props.clock_font) state.clockFont = props.clock_font.value;
      if (props.clock_size) state.clockSize = n(props.clock_size);
      if (props.clock_color) state.clockColor = weColorToRgb(props.clock_color.value, DEF.clockColor);
      if (props.clock_sec_color) state.clockSecColor = weColorToRgb(props.clock_sec_color.value, DEF.clockSecColor);
      if (props.clock_offset_x) state.clockOffsetX = n(props.clock_offset_x);
      if (props.clock_offset_y) state.clockOffsetY = n(props.clock_offset_y);

      if (props.date_enabled) state.dateEnabled = b(props.date_enabled);
      if (props.weekday_enabled) state.weekdayEnabled = b(props.weekday_enabled);
      if (props.date_font) state.dateFont = props.date_font.value;
      if (props.date_size) state.dateSize = n(props.date_size);
      if (props.date_color) state.dateColor = weColorToRgb(props.date_color.value, DEF.dateColor);
      if (props.date_offset_x) state.dateOffsetX = n(props.date_offset_x);
      if (props.date_offset_y) state.dateOffsetY = n(props.date_offset_y);
      if (props.greeting_enabled) state.greetingEnabled = b(props.greeting_enabled);
      if (props.greeting_bilingual) state.greetingBilingual = b(props.greeting_bilingual);

      if (props.custom_text_enabled) state.customTextEnabled = b(props.custom_text_enabled);
      if (props.custom_text_1) state.customText1 = String(props.custom_text_1.value ?? '');
      if (props.custom_text_2) state.customText2 = String(props.custom_text_2.value ?? '');
      if (props.custom_text_color) state.customTextColor = weColorToRgb(props.custom_text_color.value, DEF.customTextColor);
      if (props.custom_text_size) state.customTextSize = n(props.custom_text_size);
      if (props.custom_text_opacity) state.customTextOpacity = n(props.custom_text_opacity);
      if (props.custom_text_offset_x) state.customTextOffsetX = n(props.custom_text_offset_x);
      if (props.custom_text_offset_y) state.customTextOffsetY = n(props.custom_text_offset_y);

      if (props.audio_bar_enabled) state.audioBarEnabled = b(props.audio_bar_enabled);
      if (props.audio_react_scale) state.audioReactScale = n(props.audio_react_scale);
      if (props.media_integration_enabled) state.mediaIntegrationEnabled = b(props.media_integration_enabled);

      if (props.mouse_parallax_strength) state.mouseParallaxStrength = n(props.mouse_parallax_strength);
      if (props.mouse_trail_enabled) state.mouseTrailEnabled = b(props.mouse_trail_enabled);
      if (props.mouse_trail_style) state.mouseTrailStyle = props.mouse_trail_style.value;
      if (props.mouse_trail_color) state.mouseTrailColor = weColorToRgb(props.mouse_trail_color.value, DEF.mouseTrailColor);
      if (props.mouse_trail_size) state.mouseTrailSize = n(props.mouse_trail_size);
      if (props.mouse_click_ripple) state.mouseClickRipple = b(props.mouse_click_ripple);

      if (props.kimi_elements_enabled) state.kimiElementsEnabled = b(props.kimi_elements_enabled);
      if (props.kimi_astrolabe_enabled) state.kimiAstrolabeEnabled = b(props.kimi_astrolabe_enabled);
      if (props.kimi_moon_phase_enabled) state.kimiMoonPhaseEnabled = b(props.kimi_moon_phase_enabled);
      if (props.kimi_lore_enabled) state.kimiLoreEnabled = b(props.kimi_lore_enabled);
      if (props.kimi_constellation_enabled) state.kimiConstellationEnabled = b(props.kimi_constellation_enabled);
      if (props.kimi_elements_opacity) state.kimiElementsOpacity = n(props.kimi_elements_opacity);

      syncMotionAndQuality();
    },
    applyGeneralProperties(props) {
      const fps = Number(props && props.fps);
      if (Number.isFinite(fps) && fps > 0) state.fpsLimit = clamp(fps, 1, 240);
    },
    setPaused(isPaused) {
      state.paused = Boolean(isPaused);
      syncMotionAndQuality();
    }
  };

  // 音频监听：仅更新内存数组与能量值，绝不在此回调中触碰 DOM/CSS 变量
  if (typeof window.wallpaperRegisterAudioListener === 'function') {
    window.wallpaperRegisterAudioListener((audioArray) => {
      if (state.qualityMode !== 'ultra' || state.paused || document.hidden || !audioArray || !audioArray.length) return;
      hasExternalAudio = true;
      let audible = false;
      const half = Math.floor(audioArray.length / 2) || audioArray.length;
      let sum = 0;
      for (let i = 0; i < SPEC_BARS; i++) {
        const idx = Math.min(half - 1, Math.floor((i / SPEC_BARS) * Math.min(half, 48)));
        const l = audioArray[idx] || 0;
        const r = audioArray[idx + half] ?? l;
        const v = clamp((l + r) * 0.5, 0, 1);
        if (v > 0) audible = true;
        rawSpectrum[i] = v;
        if (i < 12) sum += v;
      }
      if (audible) {
        spectrumIdle = false;
        lastSignalTs = performance.now();
      }
      inputEnergy = clamp(sum / 12, 0, 1);
    });
  }

  if (typeof window.wallpaperRegisterMediaPropertiesListener === 'function') {
    window.wallpaperRegisterMediaPropertiesListener((e) => {
      if (!e) return;
      mediaInfo.title = e.title || '';
      mediaInfo.artist = e.artist || e.subTitle || '';
      updateMediaCard();
    });
  }
  if (typeof window.wallpaperRegisterMediaPlaybackListener === 'function') {
    window.wallpaperRegisterMediaPlaybackListener((e) => {
      if (!e) return;
      if (e.state === 1) mediaInfo.state = 'playing';
      else if (e.state === 2) mediaInfo.state = 'paused';
      else mediaInfo.state = 'stopped';
      updateMediaCard();
    });
  }
  if (typeof window.wallpaperRegisterMediaThumbnailListener === 'function') {
    window.wallpaperRegisterMediaThumbnailListener((e) => {
      if (!e) return;
      mediaInfo.thumbnail = e.thumbnail || '';
      updateMediaCard();
    });
  }

  // ---------- 网页预览控制台接线（复用原生 wallpaperPropertyListener） ----------
  function initPreviewConsole() {
    const consoleEl = document.getElementById('preview-console');
    if (!consoleEl) return;

    const toggleBtn = document.getElementById('pc-toggle');
    const panelEl = document.getElementById('pc-panel');
    const moodLabel = document.getElementById('pc-mood-label');
    const intensityInput = document.getElementById('pc-intensity');
    const intensityVal = document.getElementById('pc-intensity-val');
    const focusXInput = document.getElementById('pc-focus-x');
    const focusXVal = document.getElementById('pc-focus-x-val');
    const focusYInput = document.getElementById('pc-focus-y');
    const focusYVal = document.getElementById('pc-focus-y-val');
    const zoomInput = document.getElementById('pc-zoom');
    const zoomVal = document.getElementById('pc-zoom-val');
    const btnDemoAudio = document.getElementById('pc-btn-demo-audio');
    const btnDemoMedia = document.getElementById('pc-btn-demo-media');
    const btnWidget = document.getElementById('pc-btn-widget');
    const btnKimi = document.getElementById('pc-btn-kimi');
    const btnTrail = document.getElementById('pc-btn-trail');
    const btnFullscreen = document.getElementById('pc-btn-fullscreen');
    const btnReset = document.getElementById('pc-btn-reset');

    const MOOD_NAMES = {
      '0': '清晨 · 破晓微紫',
      '1': '白天 · 晴空银蓝',
      '2': '黄昏 · 暮色棱镜',
      '3': '夜晚 · 深蓝星夜',
      '4': '昼夜渐变循环',
      auto: '实时'
    };

    const applyProps = (props) => {
      if (window.wallpaperPropertyListener && typeof window.wallpaperPropertyListener.applyUserProperties === 'function') {
        window.wallpaperPropertyListener.applyUserProperties(props);
      }
    };

    const syncConsoleUI = () => {
      const moodKey = state.timeRealtime ? 'auto' : String(state.timeManualPeriod);
      consoleEl.querySelectorAll('[data-pc-mood]').forEach((b) => {
        b.classList.toggle('active', b.dataset.pcMood === moodKey);
      });
      if (moodLabel) moodLabel.textContent = MOOD_NAMES[moodKey] || '实时';

      consoleEl.querySelectorAll('[data-pc-backdrop]').forEach((b) => {
        b.classList.toggle('active', b.dataset.pcBackdrop === state.widgetBackdrop);
      });

      consoleEl.querySelectorAll('[data-pc-fit]').forEach((b) => {
        b.classList.toggle('active', b.dataset.pcFit === state.fitMode);
      });

      if (intensityInput) intensityInput.value = String(Math.round(state.timeCycleIntensity));
      if (intensityVal) intensityVal.textContent = `${Math.round(state.timeCycleIntensity)}%`;
      if (focusXInput) focusXInput.value = String(Math.round(state.focusX));
      if (focusXVal) focusXVal.textContent = `${Math.round(state.focusX)}%`;
      if (focusYInput) focusYInput.value = String(Math.round(state.focusY));
      if (focusYVal) focusYVal.textContent = `${Math.round(state.focusY)}%`;
      if (zoomInput) zoomInput.value = String(Math.round(state.zoomScale));
      if (zoomVal) zoomVal.textContent = `${Math.round(state.zoomScale)}%`;

      if (btnDemoAudio) {
        btnDemoAudio.classList.toggle('active', demoAudioActive);
        btnDemoAudio.textContent = demoAudioActive ? '演示频谱：开' : '合成演示频谱';
      }
      if (btnDemoMedia) {
        btnDemoMedia.classList.toggle('active', demoMediaActive);
        btnDemoMedia.textContent = demoMediaActive ? '媒体卡片：开' : '示例媒体卡片';
      }
      if (btnWidget) {
        btnWidget.classList.toggle('active', state.widgetEnabled);
        btnWidget.textContent = state.widgetEnabled ? '组件开' : '组件关';
      }
      if (btnKimi) {
        btnKimi.classList.toggle('active', state.kimiElementsEnabled);
        btnKimi.textContent = state.kimiElementsEnabled ? '星盘开' : '星盘关';
      }
      if (btnTrail) {
        btnTrail.classList.toggle('active', state.mouseTrailEnabled);
        btnTrail.textContent = state.mouseTrailEnabled ? '尾迹开' : '尾迹关';
      }
      if (btnFullscreen) {
        const isFs = Boolean(document.fullscreenElement);
        btnFullscreen.textContent = isFs ? '退出全屏' : '全屏预览';
        btnFullscreen.classList.toggle('active', isFs);
      }
    };

    if (toggleBtn && panelEl) {
      toggleBtn.addEventListener('click', () => {
        const willOpen = panelEl.classList.contains('collapsed');
        panelEl.classList.toggle('collapsed', !willOpen);
        toggleBtn.setAttribute('aria-expanded', String(willOpen));
      });
    }

    consoleEl.querySelectorAll('[data-pc-mood]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const val = btn.dataset.pcMood;
        if (val === 'auto') {
          applyProps({
            time_cycle_enabled: { value: true },
            time_realtime: { value: true }
          });
        } else {
          applyProps({
            time_cycle_enabled: { value: true },
            time_realtime: { value: false },
            time_manual_period: { value: String(val) }
          });
        }
        syncConsoleUI();
      });
    });

    if (intensityInput) {
      intensityInput.addEventListener('input', () => {
        applyProps({ time_cycle_intensity: { value: Number(intensityInput.value) } });
        syncConsoleUI();
      });
    }

    consoleEl.querySelectorAll('[data-pc-backdrop]').forEach((btn) => {
      btn.addEventListener('click', () => {
        applyProps({ widget_backdrop: { value: btn.dataset.pcBackdrop } });
        syncConsoleUI();
      });
    });

    consoleEl.querySelectorAll('[data-pc-fit]').forEach((btn) => {
      btn.addEventListener('click', () => {
        applyProps({ fit_mode: { value: btn.dataset.pcFit } });
        syncConsoleUI();
      });
    });

    if (focusXInput) {
      focusXInput.addEventListener('input', () => {
        applyProps({ focus_x: { value: Number(focusXInput.value) } });
        syncConsoleUI();
      });
    }
    if (focusYInput) {
      focusYInput.addEventListener('input', () => {
        applyProps({ focus_y: { value: Number(focusYInput.value) } });
        syncConsoleUI();
      });
    }
    if (zoomInput) {
      zoomInput.addEventListener('input', () => {
        applyProps({ zoom_scale: { value: Number(zoomInput.value) } });
        syncConsoleUI();
      });
    }

    const setDemoAudio = (enabled) => {
      demoAudioActive = Boolean(enabled);
      spectrumIdle = false;
      if (!demoAudioActive) {
        rawSpectrum.fill(0);
        audioEnergy = 0;
      } else {
        applyProps({ audio_bar_enabled: { value: true }, quality_mode: { value: 'ultra' } });
        lastAudioDrawTs = null;
      }
      syncConsoleUI();
    };

    const setDemoMedia = (enabled) => {
      demoMediaActive = Boolean(enabled);
      if (demoMediaActive) {
        mediaInfo = {
          title: '月下钢琴曲 · Clair de Lune',
          artist: 'Kimi · Moonshot Prism Arr.',
          thumbnail: DEMO_MEDIA_COVER,
          state: 'playing'
        };
        applyProps({ media_integration_enabled: { value: true }, widget_enabled: { value: true } });
      } else {
        mediaInfo = { title: '', artist: '', thumbnail: '', state: 'stopped' };
        updateMediaCard();
      }
      syncConsoleUI();
    };

    if (btnDemoAudio) {
      btnDemoAudio.addEventListener('click', () => setDemoAudio(!demoAudioActive));
    }
    if (btnDemoMedia) {
      btnDemoMedia.addEventListener('click', () => setDemoMedia(!demoMediaActive));
    }

    if (btnWidget) {
      btnWidget.addEventListener('click', () => {
        applyProps({ widget_enabled: { value: !state.widgetEnabled } });
        syncConsoleUI();
      });
    }
    if (btnKimi) {
      btnKimi.addEventListener('click', () => {
        applyProps({ kimi_elements_enabled: { value: !state.kimiElementsEnabled } });
        syncConsoleUI();
      });
    }
    if (btnTrail) {
      btnTrail.addEventListener('click', () => {
        applyProps({ mouse_trail_enabled: { value: !state.mouseTrailEnabled } });
        syncConsoleUI();
      });
    }

    if (btnFullscreen) {
      btnFullscreen.addEventListener('click', () => {
        if (document.fullscreenElement) {
          document.exitFullscreen().catch(() => {});
        } else if (document.documentElement.requestFullscreen) {
          document.documentElement.requestFullscreen().catch(() => {});
        }
      });
      document.addEventListener('fullscreenchange', syncConsoleUI);
    }

    if (btnReset) {
      btnReset.addEventListener('click', () => {
        applyProps({
          fit_mode: { value: 'cover' },
          focus_x: { value: CFG.defaultFocusX },
          focus_y: { value: CFG.defaultFocusY },
          zoom_scale: { value: 100 },
          time_cycle_intensity: { value: 65 },
          widget_backdrop: { value: DEF.widgetBackdrop }
        });
        syncConsoleUI();
      });
    }

    window.KIMI_PREVIEW_API = { setDemoAudio, setDemoMedia, applyProps };
    syncConsoleUI();
  }

  syncMotionAndQuality();
  initPreviewConsole();
})();
