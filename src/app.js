(() => {
  var __defProp = Object.defineProperty;
  var __getOwnPropNames = Object.getOwnPropertyNames;
  var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
  var __hasOwnProp = Object.prototype.hasOwnProperty;
  function __accessProp(key) {
    return this[key];
  }
  var __toCommonJS = (from) => {
    var entry = (__moduleCache ??= new WeakMap).get(from), desc;
    if (entry)
      return entry;
    entry = __defProp({}, "__esModule", { value: true });
    if (from && typeof from === "object" || typeof from === "function") {
      for (var key of __getOwnPropNames(from))
        if (!__hasOwnProp.call(entry, key))
          __defProp(entry, key, {
            get: __accessProp.bind(from, key),
            enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable
          });
    }
    __moduleCache.set(from, entry);
    return entry;
  };
  var __moduleCache;
  var __returnValue = (v) => v;
  function __exportSetter(name, newValue) {
    this[name] = __returnValue.bind(null, newValue);
  }
  var __export = (target, all) => {
    for (var name in all)
      __defProp(target, name, {
        get: all[name],
        enumerable: true,
        configurable: true,
        set: __exportSetter.bind(all, name)
      });
  };

  // src/main.ts
  var exports_main = {};
  __export(exports_main, {
    beat: () => beat,
    cancelSceneTransition: () => cancelSceneTransition,
    captureArt: () => captureArt,
    draw: () => draw,
    frameRate: () => frameRate,
    lastShape: () => lastShape,
    level: () => level,
    phase: () => phase,
    resetDub: () => resetDub,
    resetPerformanceMemory: () => resetPerformanceMemory,
    resizeArtBuffer: () => resizeArtBuffer,
    scene: () => scene,
    sceneTransition: () => sceneTransition,
    stepScene: () => stepScene
  });

  // src/styles/dice.ts
  var dicePips = [[], [[0, 0]], [[-0.48, -0.48], [0.48, 0.48]], [[-0.48, -0.48], [0, 0], [0.48, 0.48]], [[-0.48, -0.48], [0.48, -0.48], [-0.48, 0.48], [0.48, 0.48]], [[-0.48, -0.48], [0.48, -0.48], [0, 0], [-0.48, 0.48], [0.48, 0.48]], [[-0.48, -0.48], [0.48, -0.48], [-0.48, 0], [0.48, 0], [-0.48, 0.48], [0.48, 0.48]]];
  var diceFaces = [
    { value: 1, n: [0, 0, 1], u: [1, 0, 0], v: [0, 1, 0] },
    { value: 6, n: [0, 0, -1], u: [-1, 0, 0], v: [0, 1, 0] },
    { value: 2, n: [1, 0, 0], u: [0, 1, 0], v: [0, 0, 1] },
    { value: 5, n: [-1, 0, 0], u: [0, -1, 0], v: [0, 0, 1] },
    { value: 3, n: [0, 1, 0], u: [0, 0, 1], v: [1, 0, 0] },
    { value: 4, n: [0, -1, 0], u: [0, 0, -1], v: [1, 0, 0] }
  ];
  var diceState = null;
  function resetDice() {
    diceState = null;
  }
  var diceLayout = [[-1.8, -1.8, 0.38], [0, -1.8, 0.34], [1.8, -1.8, 0.4], [-1.8, 0, 0.36], [0, 0, 0.43], [1.8, 0, 0.37], [0, 1.8, 0.39]];
  function diceBodies() {
    return diceLayout.map(([x, y, size], i) => ({ x, y, size, r: size * Math.sqrt(3), vx: (i % 2 ? -0.8 : 0.8) + i * 0.07, vy: (i % 3 - 1) * 0.5 + 0.25 }));
  }
  function stepDice(bodies) {
    const dt = 1 / 60;
    for (const [i, b] of bodies.entries()) {
      const turn = (i % 2 ? -0.32 : 0.32) * dt, cos = Math.cos(turn), sin = Math.sin(turn), vx = b.vx * cos - b.vy * sin;
      b.vy = b.vx * sin + b.vy * cos;
      b.vx = vx;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      for (const [p, v] of [["x", "vx"], ["y", "vy"]]) {
        const limit = 3 - b.r;
        if (b[p] < -limit) {
          b[p] = -limit;
          b[v] = Math.abs(b[v]);
        }
        if (b[p] > limit) {
          b[p] = limit;
          b[v] = -Math.abs(b[v]);
        }
      }
    }
    for (let i = 0;i < bodies.length; i++)
      for (let j = i + 1;j < bodies.length; j++) {
        const a = bodies[i], b = bodies[j], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy), overlap = a.r + b.r - d;
        if (overlap <= 0)
          continue;
        const nx = d ? dx / d : 1, ny = d ? dy / d : 0, relative = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
        a.x -= nx * overlap / 2;
        a.y -= ny * overlap / 2;
        b.x += nx * overlap / 2;
        b.y += ny * overlap / 2;
        if (relative < 0) {
          a.vx += relative * nx;
          a.vy += relative * ny;
          b.vx -= relative * nx;
          b.vy -= relative * ny;
        }
      }
    for (const b of bodies) {
      const limit = 3 - b.r;
      b.x = Math.max(-limit, Math.min(limit, b.x));
      b.y = Math.max(-limit, Math.min(limit, b.y));
    }
  }
  function drawDice(now, w, h, bass, mids, highs, still, live, apple, source, position) {
    const clamp = (value) => Number.isFinite(value) ? Math.max(0, Math.min(1, value)) : 0;
    if (!diceState || diceState.source !== source || diceState.still !== still || diceState.position !== null && (position < diceState.position - 0.1 || position > diceState.position + 2))
      diceState = { source, still, position: null, last: now, time: 0, steps: 0, bodies: diceBodies(), afterimages: [], lastImage: -Infinity };
    const state = diceState, elapsed = Math.max(0, Math.min(80, now - state.last));
    state.last = now;
    state.position = position;
    const levels = [bass, mids, highs].map(clamp);
    if (!apple && live && !still)
      state.time += elapsed / 1000 * (levels[0] * 1.2 + levels[1] * 0.7 + levels[2] * 0.4);
    const t = still ? 0 : apple ? Math.max(0, Number.isFinite(position) ? position : 0) % 30 : state.time;
    const target = Math.floor(t * 60 + 0.00000001);
    if (target < state.steps) {
      state.bodies = diceBodies();
      state.steps = 0;
      state.afterimages = [];
      state.lastImage = -Infinity;
    }
    while (state.steps < target) {
      stepDice(state.bodies);
      state.steps++;
    }
    const unit = Math.min(w * 0.075, h * 0.075), ox = w * 0.5 + unit * 0.24 * Math.sin(t * 0.37), oy = h * 0.48 + unit * 0.2 * Math.sin(t * 0.29), angle = 0.12 * Math.sin(t * 0.31), cos = Math.cos(angle), sin = Math.sin(angle), faces = [];
    const boxPoint = (x, y) => [ox + (x * cos - y * sin) * unit, oy + (x * sin + y * cos) * unit];
    for (let i = 0;i < state.bodies.length; i++) {
      const { x: px, y: py, size } = state.bodies[i], a = 0.42 + i * 0.71 + t * (0.25 + i * 0.023), b = 0.56 + i * 1.13 + t * (0.34 + i * 0.019), c = i * 0.39 + t * (0.18 + i * 0.017);
      const ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b), cc = Math.cos(c), sc = Math.sin(c);
      const rotate = ([x, y, z]) => {
        const yy = y * ca - z * sa, zz = y * sa + z * ca, xx = x * cb + zz * sb;
        z = -x * sb + zz * cb;
        return [xx * cc - yy * sc, xx * sc + yy * cc, z];
      };
      const scale = unit * size;
      const point3 = (q) => {
        const r = rotate(q);
        return [...boxPoint(px + r[0] * size, py + r[1] * size), r[2] * scale + i * 0.03 * unit];
      };
      for (const face of diceFaces) {
        const normal = rotate(face.n);
        if (normal[2] <= 0.001)
          continue;
        const point = (u, v) => point3(face.n.map((n, k) => n + face.u[k] * u + face.v[k] * v));
        faces.push({ i, face, normal, point, depth: point(0, 0)[2] });
      }
    }
    faces.sort((a, b) => a.depth - b.depth);
    const shapes = faces.map(({ i, face, normal, point }) => {
      const edge = [];
      for (let side = 0;side < 4; side++)
        for (let j = 0;j < 8; j++) {
          const t = j / 8;
          edge.push(point(side === 0 ? -1 + 2 * t : side === 1 ? 1 : side === 2 ? 1 - 2 * t : -1, side === 0 ? -1 : side === 1 ? -1 + 2 * t : side === 2 ? 1 : 1 - 2 * t));
        }
      const pips = dicePips[face.value].map(([u, v]) => Array.from({ length: 12 }, (_, j) => {
        const angle = j / 12 * Math.PI * 2;
        return point(u + Math.cos(angle) * 0.145, v + Math.sin(angle) * 0.145);
      }));
      return { i, normal, edge, pips };
    });
    const stamp = t * 1000;
    if (!still && stamp - state.lastImage >= 45) {
      state.afterimages.push({ stamp, shapes });
      state.lastImage = stamp;
    }
    state.afterimages = state.afterimages.filter((sample) => stamp - sample.stamp >= 0 && stamp - sample.stamp <= 160).slice(-3);
    ctx.save();
    ctx.lineJoin = "round";
    const path = (points) => {
      ctx.beginPath();
      points.forEach(([x, y], j) => j ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
      ctx.closePath();
    };
    const paint = (sample, alpha, blur = 0) => {
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.filter = blur ? `blur(${blur}px)` : "none";
      for (const { i, normal, edge, pips } of sample) {
        const ink = i === 2 ? "255,145,123" : "182,245,212";
        path(edge);
        ctx.strokeStyle = `rgba(${ink},.34)`;
        ctx.lineWidth = 0.85;
        ctx.stroke();
        for (const rim of pips) {
          path(rim);
          ctx.strokeStyle = `rgba(${ink},.4)`;
          ctx.lineWidth = 0.65;
          ctx.stroke();
        }
      }
      ctx.restore();
    };
    paint(shapes, 0.35, 3);
    state.afterimages.slice(0, -1).forEach((sample, index) => paint(sample.shapes, (index + 1) * 0.12, 1.5));
    path([boxPoint(-3, -3), boxPoint(3, -3), boxPoint(3, 3), boxPoint(-3, 3)]);
    ctx.lineWidth = 0.65;
    ctx.strokeStyle = "rgba(182,245,212,.16)";
    ctx.stroke();
    for (const { i, normal, edge, pips } of shapes) {
      const shade = 0.58 + normal[2] * 0.34, ink = i === 2 ? "255,145,123" : "182,245,212";
      path(edge);
      ctx.fillStyle = i === 2 ? `rgba(255,145,123,${0.035 * shade})` : `rgba(39,137,127,${0.035 * shade})`;
      ctx.fill();
      ctx.lineWidth = 0.85;
      ctx.strokeStyle = `rgba(${ink},${0.3 + normal[2] * 0.2})`;
      ctx.stroke();
      ctx.lineWidth = 0.65;
      ctx.strokeStyle = `rgba(${ink},${0.38 + normal[2] * 0.18})`;
      ctx.fillStyle = `rgba(${ink},.035)`;
      for (const rim of pips) {
        path(rim);
        ctx.fill();
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  // src/link.ts
  var linkWallStart = null;
  var linkState = null;
  var linkGeneration = 0;
  var linkWatchdog = 0;
  var linkFrame;
  var linkApiRequested = false;
  var linkMessageBound = false;
  var linkHls = null;
  var linkTicket = 0;
  var hlsPromise = null;
  var linkInput = document.querySelector("#linkUrl");
  var linkLoadButton = document.querySelector("#linkLoad");
  var linkClearButton = document.querySelector("#linkClear");
  var linkWidget = document.querySelector("#linkWidget");
  var recordClipButton = document.querySelector("#recordClip");
  var cleanLinkText = (value) => typeof value === "string" ? value.replace(/[\u0000-\u001f]/g, " ").slice(0, 160) : "";
  function parseLinkUrl(raw) {
    let url;
    try {
      url = new URL(raw);
    } catch (_) {
      return null;
    }
    if (url.protocol !== "https:")
      return null;
    const host = url.hostname.toLowerCase();
    const platform = /^(www\.)?soundcloud\.com$/.test(host) || host === "m.soundcloud.com" ? "soundcloud" : /^(www\.|go\.)?mixcloud\.com$/.test(host) ? "mixcloud" : null;
    if (!platform)
      return null;
    if (url.pathname.split("/").filter(Boolean).length < 2)
      return null;
    return { platform, href: url.href };
  }
  function linkFail(message) {
    state.textContent = window.SONORA_I18N.t("state.linkError");
    const sub = document.querySelector("#trackSub");
    if (sub)
      sub.textContent = message;
  }
  function linkClearError() {
    if (state.textContent === window.SONORA_I18N.t("state.linkError"))
      state.textContent = window.SONORA_I18N.t("state.linkReady");
  }
  function linkMeta(title, artist, duration) {
    if (!linkState)
      return;
    if (title)
      linkState.title = cleanLinkText(title);
    if (artist)
      linkState.artist = cleanLinkText(artist);
    if (Number.isFinite(duration) && duration > 0)
      linkState.duration = duration;
    const name = document.querySelector("#trackName");
    if (name)
      name.textContent = linkState.title || (linkState.platform === "soundcloud" ? "SoundCloud" : "Mixcloud");
    const sub = document.querySelector("#trackSub");
    if (sub)
      sub.textContent = (linkState.artist ? linkState.artist + " · " : "") + window.SONORA_I18N.t("track.link");
  }
  function clearLink() {
    linkTicket += 1;
    clearTimeout(linkWatchdog);
    linkWatchdog = 0;
    linkWallStart = null;
    linkFrame = undefined;
    if (linkHls) {
      try {
        linkHls.destroy();
      } catch (_) {}
      linkHls = null;
    }
    linkState = null;
    window.__sonoraLink = null;
    if (linkWidget) {
      linkWidget.hidden = true;
      if (linkWidget.replaceChildren)
        linkWidget.replaceChildren();
    }
    if (recordClipButton && !recordClipButton.hidden)
      recordClipButton.disabled = false;
    if (linkClearButton)
      linkClearButton.hidden = true;
  }
  function closeLink() {
    const wasActive = Boolean(linkState);
    clearLink();
    if (!wasActive)
      return;
    state.textContent = window.SONORA_I18N.t("state.awaiting");
    const name = document.querySelector("#trackName");
    if (name)
      name.textContent = window.SONORA_I18N.t("track.empty");
    const sub = document.querySelector("#trackSub");
    if (sub)
      sub.textContent = window.SONORA_I18N.t("track.privacy");
    if (welcome)
      welcome.hidden = false;
    resetDice();
    resetPerformanceMemory();
    resetDub();
  }
  async function loadLink() {
    if (!linkInput || !linkWidget)
      return;
    const parsed = parseLinkUrl(linkInput.value.trim());
    if (!parsed) {
      linkFail(window.SONORA_I18N.t("link.unsupported"));
      return;
    }
    if (parsed.platform === "soundcloud" && await loadReactive(parsed))
      return;
    embedWidget(parsed);
  }
  async function loadReactive(parsed) {
    const ticket = ++linkTicket;
    state.textContent = window.SONORA_I18N.t("state.linkResolving");
    let data = null;
    try {
      const options = typeof AbortSignal !== "undefined" && AbortSignal.timeout ? { signal: AbortSignal.timeout(15000) } : {};
      const response = await fetch("/api/link/resolve?url=" + encodeURIComponent(parsed.href), options);
      if (!response.ok)
        throw new Error("resolve");
      data = await response.json();
      if (!data?.hls)
        throw new Error("playlist");
    } catch (_) {
      return false;
    }
    if (ticket !== linkTicket)
      return true;
    let engine = null;
    if (typeof audio.canPlayType !== "function" || !audio.canPlayType("application/vnd.apple.mpegurl")) {
      engine = await loadHls().catch(() => null);
      if (ticket !== linkTicket)
        return true;
      if (!engine || !engine.isSupported())
        return false;
    }
    loadTrack(data.hls, cleanLinkText(data.title) || "SoundCloud", (cleanLinkText(data.artist) ? cleanLinkText(data.artist) + " · " : "") + window.SONORA_I18N.t("track.reactive"));
    if (engine) {
      const hls = new engine;
      hls.on(engine.Events.ERROR, (_, details) => {
        if (details?.fatal && linkHls === hls)
          embedWidget(parsed);
      });
      hls.loadSource(data.hls);
      hls.attachMedia(audio);
      linkHls = hls;
    }
    state.textContent = window.SONORA_I18N.t("state.linkReactive");
    return true;
  }
  function loadHls() {
    if (window.Hls)
      return Promise.resolve(window.Hls);
    if (!hlsPromise)
      hlsPromise = new Promise((ok, fail) => {
        const script = document.createElement("script");
        script.src = "/hls.light.min.js";
        script.async = true;
        script.onload = () => ok(window.Hls);
        script.onerror = () => {
          hlsPromise = null;
          fail(new Error("hls"));
        };
        (document.head || document.documentElement)?.appendChild?.(script);
      });
    return hlsPromise;
  }
  function embedWidget(parsed) {
    clearLink();
    window.SONORA.releaseLocal?.();
    linkGeneration += 1;
    linkState = { generation: linkGeneration, platform: parsed.platform, title: "", artist: "", position: 0, duration: 0, playing: false };
    window.__sonoraLink = linkState;
    const frame = document.createElement("iframe");
    frame.title = parsed.platform === "soundcloud" ? "SoundCloud player" : "Mixcloud player";
    frame.src = parsed.platform === "soundcloud" ? "https://w.soundcloud.com/player/?url=" + encodeURIComponent(parsed.href) + "&auto_play=false" : "https://www.mixcloud.com/widget/iframe/?feed=" + encodeURIComponent(parsed.href) + "&hide_cover=1";
    if (linkWidget.replaceChildren)
      linkWidget.replaceChildren(frame);
    else
      linkWidget.append(frame);
    linkFrame = frame;
    linkWidget.hidden = false;
    if (recordClipButton)
      recordClipButton.disabled = true;
    if (linkClearButton)
      linkClearButton.hidden = false;
    const name = document.querySelector("#trackName");
    if (name)
      name.textContent = parsed.platform === "soundcloud" ? "SoundCloud" : "Mixcloud";
    const sub = document.querySelector("#trackSub");
    if (sub)
      sub.textContent = window.SONORA_I18N.t("track.link");
    if (welcome)
      welcome.hidden = true;
    state.textContent = window.SONORA_I18N.t("state.linkReady");
    linkWatchdog = setTimeout(() => {
      if (linkState && linkState.generation === linkGeneration && !linkState.connected)
        linkFail(window.SONORA_I18N.t("link.loadError"));
    }, 9000);
    if (parsed.platform === "soundcloud")
      wireSoundCloud(frame, linkGeneration);
    else
      wireMixcloud(frame, linkGeneration);
  }
  function wireSoundCloud(frame, generation) {
    const bind = () => {
      if (!window.SC || !window.SC.Widget || generation !== linkGeneration || !linkState)
        return;
      const widget = new window.SC.Widget(frame);
      widget.bind(window.SC.Widget.Events.READY, () => {
        if (!linkState || linkState.generation !== generation)
          return;
        linkState.connected = true;
        clearTimeout(linkWatchdog);
        linkClearError();
        widget.getCurrentSound((sound) => {
          if (sound && linkState && linkState.generation === generation)
            linkMeta(sound.title, sound.user && sound.user.username, sound.duration / 1000);
        });
      });
      widget.bind(window.SC.Widget.Events.PLAY, () => {
        if (!linkState || linkState.generation !== generation)
          return;
        linkState.connected = true;
        linkState.playing = true;
        linkWallStart = performance.now();
        state.textContent = window.SONORA_I18N.t("state.playing");
      });
      widget.bind(window.SC.Widget.Events.PAUSE, () => {
        if (!linkState || linkState.generation !== generation)
          return;
        if (linkWallStart != null) {
          linkState.position += Math.max(0, (performance.now() - linkWallStart) / 1000);
          linkWallStart = null;
        }
        linkState.playing = false;
        if (linkState.duration > 0 && linkState.position < linkState.duration)
          state.textContent = window.SONORA_I18N.t("state.paused");
      });
      widget.bind(window.SC.Widget.Events.FINISH, () => {
        if (!linkState || linkState.generation !== generation)
          return;
        linkState.playing = false;
        linkWallStart = null;
        linkState.position = linkState.duration;
        state.textContent = window.SONORA_I18N.t("state.ended");
      });
      widget.bind(window.SC.Widget.Events.PLAY_PROGRESS, (event) => {
        if (!linkState || linkState.generation !== generation)
          return;
        linkState.connected = true;
        if (event && Number.isFinite(event.relativePosition) && linkState.duration > 0) {
          linkState.position = event.relativePosition * linkState.duration;
          if (linkState.playing)
            linkWallStart = performance.now();
        }
      });
    };
    if (window.SC && window.SC.Widget)
      bind();
    else if (!linkApiRequested) {
      linkApiRequested = true;
      const script = document.createElement("script");
      script.src = "https://w.soundcloud.com/player/api.js";
      script.async = true;
      script.onload = () => {
        if (linkState && linkState.platform === "soundcloud")
          bind();
      };
      script.onerror = () => linkFail(window.SONORA_I18N.t("link.loadError"));
      (document.head || document.documentElement)?.appendChild?.(script);
    }
  }
  function wireMixcloud(frame, generation) {
    bindMixcloudMessages();
    frame?.contentWindow?.postMessage(JSON.stringify({ event: "command", method: "getCloudcastDetails" }), "https://www.mixcloud.com");
  }
  function bindMixcloudMessages() {
    if (linkMessageBound)
      return;
    linkMessageBound = true;
    window.addEventListener?.("message", (event) => {
      if (!linkState || linkState.platform !== "mixcloud" || event.origin !== "https://www.mixcloud.com")
        return;
      let data;
      try {
        data = JSON.parse(event.data);
      } catch (_) {
        return;
      }
      const type = data && data.event;
      if (type === "PLAYER_READY" || /DETAIL/.test(String(type))) {
        linkState.connected = true;
        clearTimeout(linkWatchdog);
        linkClearError();
        const details = data.details || data.data;
        if (type !== "PLAYER_READY" && details)
          linkMeta(details.name || details.title, details.owner && details.owner.username, details.audio_length);
        else
          linkFrame?.contentWindow?.postMessage(JSON.stringify({ event: "command", method: "getCloudcastDetails" }), "https://www.mixcloud.com");
      } else if (type === "PLAYER_PLAY") {
        linkState.connected = true;
        clearTimeout(linkWatchdog);
        linkState.playing = true;
        linkWallStart = performance.now();
        state.textContent = window.SONORA_I18N.t("state.playing");
      } else if (type === "PLAYER_PAUSE") {
        if (linkWallStart != null) {
          linkState.position += (performance.now() - linkWallStart) / 1000;
          linkWallStart = null;
        }
        linkState.playing = false;
        if (linkState.duration > 0 && linkState.position < linkState.duration)
          state.textContent = window.SONORA_I18N.t("state.paused");
      } else if (type === "PLAYER_PROGRESS") {
        if (Number.isFinite(data.position) && data.position >= 0) {
          linkState.position = data.position;
          if (linkState.playing)
            linkWallStart = performance.now();
        }
        if (Number.isFinite(data.duration) && data.duration > 0)
          linkState.duration = data.duration;
        linkState.connected = true;
        clearTimeout(linkWatchdog);
      } else if (type === "PLAYER_ENDED") {
        linkState.playing = false;
        linkWallStart = null;
        linkState.position = linkState.duration;
        state.textContent = window.SONORA_I18N.t("state.ended");
      }
    });
  }
  linkLoadButton?.addEventListener("click", loadLink);
  linkClearButton?.addEventListener("click", closeLink);
  linkInput?.addEventListener("keydown", (event) => {
    if (event.key === "Enter")
      loadLink();
  });
  if (linkInput)
    linkInput.placeholder = window.SONORA_I18N.t("link.placeholder");
  window.SONORA.clearLink = closeLink;

  // src/audio.ts
  var analyser;
  var data;
  var recordDest;
  function setupAudio() {
    if (analyser)
      return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) {
      state.textContent = window.SONORA_I18N.t("state.unavailable");
      return;
    }
    const ac = new AC, source = ac.createMediaElementSource(audio);
    analyser = ac.createAnalyser();
    analyser.fftSize = 1024;
    analyser.smoothingTimeConstant = 0.78;
    source.connect(analyser);
    analyser.connect(ac.destination);
    recordDest = ac.createMediaStreamDestination();
    source.connect(recordDest);
    window.SONORA.recordTracks = () => recordDest ? recordDest.stream.getAudioTracks() : [];
    data = new Uint8Array(analyser.frequencyBinCount);
  }
  function visualSource() {
    const link = window.__sonoraLink;
    if (link)
      return `link:${link.generation}:${link.platform}`;
    const native = window.__sonoraNative;
    return native && native.mode !== "local" ? `${native.mode}:${native.generation}:${native.timeline?.track || ""}` : audio.src || "idle";
  }
  function timelinePosition() {
    const native = window.__sonoraNative;
    if (native && native.mode === "apple")
      return native.timeline.position;
    const link = window.__sonoraLink;
    if (link) {
      let p = Number.isFinite(link.position) ? link.position : 0;
      if (link.playing && linkWallStart != null)
        p += Math.max(0, (performance.now() - linkWallStart) / 1000);
      return link.duration > 0 ? Math.min(p, link.duration) : p;
    }
    return audio.currentTime;
  }
  function timelinePlaying() {
    const native = window.__sonoraNative;
    if (native && native.mode === "apple")
      return native.timeline.playing;
    const link = window.__sonoraLink;
    if (link)
      return link.playing === true;
    return null;
  }
  function band(from, to) {
    let sum = 0;
    for (let i = from;i < to; i++)
      sum += data[i];
    return sum / ((to - from) * 255);
  }

  // src/ui.ts
  var canvas = document.querySelector("#art");
  var ctx = canvas.getContext("2d");
  var audio = document.querySelector("#audio");
  var file = document.querySelector("#audioFile");
  var play = document.querySelector("#play");
  var seek = document.querySelector("#seek");
  var state = document.querySelector("#state");
  var welcome = document.querySelector("#welcome");
  function setPlayIcon(paused) {
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
    path.setAttribute("d", paused ? "M8 5v14l11-7z" : "M6 5h4v14H6zm8 0h4v14h-4z");
    svg.append(path);
    play.replaceChildren(svg);
  }
  var loaded = false;
  var objectURL;
  var performancePanel = document.querySelector("#performance");
  var performanceToggle = document.querySelector("#performanceToggle");
  var performanceControls = document.querySelector("#performanceControls");
  var performanceEdit = document.querySelector("#performanceEdit");
  var performanceHold = document.querySelector("#performanceHold");
  performancePanel.hidden = false;
  var density = 2;
  var release = 2;
  var editMode = false;
  var holdShape = false;
  var heldShape = null;
  var offsetX = 0;
  var offsetY = 0;
  var dragStart = null;
  var swipeStart = null;
  var limited = (value, min, max) => Math.max(min, Math.min(max, value));
  function releaseDrag() {
    dragStart = null;
  }
  function resetPerfHold() {
    heldShape = null;
    holdShape = false;
    performanceHold.setAttribute("aria-pressed", "false");
  }
  function cancelPerformanceEdit() {
    performanceControls.hidden = true;
    performanceToggle.setAttribute("aria-expanded", "false");
    editMode = false;
    performanceEdit.setAttribute("aria-pressed", "false");
  }
  function moveComposition(dx, dy) {
    if (!Number.isFinite(dx) || !Number.isFinite(dy))
      return;
    offsetX = limited(offsetX + dx, -0.16, 0.16);
    offsetY = limited(offsetY + dy, -0.16, 0.16);
  }
  window.SONORA.setPerformance = (name, value) => {
    if (name === "density" && Number.isInteger(value) && value >= 1 && value <= 3) {
      density = value;
      document.querySelector("#performanceDensity").value = String(value);
      return true;
    }
    if (name === "release" && Number.isInteger(value) && value >= 1 && value <= 3) {
      release = value;
      document.querySelector("#performanceRelease").value = String(value);
      return true;
    }
    return false;
  };
  performanceToggle.addEventListener("click", () => {
    performanceControls.hidden = !performanceControls.hidden;
    performanceToggle.setAttribute("aria-expanded", String(!performanceControls.hidden));
    if (performanceControls.hidden) {
      editMode = false;
      releaseDrag();
      performanceEdit.setAttribute("aria-pressed", "false");
    }
  });
  for (const name of ["density", "release"])
    document.querySelector("#performance" + name[0].toUpperCase() + name.slice(1)).addEventListener("input", (event) => window.SONORA.setPerformance(name, Number(event.target.value)));
  performanceEdit.addEventListener("click", () => {
    editMode = !editMode;
    performanceEdit.setAttribute("aria-pressed", String(editMode));
    if (editMode)
      performanceEdit.focus?.();
  });
  performanceHold.addEventListener("click", () => {
    holdShape = !holdShape;
    heldShape = holdShape && lastShape ? { ...lastShape } : null;
    performanceHold.setAttribute("aria-pressed", String(holdShape));
  });
  performanceEdit.addEventListener("keydown", (event) => {
    if (!editMode || !["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(event.key))
      return;
    event.preventDefault();
    moveComposition((event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : 0) * 0.02, (event.key === "ArrowDown" ? 1 : event.key === "ArrowUp" ? -1 : 0) * 0.02);
  });
  var frameRateButton = document.querySelector("#frameRate");
  frameRateButton.addEventListener("click", () => window.SONORA.setFrameRate(frameRate === 24 ? 0 : 24));
  var fmt = (t) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, "0")}`;
  function loadTrack(src, title, description) {
    clearLink();
    cancelSceneTransition();
    resetDice();
    resetPerformanceMemory();
    resetDub();
    if (objectURL) {
      URL.revokeObjectURL(objectURL);
      objectURL = undefined;
    }
    audio.src = src;
    audio.load();
    loaded = true;
    document.querySelector("#trackName").textContent = title;
    document.querySelector("#trackSub").textContent = description;
    welcome.hidden = true;
    state.textContent = window.SONORA_I18N.t("state.ready");
    for (const el of [play, seek, document.querySelector("#back"), document.querySelector("#forward")])
      el.disabled = false;
  }
  window.SONORA.pauseLocal = () => audio.pause();
  window.SONORA.releaseLocal = () => {
    audio.pause();
    audio.removeAttribute("src");
    audio.load();
    if (objectURL) {
      URL.revokeObjectURL(objectURL);
      objectURL = undefined;
    }
    if (data)
      data.fill(0);
    file.value = "";
    loaded = false;
    seek.value = "0";
    document.querySelector("#current").textContent = "0:00";
    document.querySelector("#duration").textContent = "0:00";
    for (const el of [play, seek, document.querySelector("#back"), document.querySelector("#forward")])
      el.disabled = true;
    cancelSceneTransition();
    resetDice();
    resetPerformanceMemory();
    resetDub();
  };
  file.addEventListener("change", () => {
    const f = file.files?.[0];
    if (!f)
      return;
    const url = URL.createObjectURL(f);
    loadTrack(url, f.name.replace(/\.[^.]+$/, ""), window.SONORA_I18N.t("track.ready"));
    objectURL = url;
  });
  async function startPlayback() {
    try {
      setupAudio();
      if (!analyser)
        return;
      await analyser.context.resume();
      await audio.play();
    } catch (_) {
      state.textContent = window.SONORA_I18N.t("state.playbackError");
      document.querySelector("#trackSub").textContent = window.SONORA_I18N.t("error.playbackRetry");
    }
  }
  document.querySelector("#sampleTrack").addEventListener("click", () => {
    loadTrack("/samples/september-14.mp3", "So1loh — September 14", window.SONORA_I18N.t("track.sample"));
    startPlayback();
  });
  play.addEventListener("click", () => {
    if (audio.paused)
      startPlayback();
    else
      audio.pause();
  });
  audio.addEventListener("play", () => {
    play.setAttribute("aria-label", window.SONORA_I18N.t("transport.pause"));
    setPlayIcon(false);
    state.textContent = window.SONORA_I18N.t("state.playing");
  });
  audio.addEventListener("pause", () => {
    play.setAttribute("aria-label", window.SONORA_I18N.t("transport.play"));
    setPlayIcon(true);
    if (loaded && audio.currentTime < audio.duration)
      state.textContent = window.SONORA_I18N.t("state.paused");
  });
  audio.addEventListener("ended", () => {
    play.setAttribute("aria-label", window.SONORA_I18N.t("transport.play"));
    setPlayIcon(true);
    state.textContent = window.SONORA_I18N.t("state.ended");
  });
  audio.addEventListener("loadedmetadata", () => {
    document.querySelector("#duration").textContent = fmt(audio.duration);
    seek.disabled = false;
  });
  audio.addEventListener("timeupdate", () => {
    document.querySelector("#current").textContent = fmt(audio.currentTime || 0);
    if (!seek.matches(":active") && audio.duration)
      seek.value = String(audio.currentTime / audio.duration * 1000);
  });
  seek.addEventListener("input", () => {
    if (audio.duration)
      audio.currentTime = Number(seek.value) / 1000 * audio.duration;
  });
  document.querySelector("#back").addEventListener("click", () => {
    audio.currentTime = 0;
  });
  document.querySelector("#forward").addEventListener("click", () => {
    audio.currentTime = Math.max(0, audio.duration - 1);
  });
  document.querySelector("#scene").addEventListener("change", (e) => window.SONORA.setStyle(e.target.value));
  audio.addEventListener("error", () => {
    state.textContent = window.SONORA_I18N.t("state.readError");
    document.querySelector("#trackSub").textContent = audio.error?.code === 2 ? window.SONORA_I18N.t("error.audioNetwork") : window.SONORA_I18N.t("error.audioFormat");
  });
  canvas.addEventListener("pointerdown", (event) => {
    if (document.body.classList.contains("credits-open") || !event.isPrimary || event.button !== 0) {
      swipeStart = null;
      return;
    }
    if (editMode && (scene === "bloom" || scene === "tide")) {
      dragStart = { id: event.pointerId, x: event.clientX, y: event.clientY };
      swipeStart = null;
      canvas.setPointerCapture?.(event.pointerId);
      return;
    }
    if (!document.body.classList.contains("visualizer-fullscreen")) {
      swipeStart = null;
      return;
    }
    swipeStart = { id: event.pointerId, x: event.clientX, y: event.clientY, time: performance.now() };
    canvas.setPointerCapture?.(event.pointerId);
  });
  canvas.addEventListener("pointermove", (event) => {
    if (!dragStart || event.pointerId !== dragStart.id || document.body.classList.contains("credits-open"))
      return;
    moveComposition((event.clientX - dragStart.x) / canvas.clientWidth, (event.clientY - dragStart.y) / canvas.clientHeight);
    dragStart.x = event.clientX;
    dragStart.y = event.clientY;
  });
  canvas.addEventListener("pointerup", (event) => {
    if (document.body.classList.contains("credits-open")) {
      dragStart = null;
      swipeStart = null;
      return;
    }
    if (dragStart && event.pointerId === dragStart.id) {
      moveComposition((event.clientX - dragStart.x) / canvas.clientWidth, (event.clientY - dragStart.y) / canvas.clientHeight);
      dragStart = null;
      swipeStart = null;
      return;
    }
    const start = swipeStart;
    swipeStart = null;
    if (document.body.classList.contains("credits-open") || !start || event.pointerId !== start.id || !document.body.classList.contains("visualizer-fullscreen"))
      return;
    const dx = event.clientX - start.x, dy = event.clientY - start.y;
    if (performance.now() - start.time > 1200 || Math.abs(dx) < Math.max(50, canvas.clientWidth * 0.08) || Math.abs(dx) < Math.abs(dy) * 1.5)
      return;
    stepScene(dx < 0 ? 1 : -1);
  });
  canvas.addEventListener("pointercancel", () => {
    swipeStart = null;
    dragStart = null;
  });
  document.addEventListener?.("keydown", (event) => {
    if (document.body.classList.contains("credits-open") || !document.body.classList.contains("visualizer-fullscreen") || editMode || performanceControls.contains?.(event.target) || event.ctrlKey || event.metaKey || event.altKey || event.repeat)
      return;
    if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
      event.preventDefault();
      stepScene(event.key === "ArrowRight" ? 1 : -1);
    }
  });

  // src/styles/bloom.ts
  function drawBloom(cx, cy, R, shape, highs) {
    const { phase: bp, mids: bm, highs: bh, attack } = shape, opening = 1 + shape.open * 0.22 + attack * 0.13;
    const layers = 7 + density, veins = 26 + density * 4;
    for (let layer = 0;layer < layers; layer++) {
      const size = R * (0.58 + layer * 0.06) * opening, rotation = bp * (layer % 2 ? 1 : -1) + layer * 0.29;
      ctx.beginPath();
      for (let i = 0;i <= 240; i++) {
        const a = i / 240 * Math.PI * 2, petal = Math.pow(Math.abs(Math.cos(5 * a + rotation)), 0.8 + attack * 0.32 + shape.open * 0.1), r = size * (0.28 + 0.73 * petal) + R * bm * 0.13 * Math.sin(11 * a + bp * 2) + R * bh * 0.06 * Math.sin(31 * a + bp * 3 + layer);
        const x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r * (0.85 + 0.09 * Math.sin(bp + layer));
        i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
      }
      ctx.closePath();
      ctx.fillStyle = `hsla(${layer < 4 ? 174 : 12 + layer * 3},${layer < 4 ? 64 : 74}%,${layer < 4 ? 34 : 48}%,.035)`;
      ctx.fill();
      ctx.strokeStyle = `hsla(${layer < 4 ? 167 : 9 + layer * 3},80%,${layer < 4 ? 69 : 66}%,${0.25 + layer * 0.028})`;
      ctx.lineWidth = layer % 3 === 0 ? 1.6 : 0.8;
      ctx.stroke();
    }
    for (let n = 0;n < veins; n++) {
      const a = n * Math.PI * 2 / veins + bp * 0.14, r = R * (0.38 + 0.52 * Math.abs(Math.cos(5 * a + bp))) * opening, fold = 0.34 + bm * 0.12 + shape.open * 0.08;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * r * 0.3, cy + Math.sin(a) * r * 0.3);
      ctx.quadraticCurveTo(cx + Math.cos(a + fold) * r * 0.75, cy + Math.sin(a + fold) * r * 0.75, cx + Math.cos(a) * r, cy + Math.sin(a) * r);
      ctx.strokeStyle = `rgba(195,247,221,${0.12 + highs * 0.5})`;
      ctx.lineWidth = 0.7 + highs * 0.35 + shape.open * 0.2;
      ctx.stroke();
    }
  }

  // src/styles/orbit.ts
  function drawOrbit(cx, cy, R, pulse, mids, highs) {
    for (let ribbon = 0;ribbon < 15; ribbon++) {
      const shift = ribbon * 0.095, scale = R * (0.76 + ribbon * 0.025) * pulse;
      ctx.beginPath();
      for (let i = 0;i <= 420; i++) {
        const t = i / 420 * Math.PI * 2, x = cx + Math.sin(t * (2 + mids * 0.3) + phase + shift) * scale * 1.16, y = cy + Math.sin(t * 3 - phase * 0.75 + shift * 2) * scale * 0.66;
        i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
      }
      ctx.strokeStyle = `hsla(${ribbon % 3 === 0 ? 17 : 175 + ribbon * 3},80%,${ribbon % 3 === 0 ? 71 : 76}%,${0.18 + ribbon * 0.022})`;
      ctx.lineWidth = ribbon % 3 === 0 ? 2.2 : 1;
      ctx.stroke();
    }
    for (let n = 0;n < 22; n++) {
      const t = n * Math.PI * 2 / 22 + phase * 0.26, r = R * (0.8 + highs * 0.22);
      ctx.beginPath();
      ctx.arc(cx + Math.sin(2 * t + phase) * r * 1.16, cy + Math.sin(3 * t - phase * 0.75) * r * 0.66, 1.2 + highs * 3, 0, Math.PI * 2);
      ctx.fillStyle = n % 4 ? "#b6f5d4" : "#ff917b";
      ctx.fill();
    }
  }

  // src/styles/cymatic.ts
  function drawCymatic(w, h, cx, cy, bass, mids, highs, still) {
    const size = Math.min(w * 0.78, h * 0.82), step = size / 96, m = 3 + bass * 4, n = 5 + mids * 6;
    const t = still ? 0 : phase, warp = Math.sin(t * 0.41) * 0.55, threshold = 0.14 + bass * 0.18;
    const cm = [], cn = [];
    for (let i = 0;i < 96; i++) {
      const u = (i + 0.5) / 96;
      cm.push(Math.cos(m * Math.PI * u));
      cn.push(Math.cos(n * Math.PI * u));
    }
    ctx.save();
    ctx.translate(w < 760 ? w * 0.5 : cx, cy);
    ctx.rotate(0.12 + Math.sin(t * 0.23) * 0.09);
    ctx.globalCompositeOperation = "lighter";
    for (let y = 0;y < 96; y++)
      for (let x = 0;x < 96; x++) {
        const field = cm[x] * cn[y] - cn[x] * cm[y] + warp * (cn[x] * cn[y] - cm[x] * cm[y]);
        const density = Math.max(0, 1 - Math.abs(field) / threshold);
        if (!density)
          continue;
        const grain = (x * 73 + y * 151 + x * y * 13) % 97 / 97, grainSize = step * (0.18 + density * 0.62);
        const px = (x - 47.5) * step + (grain - 0.5) * step * 0.65, py = (y - 47.5) * step;
        ctx.globalAlpha = (0.2 + density * 0.7) * (0.55 + grain * 0.45);
        ctx.fillStyle = "#347fff";
        ctx.fillRect(px + step * (0.8 + highs * 2.4), py - step * 0.4, grainSize, grainSize);
        ctx.fillStyle = field > 0 ? "#ff573f" : "#f4ead3";
        ctx.fillRect(px, py, grainSize, grainSize);
      }
    ctx.restore();
  }

  // src/styles/tide.ts
  var tideHistory = [];
  var tideEmit = 0;
  function resetTideMemory() {
    tideHistory.length = 0;
    tideEmit = 0;
  }
  function drawTide(w, h, shape, now, native, elapsed, bass, mids, highs, live, still) {
    const count = 21 + density * 5, { phase: t, mids: mid, highs: hi } = shape;
    for (let row = 0;row < count; row++) {
      const y = h * (0.11 + row * 0.8 / count + offsetY * 0.5), amp = h * (0.03 + shape.level * 0.13), bend = Math.sin(row * 0.32 + t) * amp;
      ctx.beginPath();
      ctx.moveTo(0, h);
      for (let i = 0;i <= 140; i++) {
        const x = i / 140 * w, u = i / 140, edge = Math.sin(u * Math.PI), wave = Math.sin((u + offsetX) * 11 + t * 1.4 + row * 0.21) * amp * 0.34 + Math.sin((u + offsetX) * 23 - t + row * 0.35) * hi * amp * 0.5;
        ctx.lineTo(x, y + bend * edge + wave * edge + Math.sin((u + offsetX) * 4 + row * 0.13) * mid * h * 0.12);
      }
      ctx.lineTo(w, h);
      ctx.closePath();
      ctx.fillStyle = `hsla(${row < count * 0.42 ? 178 + row * 3 : 18 + row * 3},${row < count * 0.42 ? 57 : 75}%,${row < count * 0.42 ? 24 : 48}%,${0.065 + row * 0.002})`;
      ctx.fill();
      ctx.strokeStyle = `hsla(${row < count * 0.42 ? 169 : 22 + row * 2},80%,75%,${0.1 + row * 0.012 + highs * 0.08})`;
      ctx.lineWidth = (row % 5 === 0 ? 1.5 : 0.7) + highs * 0.2;
      ctx.stroke();
    }
    const genuine = native?.mode === "microphone" || (!native || native.mode === "local") && Boolean(analyser && audio.src);
    if (still || !genuine) {
      tideHistory.length = 0;
      tideEmit = 0;
    } else if (live && !holdShape) {
      const tau = [850, 1800, 3200][release - 1];
      for (const sample of tideHistory)
        sample.age += elapsed;
      while (tideHistory.length && tideHistory[0].age > tau * 3)
        tideHistory.shift();
      if (Math.max(bass, mids, highs) > 0.055 && now - tideEmit >= 90) {
        tideHistory.push({ bass, mids, highs, phase: t, age: 0 });
        tideEmit = now;
        if (tideHistory.length > 24)
          tideHistory.shift();
      }
    }
    for (let j = 0;j < tideHistory.length; j++) {
      const sample = tideHistory[j], fade = Math.exp(-sample.age / [850, 1800, 3200][release - 1]), y = h * (0.15 + j * 0.68 / 24 + offsetY * 0.5);
      ctx.beginPath();
      for (let i = 0;i <= 80; i++) {
        const u = i / 80, x = u * w, edge = Math.sin(u * Math.PI), wave = Math.sin((u + offsetX) * 12 + sample.phase + j * 0.4) * sample.bass * h * 0.065 + Math.sin((u + offsetX) * 25 + sample.phase) * sample.mids * h * 0.025;
        i ? ctx.lineTo(x, y + wave * edge) : ctx.moveTo(x, y + wave * edge);
      }
      ctx.strokeStyle = `rgba(182,245,212,${(0.08 + 0.24 * fade + highs * 0.08).toFixed(3)})`;
      ctx.lineWidth = 0.6 + highs * 0.8;
      ctx.stroke();
    }
  }

  // src/styles/velvet.ts
  function drawVelvet(w, h, bass, mids, highs, still) {
    const t = still ? 0 : phase, unit = Math.min(w * 0.46, h * 0.44), ox = w * (w < 760 ? 0.5 : 0.57), oy = h * 0.48;
    ctx.save();
    for (let plane = 0;plane < 4; plane++) {
      const angle = -0.46 + plane * 0.38 + Math.sin(t * 0.23 + plane) * 0.09, c = Math.cos(angle), s = Math.sin(angle);
      const x = ox + (plane - 1.5) * unit * 0.11, y = oy + (plane - 1.5) * unit * 0.13;
      const light = ctx.createRadialGradient(x + Math.sin(t * 0.31 + plane + mids * 0.65) * unit * 0.26, y - unit * 0.13, 0, x, y, unit * 0.75);
      light.addColorStop(0, plane % 2 ? "#d89764" : "#c77c86");
      light.addColorStop(0.48, plane % 2 ? "#874c55" : "#654559");
      light.addColorStop(1, "#173635");
      ctx.fillStyle = light;
      for (let shell = 0;shell < 12; shell++) {
        const feather = 1 - shell * 0.018, breath = 1 + bass * 0.075 + Math.sin(t * 0.42 + plane) * 0.018;
        ctx.beginPath();
        for (let i = 0;i <= 96; i++) {
          const a = i / 96 * Math.PI * 2, shoulder = 1 + 0.12 * Math.sin(a * 2 + plane * 0.8) + 0.045 * Math.cos(a * 3 + t * 0.19);
          const u = Math.cos(a) * unit * 0.64 * shoulder * feather * breath, v = Math.sin(a) * unit * (0.23 + plane * 0.018) * feather * breath;
          const px = x + u * c - v * s, py = y + u * s + v * c;
          i ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
        }
        ctx.closePath();
        ctx.globalAlpha = 0.025 + shell * 0.0015;
        ctx.fill();
      }
      ctx.globalAlpha = 0.018 + highs * 0.016;
      ctx.fillStyle = "#eab18c";
      ctx.fill();
    }
    ctx.restore();
  }

  // src/styles/enso.ts
  var ensoState = null;
  function ensProgress(position, duration) {
    const progress = Number.isFinite(duration) && duration > 0 ? position / duration : position / 240;
    return Math.min(1, Math.max(0, progress)) * Math.PI * 2;
  }
  function drawEnso(w, h, bass, mids, highs, still, apple, playing, position) {
    const native = window.__sonoraNative, source = visualSource();
    const duration = apple ? native && native.mode === "apple" ? native.timeline.duration : window.__sonoraLink && window.__sonoraLink.duration > 0 ? window.__sonoraLink.duration : undefined : undefined;
    const now = performance.now();
    if (!ensoState || ensoState.source !== source)
      ensoState = { source, angle: apple ? ensProgress(position, duration) : 0, gate: 0, pressure: 0, last: now };
    const state = ensoState, elapsed = Math.max(0, Math.min(80, now - state.last));
    state.last = now;
    const held = apple ? still || playing === false : !playing;
    if (apple && !still)
      state.angle = ensProgress(position, duration);
    else if (!apple && playing && !still) {
      const activity = Math.min(1, (bass + mids + highs) * 2.2);
      state.gate += (activity - state.gate) * (1 - Math.exp(-elapsed / 220));
      state.angle += elapsed / 1000 * (Math.PI * 2 / 240) * (0.55 + mids * 3.2) * state.gate;
    }
    if (!held)
      state.pressure += (bass - state.pressure) * (1 - Math.exp(-elapsed / 300));
    const span = Math.min(state.angle, Math.PI * 2 + 0.12);
    if (span <= 0)
      return;
    const unit = Math.min(w, h) * 0.5, cx = w * 0.5, cy = h * 0.5, R = unit * 0.6, pressure = state.pressure, seed = Math.floor(state.angle * 8), start = -Math.PI * 0.5, step = 0.026, count = Math.floor(span / step);
    const hash = (n) => Math.abs(Math.sin(n) * 43758.5453) % 1;
    const wobble = (i) => (hash(i * 12.9898 + seed * 78.233 + 0.37) - 0.5) * unit * 0.016;
    ctx.save();
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.strokeStyle = `rgba(244,234,211,${(0.05 + pressure * 0.13).toFixed(3)})`;
    ctx.lineWidth = unit * (0.075 + pressure * 0.13);
    ctx.beginPath();
    let pen = false;
    for (let i = 0;i <= count; i++) {
      if (hash(i * 12.9898 + seed * 78.233) < highs * 0.5) {
        pen = false;
        continue;
      }
      const a = start + i * step, j = wobble(i), x = cx + Math.cos(a) * (R + j), y = cy + Math.sin(a) * (R + j);
      pen ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
      pen = true;
    }
    if (pen)
      ctx.stroke();
    ctx.strokeStyle = `rgba(244,234,211,${(0.5 + pressure * 0.24).toFixed(3)})`;
    for (let i = 0;i < count; i++) {
      if (hash((i + 0.5) * 12.9898 + seed * 78.233 + 7.7) < highs * 0.45)
        continue;
      const a0 = start + i * step, a1 = a0 + step * 1.9, taper = Math.min(1, i / 7, (count - i) / 7), wob = 0.78 + 0.4 * Math.abs(Math.sin(a0 * 2.3 + seed * 0.63));
      ctx.lineWidth = unit * (0.028 + pressure * 0.06) * (0.55 + 0.45 * taper) * wob;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a0) * (R + wobble(i)), cy + Math.sin(a0) * (R + wobble(i)));
      ctx.lineTo(cx + Math.cos(a1) * (R + wobble(i + 1)), cy + Math.sin(a1) * (R + wobble(i + 1)));
      ctx.stroke();
    }
    ctx.strokeStyle = `rgba(255,87,63,${(0.14 + highs * 0.12).toFixed(3)})`;
    ctx.lineWidth = unit * 0.013;
    ctx.beginPath();
    pen = false;
    for (let i = 0;i <= count; i++) {
      if (hash(i * 78.233 + seed * 12.7 + 3.1) < highs * 0.62) {
        pen = false;
        continue;
      }
      const a = start + (i + 5) * step, j = wobble(i + 9) * 1.4, x = cx + Math.cos(a) * (R + j) + unit * 0.02, y = cy + Math.sin(a) * (R + j) - unit * 0.012;
      pen ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
      pen = true;
    }
    if (pen)
      ctx.stroke();
    ctx.restore();
  }

  // src/styles/dub.ts
  var dubFeedback;
  var dubHistory = [];
  var dubLast = null;
  var dubTransient = 0;
  var dubPrevious = 0;
  var dubHit = -Infinity;
  var dubStill = false;
  function ensureFeedback() {
    if (!dubFeedback)
      dubFeedback = document.createElement("canvas");
    return dubFeedback;
  }
  function resetDubState() {
    dubHistory.length = 0;
    dubLast = null;
    dubTransient = 0;
    dubPrevious = 0;
    dubHit = -Infinity;
    if (dubFeedback)
      dubFeedback.getContext("2d").clearRect(0, 0, dubFeedback.width, dubFeedback.height);
  }
  function drawDub(now, w, h, cx, cy, R, bass, mids, highs, still, apple) {
    const source = visualSource();
    const position = timelinePosition();
    if (dubLast && (dubLast.source !== source || position < dubLast.position - 0.1 || position > dubLast.position + 2 || still !== dubStill))
      resetDub();
    const elapsed = dubLast ? Math.max(0, now - dubLast.now) : 16.67;
    dubLast = { source, position, now };
    dubStill = still;
    if (apple && !still && timelinePlaying() === false && dubHistory.length) {
      if (sceneTransition) {
        ctx.clearRect(0, 0, w, h);
        ctx.drawImage(dubFeedback, 0, 0, dubFeedback.width, dubFeedback.height, 0, 0, w, h);
      }
      return;
    }
    const sharedCanvas = ensureFeedback();
    resizeArtBuffer(sharedCanvas);
    const feedback = sharedCanvas.getContext("2d");
    if (still) {
      ctx.clearRect(0, 0, w, h);
      dubHistory.length = 0;
      dubTransient = 0;
    } else {
      ctx.clearRect(0, 0, w, h);
      ctx.save();
      ctx.globalCompositeOperation = "source-over";
      ctx.globalAlpha = Math.pow(0.987, elapsed / 16.67);
      ctx.translate(cx, cy);
      ctx.rotate(Math.sin(phase * 0.7) * 0.004);
      const zoom = 1.004 + bass * 0.007;
      ctx.scale(zoom, zoom);
      ctx.drawImage(dubFeedback, 0, 0, dubFeedback.width, dubFeedback.height, -cx, -cy, w, h);
      ctx.restore();
      ctx.fillStyle = `rgba(8,11,18,${1 - Math.pow(0.995, elapsed / 16.67)})`;
      ctx.fillRect(0, 0, w, h);
      dubTransient *= Math.exp(-elapsed / 150);
      const drive = bass * 0.65 + mids * 0.2 + highs * 0.35;
      if (!apple && drive - dubPrevious > 0.1 && now - dubHit > 180) {
        dubTransient = Math.min(1, (drive - dubPrevious) * 3);
        dubHit = now;
      }
      dubPrevious = drive;
    }
    const points = [];
    for (let i = 0;i <= 180; i++) {
      const t = i / 180, a = t * Math.PI * 2;
      const warp = Math.sin(a * 3 + phase * 2) * (0.2 + mids * 0.23) + Math.sin(a * 17 - phase * 3) * highs * 0.1;
      const r = R * (0.49 + bass * 0.25 + warp);
      points.push([cx + Math.cos(a + phase * 0.6) * r * 1.17, cy + Math.sin(a * 2 - phase * 0.45) * r * 0.72]);
    }
    if (!still) {
      dubHistory.push({ now, points, bass, highs });
      while (dubHistory.length > 96 || dubHistory[0].now < now - 900)
        dubHistory.shift();
    }
    function ribbon(sample, tap) {
      const shift = still ? 0 : dubTransient * (8 + sample.highs * 16);
      for (let color = 0;color < 3; color++) {
        ctx.beginPath();
        sample.points.forEach(([x, y], i) => {
          x += (color - 1) * shift + tap * 12 * Math.sin(phase);
          y += tap * 9;
          i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
        });
        ctx.strokeStyle = ["#ff397c", "#55ffe4", "#8970ff"][color];
        ctx.shadowColor = ctx.strokeStyle;
        ctx.shadowBlur = color === 1 ? (12 + sample.bass * 38) / (tap + 1) : 0;
        ctx.lineWidth = (3 + sample.bass * 17) / (1 + tap * 0.5);
        ctx.globalAlpha = (color === 1 ? 0.4 : 0.22) / (1 + tap * 0.7);
        ctx.stroke();
      }
    }
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    if (!still)
      for (let tap = 3;tap >= 1; tap--) {
        const target = now - tap * 180;
        let sample;
        for (let i = dubHistory.length - 1;i >= 0; i--)
          if (dubHistory[i].now <= target) {
            sample = dubHistory[i];
            break;
          }
        if (sample)
          ribbon(sample, tap);
      }
    ribbon({ points, bass, highs }, 0);
    ctx.shadowBlur = 0;
    ctx.globalAlpha = 0.65;
    for (let i = 0;i < 24; i++) {
      const [x, y] = points[i * 7 % points.length];
      ctx.beginPath();
      ctx.arc(x + Math.sin(i + phase) * highs * 30, y + Math.cos(i * 2 - phase) * highs * 30, 1 + highs * 5 + bass * 2, 0, Math.PI * 2);
      ctx.fillStyle = i % 2 ? "#55ffe4" : "#ff397c";
      ctx.fill();
    }
    ctx.restore();
    captureArt(dubFeedback);
  }

  // src/styles/datamosh.ts
  var moshLast = null;
  var moshKey = 0;
  var moshGate = false;
  var moshBandLevel = 0;
  var moshTriggerTime = -Infinity;
  var moshEnergy = 0;
  var moshBurst = 0;
  var moshHit = -Infinity;
  function resetMoshState() {
    moshLast = null;
    moshKey = 0;
    moshGate = false;
    moshBandLevel = 0;
    moshTriggerTime = -Infinity;
    moshEnergy = 0;
    moshBurst = 0;
    moshHit = -Infinity;
  }
  function drawDatamosh(now, w, h, bass, mids, highs, still, apple) {
    const native = window.__sonoraNative, source = visualSource();
    const position = timelinePosition();
    if (moshLast && (source !== moshLast.source || still !== moshLast.still || position < moshLast.position - 0.1 || position > moshLast.position + 2))
      resetDub();
    if (moshLast && apple && !still && timelinePlaying() === false && position === moshLast.position) {
      if (sceneTransition) {
        ctx.clearRect(0, 0, w, h);
        ctx.drawImage(dubFeedback, 0, 0, dubFeedback.width, dubFeedback.height, 0, 0, w, h);
      }
      return;
    }
    const elapsed = moshLast ? Math.min(80, Math.max(0, now - moshLast.now)) : 16.67;
    const fresh = !moshLast;
    moshLast = { source, position, still, now };
    const sharedCanvas = ensureFeedback();
    resizeArtBuffer(sharedCanvas);
    const feedback = sharedCanvas.getContext("2d"), dpr = sharedCanvas.width / w, t = still ? 0 : phase * 7;
    const energy = bass * 0.65 + mids * 0.25 + highs * 0.25;
    moshBurst *= Math.exp(-elapsed / 240);
    if (!still && !apple && energy - moshEnergy > 0.08 && now - moshHit > 260) {
      moshBurst = Math.min(1, (energy - moshEnergy) * 4);
      moshHit = now;
    }
    moshEnergy = energy;
    ctx.save();
    ctx.globalCompositeOperation = "source-over";
    ctx.imageSmoothingEnabled = false;
    const palette = ["#172a2b", "#dd5a44", "#b6ca63", "#59776d", "#b59fbd"];
    if (fresh || still) {
      ctx.fillStyle = palette[0];
      ctx.fillRect(0, 0, w, h);
      moshKey = now;
    } else {
      ctx.drawImage(dubFeedback, 0, 0, dubFeedback.width, dubFeedback.height, 0, 0, w, h);
      const cols = 28, rows = Math.min(36, Math.max(8, Math.round(cols * h / w))), bw = w / cols, bh = h / rows;
      for (let y = 0;y < rows; y++)
        for (let x = 0;x < cols; x++) {
          const noise = Math.sin(x * 12.9898 + y * 78.233 + t * 0.7), flow = Math.sin(y * 0.35 + t * 0.32);
          const dx = (flow * (2 + bass * 18) + noise * moshBurst * 45) * elapsed / 16.67;
          const dy = (Math.cos(x * 0.24 - t * 0.21) * (1 + mids * 7) + noise * highs * 5) * elapsed / 16.67;
          const sx = Math.max(0, Math.min(w - bw, x * bw - dx)), sy = Math.max(0, Math.min(h - bh, y * bh - dy));
          ctx.drawImage(dubFeedback, sx * dpr, sy * dpr, bw * dpr, bh * dpr, x * bw, y * bh, bw + 0.5, bh + 0.5);
        }
      for (let i = 0;i < 5; i++) {
        const sy = (0.5 + 0.46 * Math.sin(i * 2.1 + t * 0.16)) * h, sh = Math.min(h - sy, 3 + highs * 18);
        ctx.globalAlpha = 0.45 + moshBurst * 0.3;
        ctx.drawImage(dubFeedback, 0, sy * dpr, dubFeedback.width, sh * dpr, Math.sin(i + t) * moshBurst * w * 0.12, sy, w, sh);
      }
      ctx.globalAlpha = 1;
    }
    let triggerEnergy = 0;
    if (!apple) {
      if (native?.mode === "microphone")
        triggerEnergy = native.bands[0];
      else if (analyser && data && !audio.paused) {
        const binHz = analyser.context.sampleRate / analyser.fftSize;
        const from = Math.max(1, Math.ceil(40 / binHz)), to = Math.min(data.length, Math.floor(250 / binHz) + 1);
        if (to > from)
          triggerEnergy = band(from, to);
      }
    }
    const rise = triggerEnergy - moshBandLevel;
    const rising = triggerEnergy >= 0.12 && rise >= 0.035 && !moshGate;
    if (rise <= 0.01 || triggerEnergy < 0.12)
      moshGate = false;
    else if (rise >= 0.035)
      moshGate = true;
    moshBandLevel += (triggerEnergy - moshBandLevel) * (1 - Math.exp(-elapsed / 450));
    const onset = !still && !apple && rising && now - moshTriggerTime >= 300;
    if (onset)
      moshTriggerTime = now;
    const refresh = fresh || still || onset;
    if (refresh) {
      for (let i = 0;i < 7; i++) {
        const x = w * (0.12 + i * 0.12 + 0.07 * Math.sin(i * 3 + t * 0.12)), y = h * (0.18 + 0.58 * (i * 3 % 7 / 7));
        ctx.fillStyle = palette[1 + i % 4];
        ctx.globalAlpha = still || fresh ? 0.88 : 0.48;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.bezierCurveTo(x + w * 0.18, y - h * 0.2, x - w * 0.08, y + h * 0.3, x + w * 0.19, y + h * 0.28);
        ctx.lineTo(x + w * 0.23, y + h * 0.06);
        ctx.closePath();
        ctx.fill();
      }
      moshKey = now;
    }
    if (onset) {
      ctx.globalAlpha = 0.07 + highs * 0.08;
      ctx.fillStyle = palette[1 + Math.floor((Math.sin(t * 0.16) + 1) * 1.49)];
      const x = w * (0.5 + 0.4 * Math.sin(t * 0.13)), y = h * (0.5 + 0.35 * Math.cos(t * 0.19));
      ctx.fillRect(x, y, w * (0.04 + bass * 0.09), h * 0.17);
    }
    if (!still) {
      ctx.globalAlpha = 0.14;
      ctx.fillStyle = "#d0cbbb";
      for (let i = 0;i < 14; i++) {
        const x = (i * 83 + Math.floor(t * 8) * 19) % w, y = (i * 37 + Math.floor(t * 4) * 11) % h;
        ctx.fillRect(x, y, 2 + highs * 9, 1);
      }
    }
    ctx.restore();
    captureArt(dubFeedback);
  }

  // src/fullscreen.ts
  (() => {
    const stage = document.documentElement, toggle = document.querySelector("#fullscreenToggle"), exit = document.querySelector("#fullscreenExit"), chrome = [document.querySelector(".top"), document.querySelector("#state"), document.querySelector("#welcome"), document.querySelector(".bottom"), document.querySelector(".pwa-install"), document.querySelector(".public-links"), document.querySelector("#performance"), toggle].filter(Boolean);
    const trigger = document.querySelector("#creditsTrigger"), dialog = document.querySelector("#creditsDialog"), close = document.querySelector("#creditsClose"), displacement = document.querySelector("#creditsDisplacement"), noise = document.querySelector("#creditsNoise"), main = document.querySelector("main"), install = document.querySelector(".pwa-install"), performancePanel = document.querySelector("#performance");
    let immersive = false, wantsFullscreen = false, credits = false, priorFullscreen = false, envelope = 0, warpTime = 0, warpLast = null, warpSource = "", returnTarget = toggle;
    const setInert = (node, value) => {
      node.inert = value;
      node.toggleAttribute("inert", value);
      if (value)
        node.setAttribute("aria-hidden", "true");
      else
        node.removeAttribute("aria-hidden");
    };
    const restoreFocus = () => {
      if (!immersive)
        returnTarget.focus?.({ preventScroll: true });
    };
    function render(active, returnFocus = false) {
      const performanceToggle = document.querySelector("#performanceToggle");
      if (active && performanceToggle?.getAttribute("aria-expanded") === "true")
        performanceToggle.click();
      immersive = active;
      document.body.classList.toggle("visualizer-fullscreen", active);
      toggle.setAttribute("aria-pressed", String(active));
      toggle.setAttribute("aria-label", active ? window.SONORA_I18N.t("fullscreen.exit") : window.SONORA_I18N.t("fullscreen.enter"));
      chrome.forEach((node) => setInert(node, active));
      setInert(exit, !active || credits);
      if (credits) {
        setInert(main, true);
        setInert(install, true);
      }
      if (active && !credits)
        exit.focus?.({ preventScroll: true });
      else if (returnFocus && !credits)
        restoreFocus();
    }
    function leave(returnFocus = true) {
      wantsFullscreen = false;
      render(false, returnFocus);
      if (document.fullscreenElement === stage && document.exitFullscreen)
        document.exitFullscreen()?.catch(() => {});
    }
    function enter() {
      if (immersive)
        return;
      returnTarget = credits ? trigger : toggle;
      wantsFullscreen = true;
      render(true);
      if (!stage.requestFullscreen)
        return;
      try {
        stage.requestFullscreen()?.catch(() => {});
      } catch (_) {}
    }
    function clearWarp() {
      envelope = 0;
      warpTime = 0;
      warpLast = null;
      warpSource = "";
      displacement.setAttribute("scale", "0");
      noise.setAttribute("baseFrequency", ".012 .026");
    }
    function closeCredits(restore = true) {
      if (!credits)
        return;
      credits = false;
      returnTarget = trigger;
      dialog.hidden = true;
      document.body.classList.toggle("credits-open", false);
      setInert(main, false);
      setInert(install, false);
      if (performancePanel)
        setInert(performancePanel, false);
      clearWarp();
      if (restore && priorFullscreen)
        render(true);
      else
        leave(false);
      trigger.focus?.({ preventScroll: true });
    }
    trigger.addEventListener("click", () => {
      if (credits)
        return;
      priorFullscreen = immersive;
      credits = true;
      dialog.hidden = false;
      document.body.classList.toggle("credits-open", true);
      if (performancePanel)
        setInert(performancePanel, true);
      clearWarp();
      enter();
      render(true);
      close.focus?.({ preventScroll: true });
    });
    close.addEventListener("click", () => closeCredits());
    window.SONORA.updateCredits = (now, bass, mids, highs, still, phase, native, audio) => {
      if (!credits)
        return;
      const source = native ? `${native.mode}:${native.generation}:${native.timeline?.track || ""}` : audio.src || "idle";
      if (source !== warpSource) {
        clearWarp();
        warpSource = source;
      }
      if (still) {
        clearWarp();
        warpSource = source;
        return;
      }
      const elapsed = warpLast === null ? 16.67 : Math.max(0, Math.min(80, now - warpLast));
      warpLast = now;
      const clamp = (value) => Number.isFinite(value) ? Math.max(0, Math.min(1, value)) : 0;
      const drive = clamp(bass) * 0.55 + clamp(mids) * 0.3 + clamp(highs) * 0.15;
      if (native?.mode === "apple" || window.__sonoraLink) {
        envelope = drive;
        warpTime = phase;
      } else {
        const live = native?.mode === "microphone" || !native && !audio.paused;
        const target = live ? drive : 0;
        envelope += (target - envelope) * (1 - Math.exp(-elapsed / 180));
        if (envelope < 0.001)
          envelope = 0;
        if (target > 0.001)
          warpTime += elapsed * 0.00035;
      }
      displacement.setAttribute("scale", Math.min(6, envelope * 6).toFixed(3));
      noise.setAttribute("baseFrequency", `${(0.012 + Math.sin(warpTime) * 0.002).toFixed(5)} ${(0.026 + Math.cos(warpTime * 0.7) * 0.003).toFixed(5)}`);
    };
    toggle.addEventListener("click", () => {
      if (!credits)
        enter();
    });
    exit.addEventListener("click", () => {
      if (!credits)
        leave();
    });
    document.addEventListener("keydown", (event) => {
      if (credits) {
        if (event.key === "Escape") {
          event.preventDefault();
          closeCredits();
        } else if (event.key === "Tab") {
          event.preventDefault();
          close.focus?.({ preventScroll: true });
        }
        return;
      }
      if (event.key === "Escape" && immersive)
        leave();
    });
    document.addEventListener("fullscreenchange", () => {
      const native = document.fullscreenElement === stage;
      if (native && !wantsFullscreen) {
        document.exitFullscreen?.()?.catch(() => {});
        return;
      }
      wantsFullscreen = native;
      if (!native && credits) {
        closeCredits(false);
        return;
      }
      render(native, !native);
    });
    render(false);
  })();

  // src/adoption.ts
  function initAdoption() {
    const { t } = window.SONORA_I18N;
    const linked = new URLSearchParams(location.search).get("scene");
    if (["bloom", "orbit", "tide", "dub", "datamosh", "cymatic", "dice", "velvet", "enso"].includes(linked ?? ""))
      window.SONORA.setStyle(linked);
    const art = document.querySelector("#art");
    const artCanvas = art;
    const shareFrame = document.querySelector("#shareFrame"), recordClip = document.querySelector("#recordClip");
    shareFrame?.addEventListener("click", () => {
      artCanvas.toBlob((blob) => {
        if (!blob)
          return;
        const image = new File([blob], "sonora-frame.png", { type: "image/png" });
        if (navigator.canShare && navigator.canShare({ files: [image] }))
          navigator.share({ files: [image], title: "SONORA", text: t("brand.tagline"), url: location.origin + "/?scene=" + document.querySelector("#scene").value }).catch(() => {});
        else {
          const anchor = document.createElement("a");
          anchor.href = URL.createObjectURL(blob);
          anchor.download = "sonora-frame.png";
          anchor.click();
          URL.revokeObjectURL(anchor.href);
        }
      });
    });
    const CLIP_MAX_MS = 30000;
    if (recordClip) {
      const supported = typeof MediaRecorder === "function" && typeof artCanvas.captureStream === "function";
      const type = supported ? [["video/mp4", "mp4"], ["video/webm;codecs=vp9,opus", "webm"], ["video/webm", "webm"]].find(([mime]) => MediaRecorder.isTypeSupported(mime)) : null;
      if (!type)
        recordClip.hidden = true;
      else {
        let recorder = null, timer = 0;
        const stop = () => {
          clearTimeout(timer);
          const active = recorder;
          recorder = null;
          if (active && active.state !== "inactive")
            active.stop();
          recordClip.setAttribute("aria-pressed", "false");
          recordClip.textContent = t("record.clip");
        };
        recordClip.addEventListener("click", () => {
          if (recorder) {
            stop();
            return;
          }
          const chunks = [], stream = artCanvas.captureStream(30);
          for (const track of window.SONORA.recordTracks?.() ?? [])
            stream.addTrack(track);
          try {
            recorder = new MediaRecorder(stream, { mimeType: type[0] });
          } catch (_) {
            return;
          }
          recorder.ondataavailable = (event) => {
            if (event.data.size)
              chunks.push(event.data);
          };
          recorder.onerror = stop;
          recorder.onstop = () => {
            const blob = new Blob(chunks, { type: type[0] });
            const anchor = document.createElement("a");
            anchor.href = URL.createObjectURL(blob);
            anchor.download = "sonora-clip." + type[1];
            anchor.click();
            URL.revokeObjectURL(anchor.href);
          };
          recorder.start();
          recordClip.setAttribute("aria-pressed", "true");
          recordClip.textContent = t("record.stop");
          timer = setTimeout(stop, CLIP_MAX_MS);
        });
      }
    }
  }

  // src/main.ts
  window.SONORA.setStyle = (value) => {
    if (!["bloom", "orbit", "tide", "dub", "datamosh", "cymatic", "dice", "velvet", "enso"].includes(value) || scene === value)
      return;
    const animate = document.body.classList.contains("visualizer-fullscreen") && !matchMedia("(prefers-reduced-motion: reduce)").matches && canvas.width && canvas.height;
    if (animate) {
      if (!transitionOld) {
        transitionOld = document.createElement("canvas");
        transitionNew = document.createElement("canvas");
      }
      for (const layer of [transitionOld, transitionNew]) {
        layer.width = artWidth * viewDpr;
        layer.height = artHeight * viewDpr;
      }
      captureArt(transitionOld);
      sceneTransition = { start: performance.now(), source: visualSource(), position: timelinePosition() };
    } else
      sceneTransition = null;
    resetDice();
    resetDub(false);
    resetPerformanceMemory();
    scene = value;
    document.querySelector("#scene").value = value;
    performancePanel.hidden = value !== "bloom" && value !== "tide";
    cancelPerformanceEdit();
  };
  var phase = 0;
  var scene = "bloom";
  var level = 0;
  var beat = 0;
  var lastFrame = 0;
  var frameRate = 0;
  var frameOrigin = null;
  var frameBucket = -1;
  var sceneTransition = null;
  var transitionOld;
  var transitionNew;
  function resetDub(clear = true) {
    if (clear)
      sceneTransition = null;
    resetMoshState();
    resetDubState();
    if (clear)
      ctx.clearRect(0, 0, artWidth, artHeight);
  }
  function cancelSceneTransition() {
    sceneTransition = null;
  }
  function setFrameRate(value) {
    if (value !== 0 && value !== 24 || value === frameRate)
      return;
    frameRate = value;
    frameOrigin = null;
    frameBucket = -1;
    lastFrame = performance.now();
    frameRateButton.setAttribute("aria-pressed", String(value === 24));
  }
  window.SONORA.setFrameRate = setFrameRate;
  var artWidth = canvas.clientWidth;
  var artHeight = canvas.clientHeight;
  var viewDpr = 1;
  var viewScale = 1;
  var viewLeft = 0;
  var viewTop = 0;
  function captureArt(target) {
    const out = target.getContext("2d"), sx = viewLeft * viewDpr, sy = viewTop * viewDpr, sw = artWidth * viewScale * viewDpr, sh = artHeight * viewScale * viewDpr;
    out.clearRect(0, 0, target.width, target.height);
    out.drawImage(canvas, sx, sy, sw, sh, 0, 0, target.width, target.height);
  }
  function resizeArtBuffer(target, dpr = viewDpr) {
    const width = Math.round(artWidth * dpr), height = Math.round(artHeight * dpr);
    if (target.width === width && target.height === height)
      return;
    const previous = document.createElement("canvas");
    previous.width = target.width;
    previous.height = target.height;
    previous.getContext("2d").drawImage(target, 0, 0);
    target.width = width;
    target.height = height;
    target.getContext("2d").drawImage(previous, 0, 0, width, height);
  }
  function resize() {
    const dpr = Math.min(devicePixelRatio || 1, 2), r = canvas.getBoundingClientRect(), width = Math.round(r.width * dpr), height = Math.round(r.height * dpr);
    if (!width || !height)
      return;
    if (!artWidth || !artHeight) {
      artWidth = r.width;
      artHeight = r.height;
    }
    if (canvas.width === width && canvas.height === height && viewDpr === dpr)
      return;
    let previous = null;
    if (canvas.width && canvas.height) {
      previous = document.createElement("canvas");
      previous.width = artWidth * viewDpr;
      previous.height = artHeight * viewDpr;
      captureArt(previous);
    }
    canvas.width = width;
    canvas.height = height;
    for (const layer of [dubFeedback, transitionOld, transitionNew])
      if (layer)
        resizeArtBuffer(layer, dpr);
    viewDpr = dpr;
    viewScale = Math.min(r.width / artWidth, r.height / artHeight);
    viewLeft = (r.width - artWidth * viewScale) / 2;
    viewTop = (r.height - artHeight * viewScale) / 2;
    ctx.setTransform(dpr * viewScale, 0, 0, dpr * viewScale, viewLeft * dpr, viewTop * dpr);
    ctx.beginPath();
    ctx.rect(0, 0, artWidth, artHeight);
    ctx.clip();
    if (previous)
      ctx.drawImage(previous, 0, 0, previous.width, previous.height, 0, 0, artWidth, artHeight);
  }
  new ResizeObserver(resize).observe(canvas);
  var lastShape = null;
  function resetPerformanceMemory() {
    releaseDrag();
    resetTideMemory();
    tideSource = "";
    tidePosition = null;
    tideLast = 0;
    bloomOpen = 0;
    resetPerfHold();
  }
  var tideSource = "";
  var tidePosition = null;
  var tideReduced = false;
  var tideLast = 0;
  var bloomOpen = 0;
  function draw(now = 0) {
    requestAnimationFrame(draw);
    if (frameRate === 24) {
      if (frameOrigin === null)
        frameOrigin = now;
      const bucket = Math.floor((now - frameOrigin) * 24 / 1000 + 0.0000001);
      if (bucket === frameBucket)
        return;
      frameBucket = bucket;
    }
    const w = artWidth, h = artHeight;
    if (!w || !h)
      return;
    const dt = Math.min((now - lastFrame) / 16.67 || 1, frameRate === 24 ? 4 : 2);
    lastFrame = now;
    if (scene !== "dub" && scene !== "datamosh")
      ctx.clearRect(0, 0, w, h);
    const native = window.__sonoraNative, nativeOn = native && (native.mode === "microphone" || native.mode === "apple");
    if (native?.mode === "spotify" || window.__sonoraShell && !nativeOn && native?.mode !== "local") {
      resetPerformanceMemory();
      window.SONORA.updateCredits?.(now, 0, 0, 0, matchMedia("(prefers-reduced-motion: reduce)").matches, 0, native, audio);
      sceneTransition = null;
      if (scene === "dub" || scene === "datamosh")
        resetDub();
      return;
    }
    if (sceneTransition) {
      const position = timelinePosition();
      if (sceneTransition.source !== visualSource() || position < sceneTransition.position - 0.1 || position > sceneTransition.position + 2)
        sceneTransition = null;
      else
        sceneTransition.position = position;
    }
    if (analyser)
      analyser.getByteFrequencyData(data);
    let bass = nativeOn ? native.bands[0] : data ? band(1, 14) : 0, mids = nativeOn ? native.bands[1] : data ? band(14, 92) : 0, highs = nativeOn ? native.bands[2] : data ? band(92, 240) : 0, rms = nativeOn ? native.rms : 0;
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const source = `${native?.generation ?? ""}:${visualSource()}`, position = timelinePosition();
    if (source !== tideSource || still !== tideReduced || tidePosition !== null && (position < tidePosition - 0.1 || position > tidePosition + 2)) {
      resetPerformanceMemory();
      tideSource = source;
      tideReduced = still;
    }
    tidePosition = position;
    if (nativeOn && native.mode === "apple") {
      const p = still ? 0 : native.timeline.position;
      phase = p * 0.25;
      bass = 0.16 + Math.abs(Math.sin(p * 0.71)) * 0.2;
      mids = 0.12 + Math.abs(Math.sin(p * 0.37 + 1)) * 0.24;
      highs = 0.08 + Math.abs(Math.sin(p * 1.13 + 2)) * 0.18;
      level = bass;
      beat = 0;
    } else if (window.__sonoraLink) {
      const p = still ? 0 : timelinePosition();
      phase = p * 0.25;
      bass = 0.16 + Math.abs(Math.sin(p * 0.71)) * 0.2;
      mids = 0.12 + Math.abs(Math.sin(p * 0.37 + 1)) * 0.24;
      highs = 0.08 + Math.abs(Math.sin(p * 1.13 + 2)) * 0.18;
      level = bass;
      beat = 0;
    } else {
      const drive = Math.max(bass, rms * 0.8);
      level += (drive - level) * Math.min(1, 0.12 * dt);
      beat = Math.max(0, beat - 0.022 * dt);
      if (drive > level + 0.12)
        beat = Math.min(1, beat + 0.25);
      if (!still)
        phase += dt * (0.003 + (nativeOn || !audio.paused ? drive * 0.013 : 0));
    }
    window.SONORA.updateCredits?.(now, bass, mids, highs, still, phase, native?.mode === "local" ? null : native, audio);
    const baseX = 0.59, baseY = 0.49, cx = w * (scene === "bloom" ? limited(baseX + offsetX, 0.25, 0.75) : baseX), cy = h * (scene === "bloom" ? limited(baseY + offsetY, 0.25, 0.75) : baseY), R = Math.min(w * 0.48, h * 0.71), pulse = 1 + level * 0.22 + beat * 0.07;
    const live = native?.mode === "microphone" || (native?.mode === "apple" ? native.timeline.playing : window.__sonoraLink ? window.__sonoraLink.playing === true : !audio.paused);
    const elapsed = Math.max(0, now - (tideLast || now));
    tideLast = now;
    if (native?.mode === "apple" || window.__sonoraLink)
      bloomOpen = bass;
    else if (!holdShape && live) {
      const target = Math.max(0, bass);
      bloomOpen += (target - bloomOpen) * (1 - Math.exp(-elapsed / (target > bloomOpen ? 75 : [150, 420, 900][release - 1])));
    }
    const shape = holdShape && heldShape ? heldShape : { phase, level, mids, highs, bass, open: bloomOpen, attack: beat };
    lastShape = { phase, level, mids, highs, bass, open: bloomOpen, attack: beat };
    if (scene === "bloom")
      drawBloom(cx, cy, R, shape, highs);
    else if (scene === "orbit")
      drawOrbit(cx, cy, R, pulse, mids, highs);
    else if (scene === "cymatic")
      drawCymatic(w, h, cx, cy, bass, mids, highs, still);
    else if (scene === "velvet")
      drawVelvet(w, h, bass, mids, highs, still);
    else if (scene === "enso")
      drawEnso(w, h, bass, mids, highs, still, native?.mode === "apple" || Boolean(window.__sonoraLink), live, position);
    else if (scene === "dice")
      drawDice(now, w, h, bass, mids, highs, still, live, native?.mode === "apple" || Boolean(window.__sonoraLink), source, position);
    else if (scene === "datamosh")
      drawDatamosh(now, w, h, bass, mids, highs, still, nativeOn && native.mode === "apple" || Boolean(window.__sonoraLink));
    else if (scene === "dub")
      drawDub(now, w, h, cx, cy, R, bass, mids, highs, still, nativeOn && native.mode === "apple" || Boolean(window.__sonoraLink));
    else
      drawTide(w, h, shape, now, native, elapsed, bass, mids, highs, live, still);
    if (sceneTransition)
      blendScene(now, w, h);
  }
  function blendScene(now, w, h) {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      sceneTransition = null;
      return;
    }
    const p = Math.max(0, Math.min(1, (now - sceneTransition.start) / 5000));
    if (p >= 1) {
      sceneTransition = null;
      return;
    }
    captureArt(transitionNew);
    const fade = p * p * (3 - 2 * p);
    ctx.clearRect(0, 0, w, h);
    ctx.save();
    ctx.imageSmoothingEnabled = true;
    ctx.globalAlpha = 1 - fade;
    ctx.drawImage(transitionOld, 0, 0, transitionOld.width, transitionOld.height, 0, 0, w, h);
    ctx.globalCompositeOperation = "lighter";
    ctx.globalAlpha = fade;
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(transitionNew, 0, 0, transitionNew.width, transitionNew.height, 0, 0, w, h);
    ctx.restore();
  }
  function stepScene(direction) {
    const options = [...document.querySelector("#scene").options].map((option) => option.value), index = options.indexOf(scene);
    window.SONORA.setStyle(options[(index + direction + options.length) % options.length]);
  }
  audio.addEventListener("seeking", () => {
    sceneTransition = null;
    resetDice();
    resetPerformanceMemory();
    if (scene === "dub" || scene === "datamosh")
      resetDub();
  });
  draw();
  initAdoption?.();
})();
