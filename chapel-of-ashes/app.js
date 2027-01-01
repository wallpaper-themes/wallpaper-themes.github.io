/* 灰烬礼拜堂｜天使在无人的教堂歌唱 — v1.6.0 核心舞台 + 7 首圣歌 + 10 款巴洛克×哥特音频频谱
 * (GPL-3.0-or-later)
 *
 * 严格遵守 CEF / Wallpaper Engine file:// 安全规范：
 *   - 绝不对 <audio> 调用 AudioContext.createMediaElementSource()（会导致静音）
 *   - 使用 native <audio> 播放 + wallpaperRegisterAudioListener 获取 128-bin 立体声频谱
 */
(() => {
  'use strict';

  const IN_WE =
    typeof window.wallpaperRegisterAudioListener === 'function' ||
    typeof window.wallpaperRegisterMediaStatusListener === 'function' ||
    navigator.userAgent.includes('WallpaperEngine');

  const ANCHOR_ASPECT = 16 / 9;

  // 完整曲目与章节元数据（逐字核对自原视频截图）
  const EPIGRAPH = {
    quote: '“光，向右移了。花，开了。……晚安。”',
    desc: '天使甚至忘记了自己曾在等待命令，今天依旧在无声的礼拜堂中度过，不再细数时间。'
  };

  const CHAPTERS = [
    {
      id: 1,
      title: '— 光轮拾遗 第一章 —',
      shortTitle: '第一章',
      verses: [
        { numeral: 'I', text: '即使光芒忘记了你的名字，废墟也会替它铭记。' },
        { numeral: 'II', text: '在祈祷中断的地方，只剩下唯一的声音。' },
        { numeral: 'III', text: '沿着破碎的光环前行，便能抵达天堂曾经存在的地方。' },
        { numeral: 'IV', text: '当所有钟声停息，请侧耳倾听。仍有人在歌唱。' },
        { numeral: 'V', text: '她带着再也无法飞翔的羽翼，在被遗忘的天空之门前等待。' }
      ]
    },
    {
      id: 2,
      title: '— 光轮拾遗 第二章 —',
      shortTitle: '第二章',
      verses: [
        { numeral: 'I', text: '献给那些迷失伊甸之路的人。最后的天使点亮灯火，静静等待。' },
        { numeral: 'II', text: '所有被遗弃的记忆，都将在声音的山谷中化作歌谣。' },
        { numeral: 'III', text: '已经可以安睡了。废墟一片寂静，天使会歌唱至黎明。' },
        { numeral: 'IV', text: '即使众神早已离去，她的祈祷仍将伴随光尘缓缓升起。' },
        { numeral: 'V', text: '请将悲伤留在这里。因为在这片圣域，没有任何事物会真正被遗忘。' }
      ]
    }
  ];

  const TRACKS = [
    { id: 1, numeral: 'I',   file: 'assets/audio/01_rusted_door.ogg',      startLabel: '0:00',  dur: 289.9, zh: '锈迹斑斑的门',                   jp: '錆びた扉',                               chapter: 1, verseIdx: 0 },
    { id: 2, numeral: 'II',  file: 'assets/audio/02_dusty_hymnal.ogg',     startLabel: '4:50',  dur: 210.5, zh: '蒙尘的圣歌集',                   jp: '埃をかぶった聖歌集',                       chapter: 1, verseIdx: 1 },
    { id: 3, numeral: 'III', file: 'assets/audio/03_crypt_starchart.ogg',  startLabel: '8:21',  dur: 246.8, zh: '地下圣堂的星图',                 jp: '地下聖堂の星図',                           chapter: 1, verseIdx: 2 },
    { id: 4, numeral: 'IV',  file: 'assets/audio/04_blank_monument.ogg',   startLabel: '12:27', dur: 240.7, zh: '为汝之名而留的石碑，依旧空白',   jp: '汝の名のための石、なお空けられてあり',     chapter: 1, verseIdx: 4 },
    { id: 5, numeral: 'V',   file: 'assets/audio/05_song_in_the_wind.ogg', startLabel: '16:26', dur: 292.1, zh: '汝之歌未归于尘土，仍徘徊于风中', jp: '汝の歌は土に還らず、なお風の中にあり',     chapter: 2, verseIdx: 1 },
    { id: 6, numeral: 'VI',  file: 'assets/audio/06_prayers_to_ashes.ogg', startLabel: '21:20', dur: 278.9, zh: '即使祈祷化为灰烬',               jp: '祈りは灰になっても',                       chapter: 2, verseIdx: 3 },
    { id: 7, numeral: 'VII', file: 'assets/audio/07_mass_for_no_one.ogg',  startLabel: '25:59', dur: 248.7, zh: '无人的弥撒',                     jp: '誰もいないミサ',                           chapter: 2, verseIdx: 4 }
  ];

  const state = {
    backgroundVideo: true,
    qualityMode: 'ultra',          // ultra | balanced | eco
    veilOpacity: 0,
    musicMode: 'playlist_all',     // playlist_all | single_1..single_7 | off
    musicVolume: 45,
    musicAutoDuck: true,
    mediaSourceMode: 'external_first', // external_first | builtin_first | builtin_only | external_only
    currentTrackIdx: 0,
    userPausedBuiltin: false,
    mediaIntegrationEnabled: false,
    externalPlaybackState: 0,      // 0=STOPPED | 1=PLAYING | 2=PAUSED
    externalPlaying: false,
    externalMedia: { title: '', artist: '', albumTitle: '', thumbnail: '', position: 0, duration: 0 },
    simExternal: false,            // 仅网页预览控制台模拟外部媒体用

    // v0.2.0 音频频谱
    vizEnabled: true,
    vizStyle: 'chapel_silk_wave',
    vizColor: '250, 245, 234',
    vizOpacity: 88,
    vizScale: 100,
    vizY: 93,
    vizSensitivity: 1.25,

    // v0.3.0 音频条上方曲目文字
    trackTitleEnabled: true,
    trackTitleLang: 'bilingual',     // bilingual | jp_original | zh_only | custom
    trackTitleCustom: '灰烬礼拜堂 · 无人的弥撒',
    trackTitleSize: 100,
    trackTitleOpacity: 94,

    // v0.4.0 截图文案（卷首语 + 光轮拾遗 第一/二章）与典藏胶囊
    loreEnabled: true,
    loreDisplayMode: 'poetic_single', // poetic_single | chapter_scroll | compact_epigraph
    showEpigraph: true,
    showChapterVerses: true,
    chapterSelect: 'auto',            // auto | chapter1 | chapter2 | cycle
    chapterAtmosphere: true,          // v1.1.0 章节光影氛围联动
    loreShowExternalMedia: true,      // v1.4.0 文案区联动显示外部媒体卡片
    lorePosition: 'right',            // v1.4.0 right | left
    loreBackdrop: 'none',             // none | soft_veil | liquid_glass
    loreOpacity: 88,
    showPlayerDock: true,
    clockEnabled: false,
    manualChapterView: 1,
    activeVerseIdx: 0,

    // v0.5.0 圣光白鸽与飘羽系统
    doveMode: 'dynamic',           // dynamic | static | both | off
    doveDensity: 5,                // 1..10
    doveSpeed: 100,                // 40..180 %
    doveGlow: 80,                  // 20..120 %
    feathersEnabled: true,

    paused: false,
    fpsLimit: 120
  };

  const root = document.documentElement;
  const body = document.body;
  const bgVideo = document.getElementById('bg-video');
  const doveCanvas = document.getElementById('dove-canvas');
  const doveCtx = doveCanvas.getContext('2d', { alpha: true });
  const vizCanvas = document.getElementById('viz-canvas');
  const vizCtx = vizCanvas.getContext('2d', { alpha: true });
  const trackTitleLayer = document.getElementById('track-title-layer');
  const trackTitleNum = document.getElementById('track-title-num');
  const trackTitleMain = document.getElementById('track-title-main');
  const trackTitleSub = document.getElementById('track-title-sub');

  const clockWidget = document.getElementById('clock-widget');
  const clockTime = document.getElementById('clock-time');
  const clockDate = document.getElementById('clock-date');

  const lorePanel = document.getElementById('lore-panel');
  const loreEpigraph = document.getElementById('lore-epigraph');
  const loreRule = document.getElementById('lore-rule');
  const loreChapterBox = document.getElementById('lore-chapter-box');
  const loreChapterTitle = document.getElementById('lore-chapter-title');
  const loreSingleVerse = document.getElementById('lore-single-verse');
  const loreSingleNum = document.getElementById('lore-single-num');
  const loreSingleText = document.getElementById('lore-single-text');
  const loreVerseList = document.getElementById('lore-verse-list');
  const loreExtRule = document.getElementById('lore-ext-rule');
  const loreExternalBox = document.getElementById('lore-external-box');
  const loreExtDot = document.getElementById('lore-ext-dot');
  const loreExtBadge = document.getElementById('lore-ext-badge');
  const loreExtThumb = document.getElementById('lore-ext-thumb');
  const loreExtTitle = document.getElementById('lore-ext-title');
  const loreExtArtist = document.getElementById('lore-ext-artist');
  const loreExtProgress = document.getElementById('lore-ext-progress');
  const loreExtProgressFill = document.getElementById('lore-ext-progress-fill');

  const chapelDock = document.getElementById('chapel-dock');
  const dockDrawer = document.getElementById('dock-drawer');
  const btnDockPill = document.getElementById('btn-dock-pill');
  const btnDockClose = document.getElementById('btn-dock-close');
  const pillTrackLabel = document.getElementById('pill-track-label');
  const btnPrev = document.getElementById('btn-prev');
  const btnPlay = document.getElementById('btn-play');
  const btnNext = document.getElementById('btn-next');
  const btnMode = document.getElementById('btn-mode');
  const playerTime = document.getElementById('player-time');
  const playerProgressFill = document.getElementById('player-progress-fill');
  const dockTrackList = document.getElementById('dock-track-list');
  const chronicleBody = document.getElementById('chronicle-body');
  const quickViz = document.getElementById('quick-viz');
  const quickTitle = document.getElementById('quick-title');
  const quickLore = document.getElementById('quick-lore');
  const quickDove = document.getElementById('quick-dove');
  const quickMedia = document.getElementById('quick-media');

  function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function setFrameRate(value) {
    const hz = Number(value);
    if (!Number.isFinite(hz) || hz <= 0) return;
    const limit = clamp(hz, 1, 240);
    if (limit !== state.fpsLimit) { state.fpsLimit = limit; nextFrameMs = 0; }
  }
  function parseWeColor(val, fallback) {
    if (typeof val !== 'string') return fallback;
    const p = val.trim().split(/\s+/).map(Number);
    if (p.length !== 3 || p.some(Number.isNaN)) return fallback;
    return `${Math.round(clamp(p[0], 0, 1) * 255)}, ${Math.round(clamp(p[1], 0, 1) * 255)}, ${Math.round(clamp(p[2], 0, 1) * 255)}`;
  }

  let vw = window.innerWidth;
  let vh = window.innerHeight;
  let rigW = vw;
  let rigH = vh;
  let rigOffX = 0;
  let rigOffY = 0;

  // Scale the stroke bounds by the largest permitted gain. Keep all coordinates
  // in CSS pixels so cropping never shifts the artwork or audio spectrum.
  function spectrumBounds() {
    const scale = clamp(state.vizScale, 60, 150) / 100;
    const y = vh * clamp(state.vizY, 70, 97) / 100;
    const a = 1.4 * vh * scale;
    let stroke = 10;
    let cx = vw / 2, cy = y, rx = cx, up = y, down = vh - y;
    switch (state.vizStyle) {
      case 'chapel_silk_wave':
        rx = vw * scale * 0.29; up = down = 0.042 * a;
        break;
      case 'twin_choir_ribbons':
        rx = vw * scale * 0.31; up = down = 0.044 * a;
        break;
      case 'cathedral_organ_pipes':
        stroke = Math.max(10, vw * scale * 0.002 + 3);
        rx = vw * 0.26 * scale; up = 0.095 * a + 9; down = 2;
        break;
      case 'broken_halo_ring':
        cx = rigOffX + rigW * 0.585; cy = rigOffY + rigH * 0.26;
        rx = up = down = rigH * scale * (0.215 + 1.4 * 0.055) + 4;
        break;
      case 'gothic_arch_arc':
        rx = vw * 0.29 * scale + a * 0.052;
        cy += vh * 0.078 * scale * 0.22;
        up = vh * 0.078 * scale + 16 + a * 0.052; down = 0;
        break;
      case 'ash_mirror_spectrum':
        stroke = Math.max(10, vw * scale * 0.002 + 3);
        rx = vw * 0.28 * scale; up = down = 0.044 * a;
        break;
      case 'rose_window_mandala':
        cy -= vh * 0.055;
        rx = up = down = vh * scale * (0.084 + 1.4 * 0.032);
        break;
      case 'vesper_minimal_dots':
        rx = vw * 0.28 * scale + 18; up = a * 0.052 + 18; down = 18;
        break;
      case 'baroque_wave_veil':
        cy = vh; up = vh * 0.012 + a * 0.082 + 5; down = 0;
        break;
      case 'dual_side_columns':
        cy = vh / 2; up = down = vh * 0.36;
        break;
    }
    const left = Math.max(0, Math.floor(cx - rx - stroke));
    const top = Math.max(0, Math.floor(cy - up - stroke));
    const width = Math.max(1, Math.min(vw, Math.ceil(cx + rx + stroke)) - left);
    const height = Math.max(1, Math.min(vh, Math.ceil(cy + down + stroke)) - top);
    return { left, top, width, height };
  }

  let frameId = 0, silkIdle = false;
  function resizeStage() {
    silkIdle = false;
    scheduleFrame();
    vw = Math.max(1, window.innerWidth);
    vh = Math.max(1, window.innerHeight);
    if (vw / Math.max(1, vh) >= ANCHOR_ASPECT) {
      rigW = vw;
      rigH = vw / ANCHOR_ASPECT;
    } else {
      rigH = vh;
      rigW = vh * ANCHOR_ASPECT;
    }
    rigOffX = (vw - rigW) * 0.5;
    rigOffY = (vh - rigH) * 0.5;
    root.style.setProperty('--rig-w', `${rigW.toFixed(1)}px`);
    root.style.setProperty('--rig-h', `${rigH.toFixed(1)}px`);

    const dpr = Math.min(window.devicePixelRatio || 1, state.qualityMode === 'ultra' ? 2 : 1);
    const active = state.qualityMode !== 'eco';
    const vizOn = active && state.vizEnabled;
    const birdsOn = active && state.doveMode !== 'off';
    const { left, top, width, height } = spectrumBounds();
    Object.assign(vizCanvas.style, {
      display: vizOn ? 'block' : 'none', left: left + 'px', top: top + 'px',
      width: width + 'px', height: height + 'px'
    });
    const vizDpr = Math.min(dpr, Math.sqrt(3840 * 2160 / (width * height)));
    const cw = vizOn ? Math.max(1, Math.round(width * vizDpr)) : 1;
    const ch = vizOn ? Math.max(1, Math.round(height * vizDpr)) : 1;
    if (vizCanvas.width !== cw || vizCanvas.height !== ch) {
      vizCanvas.width = cw;
      vizCanvas.height = ch;
    }
    vizCtx.setTransform(cw / width, 0, 0, ch / height, -left * cw / width, -top * ch / height);

    // The 16:9 video rig can extend well beyond a 3:2 / portrait screen.
    // Preserve its coordinates, but only allocate the visible portion.
    Object.assign(doveCanvas.style, {
      display: birdsOn ? 'block' : 'none', left: -rigOffX + 'px', top: -rigOffY + 'px',
      width: vw + 'px', height: vh + 'px'
    });
    const birdDpr = Math.min(dpr, Math.sqrt(3840 * 2160 / (vw * vh)));
    const rw = birdsOn ? Math.max(1, Math.round(vw * birdDpr)) : 1;
    const rh = birdsOn ? Math.max(1, Math.round(vh * birdDpr)) : 1;
    if (doveCanvas.width !== rw || doveCanvas.height !== rh) {
      doveCanvas.width = rw;
      doveCanvas.height = rh;
    }
    doveCtx.setTransform(rw / vw, 0, 0, rh / vh, rigOffX * rw / vw, rigOffY * rh / vh);
  }
  window.addEventListener('resize', resizeStage);

  // ---------- 离线发光精灵（零运行时 shadowBlur） ----------
  function makeGlowDot(size = 24) {
    const c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    const g = c.getContext('2d');
    const r = size * 0.5;
    const grad = g.createRadialGradient(r, r, 0, r, r, r);
    grad.addColorStop(0, 'rgba(255,255,255,1)');
    grad.addColorStop(0.32, 'rgba(255,244,214,0.72)');
    grad.addColorStop(1, 'rgba(255,232,184,0)');
    g.fillStyle = grad;
    g.fillRect(0, 0, size, size);
    return c;
  }
  const glowDot = makeGlowDot(24);

  // ---------- v0.5.0 圣光白鸽与飘羽系统（5 张精绘无痕透明素材） ----------
  // ---------- v1.2.0 神圣逆光白鸽（4帧真实振翅平滑淡混 + 双通道圣光融合）与失重圣光微尘 ----------
  function makeSunHalo(size = 240, rgb = '255,248,226') {
    const c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    const g = c.getContext('2d');
    const r = size * 0.5;
    const grad = g.createRadialGradient(r, r, 0, r, r, r);
    grad.addColorStop(0, `rgba(${rgb},0.72)`);
    grad.addColorStop(0.28, `rgba(${rgb},0.28)`);
    grad.addColorStop(0.62, `rgba(${rgb},0.07)`);
    grad.addColorStop(1, `rgba(${rgb},0)`);
    g.fillStyle = grad;
    g.fillRect(0, 0, size, size);
    return c;
  }
  const doveHaloWarm = makeSunHalo(240, '255,243,210');
  const doveHaloCool = makeSunHalo(240, '230,238,255');
  const motesSprite = makeSunHalo(32, '255,242,202');

  const doveSprites = {};
  const DOVE_ASSETS = {
    flap0: 'assets/doves/sacred_flap_0.webp',       // 高举起翼（朝右上）
    flap1: 'assets/doves/sacred_flap_1.webp',       // 中幅展翼（朝右上）
    flap2: 'assets/doves/sacred_flap_2.webp',       // 深幅掠翼（朝右上）
    hoverL: 'assets/doves/sacred_hover_left.webp',  // 圣殿悬停回望（朝左上）
    feather: 'assets/doves/sacred_feather.webp'
  };
  Object.entries(DOVE_ASSETS).forEach(([k, src]) => {
    const img = new Image();
    img.decoding = 'async';
    img.src = src;
    doveSprites[k] = img;
  });

  // 精简黄金三角 3 只静态圣光栖鸽构图（空灵神圣，不拥挤、不抢主体、不挡文字）
  const STATIC_DOVES = [
    { id: 'ul_beam',   key: 'flap0',  x: 0.218, y: 0.205, scale: 0.175, flip: false, rot: -5, alpha: 0.90, beam: 1.35, phase: 0.2 },
    { id: 'ur_pillar', key: 'hoverL', x: 0.835, y: 0.390, scale: 0.165, flip: false, rot: -2, alpha: 0.88, beam: 1.05, phase: 1.8 },
    { id: 'ml_alcove', key: 'flap1',  x: 0.132, y: 0.485, scale: 0.132, flip: false, rot: -3, alpha: 0.78, beam: 0.82, phase: 3.3 }
  ];

  // 动态飞鸽队列：4 帧真实振翅平滑跨帧混合，沿柔和弧线从左下飞入、穿越斜射光束飞向右上方
  const dynamicDoves = [];
  const cycleKeys = ['flap0', 'flap1', 'flap2', 'flap1'];
  let depthDirty = false;
  const feathers = [];
  const motes = [];
  let staticPillarY = 0.39;

  for (let i = 0; i < 24; i++) {
    motes.push({
      x: Math.random(),
      y: Math.random(),
      vx: 0.002 + Math.random() * 0.005,
      vy: -(0.003 + Math.random() * 0.006), // 失重缓缓上浮，彻底告别“像下雨”
      size: 0.008 + Math.random() * 0.014,
      twPhase: Math.random() * Math.PI * 2,
      twHz: 0.45 + Math.random() * 0.55,
      alpha: 0.22 + Math.random() * 0.46
    });
  }

  function makeDynamicDove(initialProgress = -1) {
    const depth = Math.random(); // 0=远景轻柔朦胧, 1=中近景圣洁清透
    const startX = -0.14 + Math.random() * 0.22;
    const startY = 0.84 + Math.random() * 0.28;
    const endX = 1.06 + Math.random() * 0.14;
    const endY = -0.14 + Math.random() * 0.34;
    const cpX = lerp(startX, endX, 0.46) + (Math.random() - 0.5) * 0.16;
    const cpY = lerp(startY, endY, 0.54) - 0.10 - Math.random() * 0.16;
    const dur = lerp(16.0, 9.8, depth) * (0.9 + Math.random() * 0.24);
    const sizeFrac = lerp(0.072, 0.155, Math.pow(depth, 1.1));
    return {
      depth,
      startX, startY, cpX, cpY, endX, endY,
      dur,
      t: initialProgress >= 0 ? initialProgress : -Math.random() * 0.40,
      sizeFrac,
      alpha: lerp(0.46, 0.90, depth),
      flapHz: lerp(1.05, 0.78, depth) + Math.random() * 0.16,
      flapPhase: Math.random(),
      featherTimer: 4.5 + Math.random() * 6.0
    };
  }

  function ensureDoveFlock(targetCount) {
    if (targetCount === dynamicDoves.length && !depthDirty) return;
    while (dynamicDoves.length < targetCount) {
      const prog = dynamicDoves.length < 3 ? 0.18 + dynamicDoves.length * 0.25 : -Math.random() * 0.45;
      dynamicDoves.push(makeDynamicDove(prog));
    }
    if (dynamicDoves.length > targetCount) {
      dynamicDoves.length = targetCount;
    }
    dynamicDoves.sort((a, b) => a.depth - b.depth);
    depthDirty = false;
  }

  // 极缓慢失重飘荡的圣羽（仅 5 片环境飘羽，告别雨滴坠落感）
  function makeFeather(x, y, ambient = false) {
    return {
      x: ambient ? Math.random() * 0.98 : x,
      y: ambient ? 0.08 + Math.random() * 0.78 : y,
      vx: 0.004 + Math.random() * 0.005,
      vy: 0.002 + Math.random() * 0.004,
      size: 0.019 + Math.random() * 0.014,
      rot: (Math.random() - 0.5) * 1.2,
      swayPhase: Math.random() * Math.PI * 2,
      swayHz: 0.45 + Math.random() * 0.35,
      life: ambient ? 999 : 0,
      maxLife: ambient ? 999 : 11 + Math.random() * 5,
      ambient,
      alpha: 0.34 + Math.random() * 0.28
    };
  }
  for (let i = 0; i < 5; i++) feathers.push(makeFeather(0, 0, true));

  function drawSacredSprite(imgA, imgB, blendB, cx, cy, drawH, rotRad, scaleX, scaleY, alpha, glowAmt, useCoolHalo = false) {
    if (!imgA || !imgA.complete || imgA.naturalWidth === 0 || alpha <= 0.01) return;
    const aspect = imgA.naturalWidth / imgA.naturalHeight;
    const dw = drawH * aspect;
    const dh = drawH;
    const margin = Math.max(dw, dh) * 1.05;
    if (cx + rigOffX < -margin || cx + rigOffX > vw + margin ||
        cy + rigOffY < -margin || cy + rigOffY > vh + margin) return;
    const halo = useCoolHalo ? doveHaloCool : doveHaloWarm;

    doveCtx.save();
    doveCtx.translate(cx, cy);

    // 通道 1：柔和同色温教堂圣光溢散（screen 混合真正融入环境光束）
    if (glowAmt > 0.02) {
      const hs = Math.max(dw, dh) * 1.65;
      doveCtx.globalAlpha = clamp(alpha * glowAmt * 0.62, 0, 0.85);
      doveCtx.globalCompositeOperation = 'screen';
      doveCtx.drawImage(halo, -hs * 0.5, -hs * 0.5, hs, hs);
      doveCtx.globalCompositeOperation = 'source-over';
    }

    doveCtx.rotate(rotRad);
    doveCtx.scale(scaleX, scaleY);

    // 通道 2：真实振翅平滑跨帧混合（彻底告别单图生硬压扁感）
    if (!imgB || !imgB.complete || !imgB.naturalWidth) blendB = 0;
    const aMain = clamp(alpha * (1 - blendB), 0, 1);
    if (aMain > 0.01) {
      doveCtx.globalAlpha = aMain;
      doveCtx.drawImage(imgA, -dw * 0.5, -dh * 0.5, dw, dh);
    }
    if (blendB > 0.02) {
      const aspectB = imgB.naturalWidth / imgB.naturalHeight;
      const dwB = drawH * aspectB;
      doveCtx.globalAlpha = clamp(alpha * blendB, 0, 1);
      doveCtx.drawImage(imgB, -dwB * 0.5, -dh * 0.5, dwB, dh);
    }

    // 通道 3：极柔和背光增亮泛光（营造教堂逆光圣洁感）
    if (glowAmt > 0.1) {
      doveCtx.globalCompositeOperation = 'screen';
      doveCtx.globalAlpha = clamp(alpha * glowAmt * 0.18, 0, 0.30);
      const lit = blendB > 0.5 ? imgB : imgA;
      const litW = drawH * lit.naturalWidth / lit.naturalHeight;
      doveCtx.drawImage(lit, -litW * 0.5, -dh * 0.5, litW, dh);
    }

    doveCtx.restore();
  }

  function renderDoves(tSec, dt) {
    if (state.doveMode === 'off' || state.qualityMode === 'eco') return;

    doveCtx.clearRect(0, 0, rigW, rigH);
    const glowBase = clamp(state.doveGlow, 20, 120) / 100;
    const isCh2 = body.dataset.chapter === '2' && state.chapterAtmosphere;
    const showStatic = state.doveMode === 'static' || state.doveMode === 'both';
    const showDynamic = state.doveMode === 'dynamic' || state.doveMode === 'both';

    // 0. 失重缓缓上浮的教堂金色圣光微尘（替代“像下雨”的斜落羽屑）
    if (state.feathersEnabled) {
      doveCtx.save();
      doveCtx.globalCompositeOperation = 'screen';
      for (const m of motes) {
        m.x = (m.x + m.vx * dt + 1) % 1;
        m.y = (m.y + m.vy * dt + 1) % 1;
        const tw = 0.35 + 0.65 * Math.pow(Math.sin(tSec * m.twHz * Math.PI * 2 + m.twPhase) * 0.5 + 0.5, 1.6);
        const sz = rigH * m.size;
        doveCtx.globalAlpha = clamp(m.alpha * tw * (0.65 + glowBase * 0.35), 0, 0.85);
        doveCtx.drawImage(isCh2 ? doveHaloCool : motesSprite, m.x * rigW - sz * 0.5, m.y * rigH - sz * 0.5, sz, sz);
      }
      doveCtx.restore();
    }

    // 1. 静态黄金三角 3 只圣光栖鸽构图
    if (showStatic) {
      const rightBusy = state.loreEnabled && state.lorePosition === 'right' && (
        state.loreDisplayMode === 'chapter_scroll' ||
        (loreExternalBox && !loreExternalBox.classList.contains('hidden'))
      );
      const desiredY = !rightBusy ? 0.39 : (state.loreDisplayMode === 'chapter_scroll' ? 0.64 : 0.56);
      staticPillarY = lerp(staticPillarY, desiredY, 1 - Math.exp(-dt * 3));
      for (const d of STATIC_DOVES) {
        const img = doveSprites[d.key];
        const py = (d.id === 'ur_pillar' ? staticPillarY : d.y) * rigH + Math.sin(tSec * 0.68 + d.phase) * rigH * 0.0045;
        const px = d.x * rigW + Math.cos(tSec * 0.44 + d.phase) * rigW * 0.0020;
        const rot = ((d.rot + Math.sin(tSec * 0.56 + d.phase) * 1.4) * Math.PI) / 180;
        const breathe = 1.0 + Math.sin(tSec * 0.92 + d.phase) * 0.014;
        const useCool = isCh2 && d.id === 'ur_pillar';
        drawSacredSprite(
          img, null, 0, px, py, rigH * d.scale, rot,
          d.flip ? -breathe : breathe, breathe,
          d.alpha, glowBase * d.beam, useCool
        );
      }
    }

    // 2. 动态圣光白鸽（真实 4 相位振翅循环 0 -> 1 -> 2 -> 1）
    if (showDynamic) {
      const count = state.doveMode === 'both'
        ? Math.max(2, Math.round(clamp(state.doveDensity, 1, 10) * 0.50))
        : clamp(Math.round(state.doveDensity), 1, 10);
      ensureDoveFlock(count);
      const speedMul = clamp(state.doveSpeed, 40, 180) / 100;
      for (const dv of dynamicDoves) {
        dv.t += (dt * speedMul) / dv.dur;
        if (dv.t > 1.08) {
          Object.assign(dv, makeDynamicDove(-0.08 - Math.random() * 0.16));
          depthDirty = true;
          continue;
        }
        if (dv.t < 0) continue;

        const u = clamp(dv.t, 0, 1);
        const inv = 1 - u;
        const x = (inv * inv * dv.startX + 2 * inv * u * dv.cpX + u * u * dv.endX) * rigW;
        const y = (inv * inv * dv.startY + 2 * inv * u * dv.cpY + u * u * dv.endY) * rigH;

        const tx = 2 * inv * (dv.cpX - dv.startX) + 2 * u * (dv.endX - dv.cpX);
        const ty = 2 * inv * (dv.cpY - dv.startY) + 2 * u * (dv.endY - dv.cpY);
        const tangAngle = Math.atan2(ty, tx);

        // 连续 4 相位振翅插值（平滑淡混）
        const phasePos = ((tSec * dv.flapHz + dv.flapPhase) % 1 + 1) % 1;
        const scaledP = phasePos * 4;
        const iA = Math.floor(scaledP) % 4;
        const iB = (iA + 1) % 4;
        // Shorten the overlap of adjacent wing poses on slow displays.
        const phase = scaledP - Math.floor(scaledP);
        const frac = state.fpsLimit <= 24 ? clamp((phase - 0.32) / 0.36, 0, 1) : phase;
        const blend = frac * frac * (3 - 2 * frac);

        const liftY = Math.sin(phasePos * Math.PI * 2) * rigH * 0.0068 * (0.6 + dv.depth * 0.5);
        const pitch = tangAngle + 0.36 + Math.cos(phasePos * Math.PI * 2) * 0.032;

        // 进出画面柔淡 + 智能避让天使面部与右上文案区
        const edgeFade = Math.min(1, u / 0.10) * Math.min(1, (1 - u) / 0.10);
        const nx = x / rigW;
        const ny = y / rigH;
        const faceDist = Math.hypot((nx - 0.595) / 0.125, (ny - 0.265) / 0.155);
        const faceFade = faceDist < 1.0 ? lerp(0.14, 1.0, Math.pow(faceDist, 1.8)) : 1.0;
        const inLoreCorner = state.loreEnabled && nx > 0.72 && ny < (state.loreDisplayMode === 'chapter_scroll' ? 0.44 : 0.30);
        const loreFade = inLoreCorner ? 0.22 : 1.0;

        const beamDist = Math.abs(nx * 0.65 + ny - 0.56);
        const inBeam = clamp(1.0 - beamDist / 0.36, 0, 1);

        drawSacredSprite(
          doveSprites[cycleKeys[iA]], doveSprites[cycleKeys[iB]], blend,
          x, y + liftY, rigH * dv.sizeFrac, pitch,
          1.0, 1.0,
          dv.alpha * edgeFade * faceFade * loreFade,
          glowBase * (0.85 + inBeam * 0.80),
          isCh2 && nx > 0.6
        );

        if (state.feathersEnabled) {
          dv.featherTimer -= dt;
          if (dv.featherTimer <= 0 && feathers.length < 10 && nx > 0.05 && nx < 0.95 && ny > 0.05 && ny < 0.92) {
            feathers.push(makeFeather(nx, ny, false));
            dv.featherTimer = 5.0 + Math.random() * 6.5;
          }
        }
      }
    }

    // 3. 少量极缓慢失重飘荡的圣羽
    if (state.feathersEnabled && doveSprites.feather && doveSprites.feather.naturalWidth) {
      const fImg = doveSprites.feather;
      const fAspect = fImg.naturalWidth / Math.max(1, fImg.naturalHeight);
      for (let i = feathers.length - 1; i >= 0; i--) {
        const ft = feathers[i];
        ft.x += (ft.vx + Math.sin(tSec * ft.swayHz + ft.swayPhase) * 0.008) * dt;
        ft.y += (ft.vy + Math.cos(tSec * ft.swayHz * 0.8 + ft.swayPhase) * 0.004) * dt;
        ft.rot += Math.sin(tSec * ft.swayHz * 0.7 + ft.swayPhase) * 0.25 * dt;
        if (ft.ambient) {
          if (ft.x > 1.06 || ft.y > 0.96) {
            ft.x = -0.05;
            ft.y = 0.14 + Math.random() * 0.64;
          }
        } else {
          ft.life += dt;
          if (ft.life >= ft.maxLife || ft.y > 1.06 || ft.x > 1.06) {
            feathers.splice(i, 1);
            continue;
          }
        }
        const fade = ft.ambient ? 1.0 : Math.min(1, ft.life / 0.8) * Math.min(1, (ft.maxLife - ft.life) / 2.2);
        const fh = rigH * ft.size;
        const fw = fh * fAspect;
        doveCtx.save();
        doveCtx.translate(ft.x * rigW, ft.y * rigH);
        doveCtx.rotate(ft.rot);
        doveCtx.globalAlpha = clamp(ft.alpha * fade * (0.72 + glowBase * 0.28), 0, 0.82);
        doveCtx.drawImage(fImg, -fw * 0.5, -fh * 0.5, fw, fh);
        doveCtx.restore();
      }
    }
  }

  // ---------- 音频频谱管线（WE 原生 128-bin + 柔和乐感回退） ----------
  const rawBins = new Float32Array(64);
  const smoothBins = new Float32Array(64);
  const peaks = new Float32Array(64);
  let lastAudioMs = 0;
  let audioHasSignal = false;

  if (typeof window.wallpaperRegisterAudioListener === 'function') {
    window.wallpaperRegisterAudioListener((audioArray) => {
      if (state.paused || document.hidden || state.qualityMode === 'eco' || !state.vizEnabled) return;
      if (!audioArray || audioArray.length < 64) return;
      let energy = 0;
      for (let i = 0; i < 64; i++) {
        const l = Number(audioArray[i]) || 0;
        const r = audioArray.length >= 128 ? Number(audioArray[i + 64]) || 0 : l;
        const v = Math.min(2.2, (l + r) * 0.5);
        rawBins[i] = v;
        energy += v;
      }
      audioHasSignal = energy > 0.015;
      lastAudioMs = performance.now();
      if (audioHasSignal && silkIdle) wakeSpectrum();
    });
  }

  function updateAudio(tSec, dt) {
    const sens = clamp(state.vizSensitivity, 0.4, 2.5);
    const liveFresh = audioHasSignal && (performance.now() - lastAudioMs < 900);
    // 浏览器预览或音频全零但音乐正在播放时，采用克制的巴洛克弦乐包络模拟
    const useSim = !liveFresh && (!IN_WE || (state.musicMode !== 'off' && !audio.paused));
    const atk = 1 - Math.exp(-dt * 21.4);
    const rel = 1 - Math.exp(-dt * 6.88);
    const swell = useSim ? 0.65 + 0.35 * Math.sin(tSec * 0.42) : 0;

    for (let i = 0; i < 64; i++) {
      let target = 0;
      if (liveFresh) {
        // 轻微提升中高人声/合唱频段可读性
        const boost = 1.0 + (i / 64) * 1.15;
        target = Math.pow(clamp(rawBins[i] * boost * sens, 0, 1.4), 0.85);
      } else if (useSim) {
        const u = i / 63;
        const choir =
          0.32 * Math.pow(Math.sin(tSec * 1.25 - u * 5.2) * 0.5 + 0.5, 1.8) +
          0.26 * Math.pow(Math.sin(tSec * 2.15 + u * 8.4) * 0.5 + 0.5, 2.1) +
          0.18 * Math.pow(Math.sin(tSec * 0.72 + u * 2.7) * 0.5 + 0.5, 1.5);
        const roll = 1.0 - 0.55 * Math.pow(u, 1.2);
        target = clamp(choir * swell * roll * sens, 0, 1.0);
      }
      smoothBins[i] = lerp(smoothBins[i], target, target > smoothBins[i] ? atk : rel);
      peaks[i] = smoothBins[i] > peaks[i] ? smoothBins[i] : Math.max(0, peaks[i] - dt * 0.42);
    }
  }

  function sampleFreq(u) {
    const pos = clamp(u, 0, 1) * 63;
    const i0 = Math.floor(pos);
    const i1 = Math.min(63, i0 + 1);
    return lerp(smoothBins[i0], smoothBins[i1], pos - i0);
  }

  // ---------- 10 款巴洛克×哥特音频频谱渲染 ----------
  function renderVisualizers(tSec) {
    vizCtx.clearRect(0, 0, vw, vh);
    if (!state.vizEnabled || state.qualityMode === 'eco') return;

    const alpha = clamp(state.vizOpacity, 15, 100) / 100;
    const rgb = state.vizColor;
    const scale = clamp(state.vizScale, 60, 150) / 100;
    const baseY = vh * (clamp(state.vizY, 70, 97) / 100);
    const cx = vw * 0.5;
    const style = state.vizStyle;

    // 锚定天使光环中心（用于环绕型频谱，严格对齐 1920x1080 原图）
    const angelHaloX = rigOffX + rigW * 0.585;
    const angelHaloY = rigOffY + rigH * 0.088;
    const angelCenterY = rigOffY + rigH * 0.30;

    vizCtx.save();
    vizCtx.lineCap = 'round';
    vizCtx.lineJoin = 'round';

    if (style === 'chapel_silk_wave') {
      // 1. 原版复刻：纤细优雅象牙白流光波形线，两端柔顺收束
      const totalW = vw * 0.58 * scale;
      const startX = cx - totalW * 0.5;
      const segs = 128;
      const ampMax = vh * 0.042 * scale;
      vizCtx.beginPath();
      for (let i = 0; i <= segs; i++) {
        const u = i / segs;
        const win = Math.pow(Math.sin(u * Math.PI), 0.72);
        const sym = Math.abs(u - 0.5) * 1.9;
        const f = sampleFreq(sym * 0.85);
        const rip = Math.sin(u * 26.0 - tSec * 3.1) * 0.55 + Math.sin(u * 15.0 + tSec * 2.1) * 0.45;
        const y = baseY - f * ampMax * win * rip;
        if (i === 0) vizCtx.moveTo(startX, y);
        else vizCtx.lineTo(startX + u * totalW, y);
      }
      // Reuse one path for contrast, glow and the fine core.
      vizCtx.strokeStyle = `rgba(22, 18, 16, ${(alpha * 0.42).toFixed(3)})`;
      vizCtx.lineWidth = 4.6;
      vizCtx.stroke();

      // 柔和象牙光晕
      vizCtx.strokeStyle = `rgba(${rgb}, ${(alpha * 0.28).toFixed(3)})`;
      vizCtx.lineWidth = 5.4;
      vizCtx.stroke();

      // 主纤细亮线
      vizCtx.strokeStyle = `rgba(${rgb}, ${(alpha * 0.98).toFixed(3)})`;
      vizCtx.lineWidth = 2.3;
      vizCtx.stroke();

      // 两端细微光点
      const ds = 12;
      vizCtx.globalAlpha = alpha * 0.7;
      vizCtx.drawImage(glowDot, startX - ds * 0.5, baseY - ds * 0.5, ds, ds);
      vizCtx.drawImage(glowDot, startX + totalW - ds * 0.5, baseY - ds * 0.5, ds, ds);

    } else if (style === 'twin_choir_ribbons') {
      // 2. 双声部圣歌丝带
      const totalW = vw * 0.62 * scale;
      const startX = cx - totalW * 0.5;
      const segs = 120;
      const waves = [
        { freq: 18, spd: 2.6, amp: vh * 0.044 * scale, lw: 2.0, op: 0.92, col: rgb },
        { freq: 25, spd: -2.1, amp: vh * 0.032 * scale, lw: 1.5, op: 0.62, col: '240, 214, 162' }
      ];
      for (const wv of waves) {
        vizCtx.beginPath();
        for (let i = 0; i <= segs; i++) {
          const u = i / segs;
          const win = Math.sin(u * Math.PI);
          const f = sampleFreq(Math.abs(u - 0.5) * 1.75);
          const y = baseY - Math.sin(u * wv.freq + tSec * wv.spd) * f * wv.amp * win;
          if (i === 0) vizCtx.moveTo(startX + u * totalW, y);
          else vizCtx.lineTo(startX + u * totalW, y);
        }
        vizCtx.strokeStyle = `rgba(20,16,14,${(alpha * 0.34).toFixed(3)})`;
        vizCtx.lineWidth = wv.lw + 2.4;
        vizCtx.stroke();
        vizCtx.strokeStyle = `rgba(${wv.col},${(alpha * wv.op).toFixed(3)})`;
        vizCtx.lineWidth = wv.lw;
        vizCtx.stroke();
      }

    } else if (style === 'cathedral_organ_pipes') {
      // 3. 巴洛克管风琴对称音柱 + 金色峰点
      const count = 48;
      const totalW = vw * 0.52 * scale;
      const startX = cx - totalW * 0.5;
      const step = totalW / count;
      const maxH = vh * 0.095 * scale;
      const lw = Math.max(2.0, step * 0.36);
      for (let i = 0; i < count; i++) {
        const u = i / (count - 1);
        const sym = Math.abs(u - 0.5) * 2.0;
        const binIdx = Math.round(sym * 0.85 * 63);
        const val = smoothBins[binIdx];
        const pk = peaks[binIdx];
        const h = Math.max(3, val * maxH * (1.0 - sym * 0.32));
        const x = startX + i * step + step * 0.5;

        vizCtx.strokeStyle = `rgba(20, 16, 14, ${(alpha * 0.38).toFixed(3)})`;
        vizCtx.lineWidth = lw + 2.2;
        vizCtx.beginPath(); vizCtx.moveTo(x, baseY); vizCtx.lineTo(x, baseY - h); vizCtx.stroke();

        vizCtx.strokeStyle = `rgba(${rgb}, ${(alpha * (0.45 + val * 0.52)).toFixed(3)})`;
        vizCtx.lineWidth = lw;
        vizCtx.beginPath(); vizCtx.moveTo(x, baseY); vizCtx.lineTo(x, baseY - h); vizCtx.stroke();

        // 顶端金色微粒峰点
        const py = baseY - Math.max(4, pk * maxH * (1.0 - sym * 0.32)) - 4;
        vizCtx.globalAlpha = alpha * 0.82;
        vizCtx.drawImage(glowDot, x - 4.5, py - 4.5, 9, 9);
        vizCtx.globalAlpha = 1;
      }
      // 极细基线
      vizCtx.strokeStyle = `rgba(${rgb}, ${(alpha * 0.35).toFixed(3)})`;
      vizCtx.lineWidth = 1.0;
      vizCtx.beginPath(); vizCtx.moveTo(startX, baseY + 2); vizCtx.lineTo(startX + totalW, baseY + 2); vizCtx.stroke();

    } else if (style === 'broken_halo_ring') {
      // 4. 破碎光环放射谱（环绕天使光环/圣域上空优雅呼应）
      const rcx = angelHaloX;
      const rcy = angelCenterY - rigH * 0.04;
      const baseR = rigH * 0.215 * scale;
      const count = 96;
      const maxLen = rigH * 0.055 * scale;
      // 细金双环底线
      vizCtx.strokeStyle = `rgba(${rgb}, ${(alpha * 0.22).toFixed(3)})`;
      vizCtx.lineWidth = 1.2;
      vizCtx.beginPath(); vizCtx.arc(rcx, rcy, baseR, 0, Math.PI * 2); vizCtx.stroke();

      for (let i = 0; i < count; i++) {
        // 留出一点自然“破碎”感
        if (i % 24 === 7 || i % 24 === 8) continue;
        const ang = (i / count) * Math.PI * 2 - Math.PI / 2 + tSec * 0.04;
        const sym = (i < count / 2 ? i : count - i) / (count / 2);
        const val = sampleFreq(sym * 0.9);
        const len = Math.max(2.5, val * maxLen);
        const c = Math.cos(ang), s = Math.sin(ang);
        const x0 = rcx + c * (baseR + 3), y0 = rcy + s * (baseR + 3);
        const x1 = rcx + c * (baseR + 3 + len), y1 = rcy + s * (baseR + 3 + len);
        vizCtx.strokeStyle = `rgba(${rgb}, ${(alpha * (0.28 + val * 0.65)).toFixed(3)})`;
        vizCtx.lineWidth = 1.8;
        vizCtx.beginPath(); vizCtx.moveTo(x0, y0); vizCtx.lineTo(x1, y1); vizCtx.stroke();
      }

    } else if (style === 'gothic_arch_arc') {
      // 5. 哥特尖拱穹顶弧谱
      const count = 56;
      const rx = vw * 0.29 * scale;
      const ry = vh * 0.078 * scale;
      const acy = baseY + ry * 0.22;
      for (let i = 0; i < count; i++) {
        const t = i / (count - 1);
        const ang = Math.PI + t * Math.PI;
        const val = sampleFreq(Math.abs(t - 0.5) * 1.8);
        const len = Math.max(3, val * vh * 0.052 * scale);
        const x0 = cx + Math.cos(ang) * rx;
        const y0 = acy + Math.sin(ang) * ry - Math.pow(Math.sin(t * Math.PI), 2.5) * 16;
        const nx = Math.cos(ang), ny = Math.sin(ang);
        vizCtx.strokeStyle = `rgba(20,16,14,${(alpha * 0.35).toFixed(3)})`;
        vizCtx.lineWidth = 4.2;
        vizCtx.beginPath(); vizCtx.moveTo(x0, y0); vizCtx.lineTo(x0 + nx * len, y0 + ny * len); vizCtx.stroke();
        vizCtx.strokeStyle = `rgba(${rgb},${(alpha * (0.4 + val * 0.58)).toFixed(3)})`;
        vizCtx.lineWidth = 2.0;
        vizCtx.beginPath(); vizCtx.moveTo(x0, y0); vizCtx.lineTo(x0 + nx * len, y0 + ny * len); vizCtx.stroke();
      }

    } else if (style === 'ash_mirror_spectrum') {
      // 6. 灰烬镜面双向波
      const count = 60;
      const totalW = vw * 0.56 * scale;
      const startX = cx - totalW * 0.5;
      const step = totalW / count;
      const maxH = vh * 0.044 * scale;
      for (let i = 0; i < count; i++) {
        const u = i / (count - 1);
        const win = Math.pow(Math.sin(u * Math.PI), 0.5);
        const val = sampleFreq(Math.abs(u - 0.5) * 1.85);
        const h = Math.max(1.8, val * maxH * win);
        const x = startX + i * step + step * 0.5;
        vizCtx.strokeStyle = `rgba(20,16,14,${(alpha * 0.34).toFixed(3)})`;
        vizCtx.lineWidth = Math.max(3.6, step * 0.42 + 1.8);
        vizCtx.beginPath(); vizCtx.moveTo(x, baseY - h); vizCtx.lineTo(x, baseY + h); vizCtx.stroke();
        vizCtx.strokeStyle = `rgba(${rgb},${(alpha * (0.42 + val * 0.56)).toFixed(3)})`;
        vizCtx.lineWidth = Math.max(1.8, step * 0.42);
        vizCtx.beginPath(); vizCtx.moveTo(x, baseY - h); vizCtx.lineTo(x, baseY + h); vizCtx.stroke();
      }

    } else if (style === 'rose_window_mandala') {
      // 7. 玫瑰花窗对称频谱（哥特几何花瓣波）
      const rcx = cx;
      const rcy = baseY - vh * 0.055;
      const petals = 12;
      const segs = 120;
      const baseR = vh * 0.062 * scale;
      vizCtx.beginPath();
      for (let i = 0; i <= segs; i++) {
        const u = i / segs;
        const ang = u * Math.PI * 2 + tSec * 0.14;
        const f = sampleFreq(Math.abs((u * petals) % 1 - 0.5) * 2.0);
        const rose = Math.cos(ang * (petals * 0.5));
        const r = baseR + Math.abs(rose) * vh * 0.022 * scale + f * vh * 0.032 * scale;
        const x = rcx + Math.cos(ang) * r;
        const y = rcy + Math.sin(ang) * r;
        if (i === 0) vizCtx.moveTo(x, y); else vizCtx.lineTo(x, y);
      }
      vizCtx.closePath();
      vizCtx.strokeStyle = `rgba(22,18,16,${(alpha * 0.36).toFixed(3)})`;
      vizCtx.lineWidth = 4.2;
      vizCtx.stroke();
      vizCtx.strokeStyle = `rgba(${rgb},${(alpha * 0.88).toFixed(3)})`;
      vizCtx.lineWidth = 1.6;
      vizCtx.stroke();
      vizCtx.fillStyle = `rgba(${rgb},${(alpha * 0.06).toFixed(3)})`;
      vizCtx.fill();

    } else if (style === 'vesper_minimal_dots') {
      // 8. 晚祷星尘点阵波
      const count = 44;
      const totalW = vw * 0.56 * scale;
      const startX = cx - totalW * 0.5;
      const step = totalW / (count - 1);
      const maxH = vh * 0.052 * scale;
      for (let i = 0; i < count; i++) {
        const u = i / (count - 1);
        const win = Math.sin(u * Math.PI);
        const val = sampleFreq(Math.abs(u - 0.5) * 1.85);
        const x = startX + i * step;
        const y = baseY - val * maxH * win;
        const sz = (7 + val * 12) * scale;
        vizCtx.globalAlpha = alpha * (0.45 + val * 0.55);
        vizCtx.drawImage(glowDot, x - sz * 0.5, y - sz * 0.5, sz, sz);
        // 纤细垂线
        vizCtx.strokeStyle = `rgba(${rgb}, ${(alpha * 0.20).toFixed(3)})`;
        vizCtx.lineWidth = 1.0;
        vizCtx.beginPath(); vizCtx.moveTo(x, baseY + 2); vizCtx.lineTo(x, y); vizCtx.stroke();
      }
      vizCtx.globalAlpha = 1;

    } else if (style === 'baroque_wave_veil') {
      // 9. 巴洛克流光纱幕（双层柔和半透明渐变声浪）
      const segs = 96;
      const layers = [
        { amp: vh * 0.082 * scale, lift: vh * 0.012, spd: 1.4, phase: 0, op: 0.22 },
        { amp: vh * 0.058 * scale, lift: vh * 0.004, spd: -1.1, phase: 2.1, op: 0.30 }
      ];
      for (const L of layers) {
        vizCtx.beginPath();
        vizCtx.moveTo(0, vh);
        for (let i = 0; i <= segs; i++) {
          const u = i / segs;
          const f = sampleFreq(Math.abs(u - 0.5) * 1.7);
          const y = vh - L.lift - f * L.amp * (0.3 + 0.7 * Math.sin(u * Math.PI)) + Math.sin(u * 10 + tSec * L.spd + L.phase) * 5;
          vizCtx.lineTo(u * vw, y);
        }
        vizCtx.lineTo(vw, vh);
        vizCtx.closePath();
        vizCtx.fillStyle = `rgba(${rgb}, ${(alpha * L.op).toFixed(3)})`;
        vizCtx.fill();
        vizCtx.strokeStyle = `rgba(${rgb}, ${(alpha * Math.min(0.85, L.op * 2.2)).toFixed(3)})`;
        vizCtx.lineWidth = 1.2;
        vizCtx.stroke();
      }

    } else if (style === 'dual_side_columns') {
      // 10. 圣堂双柱竖列谱（左右石柱边缘对称）
      const count = 36;
      const pad = vh * 0.14;
      const step = (vh - pad * 2) / count;
      const maxLen = Math.min(vw * 0.075, 115) * scale;
      for (const isRight of [false, true]) {
        const edge = isRight ? vw - 18 : 18;
        const dir = isRight ? -1 : 1;
        for (let i = 0; i < count; i++) {
          const u = i / (count - 1);
          const val = sampleFreq(Math.abs(u - 0.5) * 1.8);
          const len = Math.max(3, val * maxLen * Math.sin(u * Math.PI));
          const y = pad + i * step;
          vizCtx.strokeStyle = `rgba(20,16,14,${(alpha * 0.36).toFixed(3)})`;
          vizCtx.lineWidth = 4.2;
          vizCtx.beginPath(); vizCtx.moveTo(edge, y); vizCtx.lineTo(edge + dir * len, y); vizCtx.stroke();
          vizCtx.strokeStyle = `rgba(${rgb},${(alpha * (0.42 + val * 0.56)).toFixed(3)})`;
          vizCtx.lineWidth = 2.0;
          vizCtx.beginPath(); vizCtx.moveTo(edge, y); vizCtx.lineTo(edge + dir * len, y); vizCtx.stroke();
        }
      }
    }

    vizCtx.restore();
  }

  // ---------- 原生 HTMLAudioElement 音乐播放器（不设 crossOrigin，保障 file:// 双击直开播放） ----------
  const audio = new Audio();
  audio.preload = 'auto';
  let fadeTimer = null;
  let currentLoadedIdx = -1;

  // ---------- 外部媒体与内置圣歌四档优先级决策 ----------
  const SIM_EXT_MEDIA = {
    title: '【Bilibili 直播】深夜听歌点歌台 · 巴洛克与钢琴夜话',
    artist: '酷狗 / B站实时联动演示 · 圣堂夜曲',
    albumTitle: '外部媒体预览',
    thumbnail: '',
    playbackState: 1,
    position: 94,
    duration: 245
  };

  function getEffectiveExternalMedia() {
    if (state.simExternal) return SIM_EXT_MEDIA;
    return {
      title: state.externalMedia.title,
      artist: state.externalMedia.artist,
      albumTitle: state.externalMedia.albumTitle,
      thumbnail: state.externalMedia.thumbnail,
      playbackState: state.externalPlaybackState,
      position: state.externalMedia.position,
      duration: state.externalMedia.duration
    };
  }

  function resolveActiveMediaSource() {
    const ext = getEffectiveExternalMedia();
    const hasExtMeta = Boolean(ext.title && ext.title.trim());
    const extPlaying = ext.playbackState === 1;
    const extPaused = ext.playbackState === 2;
    const builtinWantsPlay = state.musicMode !== 'off' && !state.userPausedBuiltin && !(state.musicAutoDuck && extPlaying);

    if (state.mediaSourceMode === 'builtin_only') return 'builtin';
    if (state.mediaSourceMode === 'external_only') {
      return (hasExtMeta && (extPlaying || extPaused)) ? 'external' : 'external_idle';
    }
    if (state.mediaSourceMode === 'builtin_first') {
      if (builtinWantsPlay) return 'builtin';
      if (hasExtMeta && (extPlaying || extPaused)) return 'external';
      return 'builtin';
    }
    // external_first（默认推荐）
    if (hasExtMeta && extPlaying) return 'external';
    if (builtinWantsPlay) return 'builtin';
    if (hasExtMeta && extPaused) return 'external';
    if (state.musicMode !== 'off') return 'builtin';
    return 'external_idle';
  }

  function updateExternalTimelineBar() {
    if (!loreExtProgress || !loreExtProgressFill) return;
    const ext = getEffectiveExternalMedia();
    const dur = Number(ext.duration) || 0;
    const pos = Number(ext.position) || 0;
    if (dur > 0) {
      loreExtProgress.classList.remove('hidden');
      loreExtProgressFill.style.width = `${clamp((pos / dur) * 100, 0, 100).toFixed(1)}%`;
    } else {
      loreExtProgress.classList.add('hidden');
      loreExtProgressFill.style.width = '0%';
    }
  }

  function targetVolume() {
    if (document.hidden || state.paused || state.musicMode === 'off' || state.userPausedBuiltin) return 0;
    if (state.mediaSourceMode === 'external_only') return 0;
    const extPlayingNow = getEffectiveExternalMedia().playbackState === 1;
    if (state.musicAutoDuck && extPlayingNow && !state.simExternal) return 0;
    return clamp(state.musicVolume, 0, 100) / 100;
  }

  function fadeVolumeTo(target, durationMs = 420) {
    if (fadeTimer) clearInterval(fadeTimer);
    fadeTimer = null;
    if (state.paused || document.hidden || (target === 0 && audio.paused)) {
      audio.pause();
      audio.volume = 0;
      return;
    }
    const startVol = audio.volume;
    const steps = Math.max(1, Math.round(durationMs / 25));
    let step = 0;
    fadeTimer = setInterval(() => {
      step++;
      const t = Math.min(1, step / steps);
      audio.volume = clamp(startVol + (target - startVol) * t, 0, 1);
      if (t >= 1) {
        clearInterval(fadeTimer);
        fadeTimer = null;
        if (target === 0 && (state.paused || state.musicMode === 'off' || state.userPausedBuiltin || state.mediaSourceMode === 'external_only' || (state.musicAutoDuck && state.externalPlaying))) {
          audio.pause();
        }
      }
    }, 25);
  }

  let lastRenderedTitleKey = '';
  let titleSwapTimer = null;
  function updateTrackTitleUI(instant = false) {
    const t = TRACKS[state.currentTrackIdx] || TRACKS[0];
    const ext = getEffectiveExternalMedia();
    const source = resolveActiveMediaSource();
    const topPct = clamp(state.vizY - 7.8, 18, 90);
    root.style.setProperty('--title-y', `${topPct.toFixed(1)}%`);
    root.style.setProperty('--title-scale', (clamp(state.trackTitleSize, 70, 140) / 100).toFixed(2));
    root.style.setProperty('--title-opacity', (clamp(state.trackTitleOpacity, 20, 100) / 100).toFixed(2));

    if (!state.trackTitleEnabled || (source === 'external_idle' && state.trackTitleLang !== 'custom')) {
      trackTitleLayer.classList.add('hidden');
      return;
    }
    trackTitleLayer.classList.remove('hidden');

    const isExt = source === 'external' && state.trackTitleLang !== 'custom';
    trackTitleLayer.dataset.source = isExt ? 'external' : 'builtin';
    const key = isExt
      ? `ext|${ext.playbackState}|${ext.title}|${ext.artist}|${ext.albumTitle}`
      : `bi|${t.id}|${state.trackTitleLang}|${state.trackTitleCustom}`;
    if (key === lastRenderedTitleKey) return;
    lastRenderedTitleKey = key;

    const applyText = () => {
      if (isExt) {
        const stLabel = ext.playbackState === 1 ? '外部媒体 · 正在播放' : '外部媒体 · 已暂停';
        const albumClean = ext.albumTitle && ext.albumTitle !== ext.title ? ext.albumTitle.slice(0, 24) : '';
        trackTitleNum.classList.remove('hidden');
        trackTitleNum.textContent = albumClean ? `${stLabel} · ${albumClean}` : stLabel;
        trackTitleMain.textContent = ext.title;
        if (ext.artist) {
          trackTitleSub.textContent = ext.artist;
          trackTitleSub.classList.remove('hidden');
        } else {
          trackTitleSub.classList.add('hidden');
        }
        trackTitleLayer.classList.remove('switching');
        return;
      }

      const chLabel = t.chapter === 1 ? '第一章' : '第二章';
      const idxStr = `${chLabel} · ${t.numeral} · ${String(t.id).padStart(2, '0')} / ${String(TRACKS.length).padStart(2, '0')}`;
      if (state.trackTitleLang === 'jp_original') {
        trackTitleNum.classList.remove('hidden');
        trackTitleNum.textContent = idxStr;
        trackTitleMain.textContent = t.jp;
        trackTitleSub.classList.add('hidden');
      } else if (state.trackTitleLang === 'zh_only') {
        trackTitleNum.classList.remove('hidden');
        trackTitleNum.textContent = idxStr;
        trackTitleMain.textContent = t.zh;
        trackTitleSub.classList.add('hidden');
      } else if (state.trackTitleLang === 'custom') {
        trackTitleNum.classList.add('hidden');
        trackTitleMain.textContent = state.trackTitleCustom || t.zh;
        trackTitleSub.classList.add('hidden');
      } else {
        trackTitleNum.classList.remove('hidden');
        trackTitleNum.textContent = idxStr;
        trackTitleMain.textContent = t.zh;
        trackTitleSub.textContent = t.jp;
        trackTitleSub.classList.remove('hidden');
      }
      trackTitleLayer.classList.remove('switching');
    };

    if (instant) {
      applyText();
    } else {
      if (titleSwapTimer) clearTimeout(titleSwapTimer);
      trackTitleLayer.classList.add('switching');
      titleSwapTimer = setTimeout(applyText, 360);
    }
  }

  function loadAndPlayTrack(idx, autoStart = true) {
    const safeIdx = ((idx % TRACKS.length) + TRACKS.length) % TRACKS.length;
    state.currentTrackIdx = safeIdx;
    const track = TRACKS[safeIdx];
    if (currentLoadedIdx !== safeIdx) {
      audio.src = track.file;
      currentLoadedIdx = safeIdx;
    }
    audio.loop = state.musicMode.startsWith('single_');
    state.activeVerseIdx = track.verseIdx;
    updateTrackTitleUI(false);
    updateLoreUI(false);
    syncDockUI();
    if (autoStart && targetVolume() > 0) {
      audio.volume = 0;
      audio.play().then(() => fadeVolumeTo(targetVolume(), 550)).catch(() => {});
    }
  }

  function syncMusicPlayback() {
    if (state.paused || document.hidden) return;
    if (state.musicMode === 'off') {
      fadeVolumeTo(0, 320);
      return;
    }
    if (state.musicMode.startsWith('single_')) {
      const n = Number(state.musicMode.split('_')[1]) || 1;
      const desired = clamp(n - 1, 0, TRACKS.length - 1);
      if (currentLoadedIdx !== desired) {
        loadAndPlayTrack(desired, true);
        return;
      }
      audio.loop = true;
    } else {
      audio.loop = false;
      if (currentLoadedIdx === -1) {
        loadAndPlayTrack(state.currentTrackIdx, true);
        return;
      }
    }
    const vol = targetVolume();
    if (vol <= 0) fadeVolumeTo(0, 300);
    else if (audio.paused) audio.play().then(() => fadeVolumeTo(vol, 450)).catch(() => {});
    else fadeVolumeTo(vol, 250);
  }

  audio.addEventListener('ended', () => {
    if (state.musicMode === 'playlist_all') {
      loadAndPlayTrack(state.currentTrackIdx + 1, true);
    }
  });

  window.addEventListener('pointerdown', () => {
    if (audio.paused && targetVolume() > 0 && state.musicMode !== 'off') {
      audio.play().then(() => fadeVolumeTo(targetVolume(), 400)).catch(() => {});
    }
  }, { once: true });

  function fmtTime(sec) {
    const s = Math.max(0, Math.floor(sec || 0));
    return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  }

  function getActiveChapterObj() {
    if (state.chapterSelect === 'chapter1') return CHAPTERS[0];
    if (state.chapterSelect === 'chapter2') return CHAPTERS[1];
    if (state.chapterSelect === 'manual_tab') return CHAPTERS[clamp(state.manualChapterView - 1, 0, 1)];
    const t = TRACKS[state.currentTrackIdx] || TRACKS[0];
    return CHAPTERS[t.chapter - 1] || CHAPTERS[0];
  }

  let verseSwapTimer = null;
  function updateLoreUI(instant = false) {
    root.style.setProperty('--lore-opacity', (clamp(state.loreOpacity, 30, 100) / 100).toFixed(2));
    body.classList.toggle('has-clock', state.clockEnabled);
    lorePanel.classList.toggle('hidden', !state.loreEnabled);
    if (!state.loreEnabled) return;

    lorePanel.dataset.mode = state.loreDisplayMode;
    lorePanel.dataset.backdrop = state.loreBackdrop;
    lorePanel.dataset.pos = state.lorePosition;
    loreEpigraph.classList.toggle('hidden', !state.showEpigraph);
    const showVerses = state.showChapterVerses && state.loreDisplayMode !== 'compact_epigraph';
    loreRule.classList.toggle('hidden', !(state.showEpigraph && showVerses));
    loreChapterBox.classList.toggle('hidden', !showVerses);

    // 外部媒体联动卡片
    const source = resolveActiveMediaSource();
    const ext = getEffectiveExternalMedia();
    const showExtCard = state.loreShowExternalMedia && state.mediaSourceMode !== 'builtin_only' && (
      source === 'external' || (state.mediaSourceMode === 'external_only' && source === 'external_idle')
    );
    const hasAbove = state.showEpigraph || showVerses;
    loreExtRule.classList.toggle('hidden', !(showExtCard && hasAbove));
    loreExternalBox.classList.toggle('hidden', !showExtCard);
    if (showExtCard) {
      if (source === 'external') {
        const playing = ext.playbackState === 1;
        loreExtDot.classList.toggle('playing', playing);
        loreExtBadge.textContent = playing ? '外部媒体 · 正在聆听' : '外部媒体 · 已暂停';
        loreExtTitle.classList.remove('idle');
        loreExtTitle.textContent = ext.title;
        loreExtArtist.textContent = ext.artist || ext.albumTitle || '';
        loreExtArtist.classList.toggle('hidden', !loreExtArtist.textContent);
        if (ext.thumbnail) {
          loreExtThumb.src = ext.thumbnail;
          loreExtThumb.classList.remove('hidden');
        } else {
          loreExtThumb.classList.add('hidden');
        }
        updateExternalTimelineBar();
      } else {
        loreExtDot.classList.remove('playing');
        loreExtBadge.textContent = '外部媒体 · 待机';
        loreExtTitle.classList.add('idle');
        loreExtTitle.textContent = '圣堂静候外部乐声…（支持 B站 / 酷狗 / 酷我 / 网易云等）';
        loreExtArtist.classList.add('hidden');
        loreExtThumb.classList.add('hidden');
        loreExtProgress.classList.add('hidden');
      }
    }

    const ch = getActiveChapterObj();
    body.dataset.chapter = String(ch.id);
    body.dataset.chapterFx = state.chapterAtmosphere ? 'on' : 'off';
    loreChapterTitle.textContent = ch.title;
    document.querySelectorAll('.lore-tab').forEach((btn) => {
      btn.classList.toggle('active', Number(btn.dataset.ch) === ch.id);
    });

    const vIdx = clamp(state.activeVerseIdx, 0, ch.verses.length - 1);
    const v = ch.verses[vIdx];
    const numStr = `${v.numeral}.`;
    const applySingle = () => {
      loreSingleNum.textContent = numStr;
      loreSingleText.textContent = v.text;
      loreSingleVerse.classList.remove('switching');
    };
    const sameVerse = loreSingleNum.textContent === numStr && loreSingleText.textContent === v.text;
    if (instant || sameVerse) {
      applySingle();
    } else {
      if (verseSwapTimer) clearTimeout(verseSwapTimer);
      loreSingleVerse.classList.add('switching');
      verseSwapTimer = setTimeout(applySingle, 320);
    }

    loreVerseList.innerHTML = '';
    ch.verses.forEach((item, idx) => {
      const li = document.createElement('li');
      li.className = `lore-verse-item${idx === vIdx ? ' active' : ''}`;
      li.innerHTML = `<span class="verse-num">${item.numeral}.</span>${item.text}`;
      loreVerseList.appendChild(li);
    });
  }

  function buildDockStaticLists() {
    dockTrackList.innerHTML = '';
    TRACKS.forEach((t, idx) => {
      const li = document.createElement('li');
      li.className = 'track-row';
      li.dataset.idx = String(idx);
      li.innerHTML = `
        <span class="tr-num">${t.numeral}</span>
        <div class="tr-info">
          <div class="tr-zh">${t.zh}</div>
          <div class="tr-jp">${t.jp}</div>
        </div>
        <span class="tr-dur">${fmtTime(t.dur)}</span>
      `;
      li.addEventListener('click', () => {
        if (state.musicMode === 'off') state.musicMode = 'playlist_all';
        else if (state.musicMode.startsWith('single_')) state.musicMode = `single_${t.id}`;
        loadAndPlayTrack(idx, true);
        syncDockUI();
      });
      dockTrackList.appendChild(li);
    });

    chronicleBody.innerHTML = CHAPTERS.map((ch) => `
      <div class="ch-block">
        <h4>${ch.title}</h4>
        ${ch.verses.map((v) => `<p><span class="verse-num">${v.numeral}.</span>${v.text}</p>`).join('')}
      </div>
    `).join('');
  }

  function syncDockUI() {
    chapelDock.classList.toggle('hidden', !state.showPlayerDock);
    const t = TRACKS[state.currentTrackIdx] || TRACKS[0];
    const source = resolveActiveMediaSource();
    const ext = getEffectiveExternalMedia();
    if (source === 'external' && ext.title) {
      const short = ext.title.length > 18 ? `${ext.title.slice(0, 18)}…` : ext.title;
      pillTrackLabel.textContent = `外部 · ${short}`;
    } else if (source === 'external_idle') {
      pillTrackLabel.textContent = '圣堂静候外部乐声';
    } else {
      pillTrackLabel.textContent = `${t.numeral} · ${t.zh}`;
    }
    btnPlay.textContent = audio.paused || state.musicMode === 'off' ? '▶' : '❚❚';
    if (state.musicMode === 'off') btnMode.textContent = '已静音';
    else if (state.musicMode.startsWith('single_')) btnMode.textContent = '单曲循环';
    else btnMode.textContent = '全曲连播';

    dockTrackList.querySelectorAll('.track-row').forEach((row) => {
      row.classList.toggle('active', Number(row.dataset.idx) === state.currentTrackIdx);
    });

    quickViz.classList.toggle('active', state.vizEnabled);
    quickTitle.classList.toggle('active', state.trackTitleEnabled);
    quickLore.classList.toggle('active', state.loreEnabled);
    const doveLabels = { dynamic: '白鸽：动态', static: '白鸽：静态', both: '白鸽：动静', off: '白鸽：关' };
    quickDove.textContent = doveLabels[state.doveMode] || '白鸽';
    quickDove.classList.toggle('active', state.doveMode !== 'off');
    if (quickMedia) {
      const mediaLabels = {
        external_first: '来源：外部优先',
        builtin_first: '来源：圣歌优先',
        builtin_only: '来源：仅圣歌',
        external_only: '来源：仅外部'
      };
      quickMedia.textContent = mediaLabels[state.mediaSourceMode] || '来源';
      quickMedia.classList.toggle('active', state.mediaSourceMode !== 'builtin_only');
    }
  }

  function updateClockUI() {
    clockWidget.classList.toggle('hidden', !state.clockEnabled);
    if (!state.clockEnabled) return;
    const now = new Date();
    clockTime.textContent = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    clockDate.textContent = `${now.getFullYear()} · ${String(now.getMonth() + 1).padStart(2, '0')} · ${String(now.getDate()).padStart(2, '0')}`;
  }

  // 诗行 18s 自动柔和轮换
  setInterval(() => {
    if (state.paused || document.hidden || !state.loreEnabled) return;
    const ch = getActiveChapterObj();
    if (state.chapterSelect === 'cycle' && state.activeVerseIdx >= ch.verses.length - 1) {
      state.manualChapterView = ch.id === 1 ? 2 : 1;
      state.activeVerseIdx = 0;
    } else {
      state.activeVerseIdx = (state.activeVerseIdx + 1) % ch.verses.length;
    }
    updateLoreUI(false);
  }, 18000);

  // 时钟与播放器进度条每秒刷新
  setInterval(() => {
    if (state.paused || document.hidden) return;
    updateClockUI();
    const t = TRACKS[state.currentTrackIdx] || TRACKS[0];
    const dur = audio.duration && isFinite(audio.duration) ? audio.duration : t.dur;
    const cur = audio.currentTime || 0;
    playerTime.textContent = `${fmtTime(cur)} / ${fmtTime(dur)}`;
    playerProgressFill.style.width = `${clamp((cur / Math.max(1, dur)) * 100, 0, 100).toFixed(1)}%`;
    btnPlay.textContent = audio.paused || state.musicMode === 'off' ? '▶' : '❚❚';
  }, 1000);

  // 交互事件绑定
  btnDockPill.addEventListener('click', () => {
    dockDrawer.classList.toggle('collapsed');
  });
  btnDockClose.addEventListener('click', () => {
    dockDrawer.classList.add('collapsed');
  });
  document.querySelectorAll('.dtab').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.dtab').forEach((b) => b.classList.toggle('active', b === btn));
      const tab = btn.dataset.tab;
      document.getElementById('tab-playlist').classList.toggle('hidden', tab !== 'playlist');
      document.getElementById('tab-chronicle').classList.toggle('hidden', tab !== 'chronicle');
    });
  });
  document.querySelectorAll('.lore-tab').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.manualChapterView = Number(btn.dataset.ch);
      state.chapterSelect = 'manual_tab';
      state.activeVerseIdx = 0;
      updateLoreUI(false);
    });
  });
  btnPrev.addEventListener('click', () => {
    if (state.musicMode === 'off') state.musicMode = 'playlist_all';
    loadAndPlayTrack(state.currentTrackIdx - 1, true);
    syncDockUI();
  });
  btnNext.addEventListener('click', () => {
    if (state.musicMode === 'off') state.musicMode = 'playlist_all';
    loadAndPlayTrack(state.currentTrackIdx + 1, true);
    syncDockUI();
  });
  btnPlay.addEventListener('click', () => {
    if (state.musicMode === 'off') {
      state.musicMode = 'playlist_all';
      state.userPausedBuiltin = false;
      syncMusicPlayback();
    } else if (audio.paused) {
      state.userPausedBuiltin = false;
      audio.play().then(() => fadeVolumeTo(targetVolume(), 300)).catch(() => {});
    } else {
      state.userPausedBuiltin = true;
      audio.pause();
    }
    updateTrackTitleUI(true);
    updateLoreUI(true);
    syncDockUI();
  });
  btnMode.addEventListener('click', () => {
    const t = TRACKS[state.currentTrackIdx] || TRACKS[0];
    if (state.musicMode === 'playlist_all') state.musicMode = `single_${t.id}`;
    else if (state.musicMode.startsWith('single_')) state.musicMode = 'off';
    else state.musicMode = 'playlist_all';
    syncMusicPlayback();
    syncDockUI();
  });
  quickViz.addEventListener('click', () => { state.vizEnabled = !state.vizEnabled; resizeStage(); syncDockUI(); });
  quickTitle.addEventListener('click', () => { state.trackTitleEnabled = !state.trackTitleEnabled; updateTrackTitleUI(true); syncDockUI(); });
  quickLore.addEventListener('click', () => { state.loreEnabled = !state.loreEnabled; updateLoreUI(true); syncDockUI(); });
  quickDove.addEventListener('click', () => {
    const order = ['dynamic', 'static', 'both', 'off'];
    state.doveMode = order[(order.indexOf(state.doveMode) + 1) % order.length];
    resizeStage(); syncDockUI();
  });
  if (quickMedia) {
    quickMedia.addEventListener('click', () => {
      const order = ['external_first', 'builtin_first', 'builtin_only', 'external_only'];
      state.mediaSourceMode = order[(order.indexOf(state.mediaSourceMode) + 1) % order.length];
      applySettings();
    });
  }

  // Poster mode keeps the independent bird, audio and spectrum layers.
  // No video request is issued until the user selects a moving backdrop.
  function syncBackground() {
    const video = state.backgroundVideo && state.qualityMode !== 'eco';
    body.dataset.motion = video ? 'video' : 'static';
    bgVideo.classList.toggle('hidden', !video);
    const toggle = document.getElementById('pv-video');
    if (toggle) { toggle.checked = state.backgroundVideo; toggle.disabled = state.qualityMode === 'eco'; }
    if (!video) {
      bgVideo.pause();
      if (bgVideo.hasAttribute('src')) {
        bgVideo.removeAttribute('src');
        bgVideo.load();
      }
    } else if (state.paused || document.hidden) {
      bgVideo.pause();
    } else {
      if (!bgVideo.hasAttribute('src')) bgVideo.src = bgVideo.dataset.src;
      if (bgVideo.paused) bgVideo.play().catch(() => {});
    }
  }
  bgVideo.addEventListener('error', () => {
    if (!bgVideo.hasAttribute('src')) return;
    state.backgroundVideo = false;
    syncBackground();
  });

  function applySettings() {
    if (body.dataset.quality !== state.qualityMode) nextFrameMs = 0;
    body.dataset.quality = state.qualityMode;
    root.style.setProperty('--veil-alpha', (clamp(state.veilOpacity, 0, 50) / 100).toFixed(3));
    syncBackground();
    resizeStage();
    updateTrackTitleUI(true);
    updateLoreUI(true);
    updateClockUI();
    syncDockUI();
    syncMusicPlayback();
  }

  function onMediaStateChanged() {
    syncMusicPlayback();
    updateTrackTitleUI(false);
    updateLoreUI(true);
    syncDockUI();
  }

  // Wallpaper Engine Windows SMTC 全套媒体集成监听（脚本加载时立即注册，避免错过初始状态）
  if (typeof window.wallpaperRegisterMediaStatusListener === 'function') {
    window.wallpaperRegisterMediaStatusListener((ev) => {
      state.mediaIntegrationEnabled = Boolean(ev && ev.enabled);
      if (!state.mediaIntegrationEnabled) {
        state.externalPlaybackState = 0;
        state.externalPlaying = false;
      }
      onMediaStateChanged();
    });
  }
  if (typeof window.wallpaperRegisterMediaPlaybackListener === 'function') {
    window.wallpaperRegisterMediaPlaybackListener((ev) => {
      const PLAY = (window.wallpaperMediaIntegration && window.wallpaperMediaIntegration.PLAYBACK_PLAYING) ?? 1;
      const PAUSE = (window.wallpaperMediaIntegration && window.wallpaperMediaIntegration.PLAYBACK_PAUSED) ?? 2;
      const st = ev ? Number(ev.state) : 0;
      state.externalPlaybackState = st === PLAY ? 1 : st === PAUSE ? 2 : 0;
      state.externalPlaying = (state.externalPlaybackState === 1);
      onMediaStateChanged();
    });
  }
  if (typeof window.wallpaperRegisterMediaPropertiesListener === 'function') {
    window.wallpaperRegisterMediaPropertiesListener((ev) => {
      const title = (ev && ev.title ? String(ev.title) : '').trim();
      const artist = (ev && ev.artist ? String(ev.artist) : '').trim();
      const albumTitle = (ev && ev.albumTitle ? String(ev.albumTitle) : '').trim();
      state.externalMedia.title = title;
      state.externalMedia.artist = artist;
      state.externalMedia.albumTitle = albumTitle;
      if (!title) {
        state.externalPlaybackState = 0;
        state.externalPlaying = false;
      } else if (state.externalPlaybackState === 0) {
        // 兼容部分老版本播放器先推送歌曲信息但未先发 PlaybackListener 的情况
        state.externalPlaybackState = 1;
        state.externalPlaying = true;
      }
      onMediaStateChanged();
    });
  }
  if (typeof window.wallpaperRegisterMediaThumbnailListener === 'function') {
    window.wallpaperRegisterMediaThumbnailListener((ev) => {
      state.externalMedia.thumbnail = (ev && ev.thumbnail) ? String(ev.thumbnail) : '';
      updateLoreUI(true);
    });
  }
  if (typeof window.wallpaperRegisterMediaTimelineListener === 'function') {
    window.wallpaperRegisterMediaTimelineListener((ev) => {
      if (ev) {
        state.externalMedia.position = Number(ev.position) || 0;
        state.externalMedia.duration = Number(ev.duration) || 0;
        updateExternalTimelineBar();
      }
    });
  }

  function syncSuspension() {
    const suspended = state.paused || document.hidden;
    body.classList.toggle('suspended', suspended);
    if (suspended) {
      if (frameId) cancelAnimationFrame(frameId);
      frameId = 0;
      audioHasSignal = false;
      bgVideo.pause();
      fadeVolumeTo(0);
    } else {
      lastFrameMs = nextFrameMs = 0;
      applySettings();
    }
  }

  window.wallpaperPropertyListener = {
    applyGeneralProperties(props) {
      setFrameRate(props && props.fps);
    },
    setPaused(isPaused) {
      state.paused = Boolean(isPaused);
      syncSuspension();
    },
    applyUserProperties(p) {
      if (p.background_video) state.backgroundVideo = Boolean(p.background_video.value);
      if (p.quality_mode) state.qualityMode = p.quality_mode.value;
      if (p.veil_opacity) state.veilOpacity = Number(p.veil_opacity.value);
      if (p.music_mode) { state.musicMode = p.music_mode.value; if (state.musicMode !== 'off') state.userPausedBuiltin = false; }
      if (p.music_volume) state.musicVolume = Number(p.music_volume.value);
      if (p.music_auto_duck) state.musicAutoDuck = Boolean(p.music_auto_duck.value);
      if (p.media_source_mode) state.mediaSourceMode = p.media_source_mode.value;

      if (p.viz_enabled) state.vizEnabled = Boolean(p.viz_enabled.value);
      if (p.viz_style) state.vizStyle = p.viz_style.value;
      if (p.viz_color) state.vizColor = parseWeColor(p.viz_color.value, state.vizColor);
      if (p.viz_opacity) state.vizOpacity = Number(p.viz_opacity.value);
      if (p.viz_scale) state.vizScale = Number(p.viz_scale.value);
      if (p.viz_y) state.vizY = Number(p.viz_y.value);
      if (p.viz_sensitivity) state.vizSensitivity = Number(p.viz_sensitivity.value);

      if (p.track_title_enabled) state.trackTitleEnabled = Boolean(p.track_title_enabled.value);
      if (p.track_title_lang) state.trackTitleLang = p.track_title_lang.value;
      if (p.track_title_custom) state.trackTitleCustom = p.track_title_custom.value;
      if (p.track_title_size) state.trackTitleSize = Number(p.track_title_size.value);
      if (p.track_title_opacity) state.trackTitleOpacity = Number(p.track_title_opacity.value);

      if (p.lore_enabled) state.loreEnabled = Boolean(p.lore_enabled.value);
      if (p.lore_display_mode) state.loreDisplayMode = p.lore_display_mode.value;
      if (p.show_epigraph) state.showEpigraph = Boolean(p.show_epigraph.value);
      if (p.show_chapter_verses) state.showChapterVerses = Boolean(p.show_chapter_verses.value);
      if (p.chapter_select) state.chapterSelect = p.chapter_select.value;
      if (p.chapter_atmosphere) state.chapterAtmosphere = Boolean(p.chapter_atmosphere.value);
      if (p.lore_show_external_media) state.loreShowExternalMedia = Boolean(p.lore_show_external_media.value);
      if (p.lore_position) state.lorePosition = p.lore_position.value;
      if (p.lore_backdrop) state.loreBackdrop = p.lore_backdrop.value;
      if (p.lore_opacity) state.loreOpacity = Number(p.lore_opacity.value);
      if (p.show_player_dock) state.showPlayerDock = Boolean(p.show_player_dock.value);
      if (p.clock_enabled) state.clockEnabled = Boolean(p.clock_enabled.value);

      if (p.dove_mode) state.doveMode = p.dove_mode.value;
      if (p.dove_density) state.doveDensity = Number(p.dove_density.value);
      if (p.dove_speed) state.doveSpeed = Number(p.dove_speed.value);
      if (p.dove_glow) state.doveGlow = Number(p.dove_glow.value);
      if (p.feathers_enabled) state.feathersEnabled = Boolean(p.feathers_enabled.value);

      applySettings();
    }
  };

  document.addEventListener('visibilitychange', syncSuspension);

  let lastFrameMs = 0, nextFrameMs = 0, sceneTime = 0;
  function wakeSpectrum() {
    silkIdle = false;
    scheduleFrame();
  }
  audio.addEventListener('playing', wakeSpectrum);
  function scheduleFrame() {
    const active = !state.paused && !document.hidden && state.qualityMode !== 'eco' &&
      ((state.vizEnabled && !silkIdle) || state.doveMode !== 'off');
    if (!active) {
      if (frameId) cancelAnimationFrame(frameId);
      frameId = lastFrameMs = nextFrameMs = 0;
    } else if (!frameId) frameId = requestAnimationFrame(loop);
  }
  function loop(nowMs) {
    frameId = 0;
    scheduleFrame();
    if (!frameId) return;
    const targetFps = state.qualityMode === 'balanced' ? Math.min(30, state.fpsLimit) : state.fpsLimit;
    const minInterval = 1000 / Math.max(1, targetFps);
    // Preserve fractional frame time on displays such as 120/144 Hz.
    if (nowMs + 0.5 < nextFrameMs) return;
    nextFrameMs = (!nextFrameMs || nowMs - nextFrameMs >= minInterval ? nowMs : nextFrameMs) + minInterval;
    // Bound stalls without making intentional 1–15 Hz playback run in slow motion.
    const dt = lastFrameMs ? clamp((nowMs - lastFrameMs) * 0.001, 0, Math.max(0.25, 1.25 / targetFps)) : 1 / 60;
    lastFrameMs = nowMs;
    const tSec = sceneTime += dt;

    renderDoves(tSec, dt);
    if (!state.vizEnabled) return;
    const quiet = IN_WE && state.vizStyle === 'chapel_silk_wave' &&
      (!audioHasSignal || performance.now() - lastAudioMs >= 900) &&
      (state.musicMode === 'off' || audio.paused);
    if (quiet && silkIdle) return;
    updateAudio(tSec, dt);
    silkIdle = quiet && smoothBins.every(v => v < 0.0001);
    if (silkIdle) { smoothBins.fill(0); peaks.fill(0); }
    renderVisualizers(tSec);
  }

  // URL 预览参数（便于实机多场景截图验收与快速分享）
  function applyUrlPreviewParams() {
    const qs = new URLSearchParams(window.location.search);
    setFrameRate(qs.get('fps'));
    if (qs.get('motion') === 'static') state.backgroundVideo = false;
    const quality = qs.get('quality');
    if (['ultra', 'balanced', 'eco'].includes(quality)) state.qualityMode = quality;
    if (qs.has('viz')) {
      const v = qs.get('viz');
      if (v === 'off') state.vizEnabled = false;
      else { state.vizEnabled = true; state.vizStyle = v; }
    }
    if (qs.has('title')) {
      const t = qs.get('title');
      if (t === 'off') state.trackTitleEnabled = false;
      else { state.trackTitleEnabled = true; if (['bilingual', 'jp_original', 'zh_only', 'custom'].includes(t)) state.trackTitleLang = t; }
    }
    if (qs.has('lore')) {
      const l = qs.get('lore');
      if (l === 'off') state.loreEnabled = false;
      else { state.loreEnabled = true; if (['poetic_single', 'chapter_scroll', 'compact_epigraph'].includes(l)) state.loreDisplayMode = l; }
    }
    if (qs.has('backdrop')) state.loreBackdrop = qs.get('backdrop');
    if (qs.has('media')) {
      const m = qs.get('media');
      if (['external_first', 'builtin_first', 'builtin_only', 'external_only'].includes(m)) state.mediaSourceMode = m;
    }
    if (qs.get('ext') === '1') state.simExternal = true;
    if (qs.has('lorepos')) {
      const lp = qs.get('lorepos');
      if (lp === 'left' || lp === 'right') state.lorePosition = lp;
    }
    if (qs.has('chapter')) {
      const cv = qs.get('chapter');
      if (cv === '1') state.chapterSelect = 'chapter1';
      else if (cv === '2') state.chapterSelect = 'chapter2';
      else state.chapterSelect = cv;
    }
    if (qs.has('chfx')) state.chapterAtmosphere = qs.get('chfx') !== '0';
    if (qs.has('dove')) state.doveMode = qs.get('dove');
    if (qs.has('clock')) state.clockEnabled = qs.get('clock') === '1';
    if (qs.has('track')) {
      const idx = clamp((Number(qs.get('track')) || 1) - 1, 0, TRACKS.length - 1);
      state.currentTrackIdx = idx;
      state.activeVerseIdx = TRACKS[idx].verseIdx;
    }
    if (qs.get('dock') === '0') state.showPlayerDock = false;
    if (qs.get('dock') === '1') {
      state.showPlayerDock = true;
      dockDrawer.classList.remove('collapsed');
    }
  }

  // ---------- 仅普通浏览器预览控制台（Wallpaper Engine 内强制隐藏） ----------
  function initBrowserPreviewUI() {
    const ui = document.getElementById('preview-ui');
    if (!ui) return;
    const qs = new URLSearchParams(window.location.search);
    if (IN_WE || qs.get('preview_ui') === '0') {
      ui.classList.add('hidden');
      return;
    }
    ui.classList.remove('hidden');
    const drawer = document.getElementById('preview-drawer');
    const btnToggle = document.getElementById('btn-preview-toggle');
    const btnHide = document.getElementById('btn-preview-hide');
    const selMusic = document.getElementById('pv-music');
    const selViz = document.getElementById('pv-viz');
    const selTitle = document.getElementById('pv-title');
    const selLore = document.getElementById('pv-lore');
    const selCh = document.getElementById('pv-chapter');
    const selMedia = document.getElementById('pv-media-source');
    const selLorePos = document.getElementById('pv-lore-pos');
    const selBg = document.getElementById('pv-backdrop');
    const selDove = document.getElementById('pv-dove');
    const chkVideo = document.getElementById('pv-video');
    const chkFeathers = document.getElementById('pv-feathers');
    const chkChfx = document.getElementById('pv-chfx');
    const chkSimExt = document.getElementById('pv-sim-ext');

    selMusic.value = state.musicMode;
    selViz.value = state.vizEnabled ? state.vizStyle : 'off';
    selTitle.value = state.trackTitleEnabled ? state.trackTitleLang : 'off';
    selLore.value = state.loreEnabled ? state.loreDisplayMode : 'off';
    selCh.value = state.chapterSelect;
    if (selMedia) selMedia.value = state.mediaSourceMode;
    if (selLorePos) selLorePos.value = state.lorePosition;
    selBg.value = state.loreBackdrop;
    selDove.value = state.doveMode;
    chkFeathers.checked = state.feathersEnabled;
    chkChfx.checked = state.chapterAtmosphere;
    if (chkSimExt) chkSimExt.checked = state.simExternal;

    btnToggle.addEventListener('click', () => drawer.classList.toggle('collapsed'));
    btnHide.addEventListener('click', () => ui.classList.add('hidden'));
    selMusic.addEventListener('change', () => { state.musicMode = selMusic.value; if (state.musicMode !== 'off') state.userPausedBuiltin = false; applySettings(); });
    selViz.addEventListener('change', () => {
      if (selViz.value === 'off') state.vizEnabled = false;
      else { state.vizEnabled = true; state.vizStyle = selViz.value; }
      applySettings();
    });
    selTitle.addEventListener('change', () => {
      if (selTitle.value === 'off') state.trackTitleEnabled = false;
      else { state.trackTitleEnabled = true; state.trackTitleLang = selTitle.value; }
      applySettings();
    });
    selLore.addEventListener('change', () => {
      if (selLore.value === 'off') state.loreEnabled = false;
      else { state.loreEnabled = true; state.loreDisplayMode = selLore.value; }
      applySettings();
    });
    selCh.addEventListener('change', () => { state.chapterSelect = selCh.value; applySettings(); });
    if (selMedia) selMedia.addEventListener('change', () => { state.mediaSourceMode = selMedia.value; applySettings(); });
    if (selLorePos) selLorePos.addEventListener('change', () => { state.lorePosition = selLorePos.value; applySettings(); });
    selBg.addEventListener('change', () => { state.loreBackdrop = selBg.value; applySettings(); });
    selDove.addEventListener('change', () => { state.doveMode = selDove.value; applySettings(); });
    if (chkVideo) chkVideo.addEventListener('change', () => { state.backgroundVideo = chkVideo.checked; syncBackground(); });
    chkFeathers.addEventListener('change', () => { state.feathersEnabled = chkFeathers.checked; applySettings(); });
    chkChfx.addEventListener('change', () => { state.chapterAtmosphere = chkChfx.checked; applySettings(); });
    if (chkSimExt) chkSimExt.addEventListener('change', () => { state.simExternal = chkSimExt.checked; applySettings(); });
  }

  window.__CHAPEL_META__ = { EPIGRAPH, CHAPTERS, TRACKS };
  buildDockStaticLists();
  applyUrlPreviewParams();
  initBrowserPreviewUI();
  applySettings();
})();
