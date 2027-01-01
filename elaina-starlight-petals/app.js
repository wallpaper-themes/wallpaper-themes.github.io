/* 伊蕾娜 · 无言之屏 — Wallpaper Engine Runtime (GPL-3.0-or-later)
 * Zero-Readback GPU optimized Wallpaper Engine web wallpaper.
 * Features:
 *  - Static presets and optional native video, independent of effect cadence
 *  - 5 weather systems: sunny (petals), rain, rainstorm (lightning), snow, fog
 *  - 12 HiDPI high-contrast audio visualizer styles (voice/speech-weighted FFT response)
 *  - Embedded mini audio bar + reactive star-ring halo + component audio bounce
 *  - Fully customizable Clock / Date / Spaced Weekday / Custom Text / Media card
 *  - Depth-of-field 3D parallax, far-horizon birds, magic starlight mouse trail & ripples
 *  - Ultra / Balanced / Eco performance modes + Wallpaper Engine pause/FPS respect
 */
(() => {
  'use strict';

  const IN_WALLPAPER_ENGINE =
    typeof window.wallpaperRegisterAudioListener === 'function' ||
    typeof window.wallpaperRequestRandomFileForProperty === 'function' ||
    typeof window.wallpaperRegisterMediaPropertiesListener === 'function' ||
    navigator.userAgent.includes('WallpaperEngine');

  const STATIC_ASSETS = {
    gaze: 'assets/static_gaze.webp',
    closed: 'assets/static_closed.webp',
    petals: 'assets/static_petals.webp'
  };

  const FONT_CLOCK = {
    light: '"Segoe UI Variable Display Light", "Segoe UI Light", "Microsoft YaHei UI Light", "PingFang SC", sans-serif',
    serif: '"Palatino Linotype", "Book Antiqua", Georgia, "Songti SC", "STSong", serif',
    hand: '"Segoe Script", "Bradley Hand", "STKaiti", "KaiTi", "Georgia", serif',
    mono: '"Cascadia Mono", "Consolas", "SFMono-Regular", monospace'
  };

  const FONT_DATE = {
    clean: '-apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif',
    serif: '"Palatino Linotype", "Book Antiqua", Georgia, "Songti SC", serif',
    mono: '"Cascadia Mono", "Consolas", monospace'
  };

  const FONT_TEXT = {
    hand: '"STKaiti", "KaiTi", "FangSong", "Segoe Script", "Palatino Linotype", Georgia, serif',
    song: '"Songti SC", "STSong", "SimSun", Georgia, serif',
    clean: '-apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif'
  };

  const WEATHER_META = {
    sunny: { icon: '☀', label: '晴 · 落樱微光' },
    rain: { icon: '🌧', label: '雨 · 细雨斜丝' },
    rainstorm: { icon: '⛈', label: '暴雨 · 疾雨闪电' },
    snow: { icon: '❄', label: '雪 · 柔和飘雪' },
    fog: { icon: '🌫', label: '雾 · 云雾星尘' }
  };

  const EN_MONTHS = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
  const EN_WEEKDAYS = ['SUNDAY', 'MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY'];
  const ZH_WEEKDAYS = ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六'];

  // DOM refs
  const root = document.documentElement;
  const body = document.body;
  const mediaLayer = document.getElementById('media-layer');
  const staticImg = document.getElementById('static-img');
  const video = document.getElementById('bg-video');
  const lightningFlash = document.getElementById('lightning-flash');
  const audioHalo = document.getElementById('audio-halo');
  const fxCanvas = document.getElementById('fx-canvas');
  const fxCtx = fxCanvas.getContext('2d', { alpha: true, desynchronized: true });
  const vizCanvas = document.getElementById('viz-canvas');
  const vizCtx = vizCanvas.getContext('2d', { alpha: true, desynchronized: true });
  const miniCanvas = document.getElementById('mini-audio-canvas');
  const miniCtx = miniCanvas ? miniCanvas.getContext('2d', { alpha: true }) : null;

  const weatherBadge = document.getElementById('weather-badge');
  const weatherIcon = document.getElementById('weather-icon');
  const weatherLabel = document.getElementById('weather-label');
  const fpsBadge = document.getElementById('fps-badge');
  const fpsValue = document.getElementById('fps-value');

  const widgetStage = document.getElementById('widget-stage');
  const widgetRoot = document.getElementById('widget-root');
  const widgetGreeting = document.getElementById('widget-greeting');
  const greetingText = document.getElementById('greeting-text');
  const greetingEn = document.getElementById('greeting-en');
  const widgetClock = document.getElementById('widget-clock');
  const clockHm = document.getElementById('clock-hm');
  const clockSec = document.getElementById('clock-sec');
  const clockAmpm = document.getElementById('clock-ampm');
  const widgetAudioWrap = document.getElementById('widget-audio-wrap');
  const widgetDate = document.getElementById('widget-date');
  const dateText = document.getElementById('date-text');
  const widgetWeek = document.getElementById('widget-week');
  const weekText = document.getElementById('week-text');
  const widgetCustomText = document.getElementById('widget-custom-text');
  const customText1 = document.getElementById('custom-text-1');
  const customText2 = document.getElementById('custom-text-2');
  const widgetMedia = document.getElementById('widget-media');
  const mediaCover = document.getElementById('media-cover');
  const mediaStateLabel = document.getElementById('media-state-label');
  const mediaTitle = document.getElementById('media-title');
  const mediaArtist = document.getElementById('media-artist');

  const previewDock = document.getElementById('preview-dock');
  const hud = document.getElementById('hud');
  const hudToggle = document.getElementById('hud-toggle');
  const hudPanel = document.getElementById('preview-panel') || document.getElementById('hud-panel');
  const hudStaticRow = document.getElementById('hud-static-row');
  const btnMute = document.getElementById('btn-mute');
  const btnSimAudio = document.getElementById('btn-sim-audio');
  const btnFullscreen = document.getElementById('btn-fullscreen');
  const sliderVolume = document.getElementById('slider-volume');
  const labelVolume = document.getElementById('label-volume');

  const state = {
    motionMode: 'static',
    staticPreset: 'gaze',
    qualityMode: 'ultra',
    weatherMode: 'sunny',
    weatherBadge: true,
    mouseParallax: true,
    dofParallax: true,
    fitMode: 'cover',
    zoomScale: 100,
    focusX: 50,
    focusY: 50,
    veilOpacity: 0,

    fxPetals: true,
    fxFog: true,
    fxCloudSpeed: 1.0,
    fxLightning: true,
    fxBirds: true,
    fxPolish: true,

    audioBarEnabled: true,
    audioBarStyle: 'halo_dense',
    audioBarColor: '235, 227, 255',
    audioBarOpacity: 90,
    audioBarContrast: true,
    audioBarThickness: 1.25,
    audioBarSensitivity: 1.45,
    audioBarX: 62,
    audioBarY: 96,
    audioBarScale: 100,
    audioWidgetBar: true,
    audioHaloEnabled: true,
    audioHaloBrightness: 55,
    audioHaloRadius: 100,
    audioReactScale: 6,
    mediaEnabled: true,

    widgetEnabled: true,
    widgetX: 34,
    widgetY: 54,
    widgetZ: 0,
    widgetScale: 100,
    widgetOpacity: 96,
    widgetParallax: 100,
    widgetBackdrop: 'minimal',
    customTextEnabled: true,
    customText1: '灰之魔女 · 伊蕾娜',
    customText2: '不必理会我，我只是一介旅人罢了。',
    customTextFont: 'hand',
    customText1Color: '242, 240, 255',
    customText2Color: '224, 204, 242',
    customText1Size: 24,
    customText2Size: 15,
    customTextOpacity: 92,
    customTextOx: 0,
    customTextOy: 0,
    greetingEnabled: true,
    greetingEn: true,
    fpsEnabled: false,

    clockEnabled: true,
    clockSeconds: true,
    clock24h: true,
    clockFont: 'light',
    clockSize: 68,
    clockColor: '245, 245, 255',
    clockSecColor: '217, 199, 255',
    clockOx: 0,
    clockOy: 0,
    dateEnabled: true,
    dateFormat: 'en',
    dateFont: 'clean',
    dateSize: 17,
    dateColor: '230, 230, 250',
    dateOx: 0,
    dateOy: 0,
    weekEnabled: true,
    weekFormat: 'en_spaced',
    weekFont: 'light',
    weekSize: 32,
    weekColor: '245, 245, 255',
    weekOx: 0,
    weekOy: 0,

    mouseTrailEnabled: true,
    mouseTrailColor: '237, 194, 235',
    mouseTrailSize: 5,
    mouseRippleEnabled: true,

    audioMuted: true,
    audioVolume: 35,
    showHud: !IN_WALLPAPER_ENGINE,
    simAudio: !IN_WALLPAPER_ENGINE,

    paused: false,
    fpsLimit: 120
  };

  function clamp(v, min, max) {
    return Math.min(max, Math.max(min, v));
  }

  function parseWeColor(val, fallback) {
    if (typeof val !== 'string') return fallback;
    const parts = val.trim().split(/\s+/).map(Number);
    if (parts.length !== 3 || parts.some(Number.isNaN)) return fallback;
    return `${Math.round(clamp(parts[0], 0, 1) * 255)}, ${Math.round(clamp(parts[1], 0, 1) * 255)}, ${Math.round(clamp(parts[2], 0, 1) * 255)}`;
  }

  // ---------- Offscreen Sprite Pre-render (Zero per-frame shadowBlur) ----------
  function makeGlowSprite(rgb, size) {
    const c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    const g = c.getContext('2d');
    const r = size / 2;
    const grad = g.createRadialGradient(r, r, 0, r, r, r);
    grad.addColorStop(0, `rgba(${rgb}, 0.95)`);
    grad.addColorStop(0.28, `rgba(${rgb}, 0.45)`);
    grad.addColorStop(1, `rgba(${rgb}, 0)`);
    g.fillStyle = grad;
    g.fillRect(0, 0, size, size);
    return c;
  }

  function makePetalSprite() {
    const c = document.createElement('canvas');
    c.width = 32;
    c.height = 32;
    const g = c.getContext('2d');
    g.translate(16, 16);
    g.beginPath();
    g.moveTo(0, -11);
    g.bezierCurveTo(9, -6, 10, 6, 0, 11);
    g.bezierCurveTo(-10, 6, -9, -6, 0, -11);
    const grad = g.createLinearGradient(-8, -10, 8, 10);
    grad.addColorStop(0, 'rgba(255, 240, 248, 0.96)');
    grad.addColorStop(0.6, 'rgba(246, 188, 222, 0.90)');
    grad.addColorStop(1, 'rgba(218, 152, 206, 0.72)');
    g.fillStyle = grad;
    g.fill();
    return c;
  }

  const orbWhite = makeGlowSprite('246, 246, 255', 32);
  const orbPink = makeGlowSprite('242, 192, 232', 32);
  const petalSprite = makePetalSprite();
  let trailSprite = makeGlowSprite(state.mouseTrailColor, 28);

  // ---------- Audio Processing (Speech/Vocal Weighted) ----------
  const NUM_BARS = 56;
  const MINI_BARS = 22;
  const smoothBins = new Float32Array(NUM_BARS);
  const peakBins = new Float32Array(NUM_BARS);
  const rawBins = new Float32Array(NUM_BARS);
  let lastWeAudioTs = -Infinity;
  let audioEnergy = 0;
  let vocalEnergy = 0;
  let simPhase = 0;

  // Precompute the fixed spectral weights once. The incoming sample rate
  // and display refresh rate are independent.
  const audioBands = Array.from({ length: NUM_BARS }, (_, i) => {
    const n = i / (NUM_BARS - 1);
    return {
      n, position: Math.pow(n, 1.45),
      voice: 1 + 0.55 * Math.exp(-Math.pow((n - 0.32) / 0.24, 2)),
      bass: 0.55 * Math.exp(-n * 5.2)
    };
  });

  function ingestWeAudio(arr) {
    if (state.paused || document.hidden || !arr || arr.length < 64) return;
    lastWeAudioTs = performance.now();
    const half = Math.min(64, Math.floor(arr.length / 2));
    for (let i = 0; i < NUM_BARS; i++) {
      // Logarithmic-ish mapping emphasizing speech range (200Hz - 3.6kHz)
      const binPos = audioBands[i].position * (half - 1);
      const b0 = Math.floor(binPos);
      const b1 = Math.min(half - 1, b0 + 1);
      const frac = binPos - b0;
      const l = arr[b0] * (1 - frac) + arr[b1] * frac;
      const r = arr[half + b0] * (1 - frac) + arr[half + b1] * frac;
      let val = (l + r) * 0.5;
      // Gentle perceptual tilt for voice & mid-high clarity
      const vocalBoost = audioBands[i].voice;
      val = Math.pow(clamp(val * state.audioBarSensitivity * vocalBoost, 0, 2.2), 0.72);
      // Soft noise gate
      if (val < 0.025) val = 0;
      rawBins[i] = clamp(val, 0, 1.25);
    }
  }

  function updateAudioEnvelope(dtSec, now) {
    const hasLiveAudio = now - lastWeAudioTs < 450;

    if (!hasLiveAudio && state.simAudio) {
      simPhase += dtSec * 3.1;
      // Organic simulated speech-and-melody cadence
      const burst = 0.55 + 0.45 * Math.sin(simPhase * 0.62) * Math.sin(simPhase * 1.13);
      const center1 = 0.28 + 0.08 * Math.sin(simPhase * 0.9);
      const center2 = 0.62 + 0.07 * Math.cos(simPhase * 1.2);
      const bassLevel = 0.5 + 0.5 * Math.sin(simPhase * 1.9);
      for (let i = 0; i < NUM_BARS; i++) {
        const n = audioBands[i].n;
        const formant1 = Math.exp(-Math.pow((n - center1) / 0.16, 2));
        const formant2 = 0.72 * Math.exp(-Math.pow((n - center2) / 0.18, 2));
        const bass = audioBands[i].bass * bassLevel;
        const ripple = 0.18 * Math.abs(Math.sin(simPhase * 3.2 + i * 0.58));
        rawBins[i] = clamp((formant1 * 0.72 + formant2 * 0.52 + bass + ripple) * burst * (0.55 + 0.35 * state.audioBarSensitivity), 0, 1.15);
      }
    } else if (!hasLiveAudio) {
      rawBins.fill(0);
    }

    const attack = 1 - Math.pow(0.62, dtSec * 30);
    const release = 1 - Math.pow(0.89, dtSec * 30);
    let sumAll = 0;
    let sumVocal = 0;
    let vocalCount = 0;
    for (let i = 0; i < NUM_BARS; i++) {
      const target = rawBins[i];
      const cur = smoothBins[i];
      // Fast attack, smooth poetic decay
      const rate = target > cur ? attack : release;
      smoothBins[i] = cur + (target - cur) * rate;
      peakBins[i] = Math.max(smoothBins[i], peakBins[i] - dtSec * 0.42);
      sumAll += smoothBins[i];
      if (i >= 6 && i <= 28) {
        sumVocal += smoothBins[i];
        vocalCount++;
      }
    }

    audioEnergy = clamp(sumAll / NUM_BARS, 0, 1);
    vocalEnergy = clamp(vocalCount ? sumVocal / vocalCount : audioEnergy, 0, 1);
  }

  // ---------- Particles, Weather, Birds, Trail, Ripples ----------
  let vw = window.innerWidth;
  let vh = window.innerHeight;
  let petals = [];
  let rainDrops = [];
  let snowFlakes = [];
  let fogMotes = [];
  let birds = [];
  let trail = [];
  let ripples = [];
  let lightningAlpha = 0;
  let lightningTimer = 3.5;

  function initParticles() {
    petals = Array.from({ length: 40 }, () => ({
      x: Math.random() * vw,
      y: Math.random() * vh,
      size: 7 + Math.random() * 14,
      vx: -0.35 - Math.random() * 0.55,
      vy: 0.45 + Math.random() * 0.75,
      rot: Math.random() * Math.PI * 2,
      vrot: (Math.random() - 0.5) * 0.035,
      sway: Math.random() * Math.PI * 2,
      swaySpeed: 0.015 + Math.random() * 0.02,
      alpha: 0.35 + Math.random() * 0.55,
      depth: 0.5 + Math.random() * 0.8
    }));

    rainDrops = Array.from({ length: 180 }, () => ({
      x: Math.random() * vw * 1.2,
      y: Math.random() * vh,
      len: 14 + Math.random() * 24,
      speed: 11 + Math.random() * 10,
      alpha: 0.16 + Math.random() * 0.32
    }));

    snowFlakes = Array.from({ length: 120 }, () => ({
      x: Math.random() * vw,
      y: Math.random() * vh,
      r: 1.5 + Math.random() * 3.8,
      vy: 0.65 + Math.random() * 1.55,
      vx: -0.45 + Math.random() * 0.9,
      phase: Math.random() * Math.PI * 2,
      alpha: 0.25 + Math.random() * 0.6
    }));

    fogMotes = Array.from({ length: 56 }, () => ({
      x: Math.random() * vw,
      y: Math.random() * vh,
      r: 1.6 + Math.random() * 4.5,
      vx: (Math.random() - 0.5) * 0.28,
      vy: -0.15 - Math.random() * 0.32,
      phase: Math.random() * Math.PI * 2,
      alpha: 0.16 + Math.random() * 0.42,
      pink: Math.random() > 0.55
    }));

    birds = Array.from({ length: 5 }, (_, i) => ({
      x: vw * (0.15 + Math.random() * 0.85),
      y: vh * (0.05 + Math.random() * 0.11),
      vx: 0.55 + Math.random() * 0.5,
      wing: Math.random() * Math.PI * 2,
      wingSpeed: 0.11 + Math.random() * 0.05,
      scale: 0.45 + i * 0.09
    }));
  }


  // Share one centre between both halo renderers, the CSS glow and the
  // canvas bounds. Custom coordinates and scales always win over auto-fit.
  let haloX = 0, haloY = 0, haloFit = 1, widgetScale = 1;
  let panelWidth = 300, panelHeight = 300;
  if (widgetRoot && window.ResizeObserver) {
    new ResizeObserver(([entry]) => {
      const box = entry.borderBoxSize && entry.borderBoxSize[0];
      const w = Math.ceil(box ? box.inlineSize : widgetRoot.offsetWidth);
      const h = Math.ceil(box ? box.blockSize : widgetRoot.offsetHeight);
      if (!w || !h || (w === panelWidth && h === panelHeight)) return;
      panelWidth = w;
      panelHeight = h;
      placeWidget();
    }).observe(widgetRoot);
  }

  function placeHalo() {
    const stacked = vw < 1.12 * vh;
    const cover = state.fitMode === 'cover';
    const source = vh * 16 / 9;
    const span = Math.min(vw, vh);
    let focus = state.focusX;
    if (stacked && cover && focus === 50) {
      // Keep the subject at 63.5% of the source centred in a portrait crop.
      focus = 100 * (source * 0.635 - vw / 2) / (source - vw);
    }
    root.style.setProperty('--focus-x', `${clamp(focus, 0, 100)}%`);
    const shift = cover ? clamp((source - vw) * 0.12, 0, vw * 0.08) : 0;
    haloX = stacked ? vw / 2 : vw * 0.62 + shift;
    haloY = vh * (stacked ? 0.31 : 0.43);
    haloFit = stacked ? Math.min(0.92, vh * 0.64 / span) : 0.92;
    if (state.audioBarStyle === 'halo_dense' || state.audioBarStyle === 'halo_ring') {
      if (state.audioBarX !== 62) haloX = vw * clamp(state.audioBarX, 0, 100) / 100;
      if (state.audioBarY !== 96) haloY = vh * clamp(state.audioBarY, 0, 100) / 100;
      if (state.audioBarScale !== 100) haloFit = 1;
    }
    if (audioHalo) {
      const size = Math.min(720, 0.67 * span * haloFit) + 'px';
      Object.assign(audioHalo.style, { left: haloX + 'px', top: haloY + 'px', width: size, height: size });
    }
    placeWidget();
  }

  function placeWidget() {
    let x = clamp(state.widgetX, 0, 100), y = clamp(state.widgetY, 0, 100);
    widgetScale = clamp(state.widgetScale, 50, 160) / 100;
    if (x === 34 && y === 54 && state.widgetScale === 100 && state.widgetZ === 0) {
      const inset = Math.min(26, Math.min(vw, vh) * 0.05);
      const radius = 0.456 * haloFit * Math.min(vw, vh);
      const stacked = vw < 1.12 * vh;
      const ring = state.audioBarEnabled && state.qualityMode !== 'eco' &&
        (state.audioBarStyle === 'halo_dense' || state.audioBarStyle === 'halo_ring') &&
        state.audioBarX === 62 && state.audioBarY === 96 && state.audioBarScale === 100;
      // Leave room for the lettering at the left of the uncropped picture.
      const lettering = state.fitMode === 'cover' ? Math.max(0, vw / 2 - 0.364 * Math.max(vw, vh * 16 / 9)) : 0;
      const left = inset + (ring && !stacked ? lettering : 0);
      const right = (ring && !stacked ? haloX - radius : vw) - inset;
      const top = stacked ? vh * 0.31 + radius + inset : inset;
      const bottom = vh - inset;
      widgetScale = clamp(Math.min((right - left) / panelWidth, (bottom - top) / panelHeight), 0.3, 1);
      const halfW = widgetScale * panelWidth / 2, halfH = widgetScale * panelHeight / 2;
      x = clamp(stacked ? vw / 2 : vw * 0.34, left + halfW, right - halfW) * 100 / vw;
      y = clamp(stacked ? (top + bottom) / 2 : vh * 0.54, top + halfH, bottom - halfH) * 100 / vh;
    }
    root.style.setProperty('--widget-x', `${x}%`);
    root.style.setProperty('--widget-y', `${y}%`);
    root.style.setProperty('--widget-scale', widgetScale.toFixed(3));
  }

  let spectrumIdle = false;
  function fitBuffer(canvas, width, height) {
    if (canvas.width !== width) canvas.width = width;
    if (canvas.height !== height) canvas.height = height;
  }
  // Screen-space bounds cover the maximum signal, peak caps and contrast
  // strokes. Keep the original world coordinates so changing the resolution
  // or anchoring a visualizer at an edge never changes its shape.
  function spectrumBounds(style) {
    const scale = clamp(state.audioBarScale, 50, 160) / 100;
    const cx = vw * clamp(state.audioBarX, 0, 100) / 100;
    const cy = vh * clamp(state.audioBarY, 0, 100) / 100;
    const span = Math.min(vw, vh) * scale;
    switch (style) {
      case 'halo_dense':
      case 'halo_ring': {
        const r = 0.456 * span * haloFit + 16;
        return [haloX - r, haloY - r, haloX + r, haloY + r];
      }
      case 'arc_bottom': {
        const y = cy + span * 0.245 * 0.84;
        const r = span * 0.42 + 10;
        return [cx - r, y - r, cx + r, y + 10];
      }
      case 'wave_ocean':
        return [0, vh - 325 * scale - 10, vw, vh];
      case 'side_left':
      case 'side_right':
      case 'dual_sides': {
        const width = 32 + Math.max(5, 1.15 * Math.min(vw * 0.14, 210) * scale);
        return style === 'side_right' ? [vw - width, 0, vw, vh] : [0, 0, width, vh];
      }
      case 'top_curtain':
        return [0, 0, vw, 26 + 1.15 * Math.min(vh * 0.16, 170) * scale];
      case 'bold_blocks': {
        const half = Math.min(vw * 0.56, 900) * scale / 2 + 8;
        return [cx - half, cy - 171 * scale - 12, cx + half, cy + 8];
      }
      case 'classic_bars': {
        const half = Math.min(vw * 0.48, 760) * scale / 2 + 8;
        return [cx - half, cy - 146 * scale - 8, cx + half, cy + 8];
      }
      case 'mirror_wave': {
        const half = Math.min(vw * 0.50, 800) * scale / 2 + 12 * scale + 4;
        return [cx - half, cy - 90 * scale - 6, cx + half, cy + 90 * scale + 6];
      }
      case 'minimal_line': {
        const half = Math.min(vw * 0.54, 860) * scale / 2 + 8;
        return [cx - half, cy - 110 * scale - 8, cx + half, cy + 8];
      }
      default: return [0, 0, vw, vh];
    }
  }

  function fitSpectrum(canvas, ctx, bounds, dpr) {
    const [left, top, right, bottom] = bounds;
    const x = Math.max(0, Math.floor(left)), y = Math.max(0, Math.floor(top));
    const w = Math.max(1, Math.min(vw, Math.ceil(right)) - x);
    const h = Math.max(1, Math.min(vh, Math.ceil(bottom)) - y);
    const ratio = Math.min(2, dpr, Math.sqrt(3840 * 2160 / (w * h)));
    const pw = Math.max(1, Math.round(w * ratio)), ph = Math.max(1, Math.round(h * ratio));
    Object.assign(canvas.style, {
      display: 'block', left: x + 'px', top: y + 'px', width: w + 'px', height: h + 'px'
    });
    fitBuffer(canvas, pw, ph);
    ctx.setTransform(pw / w, 0, 0, ph / h, -x * pw / w, -y * ph / h);
  }

  let rightCtx = null;
  function resizeCanvases() {
    spectrumIdle = false;
    vw = Math.max(1, innerWidth);
    vh = Math.max(1, innerHeight);
    placeHalo();
    const eco = state.qualityMode === 'eco';
    const dpr = window.devicePixelRatio || 1;
    const ratio = Math.min(dpr, state.qualityMode === 'ultra' ? 2 : 1, Math.sqrt(3840 * 2160 / (vw * vh)));
    const fw = eco ? 1 : Math.max(1, Math.round(vw * ratio));
    const fh = eco ? 1 : Math.max(1, Math.round(vh * ratio));
    fitBuffer(fxCanvas, fw, fh);
    fxCtx.setTransform(fw / vw, 0, 0, fh / vh, 0, 0);
    const enabled = !eco && state.audioBarEnabled;
    if (enabled) {
      fitSpectrum(vizCanvas, vizCtx, spectrumBounds(state.audioBarStyle), dpr);
    } else {
      vizCanvas.style.display = 'none';
      fitBuffer(vizCanvas, 1, 1);
    }

    // Dual-sided bars only need two narrow strips, not a full desktop.
    if (enabled && state.audioBarStyle === 'dual_sides') {
      if (!rightCtx) {
        const strip = document.createElement('canvas');
        strip.id = 'viz-right-canvas';
        strip.className = vizCanvas.className;
        strip.setAttribute('aria-hidden', 'true');
        vizCanvas.after(strip);
        rightCtx = strip.getContext('2d', { alpha: true, desynchronized: true });
      }
      fitSpectrum(rightCtx.canvas, rightCtx, spectrumBounds('side_right'), dpr);
    } else if (rightCtx) {
      fitBuffer(rightCtx.canvas, 1, 1);
      rightCtx.canvas.remove();
      rightCtx = null;
    }

    if (miniCtx) {
      const density = clamp(dpr * state.widgetScale / 100, 1, 4);
      fitBuffer(miniCanvas, Math.round(196 * density), Math.round(22 * density));
      miniCtx.setTransform(miniCanvas.width / 196, 0, 0, miniCanvas.height / 22, 0, 0);
    }
    if (!state.mouseTrailEnabled || state.qualityMode !== 'ultra') trail.length = 0;
    if (!state.mouseRippleEnabled || eco) ripples.length = 0;
    if (eco || state.weatherMode !== 'rainstorm' || !state.fxLightning) {
      lightningAlpha = 0;
      lightningFlash.style.opacity = '0';
    }

    // Resize once at the destination resolution. Parallax only translates the
    // resulting layer, avoiding a second scale of the entire background.
    const pan = !eco && state.mouseParallax;
    const zoom = Math.max(clamp(state.zoomScale, 100, 135) / 100,
      pan ? 1 + Math.max(22 / vw, 14 / vh) : 1);
    const x = Math.ceil(vw * (zoom - 1) * dpr / 2) / dpr;
    const y = Math.ceil(vh * (zoom - 1) * dpr / 2) / dpr;
    Object.assign(mediaLayer.style, {
      left: `-${x}px`, top: `-${y}px`,
      width: `${vw + 2 * x}px`, height: `${vh + 2 * y}px`
    });
  }

  // ---------- Mouse Parallax & Interactions ----------
  let targetMx = 0;
  let targetMy = 0;
  let curMx = 0;
  let curMy = 0;

  window.addEventListener('mousemove', (e) => {
    if (state.paused || document.hidden) return;
    targetMx = (e.clientX / Math.max(1, vw) - 0.5) * 2;
    targetMy = (e.clientY / Math.max(1, vh) - 0.5) * 2;

    if (state.mouseTrailEnabled && state.qualityMode === 'ultra' && !state.paused) {
      trail.push({
        x: e.clientX,
        y: e.clientY,
        vx: (Math.random() - 0.5) * 0.65,
        vy: -0.25 - Math.random() * 0.65,
        life: 1,
        size: state.mouseTrailSize * (0.85 + Math.random() * 0.9)
      });
      if (trail.length > 72) trail.shift();
    }
  }, { passive: true });

  window.addEventListener('pointerdown', (e) => {
    if (e.target && e.target.closest && e.target.closest('#preview-dock, #preview-panel, #hud')) return;
    if (state.mouseRippleEnabled && state.qualityMode !== 'eco' && !state.paused) {
      ripples.push({
        x: e.clientX,
        y: e.clientY,
        r: 8,
        maxR: 92,
        life: 1
      });
      if (ripples.length > 8) ripples.shift();
    }
    if (!state.audioMuted && state.motionMode === 'dynamic') {
      tryPlayVideo();
    }
  }, { passive: true });

  // ---------- Apply Styles & Layout ----------
  function applyLayoutAndStyles() {
    resizeCanvases();
    syncCadence();
    body.dataset.motion = state.motionMode;
    body.dataset.quality = state.qualityMode;
    body.dataset.weather = state.weatherMode;
    body.dataset.fog = state.fxFog ? 'on' : 'off';
    body.dataset.polish = state.fxPolish ? 'on' : 'off';
    body.dataset.halo = state.audioHaloEnabled ? 'on' : 'off';
    body.dataset.backdrop = state.widgetBackdrop;

    root.style.setProperty('--fit-mode', state.fitMode);
    root.style.setProperty('--focus-y', `${clamp(state.focusY, 0, 100)}%`);
    root.style.setProperty('--veil-alpha', (clamp(state.veilOpacity, 0, 60) / 100).toFixed(3));
    root.style.setProperty('--cloud-duration', `${(36 / clamp(state.fxCloudSpeed, 0.2, 3)).toFixed(1)}s`);
    root.style.setProperty('--accent-rgb', state.audioBarColor);

    // Widget vars
    widgetStage.classList.toggle('hidden', !state.widgetEnabled);
    root.style.setProperty('--widget-z', `${clamp(state.widgetZ, -100, 100)}px`);
    root.style.setProperty('--widget-opacity', (clamp(state.widgetOpacity, 20, 100) / 100).toFixed(3));

    // Clock / Date / Week
    widgetClock.classList.toggle('hidden', !state.clockEnabled);
    clockSec.classList.toggle('hidden', !state.clockSeconds);
    root.style.setProperty('--clock-font', FONT_CLOCK[state.clockFont] || FONT_CLOCK.light);
    root.style.setProperty('--clock-size', `${clamp(state.clockSize, 24, 140)}px`);
    root.style.setProperty('--clock-color', state.clockColor);
    root.style.setProperty('--clock-sec-color', state.clockSecColor);
    root.style.setProperty('--clock-ox', `${state.clockOx}px`);
    root.style.setProperty('--clock-oy', `${state.clockOy}px`);

    widgetDate.classList.toggle('hidden', !state.dateEnabled);
    root.style.setProperty('--date-font', FONT_DATE[state.dateFont] || FONT_DATE.clean);
    root.style.setProperty('--date-size', `${clamp(state.dateSize, 10, 40)}px`);
    root.style.setProperty('--date-color', state.dateColor);
    root.style.setProperty('--date-ox', `${state.dateOx}px`);
    root.style.setProperty('--date-oy', `${state.dateOy}px`);

    widgetWeek.classList.toggle('hidden', !state.weekEnabled);
    widgetWeek.classList.toggle('compact-tracking', state.weekFormat !== 'en_spaced');
    root.style.setProperty('--week-font', FONT_CLOCK[state.weekFont] || FONT_CLOCK.light);
    root.style.setProperty('--week-size', `${clamp(state.weekSize, 14, 72)}px`);
    root.style.setProperty('--week-color', state.weekColor);
    root.style.setProperty('--week-ox', `${state.weekOx}px`);
    root.style.setProperty('--week-oy', `${state.weekOy}px`);

    // Custom text
    widgetCustomText.classList.toggle('hidden', !state.customTextEnabled);
    customText1.textContent = state.customText1;
    customText2.textContent = state.customText2;
    customText1.classList.toggle('hidden', !state.customText1.trim());
    customText2.classList.toggle('hidden', !state.customText2.trim());
    root.style.setProperty('--text-font', FONT_TEXT[state.customTextFont] || FONT_TEXT.hand);
    root.style.setProperty('--text-1-color', state.customText1Color);
    root.style.setProperty('--text-2-color', state.customText2Color);
    root.style.setProperty('--text-1-size', `${clamp(state.customText1Size, 10, 56)}px`);
    root.style.setProperty('--text-2-size', `${clamp(state.customText2Size, 10, 40)}px`);
    root.style.setProperty('--text-opacity', (clamp(state.customTextOpacity, 20, 100) / 100).toFixed(3));
    root.style.setProperty('--text-ox', `${state.customTextOx}px`);
    root.style.setProperty('--text-oy', `${state.customTextOy}px`);

    widgetGreeting.classList.toggle('hidden', !state.greetingEnabled);
    greetingEn.classList.toggle('hidden', !state.greetingEn);
    widgetAudioWrap.classList.toggle('hidden', !state.audioWidgetBar);

    // Badges
    const wm = WEATHER_META[state.weatherMode] || WEATHER_META.sunny;
    weatherIcon.textContent = wm.icon;
    weatherLabel.textContent = wm.label;
    weatherBadge.classList.toggle('hidden', !state.weatherBadge);
    fpsBadge.classList.toggle('hidden', !state.fpsEnabled);

    // Static image preset
    const targetSrc = STATIC_ASSETS[state.staticPreset] || STATIC_ASSETS.gaze;
    if (staticImg.getAttribute('src') !== targetSrc) {
      staticImg.setAttribute('src', targetSrc);
      if (video) video.setAttribute('poster', targetSrc);
    }

    // Audio HUD
    if (hud) hud.classList.toggle('hidden', !state.showHud);
    if (previewDock) previewDock.classList.toggle('hidden', !state.showHud);
    if (hudStaticRow) hudStaticRow.classList.toggle('hidden', state.motionMode !== 'static');

    updateHudButtons();
    updateClock();
    syncAudioAndVideo();
  }

  function updateHudButtons() {
    document.querySelectorAll('.seg-btn[data-action]').forEach((btn) => {
      const a = btn.dataset.action;
      const v = btn.dataset.val;
      let active = false;
      if (a === 'motion') active = state.motionMode === v;
      if (a === 'static') active = state.staticPreset === v;
      if (a === 'weather') active = state.weatherMode === v;
      if (a === 'viz') active = state.audioBarStyle === v;
      if (a === 'backdrop') active = state.widgetBackdrop === v;
      if (a === 'quality') active = state.qualityMode === v;
      btn.classList.toggle('active', active);
    });
    if (btnSimAudio) {
      btnSimAudio.classList.toggle('active', state.simAudio);
      btnSimAudio.textContent = state.simAudio ? '合成演示频谱（开）' : '合成演示频谱（关）';
    }
    if (btnFullscreen) {
      btnFullscreen.textContent = document.fullscreenElement ? '退出全屏' : '切换全屏';
    }
  }

  function syncAudioAndVideo() {
    if (!video) return;
    const vol = clamp(state.audioVolume, 0, 100) / 100;
    const shouldMute = state.audioMuted || state.motionMode === 'static' || state.paused || document.hidden;
    video.volume = vol;
    video.muted = shouldMute;
    if (btnMute) btnMute.textContent = state.audioMuted || vol === 0 ? '🔇' : vol < 0.5 ? '🔉' : '🔊';
    if (sliderVolume) sliderVolume.value = String(Math.round(state.audioVolume));
    if (labelVolume) labelVolume.textContent = `${Math.round(state.audioVolume)}%`;

    if (state.motionMode === 'static' || state.paused || document.hidden) {
      video.pause();
    } else {
      tryPlayVideo();
    }
  }

  function tryPlayVideo() {
    if (!video || state.motionMode !== 'dynamic' || state.paused || document.hidden) return;
    const p = video.play();
    if (p && typeof p.catch === 'function') {
      p.catch(() => {
        if (!video.muted && state.motionMode === 'dynamic' && !state.paused && !document.hidden) {
          video.muted = true;
          video.play().catch(() => {});
        }
      });
    }
  }

  let videoReadyTimer = null;
  function markVideoReady() {
    if (!video) return;
    video.classList.add('ready');
    if (videoReadyTimer) clearTimeout(videoReadyTimer);
    videoReadyTimer = setTimeout(() => {
      if (state.motionMode === 'dynamic') body.dataset.videoReady = 'on';
    }, 260);
  }
  if (video) {
    video.addEventListener('loadeddata', markVideoReady);
    video.addEventListener('playing', markVideoReady);
  }

  // ---------- Clock / Date / Weekday / Greeting ----------
  function writeText(el, value) {
    if (el.textContent !== value) el.textContent = value;
  }

  function updateClock() {
    const now = new Date();
    const h24 = now.getHours();
    const m = now.getMinutes();
    const s = now.getSeconds();
    const ampm = h24 >= 12 ? 'PM' : 'AM';
    let hDisp = h24;
    if (!state.clock24h) {
      hDisp = h24 % 12 || 12;
      writeText(clockAmpm, ampm);
      clockAmpm.classList.remove('hidden');
    } else {
      clockAmpm.classList.add('hidden');
    }
    writeText(clockHm, `${String(hDisp).padStart(2, '0')}:${String(m).padStart(2, '0')}`);
    writeText(clockSec, `${String(s).padStart(2, '0')}s`);

    const y = now.getFullYear();
    const mo = now.getMonth();
    const d = now.getDate();
    if (state.dateFormat === 'num') {
      writeText(dateText, `${y} · ${String(mo + 1).padStart(2, '0')} · ${String(d).padStart(2, '0')}`);
    } else if (state.dateFormat === 'zh') {
      writeText(dateText, `${y}年${mo + 1}月${d}日`);
    } else {
      writeText(dateText, `${String(d).padStart(2, '0')} ${EN_MONTHS[mo]} ${y}`);
    }

    const wd = now.getDay();
    if (state.weekFormat === 'zh') {
      writeText(weekText, ZH_WEEKDAYS[wd]);
    } else if (state.weekFormat === 'both') {
      writeText(weekText, `${ZH_WEEKDAYS[wd]} · ${EN_WEEKDAYS[wd]}`);
    } else {
      writeText(weekText, EN_WEEKDAYS[wd]);
    }

    let gZh = '深蓝星夜 · 聆风';
    let gEn = 'STARLIT NIGHT';
    if (h24 >= 5 && h24 < 9) { gZh = '破晓微光 · 启程'; gEn = 'FIRST LIGHT'; }
    else if (h24 >= 9 && h24 < 12) { gZh = '晨风初起 · 旅途'; gEn = 'MORNING BREEZE'; }
    else if (h24 >= 12 && h24 < 17) { gZh = '午后晴光 · 漫游'; gEn = 'AFTERNOON SKY'; }
    else if (h24 >= 17 && h24 < 20) { gZh = '黄昏余晖 · 停驻'; gEn = 'GOLDEN DUSK'; }
    writeText(greetingText, gZh);
    writeText(greetingEn, gEn);
  }

  setInterval(() => {
    if (!state.paused && !document.hidden && state.widgetEnabled) updateClock();
  }, 1000);

  // ---------- Render 12 HiDPI High-Contrast Audio Visualizer Styles ----------
  function sampleFreq(t) {
    const pos = clamp(t, 0, 1) * (NUM_BARS - 1);
    const i0 = Math.floor(pos);
    const i1 = Math.min(NUM_BARS - 1, i0 + 1);
    const f = pos - i0;
    return smoothBins[i0] * (1 - f) + smoothBins[i1] * f;
  }

  function samplePeak(t) {
    const pos = clamp(t, 0, 1) * (NUM_BARS - 1);
    const i0 = Math.floor(pos);
    const i1 = Math.min(NUM_BARS - 1, i0 + 1);
    const f = pos - i0;
    return peakBins[i0] * (1 - f) + peakBins[i1] * f;
  }

  function strokeWithContrast(ctx, x0, y0, x1, y1, fgStyle, lw, contrastOn, darkAlpha) {
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
    if (contrastOn) {
      ctx.lineWidth = lw + 2.6;
      ctx.strokeStyle = `rgba(10, 7, 24, ${(darkAlpha !== undefined ? darkAlpha : 0.72).toFixed(3)})`;
      ctx.stroke();
    }
    ctx.lineWidth = lw;
    ctx.strokeStyle = fgStyle;
    ctx.stroke();
  }

  function drawRoundedRect(ctx, x, y, w, h, r) {
    const rr = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rr, y);
    ctx.lineTo(x + w - rr, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + rr);
    ctx.lineTo(x + w, y + h - rr);
    ctx.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
    ctx.lineTo(x + rr, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - rr);
    ctx.lineTo(x, y + rr);
    ctx.quadraticCurveTo(x, y, x + rr, y);
    ctx.closePath();
  }

  function drawVerticalSideBars(ctx, isRight, alpha, rgb, scale, thick, contrastOn) {
    const count = 44;
    const padY = vh * 0.08;
    const spanH = vh - padY * 2;
    const step = spanH / count;
    const lw = Math.max(2.6, Math.min(9, step * 0.42) * thick);
    const maxLen = Math.min(vw * 0.14, 210) * scale;
    const edge = isRight ? vw - 14 : 14;
    const dir = isRight ? -1 : 1;

    ctx.lineCap = 'round';
    // Subtle vertical spine rail
    strokeWithContrast(ctx, edge, padY, edge, vh - padY, `rgba(${rgb}, ${(alpha * 0.34).toFixed(3)})`, 1.4, contrastOn, 0.55);

    for (let i = 0; i < count; i++) {
      const t = i / (count - 1);
      const sym = Math.abs(t - 0.5) * 2;
      const val = clamp(sampleFreq(sym * 0.85) * (0.72 + 0.45 * Math.sin(t * Math.PI)), 0, 1.15);
      const len = Math.max(5, val * maxLen);
      const y = padY + (i + 0.5) * step;
      const x0 = edge + dir * 4;
      const x1 = edge + dir * (4 + len);
      const grad = ctx.createLinearGradient(x0, y, x1, y);
      grad.addColorStop(0, `rgba(${rgb}, ${(alpha * (0.48 + val * 0.36)).toFixed(3)})`);
      grad.addColorStop(1, `rgba(255, 224, 248, ${(alpha * (0.85 + val * 0.15)).toFixed(3)})`);
      strokeWithContrast(ctx, x0, y, x1, y, grad, lw, contrastOn, 0.68);
    }
  }

  function renderVisualizers() {
    // Once the sound and peak trails settle, retain the last static drawing.
    const idle = audioEnergy < 0.00001 && peakBins.every(v => v < 0.001) &&
      state.audioBarStyle !== 'wave_ocean';
    if (idle && spectrumIdle) return;
    spectrumIdle = idle;
    if (state.audioWidgetBar && state.widgetEnabled && miniCtx) miniCtx.clearRect(0, 0, 196, 22);

    const alpha = clamp(state.audioBarOpacity, 10, 100) / 100;
    const rgb = state.audioBarColor;
    const scale = clamp(state.audioBarScale, 50, 160) / 100;
    const thick = clamp(state.audioBarThickness, 0.5, 2.5);
    const contrastOn = Boolean(state.audioBarContrast);
    const cx = vw * (clamp(state.audioBarX, 0, 100) / 100);
    const cy = vh * (clamp(state.audioBarY, 0, 100) / 100);

    // 1. Embedded mini bar inside left widget (crisp & lightweight)
    if (state.audioWidgetBar && state.widgetEnabled && miniCtx) {
      const mw = 196;
      const mh = 22;
      const step = mw / MINI_BARS;
      const bw = Math.max(2, step * 0.48);
      for (let i = 0; i < MINI_BARS; i++) {
        const srcIdx = Math.floor((i / MINI_BARS) * (NUM_BARS * 0.85));
        const val = clamp(smoothBins[srcIdx], 0, 1);
        const h = Math.max(2, val * (mh - 3));
        const x = i * step + (step - bw) * 0.5;
        const y = mh - h;
        miniCtx.fillStyle = `rgba(${rgb}, ${(0.34 + val * 0.62).toFixed(3)})`;
        miniCtx.fillRect(x, y, bw, h);
      }
    }

    if (!state.audioBarEnabled || state.qualityMode === 'eco') return;

    vizCtx.clearRect(0, 0, vw, vh);
    const style = state.audioBarStyle;
    vizCtx.save();

    if (style === 'halo_dense') {
      // High-density 144-ray celestial ring framing Elaina (never crosses her eyes/face!)
      const rx = haloX, ry = haloY;
      const baseR = Math.min(vw, vh) * 0.335 * scale * haloFit;
      const maxOut = Math.min(vw, vh) * 0.095 * scale * haloFit;
      const maxIn = Math.min(vw, vh) * 0.018 * scale * haloFit;
      const count = 144;
      const lw = Math.max(1.4, 2.0 * scale * thick);

      // High-contrast base track rings
      if (contrastOn) {
        vizCtx.beginPath();
        vizCtx.arc(rx, ry, baseR, 0, Math.PI * 2);
        vizCtx.strokeStyle = `rgba(10, 7, 24, ${(alpha * 0.62).toFixed(3)})`;
        vizCtx.lineWidth = 4.2;
        vizCtx.stroke();
      }
      vizCtx.beginPath();
      vizCtx.arc(rx, ry, baseR, 0, Math.PI * 2);
      vizCtx.strokeStyle = `rgba(${rgb}, ${(alpha * 0.55).toFixed(3)})`;
      vizCtx.lineWidth = 1.6;
      vizCtx.stroke();

      vizCtx.lineCap = 'round';
      for (let i = 0; i < count; i++) {
        const ang = (i / count) * Math.PI * 2 - Math.PI / 2;
        const sym = (i < count / 2 ? i : count - i) / (count / 2);
        const val = clamp(sampleFreq(sym * 0.92), 0, 1.15);
        const outLen = Math.max(3, val * maxOut);
        const inLen = (i % 2 === 0) ? Math.max(1.5, val * maxIn) : 0;
        const cos = Math.cos(ang);
        const sin = Math.sin(ang);
        const x0 = rx + cos * (baseR - inLen);
        const y0 = ry + sin * (baseR - inLen);
        const x1 = rx + cos * (baseR + outLen);
        const y1 = ry + sin * (baseR + outLen);
        const col = (i % 6 === 0)
          ? `rgba(255, 206, 240, ${(alpha * (0.55 + val * 0.45)).toFixed(3)})`
          : `rgba(${rgb}, ${(alpha * (0.42 + val * 0.56)).toFixed(3)})`;
        strokeWithContrast(vizCtx, x0, y0, x1, y1, col, lw, contrastOn, 0.72);
      }
    } else if (style === 'halo_ring') {
      // Upgraded bold 80-ray halo ring framing Elaina cleanly with crisp dark under-stroke
      const rx = haloX, ry = haloY;
      const baseR = Math.min(vw, vh) * 0.335 * scale * haloFit;
      const maxLen = Math.min(vw, vh) * 0.105 * scale * haloFit;
      const count = 80;
      const lw = Math.max(2.2, 3.0 * scale * thick);

      if (contrastOn) {
        vizCtx.beginPath();
        vizCtx.arc(rx, ry, baseR, 0, Math.PI * 2);
        vizCtx.strokeStyle = `rgba(10, 7, 24, ${(alpha * 0.62).toFixed(3)})`;
        vizCtx.lineWidth = 4.6;
        vizCtx.stroke();
      }
      vizCtx.beginPath();
      vizCtx.arc(rx, ry, baseR, 0, Math.PI * 2);
      vizCtx.strokeStyle = `rgba(${rgb}, ${(alpha * 0.58).toFixed(3)})`;
      vizCtx.lineWidth = 1.8;
      vizCtx.stroke();

      vizCtx.lineCap = 'round';
      for (let i = 0; i < count; i++) {
        const ang = (i / count) * Math.PI * 2 - Math.PI / 2;
        const sym = (i < count / 2 ? i : count - i) / (count / 2);
        const val = clamp(sampleFreq(sym), 0, 1.15);
        const len = Math.max(4, val * maxLen);
        const cos = Math.cos(ang);
        const sin = Math.sin(ang);
        const x0 = rx + cos * (baseR + 2);
        const y0 = ry + sin * (baseR + 2);
        const x1 = rx + cos * (baseR + 2 + len);
        const y1 = ry + sin * (baseR + 2 + len);
        const col = (i % 4 === 0)
          ? `rgba(248, 200, 238, ${(alpha * (0.55 + val * 0.45)).toFixed(3)})`
          : `rgba(${rgb}, ${(alpha * (0.48 + val * 0.52)).toFixed(3)})`;
        strokeWithContrast(vizCtx, x0, y0, x1, y1, col, lw, contrastOn, 0.76);
      }
    } else if (style === 'arc_bottom') {
      // Enhanced curved arc cradling Elaina's skirt with crisp outline contrast
      const radius = Math.min(vw, vh) * 0.245 * scale;
      const arcCenterY = cy + radius * 0.84;
      const startAngle = -Math.PI * 0.86;
      const endAngle = -Math.PI * 0.14;
      const barCount = 52;
      const maxLen = Math.min(vw, vh) * 0.145 * scale;
      const lw = Math.max(2.2, radius * 0.024 * thick);

      if (contrastOn) {
        vizCtx.beginPath();
        vizCtx.arc(cx, arcCenterY, radius, startAngle, endAngle);
        vizCtx.strokeStyle = `rgba(10, 7, 24, ${(alpha * 0.56).toFixed(3)})`;
        vizCtx.lineWidth = 4.0;
        vizCtx.stroke();
      }
      vizCtx.beginPath();
      vizCtx.arc(cx, arcCenterY, radius, startAngle, endAngle);
      vizCtx.strokeStyle = `rgba(${rgb}, ${(alpha * 0.42).toFixed(3)})`;
      vizCtx.lineWidth = 1.5;
      vizCtx.stroke();

      vizCtx.lineCap = 'round';
      for (let i = 0; i < barCount; i++) {
        const t = i / (barCount - 1);
        const ang = startAngle + (endAngle - startAngle) * t;
        const val = clamp(sampleFreq(Math.abs(t - 0.5) * 2 * 0.72) * (0.72 + 0.46 * Math.sin(t * Math.PI)), 0, 1.15);
        const len = Math.max(4, val * maxLen);
        const cos = Math.cos(ang);
        const sin = Math.sin(ang);
        const x0 = cx + cos * (radius + 3);
        const y0 = arcCenterY + sin * (radius + 3);
        const x1 = cx + cos * (radius + 3 + len);
        const y1 = arcCenterY + sin * (radius + 3 + len);

        const grad = vizCtx.createLinearGradient(x0, y0, x1, y1);
        grad.addColorStop(0, `rgba(${rgb}, ${(alpha * 0.30).toFixed(3)})`);
        grad.addColorStop(0.55, `rgba(${rgb}, ${(alpha * (0.58 + val * 0.32)).toFixed(3)})`);
        grad.addColorStop(1, `rgba(255, 224, 248, ${(alpha * (0.78 + val * 0.22)).toFixed(3)})`);
        strokeWithContrast(vizCtx, x0, y0, x1, y1, grad, lw, contrastOn, 0.55);
      }
    } else if (style === 'wave_ocean') {
      // Multi-layered flowing silky wave spectrum (3 staggered translucent horizon layers)
      const baseH = vh;
      const samples = 72;
      const phase = performance.now() * 0.0014;
      const layers = [
        { amp: 170 * scale, lift: 78 * scale, shift: 0.0, col: '186, 174, 248', op: 0.34, edge: 0.84, lw: 2.2 * thick },
        { amp: 136 * scale, lift: 48 * scale, shift: 1.9, col: '242, 194, 236', op: 0.42, edge: 0.92, lw: 2.4 * thick },
        { amp: 102 * scale, lift: 22 * scale, shift: 3.7, col: rgb,             op: 0.48, edge: 0.98, lw: 2.6 * thick }
      ];

      for (const L of layers) {
        const pts = [];
        for (let i = 0; i <= samples; i++) {
          const t = i / samples;
          const x = t * vw;
          const f = sampleFreq(Math.abs(t - 0.5) * 2 * 0.75);
          const env = 0.35 + 0.65 * Math.sin(t * Math.PI);
          const flow = Math.sin(t * Math.PI * 3.5 + phase + L.shift) * (10 + vocalEnergy * 24) * scale;
          const y = baseH - L.lift - f * L.amp * env + flow;
          pts.push([x, clamp(y, vh * 0.32, vh + 2)]);
        }

        // Fill body
        vizCtx.beginPath();
        vizCtx.moveTo(0, baseH);
        vizCtx.lineTo(pts[0][0], pts[0][1]);
        for (let i = 1; i < pts.length; i++) {
          const mx = (pts[i - 1][0] + pts[i][0]) * 0.5;
          const my = (pts[i - 1][1] + pts[i][1]) * 0.5;
          vizCtx.quadraticCurveTo(pts[i - 1][0], pts[i - 1][1], mx, my);
        }
        vizCtx.lineTo(vw, pts[pts.length - 1][1]);
        vizCtx.lineTo(vw, baseH);
        vizCtx.closePath();
        const gFill = vizCtx.createLinearGradient(0, baseH - L.amp - L.lift, 0, baseH);
        gFill.addColorStop(0, `rgba(${L.col}, ${(alpha * L.op).toFixed(3)})`);
        gFill.addColorStop(1, `rgba(${L.col}, 0.03)`);
        vizCtx.fillStyle = gFill;
        vizCtx.fill();

        // Crisp crest line (with optional dark outline)
        const traceCrest = () => {
          vizCtx.beginPath();
          vizCtx.moveTo(pts[0][0], pts[0][1]);
          for (let i = 1; i < pts.length; i++) {
            const mx = (pts[i - 1][0] + pts[i][0]) * 0.5;
            const my = (pts[i - 1][1] + pts[i][1]) * 0.5;
            vizCtx.quadraticCurveTo(pts[i - 1][0], pts[i - 1][1], mx, my);
          }
          vizCtx.lineTo(vw, pts[pts.length - 1][1]);
        };
        traceCrest();
        if (contrastOn) {
          vizCtx.strokeStyle = `rgba(10, 7, 24, ${(alpha * 0.62).toFixed(3)})`;
          vizCtx.lineWidth = L.lw + 2.6;
          vizCtx.stroke();
        }
        vizCtx.strokeStyle = `rgba(${L.col}, ${(alpha * L.edge).toFixed(3)})`;
        vizCtx.lineWidth = L.lw;
        vizCtx.stroke();
      }
    } else if (style === 'bold_blocks') {
      // Chunky high-impact rounded neon bars with crisp dark stroke & bright peak caps
      const totalW = Math.min(vw * 0.56, 900) * scale;
      const barCount = 24;
      const step = totalW / barCount;
      const bw = Math.max(8, step * 0.64 * Math.min(1.4, thick));
      const maxH = 152 * scale;
      const startX = cx - totalW / 2;

      const grad = vizCtx.createLinearGradient(0, cy, 0, cy - maxH);
      grad.addColorStop(0, `rgba(${rgb}, ${(alpha * 0.45).toFixed(3)})`);
      grad.addColorStop(0.55, `rgba(${rgb}, ${(alpha * 0.90).toFixed(3)})`);
      grad.addColorStop(1, `rgba(255, 206, 242, ${(alpha * 0.98).toFixed(3)})`);
      for (let i = 0; i < barCount; i++) {
        const t = i / (barCount - 1);
        const val = clamp(sampleFreq(t), 0, 1.12);
        const pk = clamp(samplePeak(t), 0, 1.12);
        const h = Math.max(8, val * maxH);
        const x = startX + i * step + (step - bw) * 0.5;
        const y = cy - h;

        if (contrastOn) {
          drawRoundedRect(vizCtx, x - 2, y - 2, bw + 4, h + 4, 8);
          vizCtx.fillStyle = `rgba(10, 7, 24, ${(alpha * 0.62).toFixed(3)})`;
          vizCtx.fill();
        }
        drawRoundedRect(vizCtx, x, y, bw, h, 6);
        vizCtx.fillStyle = grad;
        vizCtx.fill();

        // Peak floating cap
        const py = cy - Math.max(12, pk * maxH) - 8;
        drawRoundedRect(vizCtx, x, py, bw, 5, 2.5);
        vizCtx.fillStyle = `rgba(255, 250, 255, ${(alpha * 0.96).toFixed(3)})`;
        vizCtx.fill();
      }
    } else if (style === 'side_left') {
      drawVerticalSideBars(vizCtx, false, alpha, rgb, scale, thick, contrastOn);
    } else if (style === 'side_right') {
      drawVerticalSideBars(vizCtx, true, alpha, rgb, scale, thick, contrastOn);
    } else if (style === 'dual_sides') {
      drawVerticalSideBars(vizCtx, false, alpha, rgb, scale, thick, contrastOn);
      rightCtx.clearRect(0, 0, vw, vh);
      drawVerticalSideBars(rightCtx, true, alpha, rgb, scale, thick, contrastOn);
    } else if (style === 'top_curtain') {
      // Aurora-like top curtain bars hanging downward from the top edge
      const barCount = 72;
      const padX = vw * 0.04;
      const spanW = vw - padX * 2;
      const step = spanW / barCount;
      const lw = Math.max(2.0, Math.min(7, step * 0.42) * thick);
      const maxH = Math.min(vh * 0.16, 170) * scale;

      vizCtx.lineCap = 'round';
      strokeWithContrast(vizCtx, padX, 10, vw - padX, 10, `rgba(${rgb}, ${(alpha * 0.36).toFixed(3)})`, 1.4, contrastOn, 0.52);

      for (let i = 0; i < barCount; i++) {
        const t = i / (barCount - 1);
        const sym = Math.abs(t - 0.5) * 2;
        const val = clamp(sampleFreq(sym * 0.9) * (0.65 + 0.55 * Math.sin(t * Math.PI)), 0, 1.15);
        const len = Math.max(4, val * maxH);
        const x = padX + (i + 0.5) * step;
        const grad = vizCtx.createLinearGradient(x, 12, x, 12 + len);
        grad.addColorStop(0, `rgba(${rgb}, ${(alpha * 0.85).toFixed(3)})`);
        grad.addColorStop(1, `rgba(255, 206, 242, ${(alpha * (0.28 + val * 0.58)).toFixed(3)})`);
        strokeWithContrast(vizCtx, x, 12, x, 12 + len, grad, lw, contrastOn, 0.58);
      }
    } else if (style === 'classic_bars') {
      // Clean wide bottom bars with falling peak caps
      const totalW = Math.min(vw * 0.48, 760) * scale;
      const barCount = 44;
      const step = totalW / barCount;
      const bw = Math.max(3, step * 0.56 * Math.min(1.4, thick));
      const maxH = 132 * scale;
      const startX = cx - totalW / 2;
      const grad = vizCtx.createLinearGradient(0, cy, 0, cy - maxH);
      grad.addColorStop(0, `rgba(${rgb}, ${(alpha * 0.40).toFixed(3)})`);
      grad.addColorStop(0.65, `rgba(${rgb}, ${(alpha * 0.88).toFixed(3)})`);
      grad.addColorStop(1, `rgba(250, 204, 240, ${(alpha * 0.96).toFixed(3)})`);
      for (let i = 0; i < barCount; i++) {
        const t = i / (barCount - 1);
        const val = clamp(sampleFreq(t), 0, 1.1);
        const pk = clamp(samplePeak(t), 0, 1.1);
        const h = Math.max(4, val * maxH);
        const x = startX + i * step + (step - bw) * 0.5;
        const y = cy - h;
        if (contrastOn) {
          vizCtx.fillStyle = `rgba(10, 7, 24, ${(alpha * 0.58).toFixed(3)})`;
          vizCtx.fillRect(x - 1.5, y - 1.5, bw + 3, h + 3);
        }
        vizCtx.fillStyle = grad;
        vizCtx.fillRect(x, y, bw, h);
        vizCtx.fillStyle = `rgba(255, 250, 255, ${(alpha * 0.90).toFixed(3)})`;
        vizCtx.fillRect(x, cy - Math.max(5, pk * maxH) - 3.5, bw, 2.5);
      }
    } else if (style === 'mirror_wave') {
      // Symmetrical centered sound bars radiating up & down
      const totalW = Math.min(vw * 0.50, 800) * scale;
      const barCount = 52;
      const step = totalW / barCount;
      const lw = Math.max(2.6, step * 0.46 * thick);
      const halfMax = 72 * scale;
      const startX = cx - totalW / 2;
      vizCtx.lineCap = 'round';
      for (let i = 0; i < barCount; i++) {
        const t = i / (barCount - 1);
        const val = clamp(sampleFreq(Math.abs(t - 0.5) * 2), 0, 1.1);
        const hh = Math.max(2.5, val * halfMax);
        const x = startX + i * step + step * 0.5;
        const col = `rgba(${rgb}, ${(alpha * (0.45 + val * 0.55)).toFixed(3)})`;
        strokeWithContrast(vizCtx, x, cy - hh, x, cy + hh, col, lw, contrastOn, 0.65);
      }
    } else if (style === 'minimal_line') {
      // Silk ribbon waveform with soft gradient fill and crisp outline
      const totalW = Math.min(vw * 0.54, 860) * scale;
      const startX = cx - totalW / 2;
      const maxH = 88 * scale;
      const pts = [];
      for (let i = 0; i < NUM_BARS; i++) {
        const t = i / (NUM_BARS - 1);
        const env = Math.sin(t * Math.PI);
        const val = smoothBins[i] * env;
        pts.push([startX + t * totalW, cy - val * maxH]);
      }
      const trace = () => {
        vizCtx.beginPath();
        for (let i = 0; i < pts.length; i++) {
          if (i === 0) vizCtx.moveTo(pts[i][0], pts[i][1]);
          else {
            const px = (pts[i - 1][0] + pts[i][0]) * 0.5;
            const py = (pts[i - 1][1] + pts[i][1]) * 0.5;
            vizCtx.quadraticCurveTo(pts[i - 1][0], pts[i - 1][1], px, py);
          }
        }
      };

      vizCtx.beginPath();
      vizCtx.moveTo(pts[0][0], cy);
      for (let i = 0; i < pts.length; i++) {
        if (i === 0) vizCtx.lineTo(pts[i][0], pts[i][1]);
        else {
          const px = (pts[i - 1][0] + pts[i][0]) * 0.5;
          const py = (pts[i - 1][1] + pts[i][1]) * 0.5;
          vizCtx.quadraticCurveTo(pts[i - 1][0], pts[i - 1][1], px, py);
        }
      }
      vizCtx.lineTo(pts[pts.length - 1][0], cy);
      vizCtx.closePath();
      const grad = vizCtx.createLinearGradient(0, cy - maxH, 0, cy);
      grad.addColorStop(0, `rgba(248, 206, 240, ${(alpha * 0.46).toFixed(3)})`);
      grad.addColorStop(1, `rgba(${rgb}, 0.03)`);
      vizCtx.fillStyle = grad;
      vizCtx.fill();

      trace();
      if (contrastOn) {
        vizCtx.strokeStyle = `rgba(10, 7, 24, ${(alpha * 0.65).toFixed(3)})`;
        vizCtx.lineWidth = 2.4 * thick + 2.6;
        vizCtx.stroke();
      }
      vizCtx.strokeStyle = `rgba(${rgb}, ${(alpha * 0.96).toFixed(3)})`;
      vizCtx.lineWidth = 2.4 * thick;
      vizCtx.stroke();
    }

    vizCtx.restore();
  }

  // ---------- Render Weather, Petals, Birds, Trail & Ripples ----------
  let effectsDirty = false;
  function renderEffects(dtSec) {
    if (state.qualityMode === 'eco') return;
    const isBalanced = state.qualityMode === 'balanced';
    const sunOrFog = state.weatherMode === 'sunny' || state.weatherMode === 'fog';
    const showBirds = state.fxBirds && !isBalanced && sunOrFog;
    // The fog is a separate CSS layer. Erase the last visible frame once,
    // then leave the full-resolution surface untouched until the next effect.
    const idle = sunOrFog && !state.fxPetals && !showBirds && !trail.length && !ripples.length;
    if (idle && !effectsDirty) return;
    fxCtx.clearRect(0, 0, vw, vh);
    effectsDirty = !idle;
    if (idle) return;
    const step = dtSec * 30;

    const pxShift = (state.mouseParallax ? curMx : 0) * 14;
    const pyShift = (state.mouseParallax ? curMy : 0) * 8;

    // 1. Far-horizon birds
    if (showBirds) {
      fxCtx.strokeStyle = 'rgba(232, 224, 248, 0.36)';
      fxCtx.lineWidth = 1.4;
      for (const b of birds) {
        b.x += (b.vx) * step;
        b.wing += (b.wingSpeed) * step;
        if (b.x > vw + 40) {
          b.x = -40;
          b.y = vh * (0.10 + Math.random() * 0.28);
        }
        const flap = Math.sin(b.wing) * 5.5 * b.scale;
        const ws = 9 * b.scale;
        const bx = b.x - pxShift * 0.25;
        const by = b.y - pyShift * 0.25;
        fxCtx.beginPath();
        fxCtx.moveTo(bx - ws, by + flap);
        fxCtx.quadraticCurveTo(bx - ws * 0.4, by - 3 * b.scale, bx, by);
        fxCtx.quadraticCurveTo(bx + ws * 0.4, by - 3 * b.scale, bx + ws, by + flap);
        fxCtx.stroke();
      }
    }

    // 2. Ambient glowing motes & sakura petals (always in sunny, lighter in others)
    if (state.fxPetals) {
      const moteLimit = isBalanced ? 20 : fogMotes.length;
      for (let i = 0; i < moteLimit; i++) {
        const m = fogMotes[i];
        m.x += (m.vx) * step;
        m.y += (m.vy) * step;
        m.phase += (0.02) * step;
        if (m.y < -10) { m.y = vh + 10; m.x = Math.random() * vw; }
        if (m.x < -10) m.x = vw + 10;
        if (m.x > vw + 10) m.x = -10;
        const a = clamp(m.alpha * (0.55 + 0.45 * Math.sin(m.phase)) * (1 + vocalEnergy * 0.4), 0.05, 0.85);
        fxCtx.globalAlpha = a;
        const s = m.r * (2.6 + audioEnergy * 0.5);
        fxCtx.drawImage(m.pink ? orbPink : orbWhite, m.x - s / 2 - pxShift * 0.4, m.y - s / 2 - pyShift * 0.4, s, s);
      }

      if (sunOrFog) {
        const pLimit = isBalanced ? 18 : petals.length;
        for (let i = 0; i < pLimit; i++) {
          const p = petals[i];
          const sway = p.sway;
          p.sway += p.swaySpeed * step;
          p.x += p.vx * step + 0.55 * (Math.cos(sway) - Math.cos(p.sway)) / p.swaySpeed;
          p.y += (p.vy * (state.weatherMode === 'fog' ? 0.65 : 1)) * step;
          p.rot += (p.vrot) * step;
          if (p.y > vh + 24) { p.y = -24; p.x = Math.random() * vw * 1.1; }
          if (p.x < -24) p.x = vw + 24;
          fxCtx.save();
          fxCtx.globalAlpha = p.alpha;
          fxCtx.translate(p.x - pxShift * p.depth, p.y - pyShift * p.depth);
          fxCtx.rotate(p.rot);
          fxCtx.drawImage(petalSprite, -p.size / 2, -p.size / 2, p.size, p.size);
          fxCtx.restore();
        }
      }
      fxCtx.globalAlpha = 1;
    }

    // 3. Weather-specific particles
    if (state.weatherMode === 'rain' || state.weatherMode === 'rainstorm') {
      const storm = state.weatherMode === 'rainstorm';
      const count = isBalanced ? (storm ? 85 : 48) : (storm ? rainDrops.length : 95);
      const speedMul = storm ? 1.55 : 0.92;
      const windX = storm ? -5.8 : -2.2;
      fxCtx.lineWidth = storm ? 1.35 : 1.0;
      fxCtx.beginPath();
      for (let i = 0; i < count; i++) {
        const d = rainDrops[i];
        d.x += (windX * speedMul) * step;
        d.y += (d.speed * speedMul) * step;
        if (d.y > vh + 30) {
          // Preserve overshoot so even a one-second tick leaves rain in view.
          const start = -20 - Math.random() * 120;
          d.y = start + (d.y - vh - 30) % (vh + 30 - start);
          d.x = Math.random() * vw * 1.25;
        } else if (d.x < -40) d.x = vw + 40;
        fxCtx.moveTo(d.x, d.y);
        fxCtx.lineTo(d.x + windX * 1.6, d.y + d.len * (storm ? 1.35 : 1));
      }
      fxCtx.strokeStyle = storm ? 'rgba(210, 224, 255, 0.36)' : 'rgba(220, 232, 255, 0.28)';
      fxCtx.stroke();

      // Lightning flashes in rainstorm
      if (storm && state.fxLightning) {
        lightningTimer -= dtSec;
        if (lightningTimer <= 0) {
          lightningAlpha = 0.72 + Math.random() * 0.25;
          lightningTimer = 3.2 + Math.random() * 5.8;
        }
      }
    } else if (state.weatherMode === 'snow') {
      const count = isBalanced ? 55 : snowFlakes.length;
      for (let i = 0; i < count; i++) {
        const s = snowFlakes[i];
        const phase = s.phase;
        s.phase += 0.022 * step;
        s.x += s.vx * step + 0.5 * (Math.cos(phase) - Math.cos(s.phase)) / 0.022;
        s.y += (s.vy) * step;
        if (s.y > vh + 12) { s.y = -12; s.x = Math.random() * vw; }
        if (s.x < -12) s.x = vw + 12;
        if (s.x > vw + 12) s.x = -12;
        fxCtx.globalAlpha = s.alpha;
        const ds = s.r * 3.1;
        fxCtx.drawImage(orbWhite, s.x - ds / 2 - pxShift * 0.5, s.y - ds / 2 - pyShift * 0.5, ds, ds);
      }
      fxCtx.globalAlpha = 1;
    }

    // Lightning decay
    if (lightningAlpha > 0.005) {
      lightningAlpha = Math.max(0, lightningAlpha - dtSec * 3.4);
      lightningFlash.style.opacity = lightningAlpha.toFixed(3);
    } else if (lightningFlash.style.opacity !== '0') {
      lightningFlash.style.opacity = '0';
    }

    // 4. Magic starlight mouse trail
    if (state.mouseTrailEnabled && trail.length > 0 && !isBalanced) {
      for (let i = trail.length - 1; i >= 0; i--) {
        const pt = trail[i];
        pt.x += (pt.vx) * step;
        pt.y += (pt.vy) * step;
        pt.life -= dtSec * 1.9;
        if (pt.life <= 0) {
          trail.splice(i, 1);
          continue;
        }
        fxCtx.globalAlpha = clamp(pt.life * 0.85, 0, 1);
        const s = pt.size * (2.2 + pt.life * 1.4);
        fxCtx.drawImage(trailSprite, pt.x - s / 2, pt.y - s / 2, s, s);
      }
      fxCtx.globalAlpha = 1;
    }

    // 5. Click starlight ripples
    if (ripples.length > 0) {
      for (let i = ripples.length - 1; i >= 0; i--) {
        const rp = ripples[i];
        rp.r += (rp.maxR + 1.2 / 0.09 - rp.r) * (1 - Math.pow(0.91, step));
        rp.life -= dtSec * 1.5;
        if (rp.life <= 0) {
          ripples.splice(i, 1);
          continue;
        }
        fxCtx.beginPath();
        fxCtx.arc(rp.x, rp.y, rp.r, 0, Math.PI * 2);
        fxCtx.strokeStyle = `rgba(${state.mouseTrailColor}, ${(rp.life * 0.65).toFixed(3)})`;
        fxCtx.lineWidth = 1.6;
        fxCtx.stroke();
      }
    }
  }

  // ---------- Main RAF Loop ----------
  let lastTs = null, nextTick = 0, frameId = 0;
  let fpsFrames = 0, fpsLastReport = null, capFps = 0;
  let previousMedia = '', previousWidget = '', previousHalo = '', previousOpacity = '';

  function resetFpsMeter() {
    fpsFrames = 0;
    fpsLastReport = null;
    writeText(fpsValue, '— FPS');
  }

  function syncCadence() {
    const limit = state.qualityMode === 'eco' ? 10 : state.qualityMode === 'balanced' ? 30 : 240;
    const fps = Math.min(limit, state.fpsLimit);
    if (capFps !== fps) {
      capFps = fps;
      nextTick = lastTs == null ? 0 : lastTs + 1000 / fps;
      resetFpsMeter();
    }
    const seconds = 36 / clamp(state.fxCloudSpeed, 0.2, 3);
    root.style.setProperty('--fog-a-steps', Math.max(1, Math.round(seconds * fps / 2)));
    root.style.setProperty('--fog-b-steps', Math.max(1, Math.round(seconds * fps * 1.45 / 2)));
    root.style.setProperty('--halo-steps', Math.round(72 * fps));
  }

  function schedule() {
    if (state.paused || document.hidden) {
      cancelAnimationFrame(frameId);
      frameId = nextTick = 0;
      lastTs = null;
      resetFpsMeter();
    } else if (!frameId) {
      frameId = requestAnimationFrame(tick);
    }
  }

  function syncSuspension() {
    body.dataset.suspended = String(state.paused || document.hidden);
    schedule();
    syncAudioAndVideo();
    if (!state.paused && !document.hidden) updateClock();
  }

  function tick(ts) {
    frameId = 0;
    schedule();
    if (!frameId || ts + 0.5 < nextTick) return;
    const minDelta = 1000 / capFps;
    nextTick = (lastTs == null || ts - nextTick >= minDelta ? ts : nextTick) + minDelta;
    const dtSec = lastTs == null ? 0 : clamp((ts - lastTs) / 1000, 0, Math.max(0.1, 1.5 / capFps));
    lastTs = ts;

    if (state.fpsEnabled) {
      if (fpsLastReport == null) fpsLastReport = ts;
      else fpsFrames++;
      if (ts - fpsLastReport >= 500) {
        fpsValue.textContent = `${Math.round(1000 * fpsFrames / (ts - fpsLastReport))} FPS`;
        fpsFrames = 0;
        fpsLastReport = ts;
      }
    }

    updateAudioEnvelope(dtSec, ts);

    // Touch only the compositor nodes that changed. Updating inherited root
    // variables for every sample would invalidate the whole control panel.
    const eco = state.qualityMode === 'eco';
    let media = 'none', widget = '';
    const pan = !eco && state.mouseParallax;
    if (pan) {
      const follow = 1 - Math.pow(0.92, dtSec * 30);
      curMx += (targetMx - curMx) * follow;
      curMy += (targetMy - curMy) * follow;
      let tx = -curMx * 10, ty = -curMy * 6;
      if (capFps <= 24 || Math.abs(curMx - targetMx) + Math.abs(curMy - targetMy) < 0.001) {
        const dpr = window.devicePixelRatio || 1;
        tx = Math.round(tx * dpr) / dpr;
        ty = Math.round(ty * dpr) / dpr;
      }
      media = `translate3d(${tx.toFixed(3)}px,${ty.toFixed(3)}px,0)`;
    }
    if (media !== previousMedia) mediaLayer.style.transform = previousMedia = media;
    if (!eco && state.widgetEnabled) {
      const wp = pan ? clamp(state.widgetParallax, 0, 200) / 100 : 0;
      const x = -curMx * 14 * wp, y = -curMy * 9 * wp;
      const rx = state.dofParallax ? -curMy * 4.5 * wp : 0;
      const ry = state.dofParallax ? curMx * 5.5 * wp : 0;
      const bounce = 1 + vocalEnergy * clamp(state.audioReactScale, 0, 15) * 0.0055;
      const scale = widgetScale * bounce;
      widget = `translate3d(calc(-50% + ${x.toFixed(2)}px),calc(-50% + ${y.toFixed(2)}px),var(--widget-z)) ` +
        `rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) scale(${scale.toFixed(4)})`;
    }
    if (widget !== previousWidget) widgetRoot.style.transform = previousWidget = widget;

    if (!eco && state.audioHaloEnabled && audioHalo) {
      const hBase = clamp(state.audioHaloBrightness, 10, 100) / 100;
      const hRad = clamp(state.audioHaloRadius, 50, 160) / 100;
      const opacity = (hBase * (0.35 + audioEnergy * 0.9)).toFixed(3);
      const scale = (hRad * (1 + vocalEnergy * 0.14)).toFixed(4);
      if (opacity !== previousOpacity) audioHalo.style.opacity = previousOpacity = opacity;
      if (scale !== previousHalo) {
        audioHalo.style.transform = `translate3d(-50%, -50%, 0) scale(${scale})`;
        previousHalo = scale;
      }
    }

    renderVisualizers();
    renderEffects(dtSec);
  }

  // ---------- HUD Event Wiring ----------
  if (hudToggle && hudPanel) {
    hudToggle.addEventListener('click', () => {
      const collapsed = hudPanel.classList.toggle('collapsed');
      hudToggle.setAttribute('aria-expanded', String(!collapsed));
    });
  }

  document.querySelectorAll('.seg-btn[data-action]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const a = btn.dataset.action;
      const v = btn.dataset.val;
      const propMap = {
        motion: 'motion_mode',
        static: 'static_preset',
        weather: 'weather_mode',
        viz: 'audio_bar_style',
        backdrop: 'widget_backdrop',
        quality: 'quality_mode'
      };
      const key = propMap[a];
      if (key && window.wallpaperPropertyListener && typeof window.wallpaperPropertyListener.applyUserProperties === 'function') {
        window.wallpaperPropertyListener.applyUserProperties({ [key]: { value: v } });
      }
    });
  });

  if (btnSimAudio) {
    btnSimAudio.addEventListener('click', () => {
      state.simAudio = !state.simAudio;
      updateHudButtons();
    });
  }

  if (btnFullscreen) {
    btnFullscreen.addEventListener('click', () => {
      if (!document.fullscreenElement) {
        document.documentElement.requestFullscreen?.().catch(() => {});
      } else {
        document.exitFullscreen?.().catch(() => {});
      }
    });
    document.addEventListener('fullscreenchange', () => {
      updateHudButtons();
    });
  }

  if (btnMute) {
    btnMute.addEventListener('click', () => {
      state.audioMuted = !state.audioMuted;
      syncAudioAndVideo();
    });
  }

  if (sliderVolume) {
    sliderVolume.addEventListener('input', () => {
      state.audioVolume = Number(sliderVolume.value);
      if (state.audioVolume > 0) state.audioMuted = false;
      syncAudioAndVideo();
    });
  }

  window.addEventListener('resize', () => {
    resizeCanvases();
    initParticles();
  }, { passive: true });

  document.addEventListener('visibilitychange', syncSuspension);

  // ---------- Wallpaper Engine Native Listeners ----------
  window.wallpaperPropertyListener = {
    applyUserProperties(props) {
      if (!props) return;
      if (props.motion_mode) state.motionMode = video ? props.motion_mode.value : 'static';
      if (props.static_preset) state.staticPreset = props.static_preset.value;
      if (props.quality_mode) state.qualityMode = props.quality_mode.value;
      if (props.weather_mode) state.weatherMode = props.weather_mode.value;
      if (props.weather_badge) state.weatherBadge = Boolean(props.weather_badge.value);
      if (props.mouse_parallax) state.mouseParallax = Boolean(props.mouse_parallax.value);
      if (props.dof_parallax) state.dofParallax = Boolean(props.dof_parallax.value);
      if (props.fit_mode) state.fitMode = props.fit_mode.value;
      if (props.zoom_scale) state.zoomScale = Number(props.zoom_scale.value);
      if (props.focus_x) state.focusX = Number(props.focus_x.value);
      if (props.focus_y) state.focusY = Number(props.focus_y.value);
      if (props.veil_opacity) state.veilOpacity = Number(props.veil_opacity.value);

      if (props.fx_petals) state.fxPetals = Boolean(props.fx_petals.value);
      if (props.fx_fog) state.fxFog = Boolean(props.fx_fog.value);
      if (props.fx_cloud_speed) state.fxCloudSpeed = Number(props.fx_cloud_speed.value);
      if (props.fx_lightning) state.fxLightning = Boolean(props.fx_lightning.value);
      if (props.fx_birds) state.fxBirds = Boolean(props.fx_birds.value);
      if (props.fx_polish) state.fxPolish = Boolean(props.fx_polish.value);

      if (props.audio_bar_enabled) state.audioBarEnabled = Boolean(props.audio_bar_enabled.value);
      if (props.audio_bar_style) state.audioBarStyle = props.audio_bar_style.value;
      if (props.audio_bar_color) state.audioBarColor = parseWeColor(props.audio_bar_color.value, state.audioBarColor);
      if (props.audio_bar_opacity) state.audioBarOpacity = Number(props.audio_bar_opacity.value);
      if (props.audio_bar_contrast) state.audioBarContrast = Boolean(props.audio_bar_contrast.value);
      if (props.audio_bar_thickness) state.audioBarThickness = Number(props.audio_bar_thickness.value);
      if (props.audio_bar_sensitivity) state.audioBarSensitivity = Number(props.audio_bar_sensitivity.value);
      if (props.audio_bar_x) state.audioBarX = Number(props.audio_bar_x.value);
      if (props.audio_bar_y) state.audioBarY = Number(props.audio_bar_y.value);
      if (props.audio_bar_scale) state.audioBarScale = Number(props.audio_bar_scale.value);
      if (props.audio_widget_bar) state.audioWidgetBar = Boolean(props.audio_widget_bar.value);
      if (props.audio_halo_enabled) state.audioHaloEnabled = Boolean(props.audio_halo_enabled.value);
      if (props.audio_halo_brightness) state.audioHaloBrightness = Number(props.audio_halo_brightness.value);
      if (props.audio_halo_radius) state.audioHaloRadius = Number(props.audio_halo_radius.value);
      if (props.audio_react_scale) state.audioReactScale = Number(props.audio_react_scale.value);
      if (props.media_enabled) state.mediaEnabled = Boolean(props.media_enabled.value);

      if (props.widget_enabled) state.widgetEnabled = Boolean(props.widget_enabled.value);
      if (props.widget_x) state.widgetX = Number(props.widget_x.value);
      if (props.widget_y) state.widgetY = Number(props.widget_y.value);
      if (props.widget_z) state.widgetZ = Number(props.widget_z.value);
      if (props.widget_scale) state.widgetScale = Number(props.widget_scale.value);
      if (props.widget_opacity) state.widgetOpacity = Number(props.widget_opacity.value);
      if (props.widget_parallax) state.widgetParallax = Number(props.widget_parallax.value);
      if (props.widget_backdrop) state.widgetBackdrop = props.widget_backdrop.value;

      if (props.custom_text_enabled) state.customTextEnabled = Boolean(props.custom_text_enabled.value);
      if (props.custom_text_1) state.customText1 = String(props.custom_text_1.value);
      if (props.custom_text_2) state.customText2 = String(props.custom_text_2.value);
      if (props.custom_text_font) state.customTextFont = props.custom_text_font.value;
      if (props.custom_text_1_color) state.customText1Color = parseWeColor(props.custom_text_1_color.value, state.customText1Color);
      if (props.custom_text_2_color) state.customText2Color = parseWeColor(props.custom_text_2_color.value, state.customText2Color);
      if (props.custom_text_1_size) state.customText1Size = Number(props.custom_text_1_size.value);
      if (props.custom_text_2_size) state.customText2Size = Number(props.custom_text_2_size.value);
      if (props.custom_text_opacity) state.customTextOpacity = Number(props.custom_text_opacity.value);
      if (props.custom_text_ox) state.customTextOx = Number(props.custom_text_ox.value);
      if (props.custom_text_oy) state.customTextOy = Number(props.custom_text_oy.value);
      if (props.greeting_enabled) state.greetingEnabled = Boolean(props.greeting_enabled.value);
      if (props.greeting_en) state.greetingEn = Boolean(props.greeting_en.value);
      if (props.fps_enabled) {
        state.fpsEnabled = Boolean(props.fps_enabled.value);
        resetFpsMeter();
      }

      if (props.clock_enabled) state.clockEnabled = Boolean(props.clock_enabled.value);
      if (props.clock_seconds) state.clockSeconds = Boolean(props.clock_seconds.value);
      if (props.clock_24h) state.clock24h = Boolean(props.clock_24h.value);
      if (props.clock_font) state.clockFont = props.clock_font.value;
      if (props.clock_size) state.clockSize = Number(props.clock_size.value);
      if (props.clock_color) state.clockColor = parseWeColor(props.clock_color.value, state.clockColor);
      if (props.clock_sec_color) state.clockSecColor = parseWeColor(props.clock_sec_color.value, state.clockSecColor);
      if (props.clock_ox) state.clockOx = Number(props.clock_ox.value);
      if (props.clock_oy) state.clockOy = Number(props.clock_oy.value);
      if (props.date_enabled) state.dateEnabled = Boolean(props.date_enabled.value);
      if (props.date_format) state.dateFormat = props.date_format.value;
      if (props.date_font) state.dateFont = props.date_font.value;
      if (props.date_size) state.dateSize = Number(props.date_size.value);
      if (props.date_color) state.dateColor = parseWeColor(props.date_color.value, state.dateColor);
      if (props.date_ox) state.dateOx = Number(props.date_ox.value);
      if (props.date_oy) state.dateOy = Number(props.date_oy.value);
      if (props.week_enabled) state.weekEnabled = Boolean(props.week_enabled.value);
      if (props.week_format) state.weekFormat = props.week_format.value;
      if (props.week_font) state.weekFont = props.week_font.value;
      if (props.week_size) state.weekSize = Number(props.week_size.value);
      if (props.week_color) state.weekColor = parseWeColor(props.week_color.value, state.weekColor);
      if (props.week_ox) state.weekOx = Number(props.week_ox.value);
      if (props.week_oy) state.weekOy = Number(props.week_oy.value);

      if (props.mouse_trail_enabled) state.mouseTrailEnabled = Boolean(props.mouse_trail_enabled.value);
      if (props.mouse_trail_color) {
        state.mouseTrailColor = parseWeColor(props.mouse_trail_color.value, state.mouseTrailColor);
        trailSprite = makeGlowSprite(state.mouseTrailColor, 28);
      }
      if (props.mouse_trail_size) state.mouseTrailSize = Number(props.mouse_trail_size.value);
      if (props.mouse_ripple_enabled) state.mouseRippleEnabled = Boolean(props.mouse_ripple_enabled.value);

      if (props.audio_muted) state.audioMuted = Boolean(props.audio_muted.value);
      if (props.audio_volume) state.audioVolume = Number(props.audio_volume.value);
      if (props.show_hud) state.showHud = Boolean(props.show_hud.value);

      if (!state.mediaEnabled && widgetMedia) widgetMedia.classList.add('hidden');
      applyLayoutAndStyles();
    },
    applyGeneralProperties(props) {
      const fps = Number(props && props.fps);
      if (Number.isFinite(fps) && fps > 0) {
        state.fpsLimit = clamp(fps, 1, 240);
        syncCadence();
      }
    },
    setPaused(isPaused) {
      state.paused = Boolean(isPaused);
      syncSuspension();
    }
  };

  if (typeof window.wallpaperRegisterAudioListener === 'function') {
    window.wallpaperRegisterAudioListener((audioArray) => {
      state.simAudio = false;
      ingestWeAudio(audioArray);
    });
  }

  if (typeof window.wallpaperRegisterMediaPropertiesListener === 'function') {
    window.wallpaperRegisterMediaPropertiesListener((ev) => {
      if (!widgetMedia) return;
      if (!state.mediaEnabled || !ev || !ev.title) {
        widgetMedia.classList.add('hidden');
        return;
      }
      mediaTitle.textContent = ev.title || '—';
      mediaArtist.textContent = ev.artist || '';
      widgetMedia.classList.remove('hidden');
    });
  }

  if (typeof window.wallpaperRegisterMediaThumbnailListener === 'function') {
    window.wallpaperRegisterMediaThumbnailListener((ev) => {
      if (!mediaCover) return;
      if (ev && ev.thumbnail) {
        mediaCover.src = ev.thumbnail;
        mediaCover.classList.remove('hidden');
      } else {
        mediaCover.classList.add('hidden');
      }
    });
  }

  if (typeof window.wallpaperRegisterMediaPlaybackListener === 'function') {
    window.wallpaperRegisterMediaPlaybackListener((ev) => {
      if (!mediaStateLabel) return;
      if (ev && ev.state === 1) mediaStateLabel.textContent = 'NOW PLAYING';
      else if (ev && ev.state === 2) mediaStateLabel.textContent = 'PAUSED';
      else mediaStateLabel.textContent = 'STANDBY';
    });
  }

  // Allow URL query preview (?static=closed&viz=halo_dense&weather=rain&backdrop=glass&sim=1)
  try {
    const qs = new URLSearchParams(window.location.search);
    const fps = Number(qs.get('fps'));
    if (Number.isFinite(fps) && fps > 0) state.fpsLimit = clamp(fps, 1, 240);
    if (['ultra', 'balanced', 'eco'].includes(qs.get('quality'))) state.qualityMode = qs.get('quality');
    if (qs.get('static') && STATIC_ASSETS[qs.get('static')]) state.staticPreset = qs.get('static');
    if (qs.get('viz')) state.audioBarStyle = qs.get('viz');
    if (qs.get('weather')) state.weatherMode = qs.get('weather');
    if (qs.get('backdrop')) state.widgetBackdrop = qs.get('backdrop');
    if (qs.get('sim') === '1') state.simAudio = true;
    if (qs.get('sim') === '0') state.simAudio = false;
  } catch (_) {}

  // Boot
  initParticles();
  applyLayoutAndStyles();
  schedule();
})();
