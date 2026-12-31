/* 哥伦比娅-星丝揽月·望月星河 v3.0 — WebGL 液态丝绸流动银河 + 实拍纹理浮星 + 双向渐进月蚀 (GPL-3.0-or-later)
 * v3.0 核心修复与升级：
 *  1. 彻底替换扁平小白点/灰椭圆：启动时基于 moon_albedo.webp 球面投影预渲染 9 张 128x128 实拍纹理行星 & 土星环行星精灵，
 *     以及 3 张 96x48 加法发光波纹水面倒影（零白点、零灰饼！）
 *  2. 彻底删除双红带/假红绸绘制（零分家！）：改由 WebGL 着色器依据 mr_flow_mask.g 对原画红绸像素做柔和微晃（悬停轻摆）
 *  3. 双向渐进天文月蚀（eclipseProgress 0..1）：
 *     - 双击月面：平滑渐变成红月/正常月并锁定
 *     - 长按月面：按住持续平滑变红（红月下长按则平滑变回正常月），松手缓慢退回原锁定态
 *     - 单击月面：月汐引力波扩散，沿途 27 颗浮星依次亮起
 *     - 望月星河月蚀阴影盘严格位于 mr_flow_mask.b 手指后方
 *  4. WebGL 1.0 液态丝绸流动银河：双相位 UV 平流 + 柔和丝绸波动 + 鼠标搅水 + 动态/静态显式切换
 */
