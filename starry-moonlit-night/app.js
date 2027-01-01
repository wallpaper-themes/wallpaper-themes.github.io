/* 星月夜 · 液态玻璃 实时微动主题引擎 v2.2 (GPL-3.0-or-later)
 * - Default: WebGL 1.0 single-pass rendering at up to 4K, no video decode
 * - Seamless one-shot cinematic GPU intro (0.0 -> 4.2s): Twilight eyes opening -> hand moon pan -> panoramic reveal
 * - Natural physiological blinking via iris-centered lossless eye_blink_patch.webp
 * - Dual-phase hair flow, crescent moon breathing glow, starlight twinkle, mouse breeze & 3D parallax
 * - CEF ultra-smooth liquid glass: zero SVG feTurbulence, zero preserve-3d thrashing, gated hover glint
 * - DPI-aware overlay with cached gradients and sprites. Static mode suspends animation.
 * - Lightweight online preview edition: no external video assets fetched (video mode shown as full-package feature)
 */
(() => {
  'use strict';

  const IN_WE =
    typeof window.wallpaperRegisterAudioListener === 'function' ||
    typeof window.wallpaperRegisterMediaPropertiesListener === 'function' ||
    navigator.userAgent.includes('WallpaperEngine');

  const STATIC_ASSETS = {
    moon_gaze: { src: 'assets/static_moon_gaze.webp', label: '执月' },
    moon_blink: { src: 'assets/static_moon_blink.webp', label: '闭目' },
    closeup_eyes: { src: 'assets/static_closeup_eyes.webp', label: '紫眸' },
    moon_mirror: { src: 'assets/static_moon_mirror.webp', label: '镜像' }
  };
  const STATIC_KEYS = ['moon_gaze', 'moon_blink', 'closeup_eyes', 'moon_mirror'];
  const ZH_WEEKDAYS = ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六'];

  // Exact iris-centered blink patch bounds from assets/eye_patch_meta.json
  const EYE_PATCH_DEFAULT = {
    u0: 0.552083, v0: 0.314815, u1: 0.726562, v1: 0.462963
  };
  let eyePatchBounds = { ...EYE_PATCH_DEFAULT };

  // DOM refs
  const root = document.documentElement;
  const body = document.body;
  const staticImg = document.getElementById('static-img');
  const glCanvas = document.getElementById('scene-gl');
  const videoLite = document.getElementById('video-lite');
  const ovCanvas = document.getElementById('overlay-canvas');
  const ovCtx = ovCanvas.getContext('2d', { alpha: true });
  const spectrumCanvas = document.getElementById('spectrum-canvas');
  const spectrumCtx = spectrumCanvas.getContext('2d', { alpha: true });
  const miniCanvas = document.getElementById('mini-audio-canvas');
  const miniCtx = miniCanvas ? miniCanvas.getContext('2d', { alpha: true }) : null;

  const modeBadge = document.getElementById('mode-badge');
  const modeBadgeText = document.getElementById('mode-badge-text');
  const fpsBadge = document.getElementById('fps-badge');
  const fpsValue = document.getElementById('fps-value');

  const glassPanel = document.getElementById('glass-panel');
  const greetingText = document.getElementById('greeting-text');
  const greetingEn = document.getElementById('greeting-en');
  const widgetGreeting = document.getElementById('widget-greeting');
  const widgetClock = document.getElementById('widget-clock');
  const clockHm = document.getElementById('clock-hm');
  const clockSec = document.getElementById('clock-sec');
  const clockAmpm = document.getElementById('clock-ampm');
  const widgetAudioWrap = document.getElementById('widget-audio-wrap');
  const widgetDateRow = document.getElementById('widget-date-row');
  const dateText = document.getElementById('date-text');
  const weekText = document.getElementById('week-text');
  const widgetCalendar = document.getElementById('widget-calendar');
  const calTitle = document.getElementById('cal-title');
  const calGrid = document.getElementById('cal-grid');
  const calPrev = document.getElementById('cal-prev');
  const calNext = document.getElementById('cal-next');
  const calToday = document.getElementById('cal-today');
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
  const dockMotion = document.getElementById('dock-motion');
  const dockMotionLabel = document.getElementById('dock-motion-label');
  const dockReplay = document.getElementById('dock-replay');
  const dockCycleStatic = document.getElementById('dock-cycle-static');
  const dockStaticLabel = document.getElementById('dock-static-label');
  const dockMirror = document.getElementById('dock-mirror');
  const dockCalendar = document.getElementById('dock-calendar');
  const dockSettings = document.getElementById('dock-settings');
  const btnDrawerClose = document.getElementById('btn-drawer-close');
  const rowVideoAudio = document.getElementById('row-video-audio');
  const btnDrawerMute = document.getElementById('btn-drawer-mute');
  const sliderHair = document.getElementById('slider-hair');
  const labelHair = document.getElementById('label-hair');
  const sliderBlur = document.getElementById('slider-blur');
  const labelBlur = document.getElementById('label-blur');
  const sliderAlpha = document.getElementById('slider-alpha');
  const labelAlpha = document.getElementById('label-alpha');
  const sliderVolume = document.getElementById('slider-volume');
  const labelVolume = document.getElementById('label-volume');
  const btnToggleBlink = document.getElementById('btn-toggle-blink');
  const btnToggleGlow = document.getElementById('btn-toggle-glow');
  const btnToggleIntro = document.getElementById('btn-toggle-intro');
  const btnSimAudio = document.getElementById('btn-sim-audio');
  const previewToast = document.getElementById('preview-toast');
  let toastTimer = null;

  function showPreviewToast(msg) {
    if (!previewToast) return;
    previewToast.textContent = msg;
    previewToast.classList.add('show');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      previewToast.classList.remove('show');
    }, 2800);
  }

  const state = {
    motionMode: 'realtime',   // 'realtime' | 'static' | 'video' | 'poster'
    introEnabled: true,
    staticPreset: 'moon_gaze',
    mirrorFlip: false,
    autoFlipPanel: true,
    qualityMode: 'ultra',     // 'ultra' | 'balanced' | 'eco'
    fitMode: 'cover',
    zoomScale: 100,
    veilOpacity: 0,
    mouseParallax: true,

    fxHairFlow: 100,          // 0..160 %
    fxBlink: true,
    fxMoonGlow: true,
    fxStars: true,
    mouseTrail: true,
    mouseRipples: true,

    glassStyle: 'full_calendar',
    panelVisible: true,
    panelX: 20,
    panelY: 50,
    panelScale: 100,
    panelOpacity: 96,
    glassBlur: 14,
    glassAlpha: 14,
    glassSat: 150,
    dockMode: 'always',

    modeBadge: true,
    fpsEnabled: false,
    greetingEnabled: true,
    clockEnabled: true,
    clock24h: true,
    clockSeconds: true,
    dateEnabled: true,
    customTextEnabled: true,
    customText1: '星月夜 · STARRY MOONLIT NIGHT',
    customText2: '于无垠星河间，捧起一弯静谧新月。',
    mediaEnabled: true,

    audioBarEnabled: true,
    audioBarStyle: 'arc_bottom',
    audioBarColor: '204, 186, 255',
    audioBarOpacity: 88,
    audioBarSensitivity: 1.4,
    audioWidgetBar: true,

    audioMuted: true,
    audioVolume: 35,
    simAudio: false,

    paused: false,
    fpsLimit: 120
  };

  function clamp(v, lo, hi) { return Math.min(hi, Math.max(lo, v)); }
  function setFrameRate(value) {
    const hz = Number(value);
    if (!Number.isFinite(hz) || hz <= 0) return;
    const limit = clamp(hz, 1, 240);
    if (limit !== state.fpsLimit) { state.fpsLimit = limit; nextTs = lastTs = fpsAcc = fpsN = 0; }
  }
  function ease60(k, dt) { return 1 - Math.pow(1 - k, 60 * dt); }
  function smoothstep(e0, e1, x) {
    const t = clamp((x - e0) / Math.max(1e-5, e1 - e0), 0, 1);
    return t * t * (3 - 2 * t);
  }
  function easeOutCubic(t) { return 1 - Math.pow(1 - clamp(t, 0, 1), 3); }
  function easeInOutCubic(t) {
    t = clamp(t, 0, 1);
    return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  }
  function parseWeColor(val, fallback) {
    if (typeof val !== 'string') return fallback;
    const p = val.trim().split(/\s+/).map(Number);
    if (p.length !== 3 || p.some(Number.isNaN)) return fallback;
    return `${Math.round(clamp(p[0], 0, 1) * 255)}, ${Math.round(clamp(p[1], 0, 1) * 255)}, ${Math.round(clamp(p[2], 0, 1) * 255)}`;
  }

  // ---------- Query Overrides (for visual testing & deep links) ----------
  const qs = new URLSearchParams(window.location.search);
  const forcedIntroT = qs.has('intro_t') ? parseFloat(qs.get('intro_t')) : null;
  const forcedBlink = qs.get('blink') === '1';

  // ---------- WebGL 1.0 Single-Draw-Call 4K Realtime Engine ----------
  let gl = null;
  let glProg = null;
  let glUni = {};
  let glReady = false;
  let glTexturesReady = false;
  let texCountLoaded = 0, glGeneration = 0;
  let sourceW = 1920, sourceH = 1080;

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

    uniform sampler2D uBase;
    uniform sampler2D uMask;
    uniform sampler2D uBlinkTex;

    uniform vec2 uRes;
    uniform vec2 uImgRes;
    uniform float uSampleBias;
    uniform float uTime;
    uniform float uMirror;
    uniform float uFitContain;
    uniform float uZoom;
    uniform vec2 uCamCenter;
    uniform vec2 uParallax;
    uniform vec2 uMouseUv;
    uniform float uMouseVel;
    uniform float uHairStrength;
    uniform float uGlowEnabled, uStarsEnabled;
    uniform float uAudioEnergy;
    uniform float uBlink;
    uniform vec4 uEyeBounds;
    uniform float uIntroDim;

    vec2 coverUv(vec2 screenUv, vec2 viewRes, vec2 imgRes, float contain) {
      float va = viewRes.x / max(viewRes.y, 1.0);
      float ia = imgRes.x / max(imgRes.y, 1.0);
      vec2 s = vec2(1.0);
      if (contain > 0.5) {
        if (va > ia) s.x = va / ia; else s.y = ia / va;
      } else {
        if (va > ia) s.y = ia / va; else s.x = va / ia;
      }
      return (screenUv - 0.5) * s + 0.5;
    }

    void main() {
      // Camera zoom + pan (one-shot cinematic intro + steady state)
      vec2 viewUv = (vUv - 0.5) / max(uZoom, 0.5) + uCamCenter;
      vec2 uv = coverUv(viewUv, uRes, uImgRes, uFitContain);

      if (uFitContain > 0.5 && (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0)) {
        gl_FragColor = vec4(0.016, 0.012, 0.047, 1.0);
        return;
      }
      // Horizontal mirror (keeps panel text unaffected)
      if (uMirror > 0.5) {
        uv.x = 1.0 - uv.x;
      }

      // Subtle depth parallax inside shader (zero DOM reflow!)
      // Taper displacement at the border so a stationary frame can use
      // the complete image, without a permanent zoom or stretched edges.
      vec2 edge = smoothstep(vec2(0.0), vec2(0.075), min(uv, 1.0 - uv));
      uv += uParallax * edge * (1.0 / max(uZoom, 1.0));

      // Clamp softly near edges to prevent black tearing during hair wave or pan
      vec2 baseUv = clamp(uv, 0.001, 0.999);
      vec4 mask = texture2D(uMask, baseUv);
      float hairW = mask.r * uHairStrength;
      float glowW = mask.g * uGlowEnabled;
      float breathW = mask.b;
      float starW = mask.a * uStarsEnabled;

      // 1. Gentle 5.2s character breathing (pure vertical micro-lift)
      float breath = sin(uTime * 1.208) * 0.0018 * breathW;

      // 2. Dual-phase silky hair & ribbon flow (strictly 0 on face/hand where mask.r = 0!)
      vec2 flow = vec2(0.0);
      if (hairW > 0.0001) {
        float phaseA = uTime * 1.15 + baseUv.x * 13.0 - baseUv.y * 5.5;
        float phaseB = uTime * 1.85 - baseUv.x * 9.5 + baseUv.y * 8.0;
        flow = vec2(
          sin(phaseA) * 0.0028 + sin(phaseB) * 0.0014,
          cos(phaseA * 0.85) * 0.0018 + sin(phaseB * 0.7) * 0.0009
        );

        // Mouse breeze swirl pushing hair gently near pointer
        if (uMouseVel > 0.0001) {
          vec2 mUv = uMouseUv;
          if (uMirror > 0.5) mUv.x = 1.0 - mUv.x;
          vec2 dm = baseUv - mUv;
          float dist2 = dot(dm, dm);
          float breeze = exp(-dist2 * 18.0) * uMouseVel * 0.008;
          flow += dm * inversesqrt(max(dist2, 0.00000001)) * breeze;
        }
      }

      vec2 finalUv = clamp(baseUv + vec2(0.0, breath) + flow * hairW, 0.001, 0.999);
      // Sharper bilinear reconstruction only when magnifying. Sub-texel
      // weights stay monotone, with no overshoot or extra texture fetches.
      vec2 sampleUv = finalUv;
      if (uSampleBias > 0.0) {
        vec2 f = fract(finalUv * uImgRes - 0.5);
        sampleUv += (f * f * (3.0 - 2.0 * f) - f) * uSampleBias / uImgRes;
      }
      vec3 col = texture2D(uBase, sampleUv).rgb;

      // 3. Natural physiological blinking (iris-centered lossless RGBA patch, zero ghosting!)
      if (uBlink > 0.004) {
        vec2 eb = (finalUv - uEyeBounds.xy) / max(uEyeBounds.zw - uEyeBounds.xy, vec2(0.001));
        if (eb.x > 0.0 && eb.x < 1.0 && eb.y > 0.0 && eb.y < 1.0) {
          vec4 bp = texture2D(uBlinkTex, eb);
          float ba = bp.a * clamp(uBlink, 0.0, 1.0);
          col = mix(col, bp.rgb, ba);
        }
      }

      // 4. Crescent moon & purple star breathing bloom + subtle audio pulse
      if (glowW > 0.001) {
        float pulse = 0.035 + 0.040 * sin(uTime * 1.45) + uAudioEnergy * 0.14;
        vec3 moonTint = vec3(0.76, 0.68, 1.0) * 0.45 + vec3(0.95, 0.93, 1.0) * 0.55;
        col += moonTint * glowW * pulse;
      }

      // 5. Delicate pinpoint starlight twinkle across dark starry background (soft radial spark, zero square blocks!)
      if (starW > 0.08) {
        vec2 gridUv = finalUv * vec2(84.0, 48.0);
        vec2 cell = floor(gridUv);
        vec2 f = fract(gridUv) - 0.5;
        float h = fract(sin(dot(cell, vec2(12.9898, 78.233))) * 43758.5453);
        if (h > 0.90) {
          float h2 = fract(sin(dot(cell, vec2(39.346, 11.135))) * 24634.6345);
          vec2 off = vec2(h - 0.5, h2 - 0.5) * 0.52;
          float d2 = dot(f - off, f - off);
          float spark = exp(-d2 * 110.0);
          float twinkle = smoothstep(0.90, 0.995, h) * spark * (0.45 + 0.55 * sin(uTime * (1.8 + h2 * 2.6) + h * 62.83));
          col += vec3(0.86, 0.82, 1.0) * twinkle * starW * (0.48 + uAudioEnergy * 0.35);
        }
      }

      // 6. Soft twilight intro fade-in (0.0 -> 0.55s)
      col *= (1.0 - uIntroDim);

      // Subtle vignette inside shader during close-up intro
      if (uZoom > 1.02) {
        float vd = length((vUv - 0.5) * vec2(1.15, 1.0));
        col *= 1.0 - smoothstep(0.42, 0.88, vd) * clamp((uZoom - 1.0) * 0.22, 0.0, 0.28);
      }

      gl_FragColor = vec4(col, 1.0);
    }
  `;

  function compileShader(type, src) {
    const s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
      console.error('Shader error:', gl.getShaderInfoLog(s));
      gl.deleteShader(s);
      return null;
    }
    return s;
  }

  function fallbackToImage() {
    glReady = glTexturesReady = false;
    body.dataset.glReady = 'off';
    glGeneration++;
    if (state.motionMode === 'realtime') {
      finishIntroImmediate();
      applyUIState();
    }
  }
  glCanvas.addEventListener('webglcontextlost', (event) => {
    event.preventDefault();
    fallbackToImage();
  });
  glCanvas.addEventListener('webglcontextrestored', () => {
    glAttempted = false;
    applyUIState();
  });

  function loadTexture(unit, url) {
    const version = glGeneration;
    const img = new Image();
    img.onerror = () => { if (version === glGeneration) fallbackToImage(); };
    img.onload = () => {
      if (version !== glGeneration || !gl || gl.isContextLost()) return;
      if (unit === 0) {
        sourceW = img.naturalWidth; sourceH = img.naturalHeight;
        gl.uniform2f(glUni.uImgRes, sourceW, sourceH);
      }
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
      try {
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
      } catch (err) {
        // file:// restrictions in some browsers prohibit local texture reads.
        fallbackToImage();
        return;
      }
      if (gl.getError() !== gl.NO_ERROR) { fallbackToImage(); return; }
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      if (++texCountLoaded === 3) {
        glTexturesReady = true;
        renderWebGLFrame(sceneTime);
      }
    };
    img.src = url;
  }

  function initWebGL() {
    try {
      gl = glCanvas.getContext('webgl', {
        alpha: false,
        antialias: false,
        depth: false,
        stencil: false,
        powerPreference: 'low-power',
        preserveDrawingBuffer: false
      }) || glCanvas.getContext('experimental-webgl');
      if (!gl || gl.getParameter(gl.MAX_TEXTURE_SIZE) < sourceW) return false;
      texCountLoaded = 0; glTexturesReady = false;
      const vs = compileShader(gl.VERTEX_SHADER, VERT_SRC);
      const fs = compileShader(gl.FRAGMENT_SHADER, FRAG_SRC);
      if (!vs || !fs) return false;

      glProg = gl.createProgram();
      gl.attachShader(glProg, vs);
      gl.attachShader(glProg, fs);
      gl.linkProgram(glProg);
      if (!gl.getProgramParameter(glProg, gl.LINK_STATUS)) {
        console.error('Program link error:', gl.getProgramInfoLog(glProg));
        return false;
      }
      gl.useProgram(glProg);

      const buf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
      const aPos = gl.getAttribLocation(glProg, 'aPos');
      gl.enableVertexAttribArray(aPos);
      gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

      for (const name of [
        'uBase', 'uMask', 'uBlinkTex', 'uRes', 'uImgRes', 'uSampleBias', 'uTime',
        'uMirror', 'uFitContain', 'uZoom', 'uCamCenter', 'uParallax',
        'uMouseUv', 'uMouseVel', 'uHairStrength', 'uGlowEnabled', 'uStarsEnabled',
        'uAudioEnergy', 'uBlink', 'uEyeBounds', 'uIntroDim'
      ]) {
        glUni[name] = gl.getUniformLocation(glProg, name);
      }

      gl.uniform1i(glUni.uBase, 0);
      gl.uniform1i(glUni.uMask, 1);
      gl.uniform1i(glUni.uBlinkTex, 2);

      // Load exact metadata if available
      if (location.protocol !== 'file:') fetch('assets/eye_patch_meta.json').then(r => r.json()).then(m => {
        if (m && typeof m.u0 === 'number') eyePatchBounds = m;
      }).catch(() => {});

      loadTexture(0, 'assets/static_moon_gaze.webp');
      loadTexture(1, 'assets/motion_mask.webp');
      loadTexture(2, 'assets/eye_blink_patch.webp');

      glReady = true;
      return true;
    } catch (e) {
      console.error('WebGL init failed, falling back to static:', e);
      return false;
    }
  }

  // ---------- Viewport and DPI-aware layer sizing ----------
  let vw = window.innerWidth;
  let vh = window.innerHeight;
  let cachedArcGrad = null;
  let cachedWaveGrad = null;
  let cachedBlockGrad = null;
  let cachedColorKey = '';

  function rebuildCachedGradients() {
    const rgb = state.audioBarColor;
    cachedColorKey = rgb;
    cachedArcGrad = spectrumCtx.createLinearGradient(0, vh, 0, vh - 120);
    cachedArcGrad.addColorStop(0, `rgba(${rgb}, 0.42)`);
    cachedArcGrad.addColorStop(1, 'rgba(255, 245, 255, 0.94)');

    cachedWaveGrad = spectrumCtx.createLinearGradient(0, vh - 130, 0, vh);
    cachedWaveGrad.addColorStop(0, `rgba(${rgb}, 0.34)`);
    cachedWaveGrad.addColorStop(1, `rgba(${rgb}, 0.02)`);

    cachedBlockGrad = spectrumCtx.createLinearGradient(0, vh - 190, 0, vh - 96);
    cachedBlockGrad.addColorStop(0, 'rgba(255, 240, 255, 0.95)');
    cachedBlockGrad.addColorStop(1, `rgba(${rgb}, 0.45)`);
  }

  function setSize(canvas, w, h) {
    const width = Math.max(1, Math.round(w)), height = Math.max(1, Math.round(h));
    if (canvas.width === width && canvas.height === height) return;
    if (canvas === glCanvas) {
      // Resizing clears the drawing buffer. Keep the image visible until
      // the next GL draw, including when the host is paused or running at 1 Hz.
      body.dataset.glReady = 'off';
      nextTs = 0;
    }
    if (canvas.width !== width) canvas.width = width;
    if (canvas.height !== height) canvas.height = height;
  }

  let spectrumActive = false, spectrumIdle = 0;
  function layoutSpectrum(active) {
    spectrumActive = active;
    spectrumIdle = 0;
    spectrumCanvas.style.display = active ? 'block' : 'none';
    if (!active) { setSize(spectrumCanvas, 1, 1); return; }

    // Keep the fine strokes at display resolution and allocate only their
    // largest possible envelope. Ambient sprites have a separate fill budget.
    const st = state.audioBarStyle;
    const m = Math.min(vw, vh);
    let cx = vw / 2, rx = cx, top = 0, bottom = vh;
    if (st === 'arc_bottom') {
      rx = 0.65 * (0.44 * m + 92);
      top = vh - 0.28 * 0.44 * m - 92;
    } else if (st === 'halo_dense' || st === 'halo_ring') {
      cx = vw * (state.mirrorFlip ? 0.34 : 0.66);
      rx = m * (0.33 + 1.1 * 0.08) + 3;
      top = vh * 0.48 - rx; bottom = vh * 0.48 + rx;
    } else if (st === 'wave_ocean') {
      top = vh - 150;
    } else if (st === 'bold_blocks') {
      rx = Math.min(vw * 0.22, 330);
      top = vh - 195; bottom = vh - 96;
    } else if (st === 'dual_sides' || st === 'side_left' || st === 'side_right') {
      top = vh * 0.14; bottom = vh * 0.86;
      if (st !== 'dual_sides') { cx = st === 'side_left' ? 0 : vw; rx = 142; }
    } else {
      rx = Math.min(vw * 0.25, 360);
      top = vh - 178; bottom = vh - 98;
    }
    const x = Math.max(0, Math.floor(cx - rx - 6)), y = Math.max(0, Math.floor(top - 6));
    const w = Math.max(1, Math.min(vw, Math.ceil(cx + rx + 6)) - x);
    const h = Math.max(1, Math.min(vh, Math.ceil(bottom + 6)) - y);
    Object.assign(spectrumCanvas.style, {left:x + 'px', top:y + 'px', width:w + 'px', height:h + 'px'});
    const dpr = Math.min(window.devicePixelRatio || 1, state.qualityMode === 'balanced' ? 1 : 2,
      Math.sqrt(3840 * 2160 / (w * h)));
    setSize(spectrumCanvas, w * dpr, h * dpr);
    const sx = spectrumCanvas.width / w, sy = spectrumCanvas.height / h;
    spectrumCtx.setTransform(sx, 0, 0, sy, -x * sx, -y * sy);
    rebuildCachedGradients();
  }

  function resizeAll() {
    vw = Math.max(1, window.innerWidth);
    vh = Math.max(1, window.innerHeight);
    const live = body.dataset.motion !== 'static';
    const balanced = state.qualityMode === 'balanced';
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const maxDpr = Math.sqrt(3840 * 2160 / (vw * vh));
    // A low requested cadence never reduces spatial resolution.
    const ratio = balanced ? Math.min(dpr, 1, Math.sqrt(2560 * 1440 / (vw * vh))) : Math.min(dpr, maxDpr);
    const glScale = live && state.motionMode === 'realtime' && glReady
      ? ratio : 0;
    setSize(glCanvas, vw * glScale, vh * glScale);
    if (glScale) {
      gl.viewport(0, 0, glCanvas.width, glCanvas.height);
      gl.uniform2f(glUni.uRes, glCanvas.width, glCanvas.height);
    }
    const overlay = live && body.dataset.motion !== 'poster' && (state.fxStars || state.mouseTrail || state.mouseRipples);
    const pixelBudget = balanced ? 1920 * 1080 : 2560 * 1440;
    const ovScale = overlay ? Math.min(1, dpr, Math.sqrt(pixelBudget / (vw * vh))) : 0;
    setSize(ovCanvas, vw * ovScale, vh * ovScale);
    ovCtx.setTransform(ovCanvas.width / vw, 0, 0, ovCanvas.height / vh, 0, 0);
    if (miniCtx) {
      const miniDpr = live && state.audioWidgetBar && state.panelVisible ? dpr : 0;
      setSize(miniCanvas, 240 * miniDpr, 20 * miniDpr);
      miniCtx.setTransform(miniCanvas.width / 240, 0, 0, miniCanvas.height / 20, 0, 0);
    }
    layoutSpectrum(live && state.audioBarEnabled && audioEnergy >= 0.008);
  }

  // ---------- Offscreen Pre-rendered Sprites ----------
  function makeOrbSprite(rgb, size) {
    const c = document.createElement('canvas');
    c.width = c.height = size;
    const g = c.getContext('2d');
    const r = size / 2;
    const gr = g.createRadialGradient(r, r, 0, r, r, r);
    gr.addColorStop(0, 'rgba(255,255,255,0.96)');
    gr.addColorStop(0.28, `rgba(${rgb},0.58)`);
    gr.addColorStop(1, `rgba(${rgb},0)`);
    g.fillStyle = gr;
    g.fillRect(0, 0, size, size);
    return c;
  }

  function makeStar4Sprite(rgb, size) {
    const c = document.createElement('canvas');
    c.width = c.height = size;
    const g = c.getContext('2d');
    const r = size / 2;
    const gr = g.createRadialGradient(r, r, 0, r, r, r);
    gr.addColorStop(0, 'rgba(255,255,255,0.92)');
    gr.addColorStop(0.36, `rgba(${rgb},0.28)`);
    gr.addColorStop(1, `rgba(${rgb},0)`);
    g.fillStyle = gr;
    g.fillRect(0, 0, size, size);
    g.translate(r, r);
    g.fillStyle = 'rgba(255,255,255,0.95)';
    g.beginPath();
    const s = r * 0.82, t = r * 0.14;
    g.moveTo(0, -s);
    g.quadraticCurveTo(t * 0.6, -t * 0.6, s, 0);
    g.quadraticCurveTo(t * 0.6, t * 0.6, 0, s);
    g.quadraticCurveTo(-t * 0.6, t * 0.6, -s, 0);
    g.quadraticCurveTo(-t * 0.6, -t * 0.6, 0, -s);
    g.fill();
    return c;
  }

  const orbPurple = makeOrbSprite('188, 160, 255', 26);
  const orbSilver = makeOrbSprite('216, 228, 255', 24);
  const starSilver = makeStar4Sprite('212, 198, 255', 28);

  let stars = [];
  let trail = [];
  let ripples = [];
  function initStars() {
    stars = [];
    for (let i = 0; i < 42; i++) {
      stars.push({
        x: Math.random() * vw,
        y: Math.random() * vh,
        vx: (Math.random() - 0.5) * 0.18,
        vy: -0.06 - Math.random() * 0.20,
        size: 6 + Math.random() * 13,
        alpha: 0.22 + Math.random() * 0.56,
        phase: Math.random() * Math.PI * 2,
        pspeed: 0.016 + Math.random() * 0.028,
        kind: i % 5 === 0 ? 'star' : (i % 2 === 0 ? 'purple' : 'silver'),
        depth: 0.35 + Math.random() * 0.75
      });
    }
  }

  // ---------- One-Shot Seamless Cinematic GPU Intro (0.0 -> 4.2s) ----------
  const INTRO_DUR = 4.20;
  let introActive = false;
  let introElapsed = 999;

  // Natural blinking scheduler
  let blinkVal = forcedBlink ? 1.0 : 0.0;
  let blinkTimer = 3.8 + Math.random() * 2.8;
  let blinkPhase = -1; // >=0 while blinking (0..0.34s)

  function startIntro() {
    if (state.motionMode === 'static' || state.motionMode === 'poster') {
      state.motionMode = 'realtime';
    }
    if (state.motionMode === 'video') {
      state.motionMode = 'realtime';
      unloadLiteVideo();
    }
    introActive = true;
    lastTs = nextTs = 0;
    introElapsed = 0;
    body.dataset.intro = 'playing';
    updateBadgeText();
    applyUIState();
  }

  function finishIntroImmediate() {
    introActive = false;
    introElapsed = INTRO_DUR + 1;
    body.dataset.intro = 'done';
  }

  function evalIntroCamera(t) {
    // Smooth one-shot camera choreography (ZERO hard cuts!):
    //  0.00 -> 0.55s: Twilight wake-up close-up on violet eyes (zoom 2.02, blink 1 -> 0)
    //  0.55 -> 2.10s: Glide smoothly toward hand cradling crescent moon (zoom 2.02 -> 1.44)
    //  2.10 -> 4.20s: Sweep pull-out to full panorama (zoom 1.44 -> 1.00)
    const dim = 1.0 - easeOutCubic(t / 0.58);
    let zoom = 1.0;
    let cx = 0.50, cy = 0.50;
    let iBlink = 0.0;

    if (t < 0.55) {
      zoom = 2.02;
      cx = 0.635; cy = 0.390;
      iBlink = 1.0 - easeInOutCubic((t - 0.14) / 0.38);
    } else if (t < 2.10) {
      const k = easeInOutCubic((t - 0.55) / 1.55);
      zoom = 2.02 + (1.44 - 2.02) * k;
      cx = 0.635 + (0.610 - 0.635) * k;
      cy = 0.390 + (0.495 - 0.390) * k;
      iBlink = 0.0;
    } else if (t < INTRO_DUR) {
      const k = easeInOutCubic((t - 2.10) / (INTRO_DUR - 2.10));
      zoom = 1.44 + (1.00 - 1.44) * k;
      cx = 0.610 + (0.500 - 0.610) * k;
      cy = 0.495 + (0.500 - 0.495) * k;
      iBlink = 0.0;
    }

    if (state.mirrorFlip) cx = 1.0 - cx;
    return { zoom, cx, cy, dim: clamp(dim, 0, 1) * 0.88, blink: clamp(iBlink, 0, 1) };
  }

  // ---------- Render Single WebGL Frame ----------
  function renderWebGLFrame(tSec) {
    if (!glReady || !glTexturesReady || state.motionMode !== 'realtime' || state.qualityMode === 'eco' || state.paused || document.hidden) return;

    const baseZoom = clamp(state.zoomScale, 100, 135) / 100;
    let camZoom = baseZoom;
    let camX = 0.50, camY = 0.50;
    let introDim = 0.0;
    let curBlink = forcedBlink ? 1.0 : blinkVal;

    if (forcedIntroT !== null) {
      const c = evalIntroCamera(forcedIntroT);
      camZoom = c.zoom * baseZoom; camX = c.cx; camY = c.cy; introDim = c.dim; curBlink = forcedBlink ? 1.0 : c.blink;
    } else if (introActive) {
      const c = evalIntroCamera(introElapsed);
      camZoom = c.zoom * baseZoom; camX = c.cx; camY = c.cy; introDim = c.dim; curBlink = c.blink;
    }

    const fitX = glCanvas.width / sourceW, fitY = glCanvas.height / sourceH;
    const magnification = camZoom * (state.fitMode === 'contain' ? Math.min(fitX, fitY) : Math.max(fitX, fitY));
    gl.uniform1f(glUni.uSampleBias, clamp((magnification - 1) * 0.45, 0, 0.48));
    gl.uniform1f(glUni.uTime, tSec);
    gl.uniform1f(glUni.uMirror, state.mirrorFlip ? 1.0 : 0.0);
    gl.uniform1f(glUni.uFitContain, state.fitMode === 'contain' ? 1.0 : 0.0);
    gl.uniform1f(glUni.uZoom, camZoom);
    gl.uniform2f(glUni.uCamCenter, camX, camY);

    const parAmt = (state.mouseParallax && state.qualityMode !== 'eco') ? 0.009 : 0.0;
    gl.uniform2f(glUni.uParallax, curMx * parAmt, curMy * parAmt * 0.6);
    gl.uniform2f(glUni.uMouseUv, mouseUvX, mouseUvY);
    gl.uniform1f(glUni.uMouseVel, mouseVelSmooth);
    gl.uniform1f(glUni.uHairStrength, state.qualityMode === 'eco' ? 0.0 : (clamp(state.fxHairFlow, 0, 160) / 100));
    gl.uniform1f(glUni.uStarsEnabled, state.fxStars ? 1.0 : 0.0);
    gl.uniform1f(glUni.uGlowEnabled, state.fxMoonGlow ? 1.0 : 0.0);
    gl.uniform1f(glUni.uAudioEnergy, audioEnergy);
    gl.uniform1f(glUni.uBlink, curBlink);
    gl.uniform4f(glUni.uEyeBounds, eyePatchBounds.u0, eyePatchBounds.v0, eyePatchBounds.u1, eyePatchBounds.v1);
    gl.uniform1f(glUni.uIntroDim, introDim);

    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    if (body.dataset.glReady !== 'on') body.dataset.glReady = 'on';
  }

  // ---------- Preview Edition: Video Mode Disabled (no missing video requests) ----------
  function mountLiteVideo() {
    // Video assets are intentionally excluded from the lightweight web preview.
    showPreviewToast('轻量视频模式仅完整主题包支持，当前已保持 WebGL 实时微动预览');
  }

  function unloadLiteVideo() {
    if (!videoLite) return;
    videoLite.pause();
    videoLite.classList.add('hidden');
    delete body.dataset.vidReady;
    if (videoLite.getAttribute('src')) {
      videoLite.removeAttribute('src');
      videoLite.load();
    }
  }

  if (videoLite) {
    videoLite.addEventListener('playing', () => { body.dataset.vidReady = 'on'; });
    videoLite.addEventListener('loadeddata', () => { body.dataset.vidReady = 'on'; });
  }

  function applyVideoVolume() {
    const vol = clamp(state.audioVolume, 0, 100) / 100;
    const muted = Boolean(state.audioMuted) || vol <= 0.001;
    if (videoLite) {
      videoLite.muted = muted;
      videoLite.volume = vol;
    }
    const icon = muted ? '🔇' : (vol > 0.5 ? '🔊' : '🔉');
    if (btnDrawerMute) btnDrawerMute.textContent = icon;
    if (sliderVolume) sliderVolume.value = String(Math.round(state.audioVolume));
    if (labelVolume) labelVolume.textContent = `${Math.round(state.audioVolume)}%`;
  }

  // ---------- Interactive Monthly Calendar ----------
  let calCursorYear = new Date().getFullYear();
  let calCursorMonth = new Date().getMonth();

  function renderCalendar() {
    if (!calGrid || !calTitle) return;
    const now = new Date();
    const ty = now.getFullYear(), tm = now.getMonth(), td = now.getDate();
    calTitle.textContent = `${calCursorYear}年 ${calCursorMonth + 1}月`;
    const firstDay = new Date(calCursorYear, calCursorMonth, 1);
    const startOffset = (firstDay.getDay() + 6) % 7;
    const daysInMonth = new Date(calCursorYear, calCursorMonth + 1, 0).getDate();
    const prevMonthDays = new Date(calCursorYear, calCursorMonth, 0).getDate();

    const frag = document.createDocumentFragment();
    for (let i = 0; i < 42; i++) {
      const cell = document.createElement('div');
      cell.className = 'cal-day';
      let d;
      if (i < startOffset) { d = prevMonthDays - startOffset + i + 1; cell.classList.add('other-month'); }
      else if (i >= startOffset + daysInMonth) { d = i - startOffset - daysInMonth + 1; cell.classList.add('other-month'); }
      else {
        d = i - startOffset + 1;
        if (calCursorYear === ty && calCursorMonth === tm && d === td) cell.classList.add('today');
      }
      cell.textContent = String(d);
      frag.appendChild(cell);
    }
    calGrid.innerHTML = '';
    calGrid.appendChild(frag);
  }
  calPrev.addEventListener('click', () => { if (--calCursorMonth < 0) { calCursorMonth = 11; calCursorYear--; } renderCalendar(); });
  calNext.addEventListener('click', () => { if (++calCursorMonth > 11) { calCursorMonth = 0; calCursorYear++; } renderCalendar(); });
  calToday.addEventListener('click', () => { const n = new Date(); calCursorYear = n.getFullYear(); calCursorMonth = n.getMonth(); renderCalendar(); });

  // ---------- Clock & Greeting ----------
  let lastDayKey = '';
  function updateClock() {
    const now = new Date();
    const h24 = now.getHours();
    let hd = h24;
    if (!state.clock24h) {
      hd = h24 % 12 || 12;
      clockAmpm.textContent = h24 >= 12 ? 'PM' : 'AM';
      clockAmpm.classList.remove('hidden');
    } else clockAmpm.classList.add('hidden');
    clockHm.textContent = `${String(hd).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    clockSec.textContent = `${String(now.getSeconds()).padStart(2, '0')}s`;
    dateText.textContent = `${now.getFullYear()}年${now.getMonth() + 1}月${now.getDate()}日`;
    weekText.textContent = ZH_WEEKDAYS[now.getDay()];

    let gz = '深蓝星夜 · 执月', ge = 'STARRY MOONLIT';
    if (h24 >= 5 && h24 < 9) { gz = '破晓星辰 · 初醒'; ge = 'DAWN STARLIGHT'; }
    else if (h24 >= 9 && h24 < 12) { gz = '晨光微漾 · 静谧'; ge = 'MORNING GLASS'; }
    else if (h24 >= 12 && h24 < 17) { gz = '午后澄澈 · 浮光'; ge = 'CLEAR HORIZON'; }
    else if (h24 >= 17 && h24 < 20) { gz = '暮色紫霞 · 升月'; ge = 'MOONRISE DUSK'; }
    greetingText.textContent = gz;
    greetingEn.textContent = ge;

    const dk = `${now.getFullYear()}-${now.getMonth()}-${now.getDate()}`;
    if (dk !== lastDayKey) {
      lastDayKey = dk;
      calCursorYear = now.getFullYear(); calCursorMonth = now.getMonth();
      renderCalendar();
    }
  }
  setInterval(() => { if (!state.paused && !document.hidden) updateClock(); }, 1000);

  // ---------- Audio Engine ----------
  const NUM_BARS = 64;
  const smoothBins = new Float32Array(NUM_BARS);
  const rawTargets = new Float32Array(NUM_BARS);
  let audioEnergy = 0;
  let simPhase = 0;
  let hasLiveAudio = false, lastAudioMs = 0;

  function ingestWeAudio(arr) {
    if (!arr || arr.length < 2 || state.paused || document.hidden || body.dataset.motion === 'static') return;
    lastAudioMs = performance.now();
    const half = Math.min(64, Math.floor(arr.length / 2));
    const sens = clamp(state.audioBarSensitivity, 0.4, 3.0);
    let peak = 0;
    for (let i = 0; i < NUM_BARS; i++) {
      const idx = Math.min(half - 1, Math.floor((i / NUM_BARS) * half));
      const v = ((arr[idx] || 0) + (arr[idx + half] || 0)) * 0.5;
      if (v > peak) peak = v;
      rawTargets[i] = clamp(Math.pow(v * sens * (i >= 6 && i <= 34 ? 1.32 : 0.92), 0.85), 0, 1.2);
    }
    hasLiveAudio = peak > 0.008;
    if (body.dataset.motion === 'poster' && hasLiveAudio && !frame &&
        (state.audioBarEnabled || (state.audioWidgetBar && state.panelVisible))) scheduleTick();
  }

  function updateAudio(dt) {
    if (state.simAudio) {
      simPhase += dt * 3.1;
      for (let i = 0; i < NUM_BARS; i++) {
        const t = i / (NUM_BARS - 1);
        const w = 0.32 + 0.28 * Math.sin(simPhase + t * 7.5) + 0.22 * Math.sin(simPhase * 1.9 - t * 12.0);
        rawTargets[i] = clamp(Math.max(0.05, w * (0.45 + 0.55 * Math.sin(t * Math.PI))) * state.audioBarSensitivity * 0.65, 0, 1.0);
      }
      hasLiveAudio = true;
    }
    if (!state.simAudio && lastAudioMs && performance.now() - lastAudioMs >= 900) {
      lastAudioMs = 0; hasLiveAudio = false; rawTargets.fill(0);
    }
    const attack = ease60(0.32, dt), release = ease60(0.14, dt);
    let sum = 0;
    for (let i = 0; i < NUM_BARS; i++) {
      const tgt = rawTargets[i];
      smoothBins[i] += (tgt - smoothBins[i]) * (tgt > smoothBins[i] ? attack : release);
      sum += smoothBins[i];
    }
    audioEnergy = clamp(sum / NUM_BARS, 0, 1);
  }

  function sampleFreq(t) {
    const p = clamp(t, 0, 1) * (NUM_BARS - 1);
    const i0 = Math.floor(p), i1 = Math.min(NUM_BARS - 1, i0 + 1);
    return smoothBins[i0] * (1 - (p - i0)) + smoothBins[i1] * (p - i0);
  }

  // ---------- Ambient sprites and pointer effects ----------
  function renderOverlay(dt) {
    const drawOverlay = body.dataset.motion !== 'poster' &&
      (state.fxStars || (state.mouseTrail && state.qualityMode === 'ultra' && trail.length) || ripples.length);
    if (overlayDirty) ovCtx.clearRect(0, 0, vw, vh);
    if (miniDirty && miniCtx) miniCtx.clearRect(0, 0, 240, 20);
    overlayDirty = !!drawOverlay;
    miniDirty = false;
    if (state.qualityMode === 'eco') return;

    const rgb = state.audioBarColor;
    const isBal = state.qualityMode === 'balanced';

    // 1. Mini bar inside glass panel
    if (state.audioWidgetBar && state.panelVisible && miniCtx && (hasLiveAudio || audioEnergy > 0.015)) {
      miniDirty = true;
      const bars = 28, mw = 240, mh = 20, step = mw / bars, bw = Math.max(2, step * 0.48);
      miniCtx.fillStyle = `rgba(${rgb}, 0.78)`;
      for (let i = 0; i < bars; i++) {
        const v = clamp(sampleFreq(i / bars), 0, 1);
        const h = Math.max(2, v * (mh - 3));
        miniCtx.fillRect(i * step + (step - bw) * 0.5, mh - h, bw, h);
      }
    }

    if (!drawOverlay) return;
    // 2. Ambient floating stars & 4-pt starlight
    if (state.fxStars) {
      const cnt = isBal ? 20 : stars.length;
      const px = (state.mouseParallax ? curMx : 0) * 10;
      const py = (state.mouseParallax ? curMy : 0) * 6;
      for (let i = 0; i < cnt; i++) {
        const st = stars[i];
        st.x += st.vx * dt * 60; st.y += st.vy * dt * 60; st.phase += st.pspeed * dt * 60;
        if (st.y < -18) { st.y = vh + 18; st.x = Math.random() * vw; }
        if (st.x < -18) st.x = vw + 18;
        if (st.x > vw + 18) st.x = -18;
        ovCtx.globalAlpha = clamp(st.alpha * (0.5 + 0.5 * Math.sin(st.phase)) * (1 + audioEnergy * 0.4), 0.08, 0.88);
        const spr = st.kind === 'star' ? starSilver : (st.kind === 'purple' ? orbPurple : orbSilver);
        const s = st.size;
        ovCtx.drawImage(spr, st.x - s * 0.5 - px * st.depth, st.y - s * 0.5 - py * st.depth, s, s);
      }
      ovCtx.globalAlpha = 1;
    }

    // 3. Mouse stardust trail
    if (state.mouseTrail && !isBal && trail.length) {
      for (let i = trail.length - 1; i >= 0; i--) {
        const p = trail[i];
        p.x += p.vx * dt * 60; p.y += p.vy * dt * 60; p.life -= dt * 2.1;
        if (p.life <= 0) { trail.splice(i, 1); continue; }
        ovCtx.globalAlpha = clamp(p.life * 0.78, 0, 1);
        const s = p.size * (1.5 + p.life);
        ovCtx.drawImage(orbPurple, p.x - s * 0.5, p.y - s * 0.5, s, s);
      }
      ovCtx.globalAlpha = 1;
    }

    // 4. Click liquid glass ripples
    if (ripples.length) {
      for (let i = ripples.length - 1; i >= 0; i--) {
        const rp = ripples[i];
        rp.r += (rp.maxR + 1.4 / 0.085 - rp.r) * ease60(0.085, dt);
        rp.life -= dt * 1.5;
        if (rp.life <= 0) { ripples.splice(i, 1); continue; }
        ovCtx.beginPath();
        ovCtx.arc(rp.x, rp.y, rp.r, 0, Math.PI * 2);
        ovCtx.strokeStyle = `rgba(240, 232, 255, ${(rp.life * 0.56).toFixed(3)})`;
        ovCtx.lineWidth = 1.8;
        ovCtx.stroke();
      }
    }

  }

  function renderSpectrum(dt) {
    if (!state.audioBarEnabled || audioEnergy < 0.008) {
      if (spectrumActive) {
        if (spectrumIdle === 0) spectrumCtx.clearRect(0, 0, vw, vh);
        spectrumIdle += dt;
        if (spectrumIdle >= 1) layoutSpectrum(false);
      }
      return;
    }
    if (!spectrumActive) layoutSpectrum(true);
    else if (cachedColorKey !== state.audioBarColor) rebuildCachedGradients();
    spectrumIdle = 0;
    spectrumCtx.clearRect(0, 0, vw, vh);
    const rgb = state.audioBarColor;
    const alpha = clamp(state.audioBarOpacity, 10, 100) / 100;
    const st = state.audioBarStyle;
    spectrumCtx.save();
    spectrumCtx.globalAlpha = alpha;
    spectrumCtx.lineCap = 'round';

    if (st === 'arc_bottom') {
      const cx = vw * 0.5, r = Math.min(vw, vh) * 0.44, cy = vh + r * 0.72;
      const a0 = -Math.PI * 0.72, a1 = -Math.PI * 0.28, n = 48, maxL = 80;
      spectrumCtx.beginPath();
      for (let i = 0; i < n; i++) {
        const t = i / (n - 1), ang = a0 + (a1 - a0) * t;
        const v = clamp(sampleFreq(Math.abs(t - 0.5) * 1.7), 0, 1.1);
        const cs = Math.cos(ang), sn = Math.sin(ang), l = 4 + v * maxL;
        spectrumCtx.moveTo(cx + cs * r, cy + sn * r);
        spectrumCtx.lineTo(cx + cs * (r + l), cy + sn * (r + l));
      }
      spectrumCtx.lineWidth = 5.0; spectrumCtx.strokeStyle = 'rgba(8,5,22,0.52)'; spectrumCtx.stroke();
      spectrumCtx.lineWidth = 2.8; spectrumCtx.strokeStyle = cachedArcGrad; spectrumCtx.stroke();
    } else if (st === 'halo_dense' || st === 'halo_ring') {
      const hx = state.mirrorFlip ? vw * 0.34 : vw * 0.66, hy = vh * 0.48;
      const n = st === 'halo_dense' ? 96 : 64;
      const baseR = Math.min(vw, vh) * 0.33, maxL = Math.min(vw, vh) * 0.08;
      spectrumCtx.beginPath();
      for (let i = 0; i < n; i++) {
        const ang = (i / n) * Math.PI * 2 - Math.PI / 2;
        const sym = (i < n / 2 ? i : n - i) / (n / 2);
        const v = clamp(sampleFreq(sym), 0, 1.1);
        const cs = Math.cos(ang), sn = Math.sin(ang), l = 3 + v * maxL;
        spectrumCtx.moveTo(hx + cs * baseR, hy + sn * baseR);
        spectrumCtx.lineTo(hx + cs * (baseR + l), hy + sn * (baseR + l));
      }
      spectrumCtx.lineWidth = st === 'halo_dense' ? 3.8 : 4.8; spectrumCtx.strokeStyle = 'rgba(8,5,22,0.50)'; spectrumCtx.stroke();
      spectrumCtx.lineWidth = st === 'halo_dense' ? 1.8 : 2.6; spectrumCtx.strokeStyle = `rgb(${rgb})`; spectrumCtx.stroke();
    } else if (st === 'wave_ocean') {
      const phase = sceneTime * 1.4;
      spectrumCtx.beginPath(); spectrumCtx.moveTo(0, vh);
      for (let i = 0; i <= 52; i++) {
        const t = i / 52, x = t * vw;
        const v = sampleFreq(Math.abs(t - 0.5) * 1.6);
        spectrumCtx.lineTo(x, vh - 26 - v * 96 * (0.35 + 0.65 * Math.sin(t * Math.PI)) + Math.sin(t * 10 + phase) * 8);
      }
      spectrumCtx.lineTo(vw, vh); spectrumCtx.closePath();
      spectrumCtx.fillStyle = cachedWaveGrad; spectrumCtx.fill();
    } else if (st === 'bold_blocks') {
      const n = 24, tw = Math.min(vw * 0.44, 660), step = tw / n, bw = step * 0.62, sx = vw * 0.5 - tw * 0.5, cy = vh - 96;
      spectrumCtx.fillStyle = cachedBlockGrad;
      for (let i = 0; i < n; i++) {
        const h = Math.max(5, clamp(sampleFreq(i / (n - 1)), 0, 1.1) * 90);
        spectrumCtx.fillRect(sx + i * step, cy - h, bw, h);
      }
    } else if (st === 'dual_sides' || st === 'side_left' || st === 'side_right') {
      const sides = st === 'dual_sides' ? [false, true] : [st === 'side_right'];
      const n = 34, pad = vh * 0.14, step = (vh - pad * 2) / n;
      spectrumCtx.beginPath();
      for (const isR of sides) {
        const ex = isR ? vw - 14 : 14, dir = isR ? -1 : 1;
        for (let i = 0; i < n; i++) {
          const t = i / (n - 1), v = clamp(sampleFreq(Math.abs(t - 0.5) * 1.8), 0, 1.1);
          const y = pad + (i + 0.5) * step;
          spectrumCtx.moveTo(ex, y); spectrumCtx.lineTo(ex + dir * (4 + v * 112), y);
        }
      }
      spectrumCtx.lineWidth = 4.6; spectrumCtx.strokeStyle = 'rgba(8,5,22,0.48)'; spectrumCtx.stroke();
      spectrumCtx.lineWidth = 2.6; spectrumCtx.strokeStyle = `rgb(${rgb})`; spectrumCtx.stroke();
    } else {
      const tw = Math.min(vw * 0.50, 720), sx = vw * 0.5 - tw * 0.5, cy = vh - 98;
      spectrumCtx.beginPath();
      for (let i = 0; i < NUM_BARS; i++) {
        const t = i / (NUM_BARS - 1), x = sx + t * tw, y = cy - smoothBins[i] * Math.sin(t * Math.PI) * 66;
        if (i === 0) spectrumCtx.moveTo(x, y); else spectrumCtx.lineTo(x, y);
      }
      spectrumCtx.lineWidth = 2.4; spectrumCtx.strokeStyle = `rgb(${rgb})`; spectrumCtx.stroke();
    }
    spectrumCtx.restore();
  }

  // ---------- Pointer Handling (Zero idle DOM mutation!) ----------
  let targetMx = 0, targetMy = 0, curMx = 0, curMy = 0;
  let mouseUvX = 0.5, mouseUvY = 0.5;
  let mouseVel = 0, mouseVelSmooth = 0;
  let lastPanelParX = 0, lastPanelParY = 0;
  const glintCards = Array.from(document.querySelectorAll('[data-glint="true"]'));

  let pendingGlint = null;
  let glintFrame = 0;
  function flushGlint() {
    glintFrame = 0;
    if (!pendingGlint || state.paused || document.hidden || state.qualityMode === 'eco') return;
    const { cx, cy } = pendingGlint;
    for (const el of glintCards) {
      if (el.offsetParent === null) continue;
      const r = el.getBoundingClientRect();
      // Only update cards the cursor is actually over (plus 24px halo) — zero global churn!
      if (cx >= r.left - 24 && cx <= r.right + 24 && cy >= r.top - 24 && cy <= r.bottom + 24) {
        el.style.setProperty('--glint-x', `${(((cx - r.left) / Math.max(1, r.width)) * 100).toFixed(1)}%`);
        el.style.setProperty('--glint-y', `${(((cy - r.top) / Math.max(1, r.height)) * 100).toFixed(1)}%`);
      }
    }
  }

  window.addEventListener('pointermove', (ev) => {
    if (state.paused || document.hidden) return;
    const nx = ev.clientX / Math.max(1, vw);
    const ny = ev.clientY / Math.max(1, vh);
    const dx = nx - mouseUvX, dy = ny - mouseUvY;
    mouseUvX = nx; mouseUvY = ny;
    mouseVel = Math.min(1.5, Math.hypot(dx, dy) * 32.0);
    targetMx = (nx - 0.5) * 2;
    targetMy = (ny - 0.5) * 2;

    if (state.dockMode === 'auto_hide') {
      if (ev.clientY > vh - 90) liquidDock.classList.add('revealed');
      else if (dockDrawer.classList.contains('collapsed')) liquidDock.classList.remove('revealed');
    }

    pendingGlint = { cx: ev.clientX, cy: ev.clientY };
    if (!glintFrame && state.qualityMode !== 'eco') glintFrame = requestAnimationFrame(flushGlint);

    if (body.dataset.motion === 'poster') {
      if (state.mouseParallax && !frame) scheduleTick();
      return;
    }
    if (body.dataset.motion !== 'static' && state.mouseTrail && state.qualityMode === 'ultra' && !introActive && Math.random() < 0.5) {
      trail.push({
        x: ev.clientX, y: ev.clientY,
        vx: (Math.random() - 0.5) * 0.8, vy: -0.35 - Math.random() * 0.5,
        size: 6 + Math.random() * 6, life: 1
      });
      if (trail.length > 32) trail.shift();
    }
  }, { passive: true });

  window.addEventListener('pointerdown', (ev) => {
    if (state.paused || document.hidden || ev.target.closest('button, input, .liquid-dock, .cal-btn')) return;
    if (body.dataset.motion !== 'static' && body.dataset.motion !== 'poster' && state.mouseRipples && state.qualityMode !== 'eco') {
      ripples.push({ x: ev.clientX, y: ev.clientY, r: 8, maxR: 112, life: 1 });
      if (ripples.length > 5) ripples.shift();
    }
    // Click near girl triggers a gentle interactive blink!
    if (state.motionMode === 'realtime' && state.fxBlink && !introActive && blinkPhase < 0) {
      const gx = state.mirrorFlip ? 0.34 : 0.64;
      if (Math.hypot(ev.clientX / vw - gx, ev.clientY / vh - 0.40) < 0.16) {
        blinkPhase = 0;
      }
    }
  }, { passive: true });

  // ---------- Badge & UI Sync ----------
  function updateBadgeText() {
    if (!modeBadgeText) return;
    if (body.dataset.motion === 'poster') {
      const info = STATIC_ASSETS[state.staticPreset] || STATIC_ASSETS.moon_gaze;
      modeBadgeText.textContent = `静帧频谱 · ${info.label}`;
    } else if (body.dataset.motion === 'static') {
      const info = STATIC_ASSETS[state.staticPreset] || STATIC_ASSETS.moon_gaze;
      modeBadgeText.textContent = `静态预览 · ${info.label}`;
    } else if (introActive) {
      modeBadgeText.textContent = '一镜入场 · 实时微动';
    } else {
      modeBadgeText.textContent = '星月夜 · 实时微动预览';
    }
  }

  function applyUIState() {
    if (body.dataset.quality !== state.qualityMode) nextTs = lastTs = fpsAcc = fpsN = 0;
    body.dataset.quality = state.qualityMode;
    if (state.motionMode === 'realtime' && state.qualityMode !== 'eco' && !glAttempted) {
      glAttempted = true;
      initWebGL();
    }
    const still = state.motionMode === 'static' || state.qualityMode === 'eco' ||
      (state.motionMode === 'realtime' && !glReady);
    body.dataset.motion = still ? 'static' : state.motionMode;
    if (state.motionMode === 'poster') {
      // Keep both frequency meters. Release the full-screen animation surfaces.
      overlayDirty = false;
      trail.length = ripples.length = 0;
    }
    if (still) {
      finishIntroImmediate();
      overlayDirty = miniDirty = false;
      trail.length = ripples.length = 0;
    }
    resizeAll();
    scheduleTick();
    body.dataset.glass = state.glassStyle;
    body.dataset.dock = state.dockMode;
    body.dataset.mirror = state.mirrorFlip ? 'on' : 'off';

    root.style.setProperty('--fit-mode', state.fitMode);
    root.style.setProperty('--veil-alpha', String(clamp(state.veilOpacity, 0, 50) / 100));
    root.style.setProperty('--mirror-sx', state.mirrorFlip ? '-1' : '1');
    root.style.setProperty('--glass-blur', `${clamp(state.glassBlur, 0, 32)}px`);
    root.style.setProperty('--glass-alpha', String(clamp(state.glassAlpha, 4, 42) / 100));
    root.style.setProperty('--glass-sat', `${clamp(state.glassSat, 100, 220)}%`);

    if (!state.mouseParallax && (lastPanelParX || lastPanelParY)) {
      lastPanelParX = lastPanelParY = 0;
      glassPanel.style.transform = '';
    }
    const pxVal = state.autoFlipPanel && state.mirrorFlip && state.panelX <= 50 ? 100 - state.panelX : state.panelX;
    root.style.setProperty('--panel-x', `${clamp(pxVal, 8, 92)}%`);
    root.style.setProperty('--panel-y', `${clamp(state.panelY, 12, 88)}%`);
    root.style.setProperty('--panel-scale', String(clamp(state.panelScale, 60, 145) / 100));
    root.style.setProperty('--panel-opacity', String(clamp(state.panelOpacity, 25, 100) / 100));

    const preset = STATIC_ASSETS[state.staticPreset] || STATIC_ASSETS.moon_gaze;
    if (staticImg.getAttribute('src') !== preset.src) staticImg.src = preset.src;

    glassPanel.classList.toggle('panel-hidden', !state.panelVisible);
    widgetGreeting.classList.toggle('hidden', !state.greetingEnabled);
    widgetClock.classList.toggle('hidden', !state.clockEnabled);
    clockSec.classList.toggle('hidden', !state.clockSeconds);
    widgetAudioWrap.classList.toggle('hidden', !state.audioWidgetBar);
    widgetDateRow.classList.toggle('hidden', !state.dateEnabled);
    widgetCalendar.classList.toggle('hidden', state.glassStyle !== 'full_calendar');
    widgetCustomText.classList.toggle('hidden', !state.customTextEnabled);
    customText1.textContent = state.customText1;
    customText2.textContent = state.customText2;

    modeBadge.classList.toggle('hidden', !state.modeBadge);
    fpsBadge.classList.toggle('hidden', !state.fpsEnabled);
    if (still && state.fpsEnabled) fpsValue.textContent = '0 FPS';
    if (!state.mediaEnabled) widgetMedia.classList.add('hidden');
    if (rowVideoAudio) rowVideoAudio.classList.toggle('hidden', state.motionMode !== 'video');

    // Sync video lifecycle strictly on demand
    if (!still && state.motionMode === 'video') mountLiteVideo();
    else unloadLiteVideo();

    // Sync Dock buttons & Drawer controls
    const modeLabels = { realtime: '实时', static: '静态', video: '视频', poster: '频谱' };
    dockMotionLabel.textContent = modeLabels[state.motionMode] || '实时';
    dockMotion.classList.toggle('active', state.motionMode !== 'static');
    dockStaticLabel.textContent = preset.label;
    dockMirror.classList.toggle('active', state.mirrorFlip);
    dockCalendar.classList.toggle('active', state.panelVisible);
    if (sliderHair) sliderHair.value = String(state.fxHairFlow);
    if (labelHair) labelHair.textContent = `${Math.round(state.fxHairFlow)}%`;
    if (sliderBlur) sliderBlur.value = String(state.glassBlur);
    if (labelBlur) labelBlur.textContent = `${Math.round(state.glassBlur)}px`;
    if (sliderAlpha) sliderAlpha.value = String(state.glassAlpha);
    if (labelAlpha) labelAlpha.textContent = `${Math.round(state.glassAlpha)}%`;
    if (btnToggleBlink) btnToggleBlink.classList.toggle('active', state.fxBlink);
    if (btnToggleGlow) btnToggleGlow.classList.toggle('active', state.fxMoonGlow);
    if (btnToggleIntro) btnToggleIntro.classList.toggle('active', state.introEnabled);
    if (btnSimAudio) btnSimAudio.classList.toggle('active', state.simAudio);

    document.querySelectorAll('.seg-btn[data-action]').forEach((btn) => {
      const a = btn.dataset.action, v = btn.dataset.val;
      const active =
        (a === 'motion' && state.motionMode === v) ||
        (a === 'static' && state.staticPreset === v) ||
        (a === 'glass' && state.glassStyle === v) ||
        (a === 'quality' && state.qualityMode === v) ||
        (a === 'viz' && state.audioBarStyle === v);
      btn.classList.toggle('active', active);
    });

    updateClock();
    updateBadgeText();
    if (state.motionMode === 'realtime' && glReady && glTexturesReady) {
      renderWebGLFrame(sceneTime);
    }
  }

  // ---------- Event Wiring ----------
  dockMotion.addEventListener('click', () => {
    const order = ['realtime', 'static', 'poster'];
    state.motionMode = order[(order.indexOf(state.motionMode) + 1) % order.length];
    finishIntroImmediate();
    applyUIState();
  });
  dockReplay.addEventListener('click', startIntro);
  dockCycleStatic.addEventListener('click', () => {
    const idx = STATIC_KEYS.indexOf(state.staticPreset);
    state.staticPreset = STATIC_KEYS[(idx + 1) % STATIC_KEYS.length];
    if (state.motionMode !== 'poster') state.motionMode = 'static';
    finishIntroImmediate();
    applyUIState();
  });
  dockMirror.addEventListener('click', () => { state.mirrorFlip = !state.mirrorFlip; applyUIState(); });
  dockCalendar.addEventListener('click', () => { state.panelVisible = !state.panelVisible; applyUIState(); });

  const toggleDrawer = (forceOpen) => {
    const open = forceOpen !== undefined ? forceOpen : dockDrawer.classList.contains('collapsed');
    dockDrawer.classList.toggle('collapsed', !open);
    liquidDock.classList.toggle('expanded', open);
    dockSettings.classList.toggle('active', open);
  };
  dockSettings.addEventListener('click', () => toggleDrawer());
  btnDrawerClose.addEventListener('click', () => toggleDrawer(false));

  document.querySelectorAll('.seg-btn[data-action]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const a = btn.dataset.action, v = btn.dataset.val;
      if (a === 'motion') {
        if (v === 'video') {
          showPreviewToast('轻量视频模式仅完整主题包支持，在线预览可选实时微动、静态或静帧频谱');
          return;
        }
        state.motionMode = v;
        if (v !== 'realtime') finishIntroImmediate();
      }
      if (a === 'static') {
        state.staticPreset = v;
        if (state.motionMode !== 'poster') state.motionMode = 'static';
        finishIntroImmediate();
      }
      if (a === 'glass') { state.glassStyle = v; state.panelVisible = true; }
      if (a === 'quality') state.qualityMode = v;
      if (a === 'viz') state.audioBarStyle = v;
      applyUIState();
    });
  });

  sliderHair.addEventListener('input', () => { state.fxHairFlow = Number(sliderHair.value); if (labelHair) labelHair.textContent = `${state.fxHairFlow}%`; });
  sliderBlur.addEventListener('input', () => { state.glassBlur = Number(sliderBlur.value); applyUIState(); });
  sliderAlpha.addEventListener('input', () => { state.glassAlpha = Number(sliderAlpha.value); applyUIState(); });
  sliderVolume.addEventListener('input', () => { state.audioVolume = Number(sliderVolume.value); if (state.audioVolume > 0) state.audioMuted = false; applyVideoVolume(); });
  btnDrawerMute.addEventListener('click', () => { state.audioMuted = !state.audioMuted; applyVideoVolume(); });
  btnToggleBlink.addEventListener('click', () => { state.fxBlink = !state.fxBlink; if (!state.fxBlink) blinkVal = 0; applyUIState(); });
  btnToggleGlow.addEventListener('click', () => { state.fxMoonGlow = !state.fxMoonGlow; applyUIState(); });
  btnToggleIntro.addEventListener('click', () => { state.introEnabled = !state.introEnabled; applyUIState(); });
  btnSimAudio.addEventListener('click', () => { state.simAudio = !state.simAudio; if (!state.simAudio) { rawTargets.fill(0); hasLiveAudio = false; } applyUIState(); });

  window.addEventListener('resize', () => { resizeAll(); initStars(); }, { passive: true });
  document.addEventListener('visibilitychange', () => {
    scheduleTick();
    if (videoLite && state.motionMode === 'video' && state.qualityMode !== 'eco') {
      if (document.hidden || state.paused) videoLite.pause();
      else videoLite.play().catch(() => {});
    }
  });

  // ---------- Main loop: pace by wall time, animate by active time ----------
  let sceneTime = 0, lastTs = 0, fpsAcc = 0, fpsN = 0;
  let frame = 0, nextTs = 0, glAttempted = false, overlayDirty = false, miniDirty = false;
  function scheduleTick() {
    if (document.hidden || state.paused || body.dataset.motion === 'static') {
      if (frame) cancelAnimationFrame(frame);
      if (glintFrame) cancelAnimationFrame(glintFrame);
      frame = glintFrame = lastTs = nextTs = fpsAcc = fpsN = 0;
      return;
    }
    if (!frame) frame = requestAnimationFrame(tick);
  }
  function tick(ts) {
    frame = 0;
    scheduleTick();
    if (!frame) return;
    const targetFps = state.qualityMode === 'balanced' ? Math.min(30, state.fpsLimit) : state.fpsLimit;
    const interval = 1000 / targetFps;
    if (ts + 0.5 < nextTs) return;
    nextTs = (!nextTs || ts - nextTs >= interval ? ts : nextTs) + interval;
    const elapsed = lastTs ? Math.max(0, (ts - lastTs) * 0.001) : 0;
    const dt = lastTs ? Math.min(elapsed, Math.max(0.25, 1.25 / targetFps)) : 1 / 60;
    lastTs = ts;
    sceneTime += dt;

    if (state.fpsEnabled && elapsed) {
      fpsAcc += elapsed; fpsN++;
      if (fpsAcc >= 0.5) {
        fpsValue.textContent = Math.round(fpsN / fpsAcc) + ' FPS';
        fpsAcc = 0; fpsN = 0;
      }
    }

    if (introActive && glTexturesReady) {
      introElapsed += dt;
      if (introElapsed >= INTRO_DUR) {
        finishIntroImmediate();
        updateBadgeText();
      }
    }

    // Natural physiological blinking scheduler (every 4.2 - 7.5s)
    if (state.motionMode === 'realtime' && state.fxBlink && !introActive && forcedIntroT === null) {
      if (blinkPhase >= 0) {
        blinkPhase += dt;
        const dur = 0.34;
        if (blinkPhase < 0.11) blinkVal = easeInOutCubic(blinkPhase / 0.11);
        else if (blinkPhase < 0.17) blinkVal = 1.0;
        else if (blinkPhase < dur) blinkVal = 1.0 - easeInOutCubic((blinkPhase - 0.17) / (dur - 0.17));
        else { blinkVal = 0.0; blinkPhase = -1; blinkTimer = 4.2 + Math.random() * 3.3; }
      } else {
        blinkTimer -= dt;
        if (blinkTimer <= 0) blinkPhase = 0;
      }
    } else if (!state.fxBlink) {
      blinkVal = 0.0;
    }

    // Smooth mouse parallax & breeze decay
    const parallaxK = ease60(0.08, dt);
    curMx += (targetMx - curMx) * parallaxK;
    curMy += (targetMy - curMy) * parallaxK;
    mouseVel *= Math.pow(0.90, dt * 60);
    mouseVelSmooth += (mouseVel - mouseVelSmooth) * ease60(0.18, dt);

    // Track both axes until the rounded parallax offsets settle.
    if (state.mouseParallax) {
      const px = Math.round(-curMx * 80) / 10;
      const py = Math.round(-curMy * 50) / 10;
      if (px !== lastPanelParX || py !== lastPanelParY) {
        lastPanelParX = px; lastPanelParY = py;
        glassPanel.style.transform = `translate3d(calc(-50% + ${px}px), calc(-50% + ${py}px), 0) scale(var(--panel-scale))`;
      }
    }

    updateAudio(dt);
    if (state.motionMode === 'realtime') {
      renderWebGLFrame(sceneTime);
    }
    renderOverlay(dt);
    renderSpectrum(dt);

    // A still background needs no continuous animation after the meters decay.
    if (body.dataset.motion === 'poster' && !spectrumActive && !miniDirty &&
        (!state.mouseParallax || Math.abs(targetMx - curMx) + Math.abs(targetMy - curMy) < 0.0001) &&
        (!(state.audioBarEnabled || (state.audioWidgetBar && state.panelVisible)) ||
          (!state.simAudio && !hasLiveAudio && audioEnergy < 0.008))) {
      cancelAnimationFrame(frame);
      frame = lastTs = nextTs = fpsAcc = fpsN = 0;
      if (state.fpsEnabled) fpsValue.textContent = '0 FPS';
    }
  }

  // ---------- Wallpaper Engine Native Listeners ----------
  window.wallpaperPropertyListener = {
    applyUserProperties(props) {
      if (!props) return;
      if (props.motion_mode) { state.motionMode = props.motion_mode.value === 'video' ? 'realtime' : props.motion_mode.value; if (state.motionMode !== 'realtime') finishIntroImmediate(); }
      if (props.intro_enabled) state.introEnabled = Boolean(props.intro_enabled.value);
      if (props.static_preset) state.staticPreset = props.static_preset.value;
      if (props.mirror_flip) state.mirrorFlip = Boolean(props.mirror_flip.value);
      if (props.auto_flip_panel) state.autoFlipPanel = Boolean(props.auto_flip_panel.value);
      if (props.quality_mode) state.qualityMode = props.quality_mode.value;
      if (props.fit_mode) state.fitMode = props.fit_mode.value;
      if (props.zoom_scale) state.zoomScale = Number(props.zoom_scale.value);
      if (props.veil_opacity) state.veilOpacity = Number(props.veil_opacity.value);
      if (props.mouse_parallax) state.mouseParallax = Boolean(props.mouse_parallax.value);

      if (props.fx_hair_flow) state.fxHairFlow = Number(props.fx_hair_flow.value);
      if (props.fx_blink) state.fxBlink = Boolean(props.fx_blink.value);
      if (props.fx_moon_glow) state.fxMoonGlow = Boolean(props.fx_moon_glow.value);
      if (props.fx_stars) state.fxStars = Boolean(props.fx_stars.value);
      if (props.mouse_trail) state.mouseTrail = Boolean(props.mouse_trail.value);
      if (props.mouse_ripples) state.mouseRipples = Boolean(props.mouse_ripples.value);

      if (props.glass_style) state.glassStyle = props.glass_style.value;
      if (props.panel_visible) state.panelVisible = Boolean(props.panel_visible.value);
      if (props.panel_x) state.panelX = Number(props.panel_x.value);
      if (props.panel_y) state.panelY = Number(props.panel_y.value);
      if (props.panel_scale) state.panelScale = Number(props.panel_scale.value);
      if (props.panel_opacity) state.panelOpacity = Number(props.panel_opacity.value);
      if (props.glass_blur) state.glassBlur = Number(props.glass_blur.value);
      if (props.glass_alpha) state.glassAlpha = Number(props.glass_alpha.value);
      if (props.glass_sat) state.glassSat = Number(props.glass_sat.value);
      if (props.dock_mode) state.dockMode = props.dock_mode.value;

      if (props.mode_badge) state.modeBadge = Boolean(props.mode_badge.value);
      if (props.fps_enabled) state.fpsEnabled = Boolean(props.fps_enabled.value);
      if (props.greeting_enabled) state.greetingEnabled = Boolean(props.greeting_enabled.value);
      if (props.clock_enabled) state.clockEnabled = Boolean(props.clock_enabled.value);
      if (props.clock_24h) state.clock24h = Boolean(props.clock_24h.value);
      if (props.clock_seconds) state.clockSeconds = Boolean(props.clock_seconds.value);
      if (props.date_enabled) state.dateEnabled = Boolean(props.date_enabled.value);
      if (props.custom_text_enabled) state.customTextEnabled = Boolean(props.custom_text_enabled.value);
      if (props.custom_text_1) state.customText1 = String(props.custom_text_1.value);
      if (props.custom_text_2) state.customText2 = String(props.custom_text_2.value);
      if (props.media_enabled) state.mediaEnabled = Boolean(props.media_enabled.value);

      if (props.audio_bar_enabled) state.audioBarEnabled = Boolean(props.audio_bar_enabled.value);
      if (props.audio_bar_style) state.audioBarStyle = props.audio_bar_style.value;
      if (props.audio_bar_color) state.audioBarColor = parseWeColor(props.audio_bar_color.value, state.audioBarColor);
      if (props.audio_bar_opacity) state.audioBarOpacity = Number(props.audio_bar_opacity.value);
      if (props.audio_bar_sensitivity) state.audioBarSensitivity = Number(props.audio_bar_sensitivity.value);
      if (props.audio_widget_bar) state.audioWidgetBar = Boolean(props.audio_widget_bar.value);
      if (props.audio_muted) state.audioMuted = Boolean(props.audio_muted.value);
      if (props.audio_volume) state.audioVolume = Number(props.audio_volume.value);

      applyUIState();
    },
    applyGeneralProperties(props) {
      setFrameRate(props && props.fps);
    },
    setPaused(isPaused) {
      state.paused = Boolean(isPaused);
      scheduleTick();
      if (videoLite && state.motionMode === 'video' && state.qualityMode !== 'eco') {
        if (state.paused || document.hidden) videoLite.pause(); else videoLite.play().catch(() => {});
      }
    }
  };

  if (typeof window.wallpaperRegisterAudioListener === 'function') {
    window.wallpaperRegisterAudioListener((arr) => { state.simAudio = false; ingestWeAudio(arr); });
  }
  if (typeof window.wallpaperRegisterMediaPropertiesListener === 'function') {
    window.wallpaperRegisterMediaPropertiesListener((ev) => {
      if (!state.mediaEnabled || !ev || !ev.title) { widgetMedia.classList.add('hidden'); return; }
      mediaTitle.textContent = ev.title || '—';
      mediaArtist.textContent = ev.artist || '';
      widgetMedia.classList.remove('hidden');
    });
  }
  if (typeof window.wallpaperRegisterMediaThumbnailListener === 'function') {
    window.wallpaperRegisterMediaThumbnailListener((ev) => {
      if (ev && ev.thumbnail) { mediaCover.src = ev.thumbnail; mediaCover.classList.remove('hidden'); }
      else mediaCover.classList.add('hidden');
    });
  }
  if (typeof window.wallpaperRegisterMediaPlaybackListener === 'function') {
    window.wallpaperRegisterMediaPlaybackListener((ev) => {
      if (mediaStateLabel) mediaStateLabel.textContent = ev && ev.state === 1 ? 'NOW PLAYING' : (ev && ev.state === 2 ? 'PAUSED' : 'STANDBY');
    });
  }
  if (typeof window.wallpaperRegisterMediaTimelineListener === 'function') {
    window.wallpaperRegisterMediaTimelineListener((ev) => {
      if (ev && ev.duration > 0 && mediaProgressFill) {
        mediaProgressFill.style.width = `${clamp((ev.position / ev.duration) * 100, 0, 100).toFixed(1)}%`;
      }
    });
  }

  // Apply URL query overrides
  const motion = qs.get('motion');
  if (['static', 'realtime', 'poster'].includes(motion)) state.motionMode = motion;
  if (qs.get('static')) state.staticPreset = qs.get('static');
  if (qs.get('mirror') === '1') state.mirrorFlip = true;
  if (qs.get('drawer') === '1') toggleDrawer(true);
  if (qs.get('glass')) state.glassStyle = qs.get('glass');
  if (qs.get('sim') === '1') state.simAudio = true;
  if (qs.get('intro') === '0') state.introEnabled = false;
  setFrameRate(qs.get('fps'));
  const quality = qs.get('quality');
  if (['ultra', 'balanced', 'eco'].includes(quality)) state.qualityMode = quality;

  // Boot!
  initStars();

  if (forcedIntroT !== null) {
    introActive = false;
    body.dataset.intro = forcedIntroT < INTRO_DUR - 0.1 ? 'playing' : 'done';
  } else if (state.motionMode === 'realtime' && state.introEnabled) {
    startIntro();
    return;
  } else {
    finishIntroImmediate();
  }

  applyUIState();
})();
