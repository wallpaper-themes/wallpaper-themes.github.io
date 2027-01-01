(() => {
  "use strict";

  const SCENES = [
    {
      index: 0,
      num: "01",
      roman: "I",
      title: "威尼斯夜航",
      subtitle: "贡多拉船头坐姿",
      desc: "运河灯火映碎深蓝夜潮，独坐船头的少女随桨声漂入旧梦。",
      sceneSrc: "./assets/scene_01.webp",
      thumbSrc: "./assets/thumb_01.webp",
      kb: 0,
    },
    {
      index: 1,
      num: "02",
      roman: "II",
      title: "雪夜月台",
      subtitle: "蒸汽列车翻书",
      desc: "飞雪掠过昏黄站灯，白雾蒸腾的列车旁，书页翻动未竟的童话。",
      sceneSrc: "./assets/scene_02.webp",
      thumbSrc: "./assets/thumb_02.webp",
      kb: 1,
    },
    {
      index: 2,
      num: "03",
      roman: "III",
      title: "星河圣殿",
      subtitle: "镜面柱廊驻足",
      desc: "穹顶倾泻银辉，镜面长廊照见无穷星海，她在光影边界悄然停步。",
      sceneSrc: "./assets/scene_03.webp",
      thumbSrc: "./assets/thumb_03.webp",
      kb: 2,
    },
    {
      index: 3,
      num: "04",
      roman: "IV",
      title: "极光摩天轮",
      subtitle: "废墟冰原回眸",
      desc: "极光悬于荒寂冰原与锈蚀巨轮之上，一次回眸锁住了终章的冷光。",
      sceneSrc: "./assets/scene_04.webp",
      thumbSrc: "./assets/thumb_04.webp",
      kb: 3,
    },
    {
      index: 4,
      num: "05",
      roman: "V",
      title: "黑羽极光水域",
      subtitle: "荆棘冠冕涉水",
      desc: "荆棘为冕，黑羽落水成涟漪，她在流动的幽蓝极光间涉过夜海。",
      sceneSrc: "./assets/scene_05.webp",
      thumbSrc: "./assets/thumb_05.webp",
      kb: 4,
    },
    {
      index: 5,
      num: "06",
      roman: "VI",
      title: "雨夜咖啡馆",
      subtitle: "街角风衣独行",
      desc: "暖黄橱窗晕开雨雾湿痕，披风衣的身影穿过寂静街角与霓虹倒影。",
      sceneSrc: "./assets/scene_06.webp",
      thumbSrc: "./assets/thumb_06.webp",
      kb: 0,
    },
    {
      index: 6,
      num: "07",
      roman: "VII",
      title: "巨月断桥",
      subtitle: "绳索吊桥踏步",
      desc: "苍白巨月低垂云海，风摇索桥，她踏着断木与雾气走向对岸。",
      sceneSrc: "./assets/scene_07.webp",
      thumbSrc: "./assets/thumb_07.webp",
      kb: 1,
    },
    {
      index: 7,
      num: "08",
      roman: "VIII",
      title: "巨鲸骸骨港",
      subtitle: "提灯佩剑",
      desc: "巨鲸白骨矗立雾港如古老拱门，提灯佩剑的少女守望永夜航道。",
      sceneSrc: "./assets/scene_08.webp",
      thumbSrc: "./assets/thumb_08.webp",
      kb: 2,
    },
    {
      index: 8,
      num: "09",
      roman: "IX",
      title: "雷暴海船",
      subtitle: "执绳望远镜",
      desc: "闪电撕裂怒海墨云，甲板疾风骤起，她紧握缆绳举镜凝视风暴尽头。",
      sceneSrc: "./assets/scene_09.webp",
      thumbSrc: "./assets/thumb_09.webp",
      kb: 3,
    },
    {
      index: 9,
      num: "10",
      roman: "X",
      title: "日食金麦田",
      subtitle: "提花篮渡鸦",
      desc: "黑日悬于炽金麦浪之上，渡鸦掠过天幕，少女提花篮迎来黄昏终幕。",
      sceneSrc: "./assets/scene_10.webp",
      thumbSrc: "./assets/thumb_10.webp",
      kb: 4,
    },
  ];

  const reducedMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");

  const params = new URLSearchParams(location.search);
  const quality = params.get("quality");
  let fps = 120, nextFrame = 0;
  function setRate(value) {
    if (Number.isFinite(+value) && +value > 0) fps = Math.max(1, Math.min(240, +value));
    if (quality === "balanced") fps = Math.min(30, fps);
    if (quality === "eco") fps = Math.min(15, fps);
    nextFrame = 0;
    document.body.classList.toggle("low-rate", fps <= 24);
  }
  setRate(params.get("fps"));

  const state = {
    current: 0,
    playing: !reducedMotionQuery.matches,
    intervalMs: 6000,
    mode: "cinema", // "cinema" | "reel"
    uiVisible: true,
    captionVisible: true,
    particlesOn: !reducedMotionQuery.matches && quality !== "eco",
    infoOpen: false,
    elapsedMs: 0,
    lastFrameTs: 0,
    reelAutoDir: 1,
    reelFraction: 0,
    resumeReelAt: 0,
    animationTime: 0,
    isDraggingReel: false,
    dragStartX: 0,
    dragScrollLeft: 0,
    dragMoved: false,
  };

  // DOM References
  const app = document.getElementById("app");
  const slides = Array.from(document.querySelectorAll(".slide"));
  const reelViewport = document.getElementById("reelViewport");
  const reelTrack = document.getElementById("reelTrack");
  const filmstrip = document.getElementById("filmstrip");
  const progressFill = document.getElementById("progressFill");
  const actCounter = document.getElementById("actCounter");
  const actNumeral = document.getElementById("actNumeral");
  const actTitle = document.getElementById("actTitle");
  const actSubtitle = document.getElementById("actSubtitle");
  const actDesc = document.getElementById("actDesc");
  const captionInner = document.querySelector(".caption-inner");
  const restoreLabel = document.getElementById("restoreLabel");

  const btnPrev = document.getElementById("btnPrev");
  const btnNext = document.getElementById("btnNext");
  const btnPlayPause = document.getElementById("btnPlayPause");
  const speedButtons = Array.from(document.querySelectorAll(".speed-btn"));
  const btnModeCinema = document.getElementById("btnModeCinema");
  const btnModeReel = document.getElementById("btnModeReel");
  const btnParticles = document.getElementById("btnParticles");
  const btnInfo = document.getElementById("btnInfo");
  const btnCloseInfo = document.getElementById("btnCloseInfo");
  const drawerBackdrop = document.getElementById("drawerBackdrop");
  const infoDrawer = document.getElementById("infoDrawer");
  const btnHideUI = document.getElementById("btnHideUI");
  const btnRestoreUI = document.getElementById("btnRestoreUI");
  const btnFullscreen = document.getElementById("btnFullscreen");
  const btnToggleCaption = document.getElementById("btnToggleCaption");
  const btnRestoreCaption = document.getElementById("btnRestoreCaption");
  const canvas = document.getElementById("particleCanvas");

  const thumbButtons = [];
  const reelPanels = [];

  // ── Preload Helper ──
  function ensureSlideLoaded(index) {
    const wrapped = (index + SCENES.length) % SCENES.length;
    const slide = slides[wrapped];
    if (!slide) return;
    const img = slide.querySelector("img");
    if (img && !img.getAttribute("src") && img.dataset.src) {
      img.setAttribute("src", img.dataset.src);
    }
    return img;
  }

  function ensureReelPanelLoaded(index) {
    const wrapped = (index + SCENES.length) % SCENES.length;
    const panel = reelPanels[wrapped];
    if (!panel) return;
    const img = panel.querySelector("img");
    if (img && !img.getAttribute("src") && img.dataset.src) {
      img.setAttribute("src", img.dataset.src);
    }
  }

  function preloadNeighbors(index) {
    ensureSlideLoaded(index);
    ensureSlideLoaded(index + 1);
    // Hold only the current frame and its immediate neighbours at full resolution.
    slides.forEach((el, i) => {
      if (el.matches(".is-active, .is-leaving")) return;
      const distance = Math.abs(i - index);
      if (distance > 1 && distance < SCENES.length - 1) {
        const img = el.querySelector("img");
        if (img.hasAttribute("src")) {
          img.dataset.src = img.getAttribute("src");
          img.removeAttribute("src");
        }
      }
    });
    ensureSlideLoaded(index - 1);
  }

  // Bound decoded reel surfaces even on the 4K package. Start loading before a panel enters view.
  const reelObserver = typeof IntersectionObserver === "function" ? new IntersectionObserver(entries => {
    if (state.mode !== "reel") return;
    for (const entry of entries) {
      const i = Number(entry.target.dataset.index);
      if (entry.isIntersecting) ensureReelPanelLoaded(i);
      else entry.target.querySelector("img").removeAttribute("src");
    }
  }, {root: reelViewport, rootMargin: "0px 75%"}) : null;

  // ── Build Filmstrip & Panoramic Reel ──
  function buildFilmstrip() {
    const frag = document.createDocumentFragment();
    SCENES.forEach((scene, i) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "thumb-item" + (i === 0 ? " is-active" : "");
      btn.setAttribute("role", "tab");
      btn.setAttribute("aria-selected", i === 0 ? "true" : "false");
      btn.setAttribute("aria-label", `第 ${scene.num} 幕：${scene.title}`);
      btn.title = `ACT ${scene.roman} · ${scene.title}（${scene.subtitle}）`;

      const img = document.createElement("img");
      img.src = scene.thumbSrc;
      img.alt = "";
      img.loading = "eager";
      img.decoding = "async";

      const label = document.createElement("span");
      label.className = "thumb-roman";
      label.textContent = scene.roman;

      btn.appendChild(img);
      btn.appendChild(label);
      btn.addEventListener("click", () => {
        goToScene(i, { scrollReel: true });
      });

      thumbButtons.push(btn);
      frag.appendChild(btn);
    });
    filmstrip.appendChild(frag);
  }

  function buildReel() {
    const frag = document.createDocumentFragment();
    SCENES.forEach((scene, i) => {
      const panel = document.createElement("article");
      panel.className = "reel-panel" + (i === 0 ? " is-current" : "");
      panel.dataset.index = String(i);
      panel.tabIndex = 0;

      const img = document.createElement("img");
      img.dataset.src = scene.sceneSrc;
      img.loading = "lazy";
      img.alt = `第 ${scene.num} 幕：${scene.title} · ${scene.subtitle}`;
      img.decoding = "async";
      img.draggable = false;

      const meta = document.createElement("div");
      meta.className = "reel-panel-meta";
      meta.innerHTML =
        `<span class="reel-panel-act">ACT ${scene.roman}</span>` +
        `<strong class="reel-panel-title">${scene.title}</strong>` +
        `<span class="reel-panel-sub">${scene.subtitle}</span>`;

      panel.appendChild(img);
      panel.appendChild(meta);

      panel.addEventListener("click", () => {
        if (state.dragMoved) return;
        goToScene(i, { scrollReel: true });
      });
      panel.addEventListener("keydown", (e) => {
        if (e.key === "Enter") {
          goToScene(i, { scrollReel: true });
        }
      });

      reelPanels.push(panel);
      frag.appendChild(panel);
    });
    reelTrack.appendChild(frag);
  }

  // ── Ken Burns Duration Sync ──
  function syncKenBurnsDuration() {
    const dur = Math.max(4600, state.intervalMs + 1400);
    document.documentElement.style.setProperty("--kb-duration", `${dur}ms`);
  }

  function restartKenBurns(slide, kbId) {
    slide.dataset.kb = String(kbId);
    slide.classList.remove("kb-run");
    void slide.offsetWidth; // Force reflow to restart animation cleanly
    if (!reducedMotionQuery.matches) {
      slide.classList.add("kb-run");
    }
  }

  // ── Update Active Scene ──
  let captionSwapTimer = null;

  function updateCaption(scene, immediate = false) {
    if (captionSwapTimer) {
      clearTimeout(captionSwapTimer);
      captionSwapTimer = null;
    }

    const applyText = () => {
      actNumeral.textContent = `ACT ${scene.roman}`;
      actTitle.textContent = scene.title;
      actSubtitle.textContent = scene.subtitle;
      actDesc.textContent = scene.desc;
      restoreLabel.textContent = `ACT ${scene.roman} · ${scene.title}`;
      actCounter.textContent = `${scene.num} / ${String(SCENES.length).padStart(2, "0")}`;
    };

    if (immediate) {
      applyText();
      captionInner.classList.remove("is-swapping");
      return;
    }

    captionInner.classList.add("is-swapping");
    captionSwapTimer = window.setTimeout(() => {
      applyText();
      captionInner.classList.remove("is-swapping");
    }, 200);
  }

  function centerActiveThumb(index) {
    const btn = thumbButtons[index];
    if (!btn) return;
    const stripRect = filmstrip.getBoundingClientRect();
    const btnRect = btn.getBoundingClientRect();
    const target = filmstrip.scrollLeft + (btnRect.left - stripRect.left) - (stripRect.width - btnRect.width) / 2;
    filmstrip.scrollTo({ left: Math.max(0, target), behavior: reducedMotionQuery.matches ? "auto" : "smooth" });
  }

  function scrollReelToPanel(index, smooth = true) {
    const panel = reelPanels[index];
    if (!panel) return;
    ensureReelPanelLoaded(index);
    ensureReelPanelLoaded(index + 1);
    ensureReelPanelLoaded(index - 1);
    const vpRect = reelViewport.getBoundingClientRect();
    const pLeft = panel.offsetLeft;
    const target = Math.max(0, pLeft - (vpRect.width - panel.offsetWidth) / 2);
    state.reelFraction = 0;
    state.resumeReelAt = smooth ? performance.now() + 800 : 0;
    reelViewport.scrollTo({ left: target, behavior: smooth && !reducedMotionQuery.matches ? "smooth" : "auto" });
  }

  let loadGeneration = 0;
  const leaveTimers = new Map();
  async function goToScene(targetIndex, options = {}) {
    const nextIdx = (targetIndex + SCENES.length) % SCENES.length;
    const prevIdx = state.current;
    const scene = SCENES[nextIdx];
    const isInitial = Boolean(options.initial);

    const generation = ++loadGeneration;
    state.elapsedMs = 0;
    if (state.mode === "cinema") {
      preloadNeighbors(nextIdx);
      const target = ensureSlideLoaded(nextIdx);
      let failed = false;
      if (!isInitial && target?.decode) {
        try { await target.decode(); }
        catch (_) { failed = true; }
        if (generation !== loadGeneration || state.mode !== "cinema") return;
      }
      if (!isInitial && (failed || (target?.complete && !target.naturalWidth))) {
        // Skip a missing file without getting stuck in a loop if the whole folder is unavailable.
        const skipped = (options.skipped || 0) + 1;
        const direction = options.direction || (targetIndex === prevIdx - 1 ? -1 : 1);
        if (skipped < SCENES.length - 1) return goToScene(nextIdx + direction, {...options, skipped, direction});
        return;
      }
    }
    if (leaveTimers.has(nextIdx)) {
      clearTimeout(leaveTimers.get(nextIdx));
      leaveTimers.delete(nextIdx);
    }

    if (!isInitial && nextIdx !== prevIdx) {
      const prevSlide = slides[prevIdx];
      prevSlide.classList.remove("is-active");
      prevSlide.classList.add("is-leaving");
      prevSlide.setAttribute("aria-hidden", "true");
      leaveTimers.set(prevIdx, window.setTimeout(() => {
        leaveTimers.delete(prevIdx);
        if (state.current !== prevIdx) {
          prevSlide.classList.remove("is-leaving", "kb-run");
          if (state.mode === "cinema") preloadNeighbors(state.current);
        }
      }, fps <= 24 ? 180 : 1400));
    }

    const nextSlide = slides[nextIdx];
    nextSlide.classList.remove("is-leaving");
    nextSlide.classList.add("is-active");
    nextSlide.setAttribute("aria-hidden", "false");
    if (isInitial || nextIdx !== prevIdx) {
      restartKenBurns(nextSlide, scene.kb);
    }

    state.current = nextIdx;
    state.elapsedMs = 0;
    progressFill.style.transform = "scaleX(0)";

    thumbButtons.forEach((btn, i) => {
      const active = i === nextIdx;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-selected", active ? "true" : "false");
    });
    reelPanels.forEach((panel, i) => {
      panel.classList.toggle("is-current", i === nextIdx);
    });

    centerActiveThumb(nextIdx);
    updateCaption(scene, isInitial);

    if (options.scrollReel && state.mode === "reel") {
      scrollReelToPanel(nextIdx, !isInitial);
    }
  }

  // ── Playback & Mode Controls ──
  function setPlaying(playing) {
    state.playing = playing;
    app.classList.toggle("is-playing", playing);
    app.classList.toggle("is-paused", !playing);
    btnPlayPause.setAttribute("aria-pressed", playing ? "true" : "false");
    btnPlayPause.setAttribute("aria-label", playing ? "暂停自动轮映" : "开始自动轮映");
    syncLoop();
  }

  function setIntervalMs(ms) {
    if (!Number.isFinite(ms) || ms < 1000) return;
    state.intervalMs = ms;
    state.elapsedMs = 0;
    syncKenBurnsDuration();
    speedButtons.forEach((btn) => {
      btn.classList.toggle("is-active", Number(btn.dataset.interval) === ms);
    });
    progressFill.style.transform = "scaleX(0)";
  }

  function setMode(mode) {
    if (state.mode === mode) return;
    loadGeneration++;
    state.mode = mode;
    app.classList.toggle("mode-cinema", mode === "cinema");
    app.classList.toggle("mode-reel", mode === "reel");
    btnModeCinema.classList.toggle("is-active", mode === "cinema");
    btnModeReel.classList.toggle("is-active", mode === "reel");

    state.elapsedMs = 0;
    progressFill.style.transform = "scaleX(0)";

    if (mode === "reel") {
      if (reelObserver) reelPanels.forEach(panel => reelObserver.observe(panel));
      else SCENES.forEach((_, idx) => ensureReelPanelLoaded(idx));
      scrollReelToPanel(state.current, false);
    } else {
      reelObserver?.disconnect();
      for (const timer of leaveTimers.values()) clearTimeout(timer);
      leaveTimers.clear();
      slides.forEach((slide, index) => {
        slide.classList.toggle("is-active", index === state.current);
        slide.classList.remove("is-leaving", "kb-run");
        slide.setAttribute("aria-hidden", String(index !== state.current));
      });
      goToScene(state.current, { initial: true });
      reelPanels.forEach(panel => panel.querySelector("img").removeAttribute("src"));
    }
  }

  function setUIVisible(visible) {
    state.uiVisible = visible;
    app.dataset.ui = visible ? "visible" : "hidden";
  }

  function setCaptionVisible(visible) {
    state.captionVisible = visible;
    app.dataset.caption = visible ? "visible" : "hidden";
  }

  function setInfoOpen(open) {
    state.infoOpen = open;
    syncLoop();
    infoDrawer.hidden = !open;
    btnInfo.setAttribute("aria-expanded", open ? "true" : "false");
    if (open) {
      btnCloseInfo.focus();
    } else {
      btnInfo.focus();
    }
  }

  function setParticlesOn(on) {
    state.particlesOn = on;
    resizeCanvas();
    initParticles();
    drawParticles(state.animationTime, 0);
    app.dataset.particles = on ? "on" : "off";
    btnParticles.classList.toggle("is-active", on);
    btnParticles.setAttribute("aria-pressed", on ? "true" : "false");
  }

  function toggleFullscreen() {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  }

  document.addEventListener("fullscreenchange", () => {
    app.classList.toggle("is-fullscreen", Boolean(document.fullscreenElement));
  });

  // ── Reel Scroll Sync & Interactions ──
  function syncCurrentFromReelScroll() {
    if (state.mode !== "reel") return;
    const center = reelViewport.scrollLeft + reelViewport.clientWidth / 2;
    let closest = 0;
    let bestDist = Infinity;
    for (let i = 0; i < reelPanels.length; i++) {
      const p = reelPanels[i];
      const pCenter = p.offsetLeft + p.offsetWidth / 2;
      const dist = Math.abs(pCenter - center);
      if (dist < bestDist) {
        bestDist = dist;
        closest = i;
      }
    }
    if (closest !== state.current) {
      state.current = closest;
      const scene = SCENES[closest];
      thumbButtons.forEach((btn, i) => {
        const active = i === closest;
        btn.classList.toggle("is-active", active);
        btn.setAttribute("aria-selected", active ? "true" : "false");
      });
      reelPanels.forEach((panel, i) => {
        panel.classList.toggle("is-current", i === closest);
      });
      actCounter.textContent = `${scene.num} / ${String(SCENES.length).padStart(2, "0")}`;
      restoreLabel.textContent = `ACT ${scene.roman} · ${scene.title}`;
      centerActiveThumb(closest);
    }
    const maxScroll = Math.max(1, reelViewport.scrollWidth - reelViewport.clientWidth);
    progressFill.style.transform = `scaleX(${Math.min(1, reelViewport.scrollLeft / maxScroll)})`;
  }

  reelViewport.addEventListener("scroll", syncCurrentFromReelScroll, { passive: true });

  // Vertical mouse wheel → smooth horizontal pan in reel mode
  reelViewport.addEventListener("wheel", (e) => {
    if (state.mode !== "reel") return;
    state.resumeReelAt = performance.now() + 700;
    state.reelFraction = 0;
    if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
      e.preventDefault();
      reelViewport.scrollLeft += e.deltaY * 1.15;
    }
  }, { passive: false });

  // Drag to pan in reel mode
  reelViewport.addEventListener("pointerdown", (e) => {
    if (state.mode !== "reel") return;
    state.isDraggingReel = true;
    state.reelFraction = 0;
    state.dragMoved = false;
    state.dragStartX = e.clientX;
    state.dragScrollLeft = reelViewport.scrollLeft;
    reelViewport.classList.add("is-dragging");
  });

  window.addEventListener("pointermove", (e) => {
    if (!state.isDraggingReel) return;
    const dx = e.clientX - state.dragStartX;
    if (Math.abs(dx) > 6) state.dragMoved = true;
    reelViewport.scrollLeft = state.dragScrollLeft - dx;
  });

  function releaseReel() {
    if (!state.isDraggingReel) return;
    state.isDraggingReel = false;
    reelViewport.classList.remove("is-dragging");
    state.resumeReelAt = performance.now() + 500;
    window.setTimeout(() => { state.dragMoved = false; }, 60);
  }
  window.addEventListener("pointerup", releaseReel);
  window.addEventListener("pointercancel", releaseReel);

  // Touch swipe on cinema stage
  let touchStartX = null;
  const cinemaViewport = document.getElementById("cinemaViewport");
  cinemaViewport.addEventListener("touchstart", (e) => {
    if (e.touches.length === 1) touchStartX = e.touches[0].clientX;
  }, { passive: true });
  cinemaViewport.addEventListener("touchend", (e) => {
    if (touchStartX === null || e.changedTouches.length !== 1) return;
    const dx = e.changedTouches[0].clientX - touchStartX;
    touchStartX = null;
    if (Math.abs(dx) > 48) {
      goToScene(state.current + (dx < 0 ? 1 : -1));
    }
  }, { passive: true });

  // ── Main Animation Loop (Progress + Reel Auto-Glide) ──
  let frame = 0, hostPaused = false;
  function syncLoop() {
    const paused = document.hidden || hostPaused || !state.playing || state.infoOpen;
    app.classList.toggle("suspended", paused);
    if (paused) {
      if (frame) cancelAnimationFrame(frame);
      frame = 0;
    } else if (!frame) {
      state.lastFrameTs = nextFrame = 0;
      frame = requestAnimationFrame(tick);
    }
  }
  document.addEventListener("visibilitychange", syncLoop);
  window.wallpaperPropertyListener = {
    setPaused(value) { hostPaused = !!value; syncLoop(); },
    applyGeneralProperties(props) {
      setRate(props?.fps);
    },
    applyUserProperties(props) {
      if (props.show_controls) app.dataset.controls = props.show_controls.value ? "visible" : "hidden";
      if (props.show_caption) setCaptionVisible(props.show_caption.value);
      if (props.snow) setParticlesOn(props.snow.value && !reducedMotionQuery.matches);
      if (props.duration) setIntervalMs(Number(props.duration.value) * 1000);
      if (props.camera_motion) app.classList.toggle("fixed-camera", !props.camera_motion.value);
    }
  };
  function tick(now) {
    frame = requestAnimationFrame(tick);
    if (now + 0.5 < nextFrame) return;
    const interval = 1000 / fps;
    nextFrame = (!nextFrame || now - nextFrame >= interval ? now : nextFrame) + interval;
    if (!state.lastFrameTs) state.lastFrameTs = now;
    const dt = Math.min(Math.max(100, 2 * interval), now - state.lastFrameTs);
    state.lastFrameTs = now;

    if (state.playing && !state.infoOpen) {
      if (state.mode === "cinema") {
        state.elapsedMs += dt;
        const pct = Math.min(100, (state.elapsedMs / state.intervalMs) * 100);
        if (state.uiVisible && app.dataset.controls !== "hidden") progressFill.style.transform = `scaleX(${pct / 100})`;
        if (state.elapsedMs >= state.intervalMs) {
          goToScene(state.current + 1);
        }
      } else if (state.mode === "reel" && now >= state.resumeReelAt && !state.isDraggingReel && !reducedMotionQuery.matches) {
        const maxScroll = Math.max(0, reelViewport.scrollWidth - reelViewport.clientWidth);
        if (maxScroll > 0) {
          const speedPxPerSec = 420000 / Math.max(3000, state.intervalMs);
          // Chromium snaps scrollLeft to device pixels. Carry the remainder at 120/144/240 Hz.
          const desired = reelViewport.scrollLeft + state.reelFraction + speedPxPerSec * dt / 1000 * state.reelAutoDir;
          let next = desired;
          if (next >= maxScroll) {
            next = maxScroll;
            state.reelAutoDir = -1;
          } else if (next <= 0) {
            next = 0;
            state.reelAutoDir = 1;
          }
          reelViewport.scrollLeft = next;
          state.reelFraction = next - reelViewport.scrollLeft;
        }
      }
    }

    state.animationTime += dt;
    drawParticles(state.animationTime, dt);

  }

  // ── Ambient Snow & Silver Starlight Canvas ──
  const ctx = canvas.getContext("2d");
  const particles = [];
  let cw = 0;
  let ch = 0;

  function resizeCanvas() {

    cw = window.innerWidth;
    ch = window.innerHeight;
    if (!state.particlesOn || reducedMotionQuery.matches) {
      canvas.width = canvas.height = 1;
      return;
    }
    const budget = quality === "balanced" ? 3686400 : 8294400;
    const dpr = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(budget / Math.max(1, cw * ch)));
    canvas.width = Math.max(1, Math.round(cw * dpr));
    canvas.height = Math.max(1, Math.round(ch * dpr));
    ctx.setTransform(canvas.width / Math.max(1, cw), 0, 0, canvas.height / Math.max(1, ch), 0, 0);
  }

  // Quantize only the stars' tiny glow sprites, never the background or snow positions.
  const stars = new Map();
  function starSprite(p) {
    const radius = Math.round(p.r * 4) / 4;
    const key = p.hue + radius;
    if (!stars.has(key)) {
      const sprite = document.createElement("canvas");
      sprite.width = sprite.height = 64;
      const g = sprite.getContext("2d");
      g.fillStyle = `rgb(${p.hue})`;
      g.shadowColor = `rgba(${p.hue}, 0.75)`;
      g.shadowBlur = 16;
      g.beginPath();
      g.arc(32, 32, radius * 2, 0, Math.PI * 2);
      g.fill();
      stars.set(key, sprite);
    }
    return stars.get(key);
  }

  function createParticle(randomY = false) {
    const isStar = Math.random() < 0.22;
    return {
      x: Math.random() * (cw || 1280),
      y: randomY ? Math.random() * (ch || 720) : -10,
      r: isStar ? 1.1 + Math.random() * 1.6 : 0.7 + Math.random() * 2.1,
      vx: isStar ? (Math.random() - 0.5) * 6 : -8 + Math.random() * 16,
      vy: isStar ? 4 + Math.random() * 8 : 14 + Math.random() * 26,
      alpha: isStar ? 0.35 + Math.random() * 0.45 : 0.16 + Math.random() * 0.42,
      twinklePhase: Math.random() * Math.PI * 2,
      twinkleSpeed: 0.0014 + Math.random() * 0.0022,
      driftPhase: Math.random() * Math.PI * 2,
      isStar,
      hue: Math.random() < 0.25 ? "238,224,188" : "226,236,255",
    };
  }

  function initParticles() {
    particles.length = 0;
    if (!state.particlesOn || reducedMotionQuery.matches) return;
    const count = Math.min(82, Math.max(40, Math.floor((cw * ch) / 24000)));
    for (let i = 0; i < count; i++) {
      particles.push(createParticle(true));
    }
  }

  function drawParticles(now, dt) {
    if (!ctx) return;
    if (!state.particlesOn || reducedMotionQuery.matches) return;

    // Clear all prior footprints before drawing. Include bilinear sampling and antialiasing margins.
    for (const p of particles) {
      const pad = p.isStar ? 19 : 6;
      ctx.clearRect(Math.floor(p.x) - pad, Math.floor(p.y) - pad, pad * 2 + 1, pad * 2 + 1);
    }
    const sec = dt / 1000;

    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];
      p.y += p.vy * sec;
      p.x += (p.vx + Math.sin(now * 0.00055 + p.driftPhase) * 9) * sec;

      if (p.y > ch + 14) {
        particles[i] = createParticle(false);
        continue;
      }
      if (p.x < -16) p.x = cw + 14;
      if (p.x > cw + 16) p.x = -14;

      const twinkle = 0.65 + 0.35 * Math.sin(now * p.twinkleSpeed + p.twinklePhase);
      const a = Math.max(0.05, Math.min(0.95, p.alpha * twinkle));

      ctx.globalAlpha = a;
      if (p.isStar) {
        if (!p.sprite) p.sprite = starSprite(p);
        ctx.drawImage(p.sprite, p.x - 16, p.y - 16, 32, 32);
      } else {
        ctx.beginPath();
        ctx.fillStyle = `rgb(${p.hue})`;
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
  }

  window.addEventListener("resize", () => {
    resizeCanvas();
    initParticles();
    drawParticles(state.animationTime, 0);
    if (state.mode === "reel") syncCurrentFromReelScroll();
  });

  // ── Event Listeners ──
  btnPrev.addEventListener("click", () => goToScene(state.current - 1, { scrollReel: true }));
  btnNext.addEventListener("click", () => goToScene(state.current + 1, { scrollReel: true }));
  btnPlayPause.addEventListener("click", () => setPlaying(!state.playing));

  speedButtons.forEach((btn) => {
    btn.addEventListener("click", () => setIntervalMs(Number(btn.dataset.interval)));
  });

  btnModeCinema.addEventListener("click", () => setMode("cinema"));
  btnModeReel.addEventListener("click", () => setMode("reel"));
  btnParticles.addEventListener("click", () => setParticlesOn(!state.particlesOn));
  btnInfo.addEventListener("click", () => setInfoOpen(!state.infoOpen));
  btnCloseInfo.addEventListener("click", () => setInfoOpen(false));
  drawerBackdrop.addEventListener("click", () => setInfoOpen(false));
  btnHideUI.addEventListener("click", () => setUIVisible(false));
  btnRestoreUI.addEventListener("click", () => setUIVisible(true));
  btnFullscreen.addEventListener("click", toggleFullscreen);
  btnToggleCaption.addEventListener("click", () => setCaptionVisible(false));
  btnRestoreCaption.addEventListener("click", () => setCaptionVisible(true));

  // Keyboard shortcuts
  window.addEventListener("keydown", (e) => {
    const tag = e.target && e.target.tagName;
    if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;

    if (e.key === "Escape") {
      if (state.infoOpen) {
        setInfoOpen(false);
      } else if (!state.uiVisible) {
        setUIVisible(true);
      }
      return;
    }

    if (state.infoOpen) return;

    switch (e.key) {
      case "ArrowLeft":
        e.preventDefault();
        goToScene(state.current - 1, { scrollReel: true });
        break;
      case "ArrowRight":
        e.preventDefault();
        goToScene(state.current + 1, { scrollReel: true });
        break;
      case " ":
      case "Spacebar":
        e.preventDefault();
        setPlaying(!state.playing);
        break;
      case "f":
      case "F":
        e.preventDefault();
        toggleFullscreen();
        break;
      case "h":
      case "H":
        e.preventDefault();
        setUIVisible(!state.uiVisible);
        break;
      case "m":
      case "M":
        e.preventDefault();
        setMode(state.mode === "cinema" ? "reel" : "cinema");
        break;
      case "p":
      case "P":
        e.preventDefault();
        setParticlesOn(!state.particlesOn);
        break;
      case "i":
      case "I":
        e.preventDefault();
        setInfoOpen(!state.infoOpen);
        break;
      default:
        break;
    }
  });

  // React to live prefers-reduced-motion changes
  reducedMotionQuery.addEventListener?.("change", (e) => {
    if (e.matches) {
      setPlaying(false);
      setParticlesOn(false);
      slides.forEach((s) => s.classList.remove("kb-run"));
    }
  });

  // ── Initialize ──
  buildFilmstrip();
  buildReel();
  syncKenBurnsDuration();
  setPlaying(state.playing);
  setParticlesOn(state.particlesOn);
  goToScene(0, { initial: true });

})();