(() => {
  'use strict';

  const q = new URLSearchParams(window.location.search);
  const IN_WE =
    typeof window.wallpaperRegisterAudioListener === 'function' ||
    typeof window.wallpaperRegisterMediaPropertiesListener === 'function' ||
    navigator.userAgent.includes('WallpaperEngine');

  const ANCHOR = {
    aspect: 16 / 9,
    stMoonX: 1697.05 / 3840,
    stMoonY: 1215.44 / 2160,
    stMoonRH: 314.03 / 2160,
    stWingX: 2630.0 / 3840,
    stWingY: 470.0 / 2160,
    // 望月星河实测月心（v3.5 全角色 1.132x 精确对齐 golden/eclipse 两帧）
    mrMoonX: 0.5080,
    mrMoonY: 0.4930,
    mrMoonRH: 0.1370,
    mrWingX: 0.2479,
    mrWingY: 0.1415
  };

  const FORMS = {
    starthread: {
      id: 'starthread', label: '银月', short: '银月', swatch: '#c9dcff',
      greetZh: '银丝轻抚 · 清昼', greetEn: 'STARTHREAD SILVER',
      moonCore: [228, 236, 254], moonShade: [54, 64, 88], haloRgb: [190, 214, 255],
      accentRgb: [204, 224, 255], accent2Rgb: [132, 166, 235], riverRgb: [196, 218, 255],
      eclipseAmount: 0.0, riverAlpha: 0.22, riverDir: 1, floatingAlpha: 0.22,
      wingAlpha: 0.88, silkAlpha: 0.96, mirrorDark: 0.0
    },
    moonriver: {
      id: 'moonriver', label: '黄金满月', short: '金月', swatch: '#ffd982',
      greetZh: '暮色星河 · 潮起', greetEn: 'MOONRIVER DUSK',
      moonCore: [255, 234, 178], moonShade: [112, 74, 48], haloRgb: [255, 216, 138],
      accentRgb: [255, 216, 146], accent2Rgb: [224, 96, 92], riverRgb: [255, 224, 162],
      eclipseAmount: 0.0, riverAlpha: 0.88, riverDir: 1, floatingAlpha: 1.0,
      wingAlpha: 0.94, silkAlpha: 0.56, mirrorDark: 0.0
    },
    crimson_eclipse: {
      id: 'crimson_eclipse', label: '绯红月蚀', short: '月蚀', swatch: '#ff4d36',
      greetZh: '绯红月蚀 · 逆潮', greetEn: 'CRIMSON ECLIPSE',
      moonCore: [255, 86, 44], moonShade: [14, 4, 8], haloRgb: [255, 62, 34],
      accentRgb: [255, 96, 68], accent2Rgb: [220, 26, 36], riverRgb: [255, 72, 48],
      eclipseAmount: 1.0, riverAlpha: 0.96, riverDir: -1, floatingAlpha: 0.94,
      wingAlpha: 0.84, silkAlpha: 0.65, mirrorDark: 0.12
    },
    starlight_mirror: {
      id: 'starlight_mirror', label: '星海暗镜', short: '暗镜', swatch: '#7ca2d6',
      greetZh: '静夜暗镜 · 栖月', greetEn: 'STARLIGHT MIRROR',
      moonCore: [182, 206, 240], moonShade: [28, 38, 60], haloRgb: [130, 168, 224],
      accentRgb: [148, 184, 236], accent2Rgb: [86, 122, 186], riverRgb: [142, 180, 240],
      eclipseAmount: 0.0, riverAlpha: 0.78, riverDir: 0.55, floatingAlpha: 0.66,
      wingAlpha: 0.45, silkAlpha: 0.52, mirrorDark: 0.85
    },
    aurora_dawn: {
      id: 'aurora_dawn', label: '破晓晨月', short: '晨月', swatch: '#f0b8df',
      greetZh: '破晓银潮 · 初醒', greetEn: 'AURORA DAWN',
      moonCore: [252, 226, 242], moonShade: [82, 62, 88], haloRgb: [244, 188, 226],
      accentRgb: [246, 198, 232], accent2Rgb: [182, 196, 255], riverRgb: [236, 198, 240],
      eclipseAmount: 0.0, riverAlpha: 0.56, riverDir: 0.85, floatingAlpha: 0.68,
      wingAlpha: 0.90, silkAlpha: 0.86, mirrorDark: 0.05
    }
  };
  const FORM_ORDER = ['starlight_mirror', 'aurora_dawn', 'starthread', 'moonriver', 'crimson_eclipse'];

  const FONT_CLOCK = {
    serif: '"Palatino Linotype", "Book Antiqua", Georgia, "Songti SC", "STSong", serif',
    light: '"Segoe UI Variable Display Light", "Segoe UI Light", "Microsoft YaHei UI Light", sans-serif',
    hand: '"Segoe Script", "Bradley Hand", "STKaiti", "KaiTi", serif',
    mono: '"Cascadia Mono", "Consolas", "SFMono-Regular", monospace'
  };
  const EN_MONTHS = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
  const EN_WEEKDAYS = ['S U N D A Y', 'M O N D A Y', 'T U E S D A Y', 'W E D N E S D A Y', 'T H U R S D A Y', 'F R I D A Y', 'S A T U R D A Y'];
  const ZH_WEEKDAYS = ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六'];

  // DOM
  const root = document.documentElement;
  const body = document.body;
  const sceneRig = document.getElementById('scene-rig');
  const bgMoonriver = document.getElementById('bg-moonriver');
  const bgMoonriverEclipse = document.getElementById('bg-moonriver-eclipse');
  const headOccMr = document.getElementById('head-occluder-mr');
  const mrGlCanvas = document.getElementById('mr-gl-canvas');
  const bgVideo = document.getElementById('bg-video');
  const handOverlay = document.getElementById('hand-overlay');

  const backCanvas = document.getElementById('back-canvas');
  const backCtx = backCanvas.getContext('2d', { alpha: true });
  const frontCanvas = document.getElementById('front-canvas');
  const frontCtx = frontCanvas.getContext('2d', { alpha: true });
  const vizCanvas = document.getElementById('viz-canvas');
  const vizCtx = vizCanvas.getContext('2d', { alpha: true });
  const miniCanvas = document.getElementById('mini-audio-canvas');
  const miniCtx = miniCanvas ? miniCanvas.getContext('2d', { alpha: true }) : null;

  const formBadgeDot = document.getElementById('form-badge-dot');
  const canvasBadgeName = document.getElementById('canvas-badge-name');
  const formBadgeText = document.getElementById('form-badge-text');
  const modeBadgeTag = document.getElementById('mode-badge-tag');
  const fpsBadge = document.getElementById('fps-badge');
  const fpsValue = document.getElementById('fps-value');

  const widgetRoot = document.getElementById('widget-root');
  const greetingText = document.getElementById('greeting-text');
  const greetingEn = document.getElementById('greeting-en');
  const widgetClock = document.getElementById('widget-clock');
  const clockHh = document.getElementById('clock-hh');
  const clockMm = document.getElementById('clock-mm');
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
  const mediaProgressFill = document.getElementById('media-progress-fill');

  const liquidDock = document.getElementById('liquid-dock');
  const dockDrawer = document.getElementById('dock-drawer');
  const btnDrawerToggle = document.getElementById('btn-drawer-toggle');
  const btnDrawerClose = document.getElementById('btn-drawer-close');
  const dockTimeLabel = document.getElementById('dock-time-label');
  const timelineReadout = document.getElementById('timeline-readout');
  const btnTimelineAuto = document.getElementById('btn-timeline-auto');
  const btnTimelineDemo = document.getElementById('btn-timeline-demo');
  const timelineTrack = document.getElementById('timeline-track');
  const timelineSegments = document.getElementById('timeline-segments');
  const timelineNeedle = document.getElementById('timeline-needle');
  const timelineNeedleLabel = document.getElementById('timeline-needle-label');
  const timelineLegend = document.getElementById('timeline-legend');
  const sliderMirror = document.getElementById('slider-mirror');
  const labelMirror = document.getElementById('label-mirror');

  const state = {
    canvasMode: 'auto_timeline',
    canvasArt: 'starthread_art',
    canvasAutoMinutes: 10,
    renderSource: 'layered',
    riverMotion: 'dynamic',      // dynamic | static（星海 WebGL 丝绸流淌）
    planetMotion: 'dynamic',     // dynamic | static（浮星公转 / 月球自转 / 羽环垂珠 / 微尘）
    qualityMode: 'ultra',
    formMode: 'auto_24h',
    manualForm: 'starthread',
    scrubHour: null,
    mirrorDepth: 72,
    showLiquidDock: true,
    fpsEnabled: false,
    hours: { starlight_mirror: 0, aurora_dawn: 5, starthread: 9, moonriver: 16, crimson_eclipse: 20 },

    moonSpinSpeed: 100,
    moonDragEnabled: true,
    doubleClickEclipse: true,
    sequentialRippleLight: true,
    starRiverSpeed: 100,
    fourOrbitStars: true,
    ribbonSway: true,
    wingHalos: true,
    wingHaloPearls: true,
    harpSound: true,
    mouseTrailEnabled: true,
    parallaxStrength: 90,

    ostTrack: 'lullaby',
    ostVolume: 32,
    ostAutoDuck: true,
    audioReactEnabled: true,
    audioBarEnabled: true,
    audioBarStyle: 'halo_dense',
    audioBarOpacity: 80,
    audioBarScale: 100,
    audioBarSensitivity: 1.35,
    audioWidgetBar: true,
    mediaCardEnabled: true,

    widgetEnabled: true,
    widgetX: 84, widgetY: 70, widgetZ: 0, widgetScale: 94, widgetOpacity: 96, widgetBackdrop: 'minimal',
    clockEnabled: true, clockLayout: 'inline', clock24h: true, clockSeconds: true, clockFont: 'serif', clockSize: 74,
    dateEnabled: true, dateFormat: 'en', weekEnabled: true, weekFormat: 'en_spaced',
    customTextEnabled: true, customText1: '哥伦比娅 · 星丝揽月', customText2: '倘若繁星能够流动，便随月汐入星河。',
    veilOpacity: 0,

    paused: false, fpsLimit: 60, externalPlaying: false, simAudio: !IN_WE
  };

  // 双向渐进月蚀状态机（null=跟随当前形态/时间轴，true=手动覆盖红月，false=手动覆盖正常月）
  let eclipseOverride = null;
  let eclipseProgress = 0.0;     // 0.0..1.0 实时平滑过渡进度
  let moonHoldActive = false;    // 是否正在长按月面
  let moonHoldTimer = 0;         // 按下后延时定时器
  let pointerIsDownInMoon = false;
  let lastMoonEclipseDrawn = -1;
  let forcedEclipseParam = null; // 仅用于 URL ?eclipse=0.52 验收预览

  function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function smoothstep(a, b, x) { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }

  let cAccent = '204,224,255', cRiver = '196,218,255', cHalo = '190,214,255', cLastKey = '';
  function refreshColorCache(b) {
    const key = `${b.accentRgb[0] >> 2}_${b.riverRgb[0] >> 2}_${b.eclipseAmount > 0.5 ? 1 : 0}`;
    if (key === cLastKey) return;
    cLastKey = key;
    cAccent = `${b.accentRgb[0] | 0},${b.accentRgb[1] | 0},${b.accentRgb[2] | 0}`;
    cRiver = `${b.riverRgb[0] | 0},${b.riverRgb[1] | 0},${b.riverRgb[2] | 0}`;
    cHalo = `${b.haloRgb[0] | 0},${b.haloRgb[1] | 0},${b.haloRgb[2] | 0}`;
  }

  // ---------- 舞台尺寸锁定 ----------
  let vw = window.innerWidth, vh = window.innerHeight;
  let rigW = vw, rigH = vh, rigOffX = 0, rigOffY = 0;
  let fxW = 1280, fxH = 720, fxScaleX = 1, fxScaleY = 1;

  function resizeStage() {
    vw = window.innerWidth; vh = window.innerHeight;
    const winAspect = vw / Math.max(1, vh);
    if (winAspect >= ANCHOR.aspect) { rigW = vw; rigH = vw / ANCHOR.aspect; }
    else { rigH = vh; rigW = vh * ANCHOR.aspect; }
    rigOffX = (vw - rigW) * 0.5; rigOffY = (vh - rigH) * 0.5;
    root.style.setProperty('--rig-w', `${rigW.toFixed(1)}px`);
    root.style.setProperty('--rig-h', `${rigH.toFixed(1)}px`);

    const maxW = state.qualityMode === 'balanced' ? 1280 : 1920;
    const maxH = state.qualityMode === 'balanced' ? 720 : 1080;
    const scale = Math.min(1, maxW / Math.max(1, rigW), maxH / Math.max(1, rigH));
    fxW = Math.max(1, Math.round(rigW * scale));
    fxH = Math.max(1, Math.round(rigH * scale));
    fxScaleX = fxW / rigW; fxScaleY = fxH / rigH;

    if (backCanvas.width !== fxW || backCanvas.height !== fxH) { backCanvas.width = fxW; backCanvas.height = fxH; }
    if (frontCanvas.width !== fxW || frontCanvas.height !== fxH) { frontCanvas.width = fxW; frontCanvas.height = fxH; }

    // WebGL 液态丝绸星河使用原生 HiDPI 分辨率（ultra 封顶 4K 3840x2160，balanced 封顶 2K 2560x1440）
    const glDpr = Math.min(window.devicePixelRatio || 1, 2);
    const glMaxW = state.qualityMode === 'balanced' ? 2560 : 3840;
    const glMaxH = state.qualityMode === 'balanced' ? 1440 : 2160;
    const glScale = Math.min(glDpr, glMaxW / Math.max(1, rigW), glMaxH / Math.max(1, rigH));
    const glW = Math.max(1, Math.round(rigW * glScale));
    const glH = Math.max(1, Math.round(rigH * glScale));
    if (mrGlCanvas.width !== glW || mrGlCanvas.height !== glH) { mrGlCanvas.width = glW; mrGlCanvas.height = glH; }
    if (gl) gl.viewport(0, 0, mrGlCanvas.width, mrGlCanvas.height);

    if (miniCtx) {
      const ratio = Math.min(2, window.devicePixelRatio || 1);
      const w = Math.round(210 * ratio), h = Math.round(22 * ratio);
      if (miniCanvas.width !== w || miniCanvas.height !== h) {
        miniCanvas.width = w; miniCanvas.height = h;
        miniCtx.setTransform(w / 210, 0, 0, h / 22, 0, 0);
      }
    }
    resizeSpectrum();
  }

  function resizeSpectrum() {
    const enabled = state.audioBarEnabled && state.audioReactEnabled && state.qualityMode !== 'eco';
    vizCanvas.style.display = enabled ? '' : 'none';
    if (!enabled) {
      if (vizCanvas.width !== 1 || vizCanvas.height !== 1) vizCanvas.width = vizCanvas.height = 1;
      return;
    }
    // Crop the backing store to the lunar halo, retaining the original viewport coordinates.
    const halo = state.audioBarStyle === 'halo_dense' || state.audioBarStyle === 'halo_ring';
    let x = 0, y = 0, w = vw, h = vh;
    if (halo) {
      const mr = activeCanvasId === 'moonriver_art';
      const cx = rigOffX + rigW * (mr ? ANCHOR.mrMoonX : ANCHOR.stMoonX);
      const cy = rigOffY + rigH * (mr ? ANCHOR.mrMoonY : ANCHOR.stMoonY);
      const r = rigH * (mr ? ANCHOR.mrMoonRH : ANCHOR.stMoonRH);
      const pad = r * (1.56 + 1.1 * 0.32) * clamp(state.audioBarScale, 50, 160) / 100 + 8;
      x = Math.max(0, Math.floor(cx - pad)); y = Math.max(0, Math.floor(cy - pad));
      w = Math.max(1, Math.min(vw, Math.ceil(cx + pad)) - x);
      h = Math.max(1, Math.min(vh, Math.ceil(cy + pad)) - y);
    }
    Object.assign(vizCanvas.style, {left:x+'px', top:y+'px', width:w+'px', height:h+'px'});
    const dpr = Math.min(window.devicePixelRatio || 1, state.qualityMode === 'balanced' ? 1 : halo ? 2 : 1.25);
    const pw = Math.max(1, Math.min(Math.round(w * dpr), 1920));
    const ph = Math.max(1, Math.min(Math.round(h * dpr), halo ? 1920 : 1080));
    if (vizCanvas.width !== pw || vizCanvas.height !== ph) { vizCanvas.width = pw; vizCanvas.height = ph; }
    const sx = pw / Math.max(w, 1), sy = ph / Math.max(h, 1);
    vizCtx.setTransform(sx, 0, 0, sy, -x * sx, -y * sy);
  }
  window.addEventListener('resize', resizeStage);

  // ---------- WebGL 1.0 液态丝绸流动银河 + 原画红绸微晃 + 渐进天文月蚀着色器 ----------
  let gl = null, glProg = null, glUniforms = {};
  let glTexGold = null, glTexEclipse = null, glTexMask = null;
  let glReadyCount = 0;

  const VERT_SRC = `
    attribute vec2 aPos;
    varying vec2 vUv;
    void main() {
      vUv = vec2(aPos.x * 0.5 + 0.5, 0.5 - aPos.y * 0.5);
      gl_Position = vec4(aPos, 0.0, 1.0);
    }
  `;

  const FRAG_SRC = `
    #ifdef GL_FRAGMENT_PRECISION_HIGH
    precision highp float;
    #else
    precision mediump float;
    #endif
    varying vec2 vUv;
    uniform sampler2D uTexGold;
    uniform sampler2D uTexEclipse;
    uniform sampler2D uMask;
    uniform float uTime;
    uniform float uFlowPhase;
    uniform float uEclipse;
    uniform float uFlowAmp;
    uniform float uRibbonSway;
    uniform float uMirrorDark;
    uniform float uBass;
    uniform vec2 uMouse;
    uniform float uMouseVel;
    uniform float uAspect;
    uniform vec2 uTexel;

    // 4-tap Contrast-Adaptive Sharpening (CAS), clamped to [mn, mx] for zero halo ringing
    vec3 sharpTex(sampler2D tex, vec2 uv, vec2 txl, float amt) {
      vec3 c = texture2D(tex, uv).rgb;
      vec3 n = texture2D(tex, clamp(uv + vec2(0.0, -txl.y), 0.0, 1.0)).rgb;
      vec3 s = texture2D(tex, clamp(uv + vec2(0.0,  txl.y), 0.0, 1.0)).rgb;
      vec3 w = texture2D(tex, clamp(uv + vec2(-txl.x, 0.0), 0.0, 1.0)).rgb;
      vec3 e = texture2D(tex, clamp(uv + vec2( txl.x, 0.0), 0.0, 1.0)).rgb;
      vec3 mn = min(c, min(min(n, s), min(w, e)));
      vec3 mx = max(c, max(max(n, s), max(w, e)));
      vec3 blur = (n + s + w + e) * 0.25;
      float contrast = clamp(length(mx - mn), 0.0, 1.0);
      float k = amt * (1.0 - contrast * 0.55);
      return clamp(c + (c - blur) * k, mn, mx);
    }

    vec3 sampleAdvected(sampler2D tex, vec2 uv, vec2 vel, float tPhase, float maskR, vec2 txl) {
      vec3 orig = sharpTex(tex, uv, txl, 0.34);
      if (maskR < 0.01 || dot(vel, vel) < 1e-10) {
        return orig;
      }
      // 亮度加权丝绸平流：仅让亮金/绯红主星河绸缎充分流淌，暗部星云与细星微动防糊零重影
      float origLum = dot(orig, vec3(0.299, 0.587, 0.114));
      float silkWeight = maskR * mix(0.22, 1.0, smoothstep(0.18, 0.58, origLum));
      vec2 effVel = vel * silkWeight;
      float sharpAmt = mix(0.34, 0.56, silkWeight);
      float p0 = fract(tPhase);
      float p1 = fract(tPhase + 0.5);
      float w = smoothstep(0.16, 0.84, abs(2.0 * p0 - 1.0));
      vec2 uv0 = clamp(uv - effVel * (p0 - 0.5), 0.0, 1.0);
      vec2 uv1 = clamp(uv - effVel * (p1 - 0.5), 0.0, 1.0);
      vec3 c0 = sharpTex(tex, uv0, txl, sharpAmt);
      vec3 c1 = sharpTex(tex, uv1, txl, sharpAmt);
      float crossMid = 4.0 * w * (1.0 - w);
      vec3 adv = mix(mix(c0, c1, w), max(c0, c1), 0.34 * crossMid);
      if (silkWeight > 0.99) return adv;
      return mix(orig, adv, silkWeight);
    }

    void main() {
      vec3 m = texture2D(uMask, vUv).rgb;
      float riverM = m.r;
      float ribM = m.g;
      float fingerM = m.b;

      // 1. 原画红绸微微晃动（仅作用于原图像素，绝无分家重影！）
      vec2 baseUv = vUv;
      if (ribM > 0.01 && uRibbonSway > 0.0) {
        float distM = length((vUv - uMouse) * vec2(uAspect, 1.0));
        float hover = exp(-distM * distM * 14.0) * (0.6 + uMouseVel * 2.5);
        float sway = (sin(uTime * 1.9 + vUv.x * 16.0) * 0.0022 + sin(uTime * 3.1 + vUv.x * 26.0) * 0.0012 * hover);
        baseUv.y += sway * ribM * uRibbonSway;
        baseUv.x += cos(uTime * 1.6 + vUv.y * 12.0) * 0.0014 * ribM * uRibbonSway * (0.4 + hover);
        baseUv = clamp(baseUv, 0.0, 1.0);
      }

      // 2. 低重影双相位液态丝绸星河平流（随月蚀进度平滑减速并逆流！）
      float flowDir = 1.0 - 2.0 * uEclipse;
      vec2 tang = normalize(vec2(0.82, -0.56));
      vec2 perp = vec2(-tang.y, tang.x);
      float silkWave = sin(dot(vUv, perp) * 28.0 - uTime * 1.35 * flowDir + vUv.x * 10.0) * 0.0038;
      vec2 dm = (vUv - uMouse) * vec2(uAspect, 1.0);
      float mDist = length(dm);
      float mWave = exp(-mDist * mDist * 22.0) * sin(mDist * 45.0 - uTime * 6.0) * 0.006 * clamp(uMouseVel * 1.8, 0.0, 1.2);
      vec2 advVel = (tang * (0.0095 * uFlowAmp * flowDir)) + perp * (silkWave * 0.48 + mWave) * (0.8 + uBass * 0.5);

      float ecCross = smoothstep(0.08, 0.92, uEclipse);
      vec3 col;
      if (ecCross <= 0.002) {
        vec3 colGold = sampleAdvected(uTexGold, baseUv, advVel, uFlowPhase, riverM, uTexel);
        float lumG = dot(colGold, vec3(0.299, 0.587, 0.114));
        float shimmer = (0.5 + 0.5 * sin(uTime * 2.8 + vUv.x * 36.0 - vUv.y * 28.0 * flowDir)) * smoothstep(0.35, 0.90, lumG);
        col = colGold + vec3(0.11, 0.085, 0.04) * shimmer * riverM * uFlowAmp;
      } else if (ecCross >= 0.998) {
        vec3 colEc = sampleAdvected(uTexEclipse, baseUv, advVel, uFlowPhase, riverM, uTexel);
        float lumE = dot(colEc, vec3(0.299, 0.587, 0.114));
        float shimmer = (0.5 + 0.5 * sin(uTime * 2.8 + vUv.x * 36.0 - vUv.y * 28.0 * flowDir)) * smoothstep(0.35, 0.90, lumE);
        col = colEc + vec3(0.14, 0.03, 0.02) * shimmer * riverM * uFlowAmp;
      } else {
        vec3 colGold = sampleAdvected(uTexGold, baseUv, advVel, uFlowPhase, riverM, uTexel);
        vec3 colEc = sampleAdvected(uTexEclipse, baseUv, advVel, uFlowPhase, riverM, uTexel);
        float lumG = dot(colGold, vec3(0.299, 0.587, 0.114));
        float shimmer = (0.5 + 0.5 * sin(uTime * 2.8 + vUv.x * 36.0 - vUv.y * 28.0 * flowDir)) * smoothstep(0.35, 0.90, lumG);
        colGold += vec3(0.11, 0.085, 0.04) * shimmer * riverM * uFlowAmp;
        colEc += vec3(0.14, 0.03, 0.02) * shimmer * riverM * uFlowAmp;
        col = mix(colGold, colEc, ecCross);
      }

      // 3. 渐进天文月蚀滑动阴影盘 + 炽烈绯红日冕（严格位于手指 fingerM 后方！）
      if (uEclipse > 0.005) {
        vec2 moonC = vec2(0.5080, 0.4930);
        vec2 p = (vUv - moonC) * vec2(uAspect, 1.0);
        float moonR = 0.1370;
        float dMoon = length(p);
        float onMoon = 1.0 - smoothstep(moonR - 0.005, moonR + 0.006, dMoon);

        // 阴影圆盘从右上斜向滑入覆盖月球（uEclipse 0->1），松手平滑退回！
        vec2 shadowOff = vec2(1.0, -0.45) * (1.0 - smoothstep(0.0, 1.0, uEclipse)) * (moonR * 2.25);
        float dSh = length(p - shadowOff);
        float inShadow = 1.0 - smoothstep(moonR * 0.92, moonR * 1.06, dSh);

        // 手指始终在月蚀阴影前方！平滑过渡至满蚀时淡出程序黑盘，还原原画完美指尖
        float behindHand = 1.0 - smoothstep(0.08, 0.55, fingerM);
        float transFade = 1.0 - smoothstep(0.74, 0.96, uEclipse);
        float shadowAlpha = onMoon * inShadow * behindHand * smoothstep(0.0, 0.25, uEclipse) * transFade;

        // 过渡期阴影核心深暗带一丝血色边缘
        vec3 ecCore = vec3(0.03, 0.006, 0.012);
        col = mix(col, ecCore, shadowAlpha * 0.94);

        // 月蚀火冕边锋（过渡期炽亮滑动，满蚀后仅保留轻微呼吸光晕不遮挡原画）
        float ang = atan(p.y, p.x);
        float flicker = 0.88 + 0.08 * sin(ang * 3.0 + uTime * 2.1) + 0.05 * sin(ang * 7.0 - uTime * 3.2) + 0.03 * cos(ang * 13.0 + uTime * 4.1);
        float rimBand = exp(-pow((dMoon - moonR * 1.02) / 0.014, 2.0)) * smoothstep(0.15, 0.85, uEclipse) * flicker;
        float shRim = exp(-pow((dSh - moonR * 0.99) / 0.011, 2.0)) * onMoon * (1.0 - smoothstep(0.86, 1.0, uEclipse));
        float coronaMix = mix(0.16, 1.0, transFade);
        vec3 coronaCol = vec3(1.0, 0.30, 0.08) * (rimBand * 0.92 * coronaMix + shRim * 0.80 * transFade) + vec3(1.0, 0.74, 0.28) * rimBand * rimBand * 0.48 * coronaMix;
        col += coronaCol * behindHand;
      }

      // 4. 星海渐透暗镜
      if (uMirrorDark > 0.01) {
        col = mix(col, col * vec3(0.32, 0.40, 0.58), uMirrorDark);
      }

      gl_FragColor = vec4(col, 1.0);
    }
  `;

  function compileShader(type, src) {
    const sh = gl.createShader(type);
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
      console.warn('WebGL shader error:', gl.getShaderInfoLog(sh));
      return null;
    }
    return sh;
  }

  function loadGlTexture(url, cb) {
    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 255]));
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
      glReadyCount++;
      if (glReadyCount >= 3) body.dataset.gl = 'ready';
      if (cb) cb();
    };
    img.src = url;
    return tex;
  }

  let glInitialized = false;
  function initMoonriverWebGL() {
    if (glInitialized || state.renderSource === 'video' || state.qualityMode === 'eco') return;
    glInitialized = true;
    try {
      gl = mrGlCanvas.getContext('webgl', { alpha: false, antialias: false, depth: false, preserveDrawingBuffer: q.has('capture') });
      if (!gl) return;
      const vs = compileShader(gl.VERTEX_SHADER, VERT_SRC);
      const fs = compileShader(gl.FRAGMENT_SHADER, FRAG_SRC);
      if (!vs || !fs) { gl = null; return; }
      glProg = gl.createProgram();
      gl.attachShader(glProg, vs);
      gl.attachShader(glProg, fs);
      gl.linkProgram(glProg);
      if (!gl.getProgramParameter(glProg, gl.LINK_STATUS)) { gl = null; return; }
      gl.useProgram(glProg);

      const buf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
      const loc = gl.getAttribLocation(glProg, 'aPos');
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

      for (const name of ['uTexGold', 'uTexEclipse', 'uMask', 'uTime', 'uFlowPhase', 'uEclipse', 'uFlowAmp', 'uRibbonSway', 'uMirrorDark', 'uBass', 'uMouse', 'uMouseVel', 'uAspect', 'uTexel']) {
        glUniforms[name] = gl.getUniformLocation(glProg, name);
      }
      gl.uniform1i(glUniforms.uTexGold, 0);
      gl.uniform1i(glUniforms.uTexEclipse, 1);
      gl.uniform1i(glUniforms.uMask, 2);

      glTexGold = loadGlTexture('assets/bg_moonriver_4k.webp');
      glTexEclipse = loadGlTexture('assets/bg_moonriver_eclipse_4k.webp');
      glTexMask = loadGlTexture('assets/mr_flow_mask.webp');
      gl.viewport(0, 0, mrGlCanvas.width, mrGlCanvas.height);
    } catch (_) {
      gl = null;
    }
  }

  let mrLoaded = false;
  let videoAttached = false;
  function ensureMoonriverAssets() {
    if (state.renderSource === 'video') return;
    if (mrLoaded) { if (state.riverMotion === 'dynamic') initMoonriverWebGL(); return; }
    mrLoaded = true;
    bgMoonriver.src = bgMoonriver.dataset.src;
    bgMoonriverEclipse.src = bgMoonriverEclipse.dataset.src;
    headOccMr.src = headOccMr.dataset.src;
    if (state.riverMotion === 'dynamic') initMoonriverWebGL();
  }
  function ensureVideoAttached() {
    if (videoAttached) return;
    videoAttached = true; bgVideo.src = 'assets/video.webm'; bgVideo.load();
  }

  // ---------- 实拍纹理行星 / 土星环行星 / 发光波纹倒影精灵（彻底消灭白点与灰饼！） ----------
  function makeGlowSprite(rgb, size) {
    const c = document.createElement('canvas'); c.width = size; c.height = size;
    const g = c.getContext('2d'); const r = size * 0.5;
    const grad = g.createRadialGradient(r, r, 0, r, r, r);
    grad.addColorStop(0, `rgba(${rgb},1)`);
    grad.addColorStop(0.24, `rgba(${rgb},0.56)`);
    grad.addColorStop(0.58, `rgba(${rgb},0.12)`);
    grad.addColorStop(1, `rgba(${rgb},0)`);
    g.fillStyle = grad; g.fillRect(0, 0, size, size);
    return c;
  }

  function makeStar4Sprite(rgb, size) {
    const c = document.createElement('canvas'); c.width = size; c.height = size;
    const g = c.getContext('2d'); const mid = size * 0.5;
    const glow = g.createRadialGradient(mid, mid, 0, mid, mid, mid * 0.88);
    glow.addColorStop(0, `rgba(${rgb},0.74)`); glow.addColorStop(1, `rgba(${rgb},0)`);
    g.fillStyle = glow; g.fillRect(0, 0, size, size);
    g.fillStyle = 'rgba(255,255,255,0.96)';
    g.beginPath(); const r = mid * 0.74;
    g.moveTo(mid, mid - r); g.quadraticCurveTo(mid, mid, mid + r, mid);
    g.quadraticCurveTo(mid, mid, mid, mid + r); g.quadraticCurveTo(mid, mid, mid - r, mid);
    g.quadraticCurveTo(mid, mid, mid, mid - r); g.closePath(); g.fill();
    return c;
  }

  // 波纹状液面高光倒影（加法叠加，彻底消灭死板灰色椭圆！）
  function makeRippleReflSprite(rgb) {
    const w = 96, h = 48;
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const g = c.getContext('2d');
    g.lineCap = 'round';
    const bands = [
      { y: 6, hw: 34, lw: 3.2, a: 0.72 },
      { y: 13, hw: 28, lw: 2.6, a: 0.56 },
      { y: 20, hw: 22, lw: 2.0, a: 0.42 },
      { y: 27, hw: 17, lw: 1.6, a: 0.30 },
      { y: 34, hw: 12, lw: 1.3, a: 0.20 },
      { y: 40, hw: 7, lw: 1.0, a: 0.12 }
    ];
    for (const b of bands) {
      const grad = g.createLinearGradient(w * 0.5 - b.hw, b.y, w * 0.5 + b.hw, b.y);
      grad.addColorStop(0, `rgba(${rgb},0)`);
      grad.addColorStop(0.5, `rgba(255,250,240,${b.a})`);
      grad.addColorStop(1, `rgba(${rgb},0)`);
      g.strokeStyle = grad; g.lineWidth = b.lw;
      g.beginPath();
      g.moveTo(w * 0.5 - b.hw, b.y + 0.8);
      g.quadraticCurveTo(w * 0.5, b.y - 1.2, w * 0.5 + b.hw, b.y + 0.6);
      g.stroke();
    }
    return c;
  }

  function makeCalligraphicHalo(rgb, isOuter) {
    const size = 512;
    const c = document.createElement('canvas'); c.width = size; c.height = size;
    const g = c.getContext('2d'); const cx = size * 0.5, cy = size * 0.5, baseR = isOuter ? 214 : 182;
    g.beginPath(); g.arc(cx, cy, baseR, 0, Math.PI * 2);
    g.strokeStyle = `rgba(${rgb},0.22)`; g.lineWidth = 1.0; g.stroke();
    const arcs = isOuter ? [[0.2, 1.85, 3.6], [2.4, 3.65, 2.5], [4.1, 5.75, 3.2]] : [[0.8, 2.35, 3.4], [3.1, 4.55, 2.6], [5.0, 6.05, 2.8]];
    for (const [a0, a1, maxW] of arcs) {
      for (let i = 0; i < 40; i++) {
        const t0 = i / 40, t1 = (i + 1) / 40, env = Math.sin(t0 * Math.PI);
        g.beginPath(); g.arc(cx, cy, baseR, lerp(a0, a1, t0), lerp(a0, a1, t1)); g.lineCap = 'round';
        g.strokeStyle = `rgba(${rgb},${(0.18 + env * 0.62).toFixed(2)})`; g.lineWidth = 0.7 + env * maxW * 1.9; g.stroke();
        if (env > 0.35) { g.strokeStyle = `rgba(255,250,238,${(env * 0.72).toFixed(2)})`; g.lineWidth = 0.6 + env * maxW * 0.55; g.stroke(); }
      }
      const am = (a0 + a1) * 0.5, sx = cx + Math.cos(am) * baseR, sy = cy + Math.sin(am) * baseR;
      const sg = g.createRadialGradient(sx, sy, 0, sx, sy, 14);
      sg.addColorStop(0, 'rgba(255,255,255,0.95)'); sg.addColorStop(0.35, `rgba(${rgb},0.6)`); sg.addColorStop(1, `rgba(${rgb},0)`);
      g.fillStyle = sg; g.fillRect(sx - 14, sy - 14, 28, 28);
    }
    return c;
  }

  const sprites = {
    glowGold: makeGlowSprite('255,214,132', 128),
    glowSilver: makeGlowSprite('194,220,255', 128),
    glowCrimson: makeGlowSprite('255,68,42', 128),
    glowDawn: makeGlowSprite('246,196,232', 128),
    starWhite: makeStar4Sprite('255,255,255', 32),
    starGold: makeStar4Sprite('255,226,158', 32),
    starCrimson: makeStar4Sprite('255,108,78', 32),
    reflGold: makeRippleReflSprite('255,216,138'),
    reflCrimson: makeRippleReflSprite('255,82,46'),
    reflSilver: makeRippleReflSprite('196,220,255'),
    haloGoldOut: makeCalligraphicHalo('255,222,148', true),
    haloGoldIn: makeCalligraphicHalo('255,232,174', false),
    haloSilverOut: makeCalligraphicHalo('196,220,255', true),
    haloSilverIn: makeCalligraphicHalo('220,236,255', false),
    haloCrimsonOut: makeCalligraphicHalo('255,86,56', true),
    haloCrimsonIn: makeCalligraphicHalo('255,126,84', false),
    // 启动后由真实 moon_albedo.webp 球面投影生成（先置空，纹理加载完成即刻填充）
    planets: { gold: [], crimson: [], silver: [] },
    saturn: { gold: null, crimson: null, silver: null }
  };

  function buildTexturedPlanetSprite(albedo, aw, ah, lonOff, coreRgb, shadeRgb, rimRgb, withRings) {
    const size = 128;
    const c = document.createElement('canvas'); c.width = size; c.height = size;
    const g = c.getContext('2d');
    const cx = size * 0.5, cy = size * 0.5;
    const R = withRings ? 24 : 34;

    // 外发光晕
    const halo = g.createRadialGradient(cx, cy, R * 0.65, cx, cy, size * 0.49);
    halo.addColorStop(0, `rgba(${rimRgb},0.72)`);
    halo.addColorStop(0.45, `rgba(${coreRgb},0.28)`);
    halo.addColorStop(1, `rgba(${coreRgb},0)`);
    g.fillStyle = halo; g.fillRect(0, 0, size, size);

    // 若带土星环：先画后半环
    const drawRingHalf = (isFront) => {
      g.save(); g.translate(cx, cy); g.rotate(-0.44);
      const s = isFront ? 0 : Math.PI, e = isFront ? Math.PI : Math.PI * 2;
      g.beginPath(); g.ellipse(0, 0, 50, 13, 0, s, e);
      g.strokeStyle = `rgba(${rimRgb},${isFront ? 0.88 : 0.46})`; g.lineWidth = 4.6; g.stroke();
      g.beginPath(); g.ellipse(0, 0, 42, 10.6, 0, s, e);
      g.strokeStyle = `rgba(255,248,234,${isFront ? 0.82 : 0.34})`; g.lineWidth = 1.6; g.stroke();
      g.beginPath(); g.ellipse(0, 0, 54, 14.2, 0, s, e);
      g.strokeStyle = `rgba(${coreRgb},${isFront ? 0.44 : 0.20})`; g.lineWidth = 1.3; g.stroke();
      g.restore();
    };
    if (withRings) drawRingHalf(false);

    // 真实月壤球面投影（环形山/月海纹理/立体阴影/炽亮边缘）
    const pCanvas = document.createElement('canvas');
    const pd = R * 2 + 4; pCanvas.width = pd; pCanvas.height = pd;
    const pg = pCanvas.getContext('2d');
    const id = pg.createImageData(pd, pd);
    const d = id.data;
    const half = pd * 0.5;
    for (let y = 0; y < pd; y++) {
      const dy = (y + 0.5 - half) / R;
      for (let x = 0; x < pd; x++) {
        const dx = (x + 0.5 - half) / R;
        const d2 = dx * dx + dy * dy, dist = Math.sqrt(d2);
        const aa = clamp((1 - dist) * R + 0.5, 0, 1);
        if (aa <= 0) continue;
        const z = dist < 1 ? Math.sqrt(1 - d2) : 0;
        const u = ((Math.atan2(dx, Math.max(0.0001, z)) / (Math.PI * 2) + 0.5 + lonOff) % 1 + 1) % 1;
        const v = clamp(Math.asin(clamp(dy, -1, 1)) / Math.PI + 0.5, 0.01, 0.99);
        const alb = albedo ? albedo[((v * (ah - 1)) | 0) * aw + ((u * (aw - 1)) | 0)] / 255 : 0.65;
        // 左上受光 + 右下月海暗面 + 炽亮边缘晕（对齐 1 (1).png！）
        const ndl = clamp((dx * -0.42 + dy * -0.32 + z * 0.85) * 0.78 + 0.32, 0.08, 1.0);
        const rim = Math.pow(clamp(1 - z, 0, 1), 2.8);
        const craterLit = clamp(Math.pow(alb, 0.88) * (0.45 + 0.88 * ndl) * 1.15, 0, 1.35);
        const p4 = (y * pd + x) * 4;
        d[p4] = clamp(lerp(shadeRgb[0], coreRgb[0], craterLit) + rimRgb[0] * rim * 0.78, 0, 255) | 0;
        d[p4 + 1] = clamp(lerp(shadeRgb[1], coreRgb[1], craterLit) + rimRgb[1] * rim * 0.74, 0, 255) | 0;
        d[p4 + 2] = clamp(lerp(shadeRgb[2], coreRgb[2], craterLit) + rimRgb[2] * rim * 0.68, 0, 255) | 0;
        d[p4 + 3] = (aa * 255) | 0;
      }
    }
    pg.putImageData(id, 0, 0);
    g.drawImage(pCanvas, cx - half, cy - half);

    if (withRings) drawRingHalf(true);
    return c;
  }

  function rebuildAllPlanetSprites(albedo, aw, ah) {
    sprites.planets.gold = [
      buildTexturedPlanetSprite(albedo, aw, ah, 0.12, [255, 224, 152], [110, 72, 46], [255, 238, 186], false),
      buildTexturedPlanetSprite(albedo, aw, ah, 0.54, [246, 206, 138], [88, 62, 54], [255, 228, 168], false)
    ];
    sprites.saturn.gold = buildTexturedPlanetSprite(albedo, aw, ah, 0.33, [248, 212, 146], [104, 68, 48], [255, 232, 174], true);

    sprites.planets.crimson = [
      buildTexturedPlanetSprite(albedo, aw, ah, 0.18, [255, 118, 66], [42, 12, 14], [255, 92, 48], false),
      buildTexturedPlanetSprite(albedo, aw, ah, 0.62, [255, 92, 52], [28, 8, 12], [255, 136, 72], false)
    ];
    sprites.saturn.crimson = buildTexturedPlanetSprite(albedo, aw, ah, 0.41, [255, 108, 62], [38, 12, 16], [255, 118, 64], true);

    sprites.planets.silver = [
      buildTexturedPlanetSprite(albedo, aw, ah, 0.08, [224, 236, 255], [54, 68, 96], [218, 234, 255], false),
      buildTexturedPlanetSprite(albedo, aw, ah, 0.48, [202, 222, 252], [44, 58, 88], [235, 244, 255], false)
    ];
    sprites.saturn.silver = buildTexturedPlanetSprite(albedo, aw, ah, 0.72, [214, 228, 255], [52, 66, 98], [224, 238, 255], true);
  }

  // ---------- 3D 球面月球（星丝揽月专属，160x160 LUT） ----------
  const MOON_TEX_SIZE = 160;
  const moonOff = document.createElement('canvas');
  moonOff.width = MOON_TEX_SIZE; moonOff.height = MOON_TEX_SIZE;
  const moonOffCtx = moonOff.getContext('2d');
  const moonImgData = moonOffCtx.createImageData(MOON_TEX_SIZE, MOON_TEX_SIZE);
  let albedoBuf = null, albedoW = 512, albedoH = 256;
  const N_PIX = MOON_TEX_SIZE * MOON_TEX_SIZE;
  const lutInside = new Uint8Array(N_PIX);
  const lutNX = new Float32Array(N_PIX), lutNY = new Float32Array(N_PIX), lutNZ = new Float32Array(N_PIX);
  const lutU = new Float32Array(N_PIX), lutV = new Float32Array(N_PIX);
  const lutEdge = new Float32Array(N_PIX), lutRim = new Float32Array(N_PIX), lutAA = new Float32Array(N_PIX);

  (function buildMoonLUT() {
    const r = MOON_TEX_SIZE * 0.455, half = MOON_TEX_SIZE * 0.5;
    for (let y = 0; y < MOON_TEX_SIZE; y++) {
      const dy = (y + 0.5 - half) / r;
      for (let x = 0; x < MOON_TEX_SIZE; x++) {
        const dx = (x + 0.5 - half) / r, idx = y * MOON_TEX_SIZE + x;
        const d2 = dx * dx + dy * dy, d = Math.sqrt(d2);
        const aa = clamp((1 - d) * r + 0.5, 0, 1);
        if (aa <= 0) continue;
        lutInside[idx] = 1; lutAA[idx] = aa;
        const z = d < 1 ? Math.sqrt(1 - d2) : 0;
        lutNX[idx] = dx; lutNY[idx] = dy; lutNZ[idx] = z;
        lutU[idx] = Math.atan2(dx, Math.max(0.0001, z)) / (Math.PI * 2) + 0.5;
        lutV[idx] = Math.asin(clamp(dy, -1, 1)) / Math.PI + 0.5;
        lutEdge[idx] = Math.pow(clamp(1 - z, 0, 1), 2.2);
        lutRim[idx] = Math.pow(clamp(1 - z, 0, 1), 4.0);
      }
    }
  })();

  // 先用默认回退纹理构建，待 moon_albedo.webp 加载完毕瞬间替换为真实月球表面纹理！
  rebuildAllPlanetSprites(null, 0, 0);
  const moonTexImg = new Image();
  moonTexImg.src = 'assets/moon_albedo.webp';
  moonTexImg.onload = () => {
    const tmp = document.createElement('canvas'); tmp.width = albedoW; tmp.height = albedoH;
    const tg = tmp.getContext('2d'); tg.drawImage(moonTexImg, 0, 0, albedoW, albedoH);
    let px;
    try {
      px = tg.getImageData(0, 0, albedoW, albedoH).data;
    } catch (err) {
      // Some file:// hosts prevent canvas readback. Keep the prebuilt moon sprites.
      if (err.name === 'SecurityError') return;
      throw err;
    }
    albedoBuf = new Uint8Array(albedoW * albedoH);
    for (let i = 0; i < albedoW * albedoH; i++) albedoBuf[i] = px[i * 4];
    rebuildAllPlanetSprites(albedoBuf, albedoW, albedoH);
    moonNeedsRedraw = true;
  };

  let moonLon = 0.12, moonLat = 0.04, moonVelLon = 0, moonDragging = false, moonNeedsRedraw = true, lastMoonDrawMs = 0;
  let lastPtrX = 0, lastPtrY = 0, ptrDownX = 0, ptrDownY = 0, ptrDownTime = 0, lastTapTime = 0, armTapPulse = 0;

  function renderMoonSphere(b, audioMid, nowMs) {
    const ec = clamp(eclipseProgress, 0, 1);
    const ecChanging = Math.abs(ec - lastMoonEclipseDrawn) > 0.004;
    if (!moonDragging && !moonNeedsRedraw && !ecChanging && nowMs - lastMoonDrawMs < 50) return;
    lastMoonDrawMs = nowMs; moonNeedsRedraw = false; lastMoonEclipseDrawn = ec;

    const d = moonImgData.data;
    const cR = b.moonCore[0], cG = b.moonCore[1], cB = b.moonCore[2];
    const sR = b.moonShade[0], sG = b.moonShade[1], sB = b.moonShade[2];
    const hR = b.haloRgb[0], hG = b.haloRgb[1], hB = b.haloRgb[2];
    const lonShift = ((moonLon % 1) + 1) % 1, latShift = Math.sin(moonLat) * 0.14;
    const boost = 1 + audioMid * 0.25;
    const occX = (1 - smoothstep(0, 1, ec)) * 1.95, occY = -(1 - smoothstep(0, 1, ec)) * 0.92, occR = 0.95;
    const half = MOON_TEX_SIZE * 0.5, rad = MOON_TEX_SIZE * 0.455;

    for (let y = 0; y < MOON_TEX_SIZE; y++) {
      const nyBase = (y + 0.5 - half) / rad;
      for (let x = 0; x < MOON_TEX_SIZE; x++) {
        const idx = y * MOON_TEX_SIZE + x, p4 = idx * 4;
        if (!lutInside[idx]) { d[p4 + 3] = 0; continue; }
        const nx = lutNX[idx], ny = lutNY[idx], nz = lutNZ[idx];
        let alb = 0.62;
        if (albedoBuf) {
          alb = albedoBuf[(clamp(lutV[idx] + latShift, 0.01, 0.99) * (albedoH - 1) | 0) * albedoW + (((lutU[idx] + lonShift) % 1) * (albedoW - 1) | 0)] / 255;
        }
        const ndl = clamp((nx * -0.34 + ny * 0.56 + nz * 0.75) * 0.68 + 0.46, 0.05, 1);
        const lit = clamp((alb * 0.68 + 0.32) * (0.42 + 0.85 * ndl) * boost, 0, 1.32);
        const rim = lutRim[idx], edge = lutEdge[idx];
        let r = lerp(sR, cR, clamp(lit, 0, 1)) + hR * (rim * 0.7 + edge * 0.16);
        let g = lerp(sG, cG, clamp(lit, 0, 1)) + hG * (rim * 0.7 + edge * 0.16);
        let bl = lerp(sB, cB, clamp(lit, 0, 1)) + hB * (rim * 0.7 + edge * 0.16);
        if (ec > 0.01) {
          const nxBase = (x + 0.5 - half) / rad;
          const od = Math.hypot(nxBase - occX, nyBase - occY);
          const mask = clamp((od - occR + 0.05) / 0.11, 0, 1);
          const corona = Math.exp(-Math.pow((od - occR) * 12, 2)) * ec;
          const core = 1 - ec * (1 - mask);
          r = r * core + 8 * ec * (1 - mask) + 290 * corona + 255 * rim * ec * 0.85;
          g = g * core + 2 * ec * (1 - mask) + 92 * corona + 68 * rim * ec * 0.55;
          bl = bl * core + 6 * ec * (1 - mask) + 36 * corona + 24 * rim * ec * 0.3;
        }
        d[p4] = r > 255 ? 255 : r < 0 ? 0 : r | 0;
        d[p4 + 1] = g > 255 ? 255 : g < 0 ? 0 : g | 0;
        d[p4 + 2] = bl > 255 ? 255 : bl < 0 ? 0 : bl | 0;
        d[p4 + 3] = (lutAA[idx] * 255) | 0;
      }
    }
    moonOffCtx.putImageData(moonImgData, 0, 0);
  }

  // ---------- 粒子池与四轨浮星（27 颗真实质感行星 + 4 颗土星环） ----------
  const RIVER_MAX = 96;
  const riverBuf = new Float32Array(RIVER_MAX * 7);
  for (let i = 0; i < RIVER_MAX; i++) {
    const o = i * 7;
    riverBuf[o] = Math.random(); riverBuf[o + 1] = (Math.random() - 0.5) * 2;
    riverBuf[o + 2] = Math.pow(Math.random(), 0.72); riverBuf[o + 3] = 0.018 + Math.random() * 0.04;
    riverBuf[o + 4] = 0.75 + Math.random() * 2.0; riverBuf[o + 5] = Math.random() * Math.PI * 2;
    riverBuf[o + 6] = Math.random() < 0.22 ? 1 : 0;
  }
  const DUST_MAX = 40;
  const dustBuf = new Float32Array(DUST_MAX * 6);
  for (let i = 0; i < DUST_MAX; i++) {
    const o = i * 6;
    dustBuf[o] = Math.random(); dustBuf[o + 1] = Math.random();
    dustBuf[o + 2] = (Math.random() - 0.5) * 0.007; dustBuf[o + 3] = -0.003 - Math.random() * 0.006;
    dustBuf[o + 4] = 0.8 + Math.random() * 1.8; dustBuf[o + 5] = Math.random() * Math.PI * 2;
  }

  // 27 颗四轨浮星：突出 6 颗高细节前景主星（含 4 颗土星环行星）+ 远景微光浮星
  const floatingStars = [];
  (function initFloatingStars() {
    const counts = [5, 7, 8, 7];
    const rxList = [0.22, 0.31, 0.40, 0.48];
    const ryList = [0.056, 0.082, 0.110, 0.136];
    const spdList = [0.16, -0.115, 0.085, -0.062];
    let idx = 0;
    for (let t = 0; t < 4; t++) {
      for (let i = 0; i < counts[t]; i++) {
        const isSaturn = (idx === 6 || idx === 13 || idx === 19 || idx === 25);
        const isHero = isSaturn || (idx === 3 || idx === 10 || idx === 16 || idx === 22);
        floatingStars.push({
          track: t, angle: (i / counts[t]) * Math.PI * 2 + t * 0.65,
          rx: rxList[t], ry: ryList[t], speed: spdList[t] * (0.9 + Math.random() * 0.2),
          size: isSaturn ? 0.036 : isHero ? 0.025 + Math.random() * 0.009 : 0.011 + Math.random() * 0.006,
          variant: idx % 2,
          isSaturn, isHero,
          lit: 0, bounce: 0, sx: 0, sy: 0
        });
        idx++;
      }
    }
  })();

  const haloPearls = [
    { a: 1.72, len: 0.045, phase: 0.2, ang: 0, vel: 0 },
    { a: 1.96, len: 0.068, phase: 1.1, ang: 0, vel: 0 },
    { a: 2.22, len: 0.052, phase: 2.3, ang: 0, vel: 0 },
    { a: 2.48, len: 0.078, phase: 3.1, ang: 0, vel: 0 },
    { a: 2.74, len: 0.048, phase: 4.0, ang: 0, vel: 0 },
    { a: 3.00, len: 0.060, phase: 5.2, ang: 0, vel: 0 }
  ];
  const silkStrings = [
    { rx: 0.235, ry: 0.062, rot: -0.34, vib: 0, vibVel: 0, phase: 0 },
    { rx: 0.305, ry: 0.088, rot: -0.44, vib: 0, vibVel: 0, phase: 1.5 },
    { rx: 0.375, ry: 0.118, rot: -0.52, vib: 0, vibVel: 0, phase: 2.9 },
    { rx: 0.445, ry: 0.146, rot: -0.58, vib: 0, vibVel: 0, phase: 4.1 }
  ];

  const ripples = [];
  const trail = [];
  let cursorX = 0.5, cursorY = 0.5, cursorVX = 0, cursorVY = 0, smoothParX = 0, smoothParY = 0;
  let lastHarpTime = 0, riverFlowPhase = 0;

  // ---------- 音频与竖琴 ----------
  const OST_URLS = { lullaby: 'assets/audio/lullaby.ogg', tides: 'assets/audio/tides.ogg', columbina_bgm: 'assets/audio/columbina_bgm.ogg' };
  const ostAudio = new Audio(); ostAudio.loop = true; ostAudio.preload = 'none';
  let currentOstKey = '';
  const harpAudios = Array.from({ length: 8 }, (_, i) => { const a = new Audio(`assets/audio/harp_${i}.ogg`); a.preload = 'none'; return a; });
  function syncOstPlayback() {
    const key = state.ostTrack;
    if (key === 'off' || state.paused || document.hidden) { ostAudio.pause(); return; }
    if (currentOstKey !== key) { currentOstKey = key; ostAudio.src = OST_URLS[key]; ostAudio.load(); }
    ostAudio.volume = clamp((state.ostVolume / 100) * (state.ostAutoDuck && state.externalPlaying ? 0.08 : 1), 0, 1);
    ostAudio.play().catch(() => {});
  }
  function playHarpPluck(idx) {
    if (!state.harpSound || (state.ostAutoDuck && state.externalPlaying)) return;
    const now = performance.now(); if (now - lastHarpTime < 140) return; lastHarpTime = now;
    try { const a = harpAudios[Math.abs(idx) % 8]; a.volume = clamp((state.ostVolume / 100) * 0.5 + 0.1, 0.05, 0.5); a.currentTime = 0; a.play().catch(() => {}); } catch (_) {}
  }

  const NUM_BARS = 48, smoothBins = new Float32Array(NUM_BARS), rawBins = new Float32Array(NUM_BARS);
  let audioBass = 0, audioMid = 0, audioTreble = 0, hasRealAudio = false, lastRealAudioMs = 0;
  if (typeof window.wallpaperRegisterAudioListener === 'function') {
    window.wallpaperRegisterAudioListener((arr) => {
      if (!arr || arr.length < 64) return;
      hasRealAudio = true; lastRealAudioMs = performance.now();
      const half = arr.length >> 1, sens = clamp(state.audioBarSensitivity, 0.4, 3);
      let bs = 0, ms = 0, ts = 0;
      for (let i = 0; i < NUM_BARS; i++) {
        const si = Math.floor((i / NUM_BARS) * Math.min(half, 60));
        rawBins[i] = clamp(((arr[si] + (arr[si + half] || 0)) * 0.5) * (i < 6 ? 0.95 : i < 24 ? 1.48 : 1.72) * sens, 0, 1.25);
        if (i < 8) bs += rawBins[i]; else if (i < 26) ms += rawBins[i]; else ts += rawBins[i];
      }
      audioBass = lerp(audioBass, clamp(bs / 8, 0, 1.2), 0.28);
      audioMid = lerp(audioMid, clamp(ms / 18, 0, 1.2), 0.28);
      audioTreble = lerp(audioTreble, clamp(ts / 22, 0, 1.2), 0.30);
    });
  }
  function updateAudioBins(tSec) {
    if (!state.audioReactEnabled && !state.audioBarEnabled && !state.audioWidgetBar) return;
    if (state.simAudio && (!hasRealAudio || performance.now() - lastRealAudioMs > 2500)) {
      let b = 0, m = 0, tr = 0;
      for (let i = 0; i < NUM_BARS; i++) {
        const f = i / NUM_BARS;
        rawBins[i] = Math.max(0, Math.sin(tSec * 2.1 + f * 9.2) * 0.30 + Math.sin(tSec * 3.7 - f * 15) * 0.18 + 0.22) * (1 - f * 0.42) * clamp(state.audioBarSensitivity * 0.72, 0.35, 1.2);
        if (i < 8) b += rawBins[i]; else if (i < 26) m += rawBins[i]; else tr += rawBins[i];
      }
      audioBass = lerp(audioBass, b / 8, 0.14); audioMid = lerp(audioMid, m / 18, 0.14); audioTreble = lerp(audioTreble, tr / 22, 0.16);
    }
    for (let i = 0; i < NUM_BARS; i++) smoothBins[i] += (rawBins[i] - smoothBins[i]) * (rawBins[i] > smoothBins[i] ? 0.32 : 0.12);
  }
  function sampleFreq(t) {
    const pos = clamp(t, 0, 1) * (NUM_BARS - 1), i0 = pos | 0;
    return smoothBins[i0] + (smoothBins[Math.min(NUM_BARS - 1, i0 + 1)] - smoothBins[i0]) * (pos - i0);
  }

  // ---------- 24h 时间轴 & 双画卷 ----------
  function getSortedSchedule() {
    return FORM_ORDER.map((id) => ({ id, start: clamp(Number(state.hours[id] ?? 0), 0, 23.99) })).sort((a, b) => a.start - b.start);
  }
  function resolveFormAtHour(hour) {
    const h = ((hour % 24) + 24) % 24, sched = getSortedSchedule();
    let chosen = sched[sched.length - 1].id;
    for (const seg of sched) if (h >= seg.start) chosen = seg.id;
    return chosen;
  }
  function getTargetFormId(tSec) {
    if (eclipseOverride === true && forcedEclipseParam === null) return 'crimson_eclipse';
    if (state.scrubHour !== null) return resolveFormAtHour(state.scrubHour);
    if (state.formMode === 'manual') return FORMS[state.manualForm] ? state.manualForm : 'starthread';
    if (state.formMode === 'demo_cycle') return FORM_ORDER[Math.floor((tSec / 9) % FORM_ORDER.length)];
    const now = new Date();
    return resolveFormAtHour(now.getHours() + now.getMinutes() / 60);
  }
  function getTargetCanvasId(formId, tSec) {
    if (state.canvasMode === 'manual') return state.canvasArt;
    if (state.canvasMode === 'auto_interval') return Math.floor(tSec / Math.max(15, state.canvasAutoMinutes * 60)) % 2 === 0 ? 'starthread_art' : 'moonriver_art';
    return (formId === 'moonriver' || formId === 'crimson_eclipse' || formId === 'starlight_mirror') ? 'moonriver_art' : 'starthread_art';
  }

  const blend = JSON.parse(JSON.stringify(FORMS.starthread));
  let activeFormId = 'starthread', activeCanvasId = 'starthread_art', prevFormId = '', prevCanvasId = '';

  function stepBlend(targetForm, targetCanvas, dt) {
    activeFormId = targetForm; activeCanvasId = targetCanvas;
    const tgt = FORMS[targetForm] || FORMS.starthread;
    const k = clamp(dt * 2.2, 0, 1);
    for (const key of ['moonCore', 'moonShade', 'haloRgb', 'accentRgb', 'accent2Rgb', 'riverRgb']) {
      blend[key][0] = lerp(blend[key][0], tgt[key][0], k);
      blend[key][1] = lerp(blend[key][1], tgt[key][1], k);
      blend[key][2] = lerp(blend[key][2], tgt[key][2], k);
    }
    for (const key of ['riverAlpha', 'floatingAlpha', 'wingAlpha', 'silkAlpha', 'mirrorDark']) {
      blend[key] = lerp(blend[key], tgt[key], k);
    }
    // 双向渐进月蚀核心控制（支持 24h 自动/演示轮播下的自然月蚀与双击覆盖）：
    const baseEclipseTgt = (eclipseOverride !== null)
      ? (eclipseOverride ? 1.0 : 0.0)
      : (targetForm === 'crimson_eclipse' ? 1.0 : 0.0);
    if (forcedEclipseParam !== null) {
      eclipseProgress = forcedEclipseParam;
    } else if (moonHoldActive) {
      // 长按：若当前目标为正常月 -> 慢慢变红；若当前目标为红月 -> 慢慢变回正常月！
      const holdTgt = baseEclipseTgt > 0.5 ? 0.0 : 1.0;
      const step = 0.45 * dt;
      eclipseProgress = eclipseProgress < holdTgt ? Math.min(holdTgt, eclipseProgress + step) : Math.max(holdTgt, eclipseProgress - step);
    } else {
      // 松手或双击后：平滑滑向目标态（绝不瞬切！）
      const step = 0.48 * dt;
      eclipseProgress = eclipseProgress < baseEclipseTgt ? Math.min(baseEclipseTgt, eclipseProgress + step) : Math.max(baseEclipseTgt, eclipseProgress - step);
    }
    blend.eclipseAmount = eclipseProgress;
    blend.riverDir = 1 - 2 * eclipseProgress;
    refreshColorCache(blend);

    if (targetCanvas !== prevCanvasId) {
      prevCanvasId = targetCanvas; body.dataset.canvas = targetCanvas; resizeSpectrum();
      if (targetCanvas === 'moonriver_art') ensureMoonriverAssets();
      canvasBadgeName.textContent = targetCanvas === 'moonriver_art' ? '望月星河' : '星丝揽月';
      syncDockState();
    }
    if (targetForm !== prevFormId) {
      prevFormId = targetForm; body.dataset.form = targetForm;
      root.style.setProperty('--accent-rgb', `${tgt.accentRgb[0]},${tgt.accentRgb[1]},${tgt.accentRgb[2]}`);
      root.style.setProperty('--accent-2-rgb', `${tgt.accent2Rgb[0]},${tgt.accent2Rgb[1]},${tgt.accent2Rgb[2]}`);
      formBadgeText.textContent = tgt.label;
      formBadgeDot.style.background = tgt.swatch; formBadgeDot.style.boxShadow = `0 0 8px ${tgt.swatch}`;
      greetingText.textContent = tgt.greetZh; greetingEn.textContent = tgt.greetEn;
      document.querySelectorAll('.form-chip').forEach((b) => b.classList.toggle('active', b.dataset.form === targetForm));
      moonNeedsRedraw = true;
    }
    // 静态 fallback img 与望月星河羽翼遮罩同步平滑透明度（脸部与眼睛已从遮罩修剪，全程自然微睁）
    bgMoonriverEclipse.style.opacity = targetCanvas === 'moonriver_art' ? eclipseProgress.toFixed(3) : '0';
    headOccMr.style.opacity = targetCanvas === 'moonriver_art' ? (1 - eclipseProgress * 0.85).toFixed(3) : '';
  }

  function buildTimelineUI() {
    const sched = getSortedSchedule();
    timelineSegments.innerHTML = ''; timelineLegend.innerHTML = '';
    for (let i = 0; i < sched.length; i++) {
      const cur = sched[i], next = sched[i + 1], start = cur.start, end = next ? next.start : 24, info = FORMS[cur.id];
      const seg = document.createElement('div'); seg.className = 'tl-seg';
      seg.style.left = `${(start / 24) * 100}%`; seg.style.width = `${(Math.max(0.1, end - start) / 24) * 100}%`;
      seg.style.background = `linear-gradient(90deg, ${info.swatch}aa, ${info.swatch}dd)`;
      timelineSegments.appendChild(seg);
      const lg = document.createElement('span'); lg.className = 'tl-legend-item';
      lg.innerHTML = `<span class="tl-legend-dot" style="background:${info.swatch}"></span>${info.short} ${String(Math.floor(start)).padStart(2, '0')}:00`;
      lg.addEventListener('click', () => {
        eclipseOverride = null; state.scrubHour = null; state.formMode = 'manual'; state.manualForm = cur.id;
        syncDockState(); ensureLoopRunning();
      });
      timelineLegend.appendChild(lg);
    }
  }
  function updateTimelineNeedle() {
    const now = new Date(), realH = now.getHours() + now.getMinutes() / 60;
    const dispH = state.scrubHour !== null ? state.scrubHour : realH;
    const label = `${String(Math.floor(dispH) % 24).padStart(2, '0')}:${String(Math.floor((dispH - Math.floor(dispH)) * 60)).padStart(2, '0')}`;
    timelineNeedle.style.left = `${(dispH / 24) * 100}%`; timelineNeedleLabel.textContent = label;
    if (state.scrubHour !== null) { timelineReadout.textContent = `预览 · ${label}`; dockTimeLabel.textContent = label; modeBadgeTag.textContent = 'PREVIEW'; }
    else if (eclipseOverride === true) { timelineReadout.textContent = `月蚀锁定 · ${label}`; dockTimeLabel.textContent = '月蚀'; modeBadgeTag.textContent = 'ECLIPSE'; }
    else if (state.formMode === 'demo_cycle') { timelineReadout.textContent = '轮播演示'; dockTimeLabel.textContent = 'DEMO'; modeBadgeTag.textContent = 'DEMO'; }
    else if (state.formMode === 'manual') { timelineReadout.textContent = `锁定 · ${FORMS[state.manualForm]?.short || ''}`; dockTimeLabel.textContent = '手动'; modeBadgeTag.textContent = 'MANUAL'; }
    else { timelineReadout.textContent = `实时 · ${label}`; dockTimeLabel.textContent = label; modeBadgeTag.textContent = '24H'; }
  }
  function syncDockState() {
    liquidDock.classList.toggle('hidden', !state.showLiquidDock);
    const cVal = state.canvasMode === 'manual' ? state.canvasArt : 'auto';
    document.querySelectorAll('[data-canvas-chip]').forEach((b) => b.classList.toggle('active', b.dataset.canvasChip === cVal));
    document.querySelectorAll('[data-canvas-btn]').forEach((b) => b.classList.toggle('active', b.dataset.canvasBtn === cVal));
    document.querySelectorAll('[data-river-btn]').forEach((b) => b.classList.toggle('active', b.dataset.riverBtn === state.riverMotion));
    document.querySelectorAll('[data-planets-btn]').forEach((b) => b.classList.toggle('active', b.dataset.planetsBtn === state.planetMotion));
    btnTimelineAuto.classList.toggle('active', state.formMode === 'auto_24h' && state.scrubHour === null && eclipseOverride === null);
    btnTimelineDemo.classList.toggle('active', state.formMode === 'demo_cycle' && state.scrubHour === null);
    document.querySelectorAll('[data-quality]').forEach((b) => b.classList.toggle('active', b.dataset.quality === state.qualityMode));
    document.querySelectorAll('[data-ost]').forEach((b) => b.classList.toggle('active', b.dataset.ost === state.ostTrack));
    sliderMirror.value = String(state.mirrorDepth); labelMirror.textContent = `${state.mirrorDepth}%`;
    updateTimelineNeedle();
  }

  function getMirrorDarkEff() {
    return blend.mirrorDark * (0.38 + 0.62 * (1 - state.mirrorDepth / 100));
  }

  // ---------- 渲染后景层（羽后双环 + 星丝星河粒子） ----------
  function renderBackLayer(tSec, dt) {
    backCtx.clearRect(0, 0, fxW, fxH);
    const isMR = activeCanvasId === 'moonriver_art';
    const mirrorDarkEff = getMirrorDarkEff();
    const mirrorFactor = 1 - mirrorDarkEff * 0.65;
    if (!isMR && mirrorDarkEff > 0.01) {
      backCtx.fillStyle = `rgba(4,7,18,${(mirrorDarkEff * 0.72).toFixed(2)})`;
      backCtx.fillRect(0, 0, fxW, fxH);
    }

    const wx = fxW * (isMR ? ANCHOR.mrWingX : ANCHOR.stWingX);
    const wy = fxH * (isMR ? ANCHOR.mrWingY : ANCHOR.stWingY);
    const haloTime = state.planetMotion === 'dynamic' ? tSec : 0;
    if (state.wingHalos && blend.wingAlpha > 0.02) {
      const isEc = eclipseProgress > 0.5, isGold = blend.moonCore[0] > blend.moonCore[2] + 15;
      const outTex = isEc ? sprites.haloCrimsonOut : isGold ? sprites.haloGoldOut : sprites.haloSilverOut;
      const inTex = isEc ? sprites.haloCrimsonIn : isGold ? sprites.haloGoldIn : sprites.haloSilverIn;
      const size = fxH * (isMR ? 0.48 : 0.62);
      const wa = clamp(blend.wingAlpha * (isMR ? 0.42 : 0.84) * (0.76 + audioMid * 0.24), 0, 1);
      backCtx.save(); backCtx.translate(wx, wy); backCtx.globalAlpha = wa; backCtx.globalCompositeOperation = 'lighter';
      backCtx.save(); backCtx.rotate(-haloTime * 0.075); backCtx.drawImage(outTex, -size * 0.5, -size * 0.5, size, size); backCtx.restore();
      backCtx.save(); backCtx.rotate(haloTime * 0.11); backCtx.drawImage(inTex, -size * 0.5, -size * 0.5, size, size); backCtx.restore();
      if (state.wingHaloPearls && state.planetMotion === 'dynamic') {
        const starSp = isEc ? sprites.starCrimson : isGold ? sprites.starGold : sprites.starWhite;
        const ringR = size * 0.418, breeze = cursorVX * 18;
        backCtx.globalCompositeOperation = 'source-over';
        for (const p of haloPearls) {
          p.vel += (Math.sin(tSec * 1.1 + p.phase) * 0.09 + breeze - p.ang) * 9 * dt - p.vel * 2.4 * dt;
          p.ang += p.vel * dt;
          const ax = Math.cos(p.a) * ringR, ay = Math.sin(p.a) * ringR, cl = fxH * p.len;
          const px = ax + Math.sin(p.ang) * cl, py = ay + Math.cos(p.ang) * cl;
          backCtx.strokeStyle = `rgba(${cAccent},${(wa * 0.46).toFixed(2)})`; backCtx.lineWidth = Math.max(0.8, fxH * 0.0012);
          backCtx.beginPath(); backCtx.moveTo(ax, ay); backCtx.lineTo(px, py); backCtx.stroke();
          const sz = fxH * 0.018; backCtx.drawImage(starSp, px - sz * 0.5, py - sz * 0.5, sz, sz);
        }
      }
      backCtx.restore();
    }

    // 星河流动光尘粒子（丝绸流光星屑点缀）
    const riverOp = blend.riverAlpha * mirrorFactor * (0.65 + audioBass * 0.35);
    if (riverOp > 0.02 && state.riverMotion === 'dynamic') {
      const count = state.qualityMode === 'balanced' ? 42 : RIVER_MAX;
      const spdMul = (state.starRiverSpeed / 100) * (1 + audioBass * 0.55) * blend.riverDir * dt;
      const isEc = eclipseProgress > 0.55, isGold = blend.moonCore[0] > blend.moonCore[2] + 15;
      const glowSp = isEc ? sprites.glowCrimson : isGold ? sprites.glowGold : sprites.glowSilver;
      const starSp = isEc ? sprites.starCrimson : isGold ? sprites.starGold : sprites.starWhite;
      backCtx.save(); backCtx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < count; i++) {
        const o = i * 7;
        let u = riverBuf[o] + riverBuf[o + 3] * spdMul;
        u = u > 1 ? u - 1 : u < 0 ? u + 1 : u; riverBuf[o] = u;
        const inv = 1 - u;
        const bx = inv * inv * inv * (-0.06) + 3 * inv * inv * u * 0.26 + 3 * inv * u * u * 0.62 + u * u * u * 1.08;
        const by = inv * inv * inv * 1.02 + 3 * inv * inv * u * 0.84 + 3 * inv * u * u * 0.60 + u * u * u * 0.14;
        const bandW = 0.09 + 0.075 * Math.sin(u * Math.PI);
        const px = (bx + riverBuf[o + 1] * bandW * 0.45 * riverBuf[o + 2]) * fxW;
        const py = (by + riverBuf[o + 1] * bandW * riverBuf[o + 2]) * fxH;
        const a = riverOp * (0.45 + 0.55 * Math.sin(tSec * 2.5 + riverBuf[o + 5] + audioTreble * 2.5)) * (0.28 + 0.65 * Math.sin(u * Math.PI));
        if (a < 0.04) continue;
        backCtx.globalAlpha = a > 1 ? 1 : a;
        const isCr = riverBuf[o + 6] > 0.5, sz = riverBuf[o + 4] * (isCr ? 6.8 : 4.2) * (fxH / 720);
        backCtx.drawImage(isCr ? starSp : glowSp, px - sz * 0.5, py - sz * 0.5, sz, sz);
      }
      backCtx.restore();
    }

    if (!isMR) {
      const mx = fxW * ANCHOR.stMoonX, my = fxH * ANCHOR.stMoonY, mr = fxH * ANCHOR.stMoonRH;
      drawStarThreads(backCtx, mx, my, tSec, true);
      const haloGlow = eclipseProgress > 0.5 ? sprites.glowCrimson : blend.moonCore[0] > blend.moonCore[2] + 20 ? sprites.glowGold : activeFormId === 'aurora_dawn' ? sprites.glowDawn : sprites.glowSilver;
      backCtx.save(); backCtx.globalCompositeOperation = 'lighter';
      backCtx.globalAlpha = clamp(0.42 + audioMid * 0.22 + eclipseProgress * 0.22, 0, 0.92);
      const gs = mr * (4.0 + audioBass * 0.22);
      backCtx.drawImage(haloGlow, mx - gs * 0.5, my - gs * 0.5, gs, gs);
      backCtx.restore();
    }
  }

  function drawStarThreads(ctx, mx, my, tSec, isBack) {
    const sa = blend.silkAlpha * (0.7 + audioMid * 0.24);
    if (sa < 0.03) return;
    ctx.save(); ctx.translate(mx, my);
    for (let i = 0; i < silkStrings.length; i++) {
      const s = silkStrings[i], rx = fxW * s.rx, ry = fxH * s.ry;
      ctx.save(); ctx.rotate(s.rot + Math.sin(tSec * 0.16 + s.phase) * 0.014);
      ctx.beginPath();
      const start = isBack ? Math.PI : 0, end = isBack ? Math.PI * 2 : Math.PI;
      for (let k = 0; k <= 34; k++) {
        const a = start + (k / 34) * (end - start);
        const wave = s.vib * Math.sin(a * 4 + tSec * 14 + i) * fxH * 0.014;
        const x = Math.cos(a) * (rx + wave * 0.5), y = Math.sin(a) * (ry + wave);
        if (k === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = `rgba(${cRiver},${(sa * (isBack ? 0.34 : 0.72)).toFixed(2)})`;
      ctx.lineWidth = (isBack ? 1.1 : 1.6 + Math.abs(s.vib) * 1.2) * (fxH / 1080);
      ctx.stroke();
      if (!isBack) {
        const beadT = state.planetMotion === 'dynamic' ? tSec : 0;
        const beadA = ((beadT * (0.28 + i * 0.08) * blend.riverDir + s.phase) % Math.PI + Math.PI) % Math.PI;
        const bs = 16 * (fxH / 720);
        ctx.globalCompositeOperation = 'lighter';
        ctx.drawImage(eclipseProgress > 0.5 ? sprites.starCrimson : sprites.starWhite, Math.cos(beadA) * rx - bs * 0.5, Math.sin(beadA) * ry - bs * 0.5, bs, bs);
        ctx.globalCompositeOperation = 'source-over';
      }
      ctx.restore();
    }
    ctx.restore();
  }

  // ---------- 渲染前景层（实拍纹理行星 + 土星环 + 加法发光波纹倒影，绝无小白点与红带分家！） ----------
  function renderFrontLayer(tSec, dt, nowMs) {
    frontCtx.clearRect(0, 0, fxW, fxH);
    const isMR = activeCanvasId === 'moonriver_art';
    const mx = fxW * (isMR ? ANCHOR.mrMoonX : ANCHOR.stMoonX);
    const my = fxH * (isMR ? ANCHOR.mrMoonY : ANCHOR.stMoonY);
    const mr = fxH * (isMR ? ANCHOR.mrMoonRH : ANCHOR.stMoonRH);

    if (!isMR && state.renderSource === 'layered') {
      renderMoonSphere(blend, audioMid, nowMs);
      const drawSize = (mr * 2) / 0.91;
      frontCtx.drawImage(moonOff, mx - drawSize * 0.5, my - drawSize * 0.5, drawSize, drawSize);
      drawStarThreads(frontCtx, mx, my, tSec, false);
    }

    // 月汐引力波 + 沿途 27 颗浮星依次亮起
    for (let i = ripples.length - 1; i >= 0; i--) {
      const rp = ripples[i]; rp.life += dt;
      const p = rp.life / rp.dur; if (p >= 1) { ripples.splice(i, 1); continue; }
      const curR = mr * (0.9 + (1 - Math.pow(1 - p, 2.2)) * 3.8);
      if (state.sequentialRippleLight) {
        const band = mr * 0.34;
        for (const st of floatingStars) {
          if (Math.abs(Math.hypot(st.sx - rp.x, st.sy - rp.y) - curR) < band && st.lit < 0.85) { st.lit = 1.0; st.bounce = 0.9; }
        }
      }
      frontCtx.save();
      frontCtx.strokeStyle = `rgba(${rp.rgb},${((1 - p) * 0.72).toFixed(2)})`;
      frontCtx.lineWidth = Math.max(1.4, (1 - p) * 4.8);
      frontCtx.beginPath(); frontCtx.ellipse(rp.x, rp.y, curR * 1.18, curR * 0.82, -0.32, 0, Math.PI * 2); frontCtx.stroke();
      frontCtx.restore();
    }

    // 27 颗真实质感四轨浮星（动态模式公转，静态模式定格展示高清纹理！）
    if (state.fourOrbitStars && (isMR || blend.floatingAlpha > 0.2)) {
      const fa = isMR ? 1.0 : blend.floatingAlpha * 0.72;
      const isEc = eclipseProgress;
      const baseTheme = isMR ? 'gold' : (blend.moonCore[0] > blend.moonCore[2] + 15 ? 'gold' : 'silver');
      const spdMul = state.planetMotion === 'dynamic' ? (state.starRiverSpeed / 100) * blend.riverDir : 0;
      const trackCos = [0, 1, 2, 3].map((t) => Math.cos(isMR ? (-0.45 - t * 0.03) : (-0.38 - t * 0.06)));
      const trackSin = [0, 1, 2, 3].map((t) => Math.sin(isMR ? (-0.45 - t * 0.03) : (-0.38 - t * 0.06)));

      frontCtx.save();
      for (const st of floatingStars) {
        st.angle += st.speed * dt * spdMul;
        st.lit *= 0.945; st.bounce *= 0.90;
        const ct = trackCos[st.track], sn = trackSin[st.track];
        const lx = Math.cos(st.angle) * (fxW * st.rx);
        const ly = Math.sin(st.angle) * (fxH * st.ry * (1 + st.bounce * 0.4));
        const px = mx + lx * ct - ly * sn;
        const py = my + lx * sn + ly * ct;
        st.sx = px; st.sy = py;

        // 避开人物脸部与月面中心
        if (isMR && px < fxW * 0.34 && py < fxH * 0.42) continue;
        if (isMR && Math.hypot(px - mx, py - my) < mr * 1.32) continue;
        if (!isMR && px > fxW * 0.46 && px < fxW * 0.72 && py < fxH * 0.48) continue;

        const depth = Math.sin(st.angle);
        const sz = fxH * st.size * (0.78 + 0.34 * ((depth + 1) * 0.5) + st.lit * 0.32) * 2.55;
        const alpha = clamp(fa * (0.56 + 0.44 * ((depth + 1) * 0.5) + st.lit * 0.35), 0, 1);

        // 加法发光波纹水面倒影（仅望月星河画卷前台星，零死板灰饼！）
        if (isMR && st.isHero) {
          const rw = sz * 0.92, rh = sz * 0.42;
          frontCtx.globalCompositeOperation = 'lighter';
          if (isEc < 0.98) {
            frontCtx.globalAlpha = alpha * 0.42 * (1 - isEc);
            frontCtx.drawImage(sprites.reflGold, px - rw * 0.5, py + sz * 0.42, rw, rh);
          }
          if (isEc > 0.02) {
            frontCtx.globalAlpha = alpha * 0.46 * isEc;
            frontCtx.drawImage(sprites.reflCrimson, px - rw * 0.5, py + sz * 0.42, rw, rh);
          }
        }

        // 引力波点亮时的炽白光晕爆发
        if (st.lit > 0.06) {
          frontCtx.globalCompositeOperation = 'lighter';
          frontCtx.globalAlpha = clamp(st.lit * 0.85, 0, 1);
          const gs = sz * 1.6;
          frontCtx.drawImage(isEc > 0.5 ? sprites.glowCrimson : sprites.glowGold, px - gs * 0.5, py - gs * 0.5, gs, gs);
        }

        // 真实月壤纹理行星 & 土星环（平滑金↔绯红交叉渐变！）
        frontCtx.globalCompositeOperation = 'source-over';
        const baseSp = st.isSaturn ? sprites.saturn[baseTheme] : sprites.planets[baseTheme][st.variant];
        const ecSp = st.isSaturn ? sprites.saturn.crimson : sprites.planets.crimson[st.variant];
        if (isEc < 0.98 && baseSp) {
          frontCtx.globalAlpha = alpha * (1 - (baseTheme === 'crimson' ? 0 : isEc));
          frontCtx.drawImage(baseSp, px - sz * 0.5, py - sz * 0.5, sz, sz);
        }
        if (isEc > 0.02 && baseTheme !== 'crimson' && ecSp) {
          frontCtx.globalAlpha = alpha * isEc;
          frontCtx.drawImage(ecSp, px - sz * 0.5, py - sz * 0.5, sz, sz);
        }
      }
      frontCtx.restore();
    }

    // 静夜微尘 & 鼠标尾迹
    const dCount = state.qualityMode === 'balanced' ? 18 : DUST_MAX;
    const dustSp = eclipseProgress > 0.5 ? sprites.starCrimson : (blend.moonCore[0] > blend.moonCore[2] + 15 ? sprites.starGold : sprites.starWhite);
    frontCtx.save(); frontCtx.globalCompositeOperation = 'lighter';
    if (state.planetMotion === 'dynamic') {
      for (let i = 0; i < dCount; i++) {
        const o = i * 6;
        const x = (dustBuf[o] + dustBuf[o + 2] * dt + 1) % 1, y = (dustBuf[o + 1] + dustBuf[o + 3] * dt + 1) % 1;
        dustBuf[o] = x; dustBuf[o + 1] = y;
        frontCtx.globalAlpha = (0.24 + 0.72 * Math.pow(Math.sin(tSec * 1.7 + dustBuf[o + 5]) * 0.5 + 0.5, 2)) * (0.34 + audioTreble * 0.45);
        const sz = dustBuf[o + 4] * 5.0 * (fxH / 720);
        frontCtx.drawImage(dustSp, x * fxW - sz * 0.5, y * fxH - sz * 0.5, sz, sz);
      }
    }
    if (state.mouseTrailEnabled && trail.length > 0) {
      for (let i = trail.length - 1; i >= 0; i--) {
        const pt = trail[i]; pt.life -= dt * 1.9;
        if (pt.life <= 0) { trail.splice(i, 1); continue; }
        frontCtx.globalAlpha = clamp(pt.life * 0.8, 0, 1);
        const sz = pt.sz * (0.5 + pt.life * 0.75);
        frontCtx.drawImage(dustSp, pt.x - sz * 0.5, pt.y - sz * 0.5, sz, sz);
      }
    }
    frontCtx.restore();
  }

  // ---------- 12 款音频频谱 ----------
  function renderVisualizers(tSec) {
    const needMain = state.audioBarEnabled && state.audioReactEnabled && state.qualityMode !== 'eco';
    if (state.audioWidgetBar && state.widgetEnabled && miniCtx) {
      miniCtx.clearRect(0, 0, 210, 22);
      const bars = 30, step = 210 / bars;
      miniCtx.fillStyle = `rgba(${cAccent},0.82)`;
      for (let i = 0; i < bars; i++) {
        const h = Math.max(2, clamp(sampleFreq((i / bars) * 0.9), 0, 1) * 19);
        miniCtx.fillRect(i * step + 1, 22 - h, step * 0.54, h);
      }
    }
    if (!needMain) return;
    vizCtx.clearRect(0, 0, vw, vh);
    const alpha = clamp(state.audioBarOpacity, 10, 100) / 100, scale = clamp(state.audioBarScale, 50, 160) / 100;
    const style = state.audioBarStyle, isMR = activeCanvasId === 'moonriver_art';
    const mx = rigOffX + rigW * (isMR ? ANCHOR.mrMoonX : ANCHOR.stMoonX);
    const my = rigOffY + rigH * (isMR ? ANCHOR.mrMoonY : ANCHOR.stMoonY);
    const mr = rigH * (isMR ? ANCHOR.mrMoonRH : ANCHOR.stMoonRH);
    vizCtx.save(); vizCtx.lineCap = 'round';
    if (style === 'halo_dense' || style === 'halo_ring') {
      const count = style === 'halo_dense' ? 112 : 60, baseR = mr * (isMR ? 1.56 : 1.42) * scale;
      const maxLen = mr * (style === 'halo_dense' ? 0.25 : 0.32) * scale;
      vizCtx.beginPath(); vizCtx.arc(mx, my, baseR, 0, Math.PI * 2);
      vizCtx.strokeStyle = `rgba(${cAccent},${(alpha * 0.16).toFixed(2)})`; vizCtx.lineWidth = 1; vizCtx.stroke();
      vizCtx.lineWidth = style === 'halo_dense' ? 1.35 : 2.2;
      vizCtx.strokeStyle = `rgba(${cAccent},${(alpha * 0.72).toFixed(2)})`;
      vizCtx.beginPath();
      for (let i = 0; i < count; i++) {
        const ang = (i / count) * Math.PI * 2 - Math.PI / 2, sym = (i < count / 2 ? i : count - i) / (count / 2);
        const len = Math.max(2, clamp(sampleFreq(sym * 0.92), 0, 1.1) * maxLen), cos = Math.cos(ang), sin = Math.sin(ang);
        vizCtx.moveTo(mx + cos * (baseR + 2), my + sin * (baseR + 2));
        vizCtx.lineTo(mx + cos * (baseR + 2 + len), my + sin * (baseR + 2 + len));
      }
      vizCtx.stroke();
    } else if (style === 'arc_bottom') {
      const r = Math.min(vw, vh) * 0.25 * scale, cx = vw * 0.5, acy = vh * 0.95 + r * 0.85;
      vizCtx.lineWidth = 2.4; vizCtx.strokeStyle = `rgba(${cAccent},${(alpha * 0.82).toFixed(2)})`; vizCtx.beginPath();
      for (let i = 0; i < 48; i++) {
        const t = i / 47, ang = -Math.PI * 0.86 + t * Math.PI * 0.72, len = Math.max(3, sampleFreq(Math.abs(t - 0.5) * 1.5) * Math.min(vw, vh) * 0.11 * scale);
        vizCtx.moveTo(cx + Math.cos(ang) * r, acy + Math.sin(ang) * r); vizCtx.lineTo(cx + Math.cos(ang) * (r + len), acy + Math.sin(ang) * (r + len));
      }
      vizCtx.stroke();
    } else if (style === 'wave_ocean') {
      vizCtx.beginPath(); vizCtx.moveTo(0, vh);
      for (let i = 0; i <= 56; i++) { const t = i / 56; vizCtx.lineTo(t * vw, vh - 16 - sampleFreq(Math.abs(t - 0.5) * 1.6) * 76 * scale * Math.sin(t * Math.PI) + Math.sin(t * 10 + tSec * 1.6) * 5); }
      vizCtx.lineTo(vw, vh); vizCtx.closePath(); vizCtx.fillStyle = `rgba(${cAccent},${(alpha * 0.28).toFixed(2)})`; vizCtx.fill();
    } else if (style === 'bold_blocks') {
      const count = 28, w = vw * 0.58 * scale, sx = (vw - w) * 0.5, step = w / count, bw = Math.max(4, step * 0.62);
      vizCtx.fillStyle = `rgba(${cAccent},${(alpha * 0.78).toFixed(2)})`;
      for (let i = 0; i < count; i++) {
        const t = i / (count - 1), h = Math.max(6, sampleFreq(Math.abs(t - 0.5) * 1.75) * vh * 0.14 * scale);
        const x = sx + i * step + (step - bw) * 0.5;
        vizCtx.fillRect(x, vh - 12 - h, bw, h);
      }
    } else if (style === 'side_left' || style === 'side_right' || style === 'dual_sides') {
      const count = 32, hTotal = vh * 0.62 * scale, sy = (vh - hTotal) * 0.5, step = hTotal / count;
      vizCtx.lineWidth = 2.6; vizCtx.strokeStyle = `rgba(${cAccent},${(alpha * 0.80).toFixed(2)})`; vizCtx.beginPath();
      for (let i = 0; i < count; i++) {
        const t = i / (count - 1), len = Math.max(4, sampleFreq(Math.abs(t - 0.5) * 1.75) * vw * 0.075 * scale), y = sy + i * step + step * 0.5;
        if (style === 'side_left' || style === 'dual_sides') { vizCtx.moveTo(14, y); vizCtx.lineTo(14 + len, y); }
        if (style === 'side_right' || style === 'dual_sides') { vizCtx.moveTo(vw - 14, y); vizCtx.lineTo(vw - 14 - len, y); }
      }
      vizCtx.stroke();
    } else if (style === 'top_curtain') {
      const count = 56, w = vw * 0.78 * scale, sx = (vw - w) * 0.5, step = w / count;
      vizCtx.lineWidth = 1.9; vizCtx.strokeStyle = `rgba(${cAccent},${(alpha * 0.72).toFixed(2)})`; vizCtx.beginPath();
      for (let i = 0; i < count; i++) {
        const t = i / (count - 1), h = Math.max(3, sampleFreq(Math.abs(t - 0.5) * 1.8) * vh * 0.11 * scale), x = sx + i * step + step * 0.5;
        vizCtx.moveTo(x, 0); vizCtx.lineTo(x, h);
      }
      vizCtx.stroke();
    } else if (style === 'mirror_wave') {
      const count = 48, w = vw * 0.58 * scale, sx = (vw - w) * 0.5, step = w / count, midY = vh * 0.86;
      vizCtx.lineWidth = 2.2; vizCtx.strokeStyle = `rgba(${cAccent},${(alpha * 0.80).toFixed(2)})`; vizCtx.beginPath();
      for (let i = 0; i < count; i++) {
        const t = i / (count - 1), h = Math.max(2, sampleFreq(Math.abs(t - 0.5) * 1.8) * vh * 0.065 * scale), x = sx + i * step + step * 0.5;
        vizCtx.moveTo(x, midY - h); vizCtx.lineTo(x, midY + h);
      }
      vizCtx.stroke();
    } else if (style === 'minimal_line') {
      const count = 64, w = vw * 0.72 * scale, sx = (vw - w) * 0.5, baseY = vh - 20;
      vizCtx.lineWidth = 1.8; vizCtx.strokeStyle = `rgba(${cAccent},${(alpha * 0.85).toFixed(2)})`; vizCtx.beginPath();
      for (let i = 0; i <= count; i++) {
        const t = i / count, x = sx + t * w, y = baseY - sampleFreq(Math.abs(t - 0.5) * 1.8) * vh * 0.095 * scale * Math.sin(t * Math.PI);
        if (i === 0) vizCtx.moveTo(x, y); else vizCtx.lineTo(x, y);
      }
      vizCtx.stroke();
    } else {
      const count = 48, w = vw * 0.54 * scale, sx = (vw - w) * 0.5, step = w / count;
      vizCtx.lineWidth = 2.3; vizCtx.strokeStyle = `rgba(${cAccent},${(alpha * 0.8).toFixed(2)})`; vizCtx.beginPath();
      for (let i = 0; i < count; i++) {
        const t = i / (count - 1), h = Math.max(3, sampleFreq(Math.abs(t - 0.5) * 1.8) * vh * 0.12 * scale), x = sx + i * step + step * 0.5;
        vizCtx.moveTo(x, vh - 10); vizCtx.lineTo(x, vh - 10 - h);
      }
      vizCtx.stroke();
    }
    vizCtx.restore();
  }

  // ---------- 指针交互：单击引力波 / 长按双向渐进月蚀(松手退回) / 双击渐进锁定 / 拖拽甩月 / 拨弦 ----------
  function pointerToFx(ev) { return { x: (ev.clientX - rigOffX) * fxScaleX, y: (ev.clientY - rigOffY) * fxScaleY }; }
  function isInsideMoon(fx, fy) {
    const isMR = activeCanvasId === 'moonriver_art';
    const mx = fxW * (isMR ? ANCHOR.mrMoonX : ANCHOR.stMoonX), my = fxH * (isMR ? ANCHOR.mrMoonY : ANCHOR.stMoonY);
    const mr = fxH * (isMR ? ANCHOR.mrMoonRH : ANCHOR.stMoonRH);
    return Math.hypot(fx - mx, fy - my) <= mr * 1.15;
  }

  window.addEventListener('pointerdown', (ev) => {
    if (ev.target.closest('#liquid-dock')) return;
    const p = pointerToFx(ev);
    ptrDownX = p.x; ptrDownY = p.y; ptrDownTime = performance.now(); lastPtrX = p.x; lastPtrY = p.y;
    if (isInsideMoon(p.x, p.y)) {
      pointerIsDownInMoon = true;
      moonHoldTimer = setTimeout(() => {
        if (pointerIsDownInMoon && !moonDragging) {
          moonHoldActive = true;
          forcedEclipseParam = null;
          ensureLoopRunning();
        }
      }, 170);
    }
  });

  window.addEventListener('pointermove', (ev) => {
    const p = pointerToFx(ev);
    cursorVX = (p.x - lastPtrX) / Math.max(1, fxW); cursorVY = (p.y - lastPtrY) / Math.max(1, fxH);
    cursorX = ev.clientX / Math.max(1, vw); cursorY = ev.clientY / Math.max(1, vh);
    const speed = Math.hypot(cursorVX, cursorVY);

    // 若在星丝揽月月面按下并明显拖动 >= 8px，切换为惯性甩月旋转
    if (pointerIsDownInMoon && !moonHoldActive && activeCanvasId === 'starthread_art' && state.moonDragEnabled) {
      if (Math.hypot(p.x - ptrDownX, p.y - ptrDownY) >= 8) {
        clearTimeout(moonHoldTimer);
        moonDragging = true; moonVelLon = 0;
      }
    }

    if (moonDragging) {
      moonLon += (p.x - lastPtrX) / (fxH * 0.9);
      moonLat = clamp(moonLat + (p.y - lastPtrY) / (fxH * 1.6), -0.45, 0.45);
      moonVelLon = (p.x - lastPtrX) * 0.0032; moonNeedsRedraw = true;
    } else if (activeCanvasId === 'starthread_art' && speed > 0.003) {
      const mx = fxW * ANCHOR.stMoonX, my = fxH * ANCHOR.stMoonY;
      for (let i = 0; i < silkStrings.length; i++) {
        const s = silkStrings[i];
        if (Math.abs(Math.hypot((p.x - mx) / (fxW * s.rx), (p.y - my) / (fxH * s.ry)) - 1) < 0.075 && Math.abs(s.vib) < 0.5) {
          s.vibVel += (cursorVY > 0 ? 1 : -1) * Math.min(18, 6 + speed * 420); playHarpPluck(i * 2 + Math.floor(Math.random() * 2));
        }
      }
    }

    if (state.mouseTrailEnabled && state.qualityMode !== 'eco' && Math.hypot(p.x - lastPtrX, p.y - lastPtrY) > 4) {
      trail.push({ x: p.x, y: p.y, life: 1, sz: 12 + Math.random() * 12 });
      if (trail.length > 34) trail.shift();
    }
    lastPtrX = p.x; lastPtrY = p.y;
  });

  window.addEventListener('pointerup', (ev) => {
    clearTimeout(moonHoldTimer);
    const wasHold = moonHoldActive;
    const wasDrag = moonDragging;
    const wasInMoon = pointerIsDownInMoon;
    pointerIsDownInMoon = false;
    moonHoldActive = false; // 松手 -> 自动缓慢退回锁定态！
    moonDragging = false;
    if (ev.target.closest('#liquid-dock')) return;

    const p = pointerToFx(ev);
    const moved = Math.hypot(p.x - ptrDownX, p.y - ptrDownY), elapsed = performance.now() - ptrDownTime;
    if (!wasHold && !wasDrag && wasInMoon && moved < 10 && elapsed < 260) {
      const now = performance.now();
      const isMR = activeCanvasId === 'moonriver_art';
      const mx = fxW * (isMR ? ANCHOR.mrMoonX : ANCHOR.stMoonX), my = fxH * (isMR ? ANCHOR.mrMoonY : ANCHOR.stMoonY);
      if (state.doubleClickEclipse && now - lastTapTime < 340) {
        // 双击月面：平滑渐变成红月 / 变回正常月并锁定覆盖！
        forcedEclipseParam = null;
        const curEc = (eclipseOverride !== null) ? eclipseOverride : (activeFormId === 'crimson_eclipse');
        eclipseOverride = !curEc;
        ripples.push({ x: mx, y: my, life: 0, dur: 1.65, rgb: eclipseOverride ? '255,74,48' : '255,222,148' });
        syncDockState(); lastTapTime = 0; ensureLoopRunning();
      } else {
        // 单击月面：触发月汐引力波，沿途 27 颗浮星依次亮起！
        armTapPulse = 1.0; moonVelLon += 0.012;
        ripples.push({ x: mx, y: my, life: 0, dur: 1.55, rgb: cHalo });
        lastTapTime = now; ensureLoopRunning();
      }
    }
  });

  // ---------- 属性与 UI ----------
  let rafActive = false, nextFrameMs = 0;
  function ensureLoopRunning() {
    if (!rafActive && !state.paused && !document.hidden) {
      rafActive = true; nextFrameMs = 0; lastFrameMs = performance.now(); requestAnimationFrame(loop);
    }
  }
  function applyPropsToDOM() {
    body.dataset.quality = state.qualityMode; body.dataset.source = state.renderSource;
    body.dataset.river = state.qualityMode === 'eco' ? 'static' : state.riverMotion; body.dataset.planets = state.planetMotion; body.dataset.backdrop = state.widgetBackdrop;
    if (state.renderSource === 'video') { ensureVideoAttached(); bgVideo.classList.remove('hidden'); if (!state.paused && !document.hidden) bgVideo.play().catch(() => {}); }
    else { bgVideo.classList.add('hidden'); bgVideo.pause(); }
    if (activeCanvasId === 'moonriver_art') ensureMoonriverAssets();

    root.style.setProperty('--veil-alpha', (clamp(state.veilOpacity, 0, 50) / 100).toFixed(3));
    root.style.setProperty('--widget-x', `${clamp(state.widgetX, 0, 100)}%`);
    root.style.setProperty('--widget-y', `${clamp(state.widgetY, 0, 100)}%`);
    root.style.setProperty('--widget-z', `${clamp(state.widgetZ, -100, 100) * 2}px`);
    root.style.setProperty('--widget-scale', (clamp(state.widgetScale, 50, 160) / 100).toFixed(2));
    root.style.setProperty('--widget-opacity', (clamp(state.widgetOpacity, 20, 100) / 100).toFixed(2));
    root.style.setProperty('--clock-font', FONT_CLOCK[state.clockFont] || FONT_CLOCK.serif);
    root.style.setProperty('--clock-size', `${clamp(state.clockSize, 32, 130)}px`);

    widgetRoot.classList.toggle('hidden', !state.widgetEnabled);
    widgetClock.dataset.layout = state.clockLayout;
    clockSec.classList.toggle('hidden', !state.clockSeconds);
    widgetDate.classList.toggle('hidden', !state.dateEnabled);
    widgetWeek.classList.toggle('hidden', !state.weekEnabled);
    widgetCustomText.classList.toggle('hidden', !state.customTextEnabled);
    widgetAudioWrap.classList.toggle('hidden', !state.audioWidgetBar);
    customText1.textContent = state.customText1; customText2.textContent = state.customText2;
    fpsBadge.classList.toggle('hidden', !state.fpsEnabled);

    buildTimelineUI(); syncDockState(); resizeStage(); syncOstPlayback();
    const tf = getTargetFormId(performance.now() * 0.001);
    stepBlend(tf, getTargetCanvasId(tf, performance.now() * 0.001), 0.016);
    ensureLoopRunning();
  }
  function updateClock() {
    const now = new Date(), h24 = now.getHours();
    let hd = h24;
    if (!state.clock24h) { hd = h24 % 12 || 12; clockAmpm.textContent = h24 >= 12 ? 'PM' : 'AM'; clockAmpm.classList.remove('hidden'); }
    else clockAmpm.classList.add('hidden');
    clockHh.textContent = String(hd).padStart(2, '0'); clockMm.textContent = String(now.getMinutes()).padStart(2, '0');
    clockSec.textContent = `${String(now.getSeconds()).padStart(2, '0')}s`;
    const y = now.getFullYear(), mo = now.getMonth(), d = now.getDate();
    dateText.textContent = state.dateFormat === 'zh' ? `${y}年${mo + 1}月${d}日` : state.dateFormat === 'num' ? `${y} · ${String(mo + 1).padStart(2, '0')} · ${String(d).padStart(2, '0')}` : `${String(d).padStart(2, '0')} ${EN_MONTHS[mo]} ${y}`;
    weekText.textContent = state.weekFormat === 'zh' ? ZH_WEEKDAYS[now.getDay()] : EN_WEEKDAYS[now.getDay()];
    updateTimelineNeedle();
  }
  setInterval(() => { if (!state.paused && !document.hidden) updateClock(); }, 1000);

  function handleCanvasSelect(val) {
    if (val === 'auto') state.canvasMode = 'auto_timeline';
    else { state.canvasMode = 'manual'; state.canvasArt = val; if (val === 'moonriver_art') ensureMoonriverAssets(); }
    syncDockState(); ensureLoopRunning();
  }
  document.querySelectorAll('[data-canvas-chip]').forEach((b) => b.addEventListener('click', () => handleCanvasSelect(b.dataset.canvasChip)));
  document.querySelectorAll('[data-canvas-btn]').forEach((b) => b.addEventListener('click', () => handleCanvasSelect(b.dataset.canvasBtn)));
  document.querySelectorAll('[data-river-btn]').forEach((b) => b.addEventListener('click', () => { state.riverMotion = b.dataset.riverBtn; applyPropsToDOM(); }));
  document.querySelectorAll('[data-planets-btn]').forEach((b) => b.addEventListener('click', () => { state.planetMotion = b.dataset.planetsBtn; applyPropsToDOM(); }));
  document.querySelectorAll('.form-chip').forEach((btn) => btn.addEventListener('click', () => {
    forcedEclipseParam = null; eclipseOverride = null; state.scrubHour = null; state.formMode = 'manual'; state.manualForm = btn.dataset.form;
    syncDockState(); ensureLoopRunning();
  }));
  btnDrawerToggle.addEventListener('click', () => { const c = dockDrawer.classList.toggle('collapsed'); liquidDock.classList.toggle('expanded', !c); body.classList.toggle('drawer-open', !c); });
  btnDrawerClose.addEventListener('click', () => { dockDrawer.classList.add('collapsed'); liquidDock.classList.remove('expanded'); body.classList.remove('drawer-open'); });
  btnTimelineAuto.addEventListener('click', () => { forcedEclipseParam = null; eclipseOverride = null; state.scrubHour = null; state.formMode = 'auto_24h'; state.canvasMode = 'auto_timeline'; syncDockState(); ensureLoopRunning(); });
  btnTimelineDemo.addEventListener('click', () => { forcedEclipseParam = null; eclipseOverride = null; state.scrubHour = null; state.formMode = 'demo_cycle'; syncDockState(); ensureLoopRunning(); });
  let tlDrag = false;
  const applyTl = (ev) => { const rect = timelineTrack.getBoundingClientRect(); forcedEclipseParam = null; eclipseOverride = null; state.scrubHour = clamp((ev.clientX - rect.left) / Math.max(1, rect.width), 0, 0.999) * 24; syncDockState(); ensureLoopRunning(); };
  timelineTrack.addEventListener('pointerdown', (ev) => { tlDrag = true; timelineTrack.setPointerCapture(ev.pointerId); applyTl(ev); });
  timelineTrack.addEventListener('pointermove', (ev) => { if (tlDrag) applyTl(ev); });
  timelineTrack.addEventListener('pointerup', () => { tlDrag = false; });
  document.querySelectorAll('[data-quality]').forEach((b) => b.addEventListener('click', () => { state.qualityMode = b.dataset.quality; applyPropsToDOM(); }));
  document.querySelectorAll('[data-ost]').forEach((b) => b.addEventListener('click', () => { state.ostTrack = b.dataset.ost; syncDockState(); syncOstPlayback(); }));
  sliderMirror.addEventListener('input', () => { state.mirrorDepth = Number(sliderMirror.value); labelMirror.textContent = `${state.mirrorDepth}%`; });

  let mediaState = { title: '', artist: '', state: 'stopped', pos: 0, dur: 0, cover: '' };
  function updateMediaUI() {
    const show = state.mediaCardEnabled && mediaState.title && mediaState.state !== 'stopped';
    widgetMedia.classList.toggle('hidden', !show); if (!show) return;
    mediaTitle.textContent = mediaState.title; mediaArtist.textContent = mediaState.artist || '';
    mediaStateLabel.textContent = mediaState.state === 'playing' ? 'NOW PLAYING' : 'PAUSED';
    if (mediaState.cover) { mediaCover.src = mediaState.cover; mediaCover.classList.remove('hidden'); } else mediaCover.classList.add('hidden');
    mediaProgressFill.style.width = `${(mediaState.dur > 0 ? clamp((mediaState.pos / mediaState.dur) * 100, 0, 100) : 0).toFixed(1)}%`;
  }
  if (typeof window.wallpaperRegisterMediaPropertiesListener === 'function') window.wallpaperRegisterMediaPropertiesListener((e) => { mediaState.title = e.title || ''; mediaState.artist = e.artist || ''; updateMediaUI(); });
  if (typeof window.wallpaperRegisterMediaStatusListener === 'function') window.wallpaperRegisterMediaStatusListener((e) => { state.externalPlaying = e.enabled && e.state === 1; mediaState.state = e.state === 1 ? 'playing' : e.state === 2 ? 'paused' : 'stopped'; updateMediaUI(); syncOstPlayback(); });
  if (typeof window.wallpaperRegisterMediaThumbnailListener === 'function') window.wallpaperRegisterMediaThumbnailListener((e) => { mediaState.cover = e.thumbnail || ''; updateMediaUI(); });
  if (typeof window.wallpaperRegisterMediaTimelineListener === 'function') window.wallpaperRegisterMediaTimelineListener((e) => { mediaState.pos = e.position || 0; mediaState.dur = e.duration || 0; updateMediaUI(); });

  window.wallpaperPropertyListener = {
    applyGeneralProperties(props) { if (props.fps) state.fpsLimit = clamp(Number(props.fps) || 60, 15, 144); },
    setPaused(isPaused) { state.paused = Boolean(isPaused); if (state.paused) { bgVideo.pause(); ostAudio.pause(); } else { if (state.renderSource === 'video') bgVideo.play().catch(() => {}); syncOstPlayback(); ensureLoopRunning(); } },
    applyUserProperties(p) {
      if (p.canvas_mode) state.canvasMode = p.canvas_mode.value;
      if (p.canvas_art) state.canvasArt = p.canvas_art.value;
      if (p.canvas_auto_minutes) state.canvasAutoMinutes = Number(p.canvas_auto_minutes.value);
      if (p.render_source) state.renderSource = p.render_source.value;
      if (p.river_motion) state.riverMotion = p.river_motion.value;
      if (p.planet_motion) state.planetMotion = p.planet_motion.value;
      if (p.motion_mode) { state.riverMotion = p.motion_mode.value; state.planetMotion = p.motion_mode.value; }
      if (p.quality_mode) state.qualityMode = p.quality_mode.value;
      if (p.form_mode) { state.formMode = p.form_mode.value; state.scrubHour = null; eclipseOverride = null; }
      if (p.manual_form) { state.manualForm = p.manual_form.value; eclipseOverride = null; }
      if (p.timeline_night_hour) state.hours.starlight_mirror = Number(p.timeline_night_hour.value) || 0;
      if (p.timeline_dawn_hour) state.hours.aurora_dawn = Number(p.timeline_dawn_hour.value) || 5;
      if (p.timeline_day_hour) state.hours.starthread = Number(p.timeline_day_hour.value) || 9;
      if (p.timeline_dusk_hour) state.hours.moonriver = Number(p.timeline_dusk_hour.value) || 16;
      if (p.timeline_eclipse_hour) state.hours.crimson_eclipse = Number(p.timeline_eclipse_hour.value) || 20;
      if (p.starlight_mirror_depth) state.mirrorDepth = Number(p.starlight_mirror_depth.value);
      if (p.show_liquid_dock) state.showLiquidDock = Boolean(p.show_liquid_dock.value);
      if (p.fps_enabled) state.fpsEnabled = Boolean(p.fps_enabled.value);
      if (p.moon_spin_speed) state.moonSpinSpeed = Number(p.moon_spin_speed.value);
      if (p.moon_drag_enabled) state.moonDragEnabled = Boolean(p.moon_drag_enabled.value);
      if (p.moon_doubleclick_eclipse) state.doubleClickEclipse = Boolean(p.moon_doubleclick_eclipse.value);
      if (p.sequential_ripple_light) state.sequentialRippleLight = Boolean(p.sequential_ripple_light.value);
      if (p.star_river_speed) state.starRiverSpeed = Number(p.star_river_speed.value);
      if (p.four_orbit_stars) state.fourOrbitStars = Boolean(p.four_orbit_stars.value);
      if (p.ribbon_sway) state.ribbonSway = Boolean(p.ribbon_sway.value);
      if (p.wing_halos) state.wingHalos = Boolean(p.wing_halos.value);
      if (p.wing_halo_pearls) state.wingHaloPearls = Boolean(p.wing_halo_pearls.value);
      if (p.harp_sound) state.harpSound = Boolean(p.harp_sound.value);
      if (p.mouse_trail_enabled) state.mouseTrailEnabled = Boolean(p.mouse_trail_enabled.value);
      if (p.parallax_strength) state.parallaxStrength = Number(p.parallax_strength.value);
      if (p.ost_track) state.ostTrack = p.ost_track.value;
      if (p.ost_volume) state.ostVolume = Number(p.ost_volume.value);
      if (p.ost_auto_duck) state.ostAutoDuck = Boolean(p.ost_auto_duck.value);
      if (p.audio_react_enabled) state.audioReactEnabled = Boolean(p.audio_react_enabled.value);
      if (p.audio_bar_enabled) state.audioBarEnabled = Boolean(p.audio_bar_enabled.value);
      if (p.audio_bar_style) state.audioBarStyle = p.audio_bar_style.value;
      if (p.audio_bar_opacity) state.audioBarOpacity = Number(p.audio_bar_opacity.value);
      if (p.audio_bar_scale) state.audioBarScale = Number(p.audio_bar_scale.value);
      if (p.audio_bar_sensitivity) state.audioBarSensitivity = Number(p.audio_bar_sensitivity.value);
      if (p.audio_widget_bar) state.audioWidgetBar = Boolean(p.audio_widget_bar.value);
      if (p.media_card_enabled) { state.mediaCardEnabled = Boolean(p.media_card_enabled.value); updateMediaUI(); }
      if (p.widget_enabled) state.widgetEnabled = Boolean(p.widget_enabled.value);
      if (p.widget_x) state.widgetX = Number(p.widget_x.value);
      if (p.widget_y) state.widgetY = Number(p.widget_y.value);
      if (p.widget_z) state.widgetZ = Number(p.widget_z.value);
      if (p.widget_scale) state.widgetScale = Number(p.widget_scale.value);
      if (p.widget_opacity) state.widgetOpacity = Number(p.widget_opacity.value);
      if (p.widget_backdrop) state.widgetBackdrop = p.widget_backdrop.value;
      if (p.clock_enabled) state.clockEnabled = Boolean(p.clock_enabled.value);
      if (p.clock_layout) state.clockLayout = p.clock_layout.value;
      if (p.clock_24h) state.clock24h = Boolean(p.clock_24h.value);
      if (p.clock_seconds) state.clockSeconds = Boolean(p.clock_seconds.value);
      if (p.clock_font) state.clockFont = p.clock_font.value;
      if (p.clock_size) state.clockSize = Number(p.clock_size.value);
      if (p.date_enabled) state.dateEnabled = Boolean(p.date_enabled.value);
      if (p.date_format) state.dateFormat = p.date_format.value;
      if (p.week_enabled) state.weekEnabled = Boolean(p.week_enabled.value);
      if (p.week_format) state.weekFormat = p.week_format.value;
      if (p.custom_text_enabled) state.customTextEnabled = Boolean(p.custom_text_enabled.value);
      if (p.custom_text_1) state.customText1 = p.custom_text_1.value;
      if (p.custom_text_2) state.customText2 = p.custom_text_2.value;
      if (p.veil_opacity) state.veilOpacity = Number(p.veil_opacity.value);
      applyPropsToDOM(); updateClock();
    }
  };

  // ---------- 主循环 ----------
  let lastFrameMs = performance.now(), fpsCount = 0, fpsTimer = 0;
  let lastAppliedParX = 999, lastAppliedParY = 999, lastAppliedScale = -1;
  function loop(nowMs) {
    if (state.paused || document.hidden || state.qualityMode === 'eco') { rafActive = false; return; }
    requestAnimationFrame(loop);
    const targetFps = state.qualityMode === 'balanced' ? Math.min(30, state.fpsLimit) : state.fpsLimit;
    const elapsed = nowMs - lastFrameMs;
    const interval = 1000 / Math.max(1, targetFps);
    if (nowMs + 0.5 < nextFrameMs) return;
    nextFrameMs = (nowMs - nextFrameMs >= interval ? nowMs : nextFrameMs) + interval;
    const dt = clamp(elapsed / 1000, 0.004, 0.066);
    lastFrameMs = nowMs; const tSec = nowMs * 0.001;

    fpsCount++; fpsTimer += dt;
    if (fpsTimer >= 0.8) { if (state.fpsEnabled) fpsValue.textContent = `${Math.round(fpsCount / fpsTimer)} FPS`; fpsCount = 0; fpsTimer = 0; }

    const tf = getTargetFormId(tSec), tc = getTargetCanvasId(tf, tSec);
    stepBlend(tf, tc, dt);
    updateAudioBins(tSec);

    const pMul = clamp(state.parallaxStrength / 100, 0, 2);
    const rigScale = pMul > 0 ? 1.02 : 1;
    smoothParX = lerp(smoothParX, (0.5 - cursorX) * 12 * pMul, 0.08);
    smoothParY = lerp(smoothParY, (0.5 - cursorY) * 8 * pMul, 0.08);
    if (Math.abs(smoothParX - lastAppliedParX) > 0.02 || Math.abs(smoothParY - lastAppliedParY) > 0.02 || rigScale !== lastAppliedScale) {
      lastAppliedParX = smoothParX; lastAppliedParY = smoothParY; lastAppliedScale = rigScale;
      sceneRig.style.transform = `translate3d(calc(-50% + ${smoothParX.toFixed(2)}px), calc(-50% + ${smoothParY.toFixed(2)}px), 0) scale(${rigScale})`;
    }

    // WebGL 液态丝绸流动银河单次绘制（仅受 riverMotion 控制）
    if (state.renderSource !== 'video' && activeCanvasId === 'moonriver_art' && state.riverMotion === 'dynamic' && gl && glReadyCount >= 3) {
      riverFlowPhase += dt * 0.30 * (state.starRiverSpeed / 100) * (1 + audioBass * 0.35);
      gl.useProgram(glProg);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, glTexGold);
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, glTexEclipse);
      gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, glTexMask);
      gl.uniform1f(glUniforms.uTime, tSec);
      gl.uniform1f(glUniforms.uFlowPhase, riverFlowPhase);
      gl.uniform1f(glUniforms.uEclipse, eclipseProgress);
      gl.uniform1f(glUniforms.uFlowAmp, (state.starRiverSpeed / 100) * 1.15);
      gl.uniform1f(glUniforms.uRibbonSway, state.ribbonSway ? 1.0 : 0.0);
      gl.uniform1f(glUniforms.uMirrorDark, getMirrorDarkEff());
      gl.uniform1f(glUniforms.uBass, audioBass);
      gl.uniform2f(glUniforms.uMouse, cursorX, cursorY);
      gl.uniform1f(glUniforms.uMouseVel, Math.hypot(cursorVX, cursorVY) * 28);
      gl.uniform1f(glUniforms.uAspect, ANCHOR.aspect);
      gl.uniform2f(glUniforms.uTexel, 1.0 / Math.max(1, mrGlCanvas.width), 1.0 / Math.max(1, mrGlCanvas.height));
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }

    if (activeCanvasId === 'starthread_art') {
      for (const s of silkStrings) {
        s.vibVel += (-s.vib * 165 - s.vibVel * 6.4) * dt; s.vib += s.vibVel * dt;
        if (Math.abs(s.vib) < 0.002 && Math.abs(s.vibVel) < 0.01) { s.vib = 0; s.vibVel = 0; }
      }
      if (!moonDragging && state.planetMotion === 'dynamic') {
        moonLon += moonVelLon + (state.moonSpinSpeed / 100) * 0.0085 * dt;
        moonLat = lerp(moonLat, 0.03 + Math.sin(tSec * 0.25) * 0.02, 0.02);
        moonVelLon *= 0.962;
      }
      if (armTapPulse > 0.001) {
        armTapPulse = Math.max(0, armTapPulse - dt * 1.15);
        const w = Math.sin(armTapPulse * Math.PI);
        handOverlay.style.transform = `rotate(${(w * 2.4).toFixed(2)}deg) translate3d(0,${(w * 4.2).toFixed(1)}px,0)`;
      } else handOverlay.style.transform = `rotate(${(Math.sin(tSec * 0.85) * 0.4).toFixed(2)}deg)`;
    }

    if (state.renderSource !== 'video') renderBackLayer(tSec, dt);
    renderFrontLayer(tSec, dt, nowMs);
    renderVisualizers(tSec);
    cursorVX *= 0.82; cursorVY *= 0.82;
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { bgVideo.pause(); ostAudio.pause(); }
    else if (!state.paused) { if (state.renderSource === 'video') bgVideo.play().catch(() => {}); syncOstPlayback(); ensureLoopRunning(); }
  });

  // URL 调试/预览参数支持：?canvas=moonriver_art&form=moonriver&river=static&planets=dynamic&eclipse=0.52&capture=1
  const qForm = q.get('form'), qCanvas = q.get('canvas'), qEc = q.get('eclipse');
  const qMotion = q.get('motion'), qRiver = q.get('river'), qPlanets = q.get('planets');
  if (qForm && FORMS[qForm]) { state.formMode = 'manual'; state.manualForm = qForm; eclipseProgress = (qForm === 'crimson_eclipse') ? 1 : 0; }
  if (qCanvas === 'starthread_art' || qCanvas === 'moonriver_art') { state.canvasMode = 'manual'; state.canvasArt = qCanvas; if (qCanvas === 'moonriver_art') ensureMoonriverAssets(); }
  if (qMotion === 'static' || qMotion === 'dynamic') { state.riverMotion = qMotion; state.planetMotion = qMotion; }
  if (qRiver === 'static' || qRiver === 'dynamic') state.riverMotion = qRiver;
  if (qPlanets === 'static' || qPlanets === 'dynamic') state.planetMotion = qPlanets;
  if (qEc !== null && !Number.isNaN(parseFloat(qEc))) { forcedEclipseParam = clamp(parseFloat(qEc), 0, 1); eclipseProgress = forcedEclipseParam; }
  if (q.get('drawer') === '1') { dockDrawer.classList.remove('collapsed'); liquidDock.classList.add('expanded'); body.classList.add('drawer-open'); }

  const galleryLinkEl = document.getElementById('gallery-link');
  if (galleryLinkEl && !IN_WE) galleryLinkEl.classList.remove('hidden');
  buildTimelineUI();
  applyPropsToDOM();
  updateClock();
  ensureLoopRunning();
})();
