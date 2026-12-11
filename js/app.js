/* Daily Magnet — a fridge-magnet tabloid front page. */
(() => {
  "use strict";

  /* ---------- Geometry ----------
   * Everything is laid out in "stage" units and the stage is scaled to fit the window.
   * Magnets on the fridge store stage coordinates; magnets on the front page store
   * coordinates inside the frame (its inner box, 420 × 620), so they survive layout changes. */
  const LAYOUTS = {
    land: {
      w: 1440, h: 900,
      frame: { x: 500, y: 66 },
      toolbar: { x: 440, y: 738, w: 560 },
      zones: [{ x: 36, y: 58, w: 428, h: 636 }, { x: 980, y: 58, w: 384, h: 572 }],
    },
    port: {
      w: 540, h: 1800,
      frame: { x: 50, y: 58 },
      toolbar: { x: 0, y: 724, w: 540 },
      zones: [{ x: 14, y: 836, w: 470, h: 940 }],
    },
  };
  const BORDER = 10;
  const INNER = { w: 420, h: 620 };
  const FRAME_ZONES = {
    head: { x: 12, y: 140, w: 396, h: 306, rules: [232, 332, 432] },
    sub: { x: 12, y: 456, w: 396, h: 150, rules: [506, 552, 598] },
  };
  const PHOTO = { w: 174, h: 126 }; // picture area inside the photo magnet's 3px border
  const STORE_KEY = "dailymagnet:v1";
  const STATE_VERSION = 3; // bump when word sizes or page lines move, to re-seat saved pages

  /* ---------- Elements ---------- */
  const $ = (s) => document.querySelector(s);
  const viewport = $("#viewport"), stage = $("#stage"), frame = $("#frame");
  const toolbar = $("#toolbar"), toast = $("#toast");
  const photoInput = $("#photoInput");
  const soundToggle = $("#soundToggle"), linesToggle = $("#linesToggle");

  /* ---------- State ---------- */
  let state = { v: STATE_VERSION, page: "black", lines: true, sound: true, day: "", layout: "", tiles: [], photo: null, nextId: 1 };
  let layoutKey = "land";
  let L = LAYOUTS.land;
  let scale = 1;
  const els = new Map(); // tile id -> element
  let photoCanvas = null;

  /* ---------- Small helpers ---------- */
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const todayKey = () => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  };
  function hashStr(s) {
    let h = 2166136261;
    for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }
  function rng(seed) { // mulberry32
    let a = seed >>> 0;
    return () => {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function weighted(rand, table) {
    const entries = Object.entries(table);
    let total = entries.reduce((s, [, w]) => s + w, 0);
    let n = rand() * total;
    for (const [k, w] of entries) { if ((n -= w) < 0) return k; }
    return entries[entries.length - 1][0];
  }
  let toastTimer;
  function say(msg) {
    toast.textContent = msg;
    toast.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove("show"), 2600);
  }

  /* ---------- Word packs ---------- */
  function buildPack(seed) {
    const rand = rng(seed);
    const out = [];
    for (const g of window.WORD_GROUPS) {
      const pool = g.words.slice();
      for (let i = pool.length - 1; i > 0; i--) { // shuffle
        const j = Math.floor(rand() * (i + 1));
        [pool[i], pool[j]] = [pool[j], pool[i]];
      }
      for (const t of pool.slice(0, g.pick)) {
        let c = weighted(rand, g.styles);
        if (t === "!" || t === "!!") c = "shock";
        out.push({ t, s: weighted(rand, g.sizes), c });
      }
    }
    return out;
  }
  function newTile(t, s, c, extra = {}) {
    return { id: state.nextId++, t, s, c, x: 0, y: 0, r: 0, f: false, ...extra };
  }
  const isPhoto = (t) => t.kind === "photo";
  const isWord = (t) => t.kind !== "photo";
  const photoTile = () => state.tiles.find(isPhoto);

  /* ---------- Rendering ---------- */
  function createEl(tile) {
    const el = document.createElement("div");
    if (isPhoto(tile)) {
      el.className = "tile photo-tile";
      el.innerHTML = '<span class="photo-label">Photo<br><small>tap to add a pic</small></span>' +
        '<button type="button" class="photo-off" aria-label="Take the photo off the page">×</button>';
    } else {
      el.className = `tile s-${tile.s} ${tile.c}`.trim();
      el.textContent = tile.t;
    }
    el.tabIndex = 0;
    el.setAttribute("role", "button");
    el.dataset.id = tile.id;
    stage.appendChild(el);
    els.set(tile.id, el);
    return el;
  }
  function stagePos(tile) {
    if (!tile.f) return { x: tile.x, y: tile.y };
    return { x: L.frame.x + BORDER + tile.x, y: L.frame.y + BORDER + tile.y };
  }
  function place(tile) {
    const el = els.get(tile.id);
    const p = stagePos(tile);
    el.style.setProperty("--x", p.x + "px");
    el.style.setProperty("--y", p.y + "px");
    el.style.setProperty("--r", tile.r + "deg");
    const name = isPhoto(tile) ? "Photo" : tile.t;
    el.setAttribute("aria-label", `${name}, ${tile.f ? "on the front page" : "on the fridge"}`);
    el.classList.toggle("on-page", tile.f);
  }
  function restack() {
    // The photo always sits underneath the words, so they can overlap it like captions.
    state.tiles.forEach((t, i) => { els.get(t.id).style.zIndex = isPhoto(t) ? 9 : 10 + i; });
  }
  function setSize(tile, size) {
    tile.s = size;
    els.get(tile.id).className = `tile s-${size} ${tile.c}`.trim();
  }
  function renderAll() {
    for (const el of els.values()) el.remove();
    els.clear();
    state.tiles.forEach(createEl);
    state.tiles.forEach(place);
    restack();
  }
  const sizeOf = (tile) => {
    const el = els.get(tile.id);
    return { w: el.offsetWidth, h: el.offsetHeight };
  };
  function fly(tiles) {
    for (const t of tiles) {
      const el = els.get(t.id);
      el.classList.add("flying");
      setTimeout(() => el.classList.remove("flying"), 600);
    }
  }

  /* ---------- Scattering magnets on the fridge ---------- */
  function scatter(tiles, { animate = false } = {}) {
    const moving = new Set(tiles.map((t) => t.id));
    const pad = 6;
    const occupied = state.tiles
      .filter((t) => !t.f && !moving.has(t.id))
      .map((t) => ({ ...sizeOf(t), x: t.x, y: t.y }));
    const zones = L.zones;
    const zoneArea = zones.map((z) => z.w * z.h);
    const totalArea = zoneArea.reduce((a, b) => a + b, 0);
    const order = tiles
      .map((t) => ({ t, ...sizeOf(t) }))
      .sort((a, b) => b.w * b.h - a.w * a.h);

    for (const { t, w, h } of order) {
      let best = null, bestOverlap = Infinity;
      for (let attempt = 0; attempt < 400 && bestOverlap > 0; attempt++) {
        let n = Math.random() * totalArea, zi = 0;
        while ((n -= zoneArea[zi]) > 0 && zi < zones.length - 1) zi++;
        const z = zones[zi];
        const x = z.x + Math.random() * Math.max(0, z.w - w);
        const y = z.y + Math.random() * Math.max(0, z.h - h);
        let overlap = 0;
        for (const o of occupied) {
          const ox = Math.min(x + w + pad, o.x + o.w) - Math.max(x - pad, o.x);
          const oy = Math.min(y + h + pad, o.y + o.h) - Math.max(y - pad, o.y);
          if (ox > 0 && oy > 0) overlap += ox * oy;
        }
        if (overlap < bestOverlap) { bestOverlap = overlap; best = { x, y }; }
      }
      t.f = false;
      t.x = Math.round(best.x);
      t.y = Math.round(best.y);
      t.r = +(Math.random() * 9 - 4.5).toFixed(1);
      occupied.push({ x: t.x, y: t.y, w, h });
    }
    if (animate) fly(tiles);
    tiles.forEach(place);
  }

  /* ---------- Snapping onto the front page ---------- */
  function zoneAt(cx, cy, size) {
    for (const [name, z] of Object.entries(FRAME_ZONES)) {
      if (name === "sub" && (size === "xl" || size === "l")) continue; // big words don't fit the small lines
      if (cx >= z.x - 6 && cx <= z.x + z.w + 6 && cy >= z.y - 10 && cy <= z.y + z.h + 10) return name;
    }
    return null;
  }
  /* Find a spot on a row near x where the magnet doesn't sit on its neighbours. */
  function freeSpotInRow(tile, w, h, z, line, wantX) {
    const row = state.tiles
      .filter((o) => o.f && o !== tile && isWord(o))
      .map((o) => ({ o, ...sizeOf(o) }))
      .filter(({ o, h: oh }) => Math.abs(o.y + oh - line + 1) < 4);
    const lo = z.x, hi = z.x + z.w - w;
    const candidates = [clamp(wantX, lo, hi)];
    for (const { o, w: ow } of row) candidates.push(o.x + ow + 6, o.x - w - 6);
    const free = candidates
      .filter((x) => x >= lo && x <= hi)
      .filter((x) => !row.some(({ o, w: ow }) => x < o.x + ow - 2 && x + w > o.x + 2));
    if (!free.length) return null;
    return free.reduce((a, b) => (Math.abs(b - wantX) < Math.abs(a - wantX) ? b : a));
  }
  function snapInFrame(tile, w, h) {
    const zName = isPhoto(tile) ? null : zoneAt(tile.x + w / 2, tile.y + h / 2, tile.s);
    if (zName) {
      const z = FRAME_ZONES[zName];
      const bottom = tile.y + h;
      const lines = z.rules.slice().sort((a, b) => Math.abs(a - bottom) - Math.abs(b - bottom));
      let line = lines[0], x = w >= z.w ? z.x : clamp(tile.x, z.x, z.x + z.w - w);
      for (const l of lines) { // nearest row with room; otherwise stay on the nearest row
        const spot = freeSpotInRow(tile, w, h, z, l, tile.x);
        if (spot !== null) { line = l; x = spot; break; }
      }
      tile.y = line - h - 1;
      tile.x = x;
      tile.r = +(Math.random() * 4 - 2).toFixed(1);
    } else {
      tile.x = clamp(tile.x, 0, INNER.w - w);
      tile.y = clamp(tile.y, 0, INNER.h - h);
      tile.r = +(Math.random() * 6 - 3).toFixed(1);
    }
    tile.x = Math.round(tile.x);
    tile.y = Math.round(tile.y);
  }
  /* After word sizes change, put saved page words back on their lines, keeping each row's order. */
  function reseatPage() {
    const rows = new Map();
    for (const t of state.tiles.filter((t) => t.f && isWord(t))) {
      const { w, h } = sizeOf(t);
      const zName = zoneAt(t.x + w / 2, t.y + h / 2, t.s);
      if (!zName) {
        t.x = clamp(t.x, 0, INNER.w - w);
        t.y = clamp(t.y, 0, INNER.h - h);
        continue;
      }
      const z = FRAME_ZONES[zName];
      const line = z.rules.reduce((a, b) => (Math.abs(b - (t.y + h)) < Math.abs(a - (t.y + h)) ? b : a));
      const key = zName + line;
      if (!rows.has(key)) rows.set(key, { z, line, items: [] });
      rows.get(key).items.push({ t, w, h });
    }
    for (const { z, line, items } of rows.values()) {
      items.sort((a, b) => a.t.x - b.t.x);
      let cursor = z.x;
      for (const it of items) {
        it.t.x = Math.max(it.t.x, cursor);
        it.t.y = line - it.h - 1;
        cursor = it.t.x + it.w + 6;
      }
      const overflow = cursor - 6 - (z.x + z.w);
      if (overflow > 0) {
        const shift = Math.min(overflow, items[0].t.x - z.x);
        items.forEach((it) => { it.t.x -= shift; });
      }
      items.forEach((it) => { it.t.x = Math.round(it.t.x); });
    }
  }
  /* Decide where a magnet at stage position (sx, sy) ends up. */
  function settle(tile, sx, sy, { snap = true } = {}) {
    const { w, h } = sizeOf(tile);
    const ix = L.frame.x + BORDER, iy = L.frame.y + BORDER;
    const cx = sx + w / 2, cy = sy + h / 2;
    if (cx > ix && cx < ix + INNER.w && cy > iy && cy < iy + INNER.h) {
      tile.f = true;
      tile.x = sx - ix;
      tile.y = sy - iy;
      if (snap) snapInFrame(tile, w, h);
    } else {
      tile.f = false;
      tile.x = Math.round(clamp(sx, 0, L.w - w));
      tile.y = Math.round(clamp(sy, 42, L.h - h));
      if (snap) tile.r = +(Math.random() * 9 - 4.5).toFixed(1);
    }
    place(tile);
  }
  function bringToFront(tile) {
    const i = state.tiles.indexOf(tile);
    state.tiles.splice(i, 1);
    state.tiles.push(tile);
    restack();
  }

  /* ---------- Dragging ---------- */
  let drag = null;
  stage.addEventListener("pointerdown", (e) => {
    const el = e.target.closest(".tile");
    if (!el || e.button > 0 || e.target.closest(".photo-off")) return;
    e.preventDefault();
    unlockAudio();
    const tile = state.tiles.find((t) => t.id === +el.dataset.id);
    const p = stagePos(tile);
    drag = { tile, el, sx: e.clientX, sy: e.clientY, cx: e.clientX, cy: e.clientY, scroll0: scrollY,
             ox: p.x, oy: p.y, x: p.x, y: p.y, moved: false };
    bringToFront(tile);
    el.setPointerCapture(e.pointerId);
    el.focus({ preventScroll: true });
  });
  function followPointer() {
    const dx = (drag.cx - drag.sx) / scale;
    const dy = (drag.cy - drag.sy + scrollY - drag.scroll0) / scale;
    if (!drag.moved && Math.hypot(dx, dy) < 3) return;
    if (!drag.moved) { drag.moved = true; drag.el.classList.add("dragging"); autoScroll(); }
    drag.x = drag.ox + dx;
    drag.y = drag.oy + dy;
    drag.el.style.setProperty("--x", drag.x + "px");
    drag.el.style.setProperty("--y", drag.y + "px");
  }
  stage.addEventListener("pointermove", (e) => {
    if (!drag) return;
    drag.cx = e.clientX;
    drag.cy = e.clientY;
    followPointer();
  });
  // When the page is taller than the screen, dragging near the top or bottom edge scrolls it.
  function autoScroll() {
    if (!drag) return;
    const edge = 70;
    const v = drag.cy < edge ? -(edge - drag.cy) / 4 : drag.cy > innerHeight - edge ? (drag.cy - innerHeight + edge) / 4 : 0;
    if (v) {
      const before = scrollY;
      scrollBy(0, v);
      if (scrollY !== before) followPointer();
    }
    requestAnimationFrame(autoScroll);
  }
  function endDrag() {
    if (!drag) return;
    const { tile, el, moved, x, y } = drag;
    drag = null;
    el.classList.remove("dragging");
    if (!moved) {
      if (isPhoto(tile)) photoInput.click(); // a tap on the photo picks a picture
      return;
    }
    settle(tile, x, y);
    clack();
    save();
  }
  stage.addEventListener("pointerup", endDrag);
  stage.addEventListener("pointercancel", endDrag);

  // Double-tap / double-click a front-page magnet to send it back to the fridge.
  function sendBack(tile) {
    if (!tile.f) return;
    tile.f = false;
    scatter([tile], { animate: true });
    save();
  }
  stage.addEventListener("dblclick", (e) => {
    const el = e.target.closest(".tile");
    if (!el) return;
    sendBack(state.tiles.find((t) => t.id === +el.dataset.id));
  });
  stage.addEventListener("click", (e) => {
    if (!e.target.closest(".photo-off")) return;
    sendBack(photoTile());
    clack();
  });

  // Keyboard: arrows move, Enter snaps into place, Delete sends back.
  stage.addEventListener("keydown", (e) => {
    const el = e.target.closest(".tile");
    if (!el) return;
    const tile = state.tiles.find((t) => t.id === +el.dataset.id);
    const step = e.shiftKey ? 32 : 8;
    const d = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[e.key];
    const p = stagePos(tile);
    if (d) {
      e.preventDefault();
      settle(tile, p.x + d[0], p.y + d[1], { snap: false });
      save();
    } else if ((e.key === "Enter" || e.key === " ") && isPhoto(tile)) {
      e.preventDefault();
      photoInput.click();
    } else if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      settle(tile, p.x, p.y);
      clack();
      save();
    } else if (e.key === "Delete" || e.key === "Backspace") {
      e.preventDefault();
      sendBack(tile);
    }
  });

  /* ---------- Sound ---------- */
  let audio = null;
  function unlockAudio() {
    if (!state.sound) return;
    try {
      audio = audio || new (window.AudioContext || window.webkitAudioContext)();
      if (audio.state === "suspended") audio.resume();
    } catch { audio = null; }
  }
  function clack() {
    if (!state.sound || !audio) return;
    const t0 = audio.currentTime;
    const len = Math.floor(audio.sampleRate * 0.035);
    const buf = audio.createBuffer(1, len, audio.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3);
    const noise = audio.createBufferSource();
    noise.buffer = buf;
    const bp = audio.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.value = 1600 + Math.random() * 900;
    bp.Q.value = 1.4;
    const g = audio.createGain();
    g.gain.value = 0.55;
    noise.connect(bp).connect(g).connect(audio.destination);
    noise.start(t0);
    const osc = audio.createOscillator(), og = audio.createGain();
    osc.frequency.setValueAtTime(170, t0);
    osc.frequency.exponentialRampToValueAtTime(70, t0 + 0.06);
    og.gain.setValueAtTime(0.25, t0);
    og.gain.exponentialRampToValueAtTime(0.001, t0 + 0.07);
    osc.connect(og).connect(audio.destination);
    osc.start(t0);
    osc.stop(t0 + 0.08);
  }

  /* ---------- Page colour & sound toggles ---------- */
  function applyPage() {
    frame.classList.toggle("page-black", state.page === "black");
    document.body.classList.toggle("page-black", state.page === "black");
    document.querySelectorAll("[data-page]").forEach((b) =>
      b.setAttribute("aria-checked", String(b.dataset.page === state.page)));
  }
  document.querySelectorAll("[data-page]").forEach((b) =>
    b.addEventListener("click", () => { state.page = b.dataset.page; applyPage(); save(); }));
  function applyLines() {
    document.body.classList.toggle("no-lines", !state.lines);
    linesToggle.setAttribute("aria-pressed", String(state.lines));
    linesToggle.textContent = state.lines ? "On" : "Off";
  }
  linesToggle.addEventListener("click", () => { state.lines = !state.lines; applyLines(); save(); });
  function applySound() {
    soundToggle.setAttribute("aria-pressed", String(state.sound));
    soundToggle.textContent = state.sound ? "On" : "Off";
  }
  soundToggle.addEventListener("click", () => {
    state.sound = !state.sound;
    applySound();
    if (state.sound) { unlockAudio(); clack(); }
    save();
  });

  /* ---------- Photo pocket ---------- */
  function loadImage(src) {
    return new Promise((res, rej) => {
      const img = new Image();
      img.onload = () => res(img);
      img.onerror = rej;
      img.src = src;
    });
  }
  /* Turn a photo into black newsprint dots, sized for the pocket. */
  function halftone(img, W = PHOTO.w, H = PHOTO.h, S = 3) {
    const cell = 4;
    const cols = Math.ceil(W / cell) + 1, rows = Math.ceil(H / cell) + 1;
    const sample = document.createElement("canvas");
    sample.width = cols; sample.height = rows;
    const sctx = sample.getContext("2d");
    // cover-fit crop
    const ir = img.width / img.height, tr = cols / rows;
    let sw = img.width, sh = img.height, sx = 0, sy = 0;
    if (ir > tr) { sw = img.height * tr; sx = (img.width - sw) / 2; } else { sh = img.width / tr; sy = (img.height - sh) / 2; }
    sctx.drawImage(img, sx, sy, sw, sh, 0, 0, cols, rows);
    const px = sctx.getImageData(0, 0, cols, rows).data;

    const out = document.createElement("canvas");
    out.width = W * S; out.height = H * S;
    const ctx = out.getContext("2d");
    ctx.fillStyle = "#efece3";
    ctx.fillRect(0, 0, out.width, out.height);
    ctx.fillStyle = "#1a1a1a";
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        const i = (y * cols + x) * 4;
        let lum = (0.299 * px[i] + 0.587 * px[i + 1] + 0.114 * px[i + 2]) / 255;
        lum = clamp((lum - 0.5) * 1.3 + 0.52, 0, 1);
        const r = cell * S * 0.64 * Math.sqrt(1 - lum);
        if (r < 0.4) continue;
        ctx.beginPath();
        ctx.arc((x + (y % 2) * 0.5) * cell * S, y * cell * S, r, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    return out;
  }
  async function showPhoto() {
    const el = els.get(photoTile().id);
    if (state.photo) {
      try {
        const img = await loadImage(state.photo);
        photoCanvas = halftone(img);
        el.style.backgroundImage = `url(${photoCanvas.toDataURL()})`;
        el.classList.add("has-photo");
        return;
      } catch {
        state.photo = null;
      }
    }
    photoCanvas = null;
    el.style.backgroundImage = "";
    el.classList.remove("has-photo");
  }
  async function setPhotoFromFile(file) {
    if (!file || !file.type.startsWith("image/")) { say("That's not a picture, my friend"); return; }
    const url = URL.createObjectURL(file);
    try {
      const img = await loadImage(url);
      const max = 520, k = Math.min(1, max / Math.max(img.width, img.height));
      const c = document.createElement("canvas");
      c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
      c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
      state.photo = c.toDataURL("image/jpeg", 0.8);
      await showPhoto();
      clack();
      save();
    } catch {
      say("Couldn't read that picture");
    } finally {
      URL.revokeObjectURL(url);
    }
  }
  photoInput.addEventListener("change", () => {
    setPhotoFromFile(photoInput.files[0]);
    photoInput.value = "";
  });
  // Drop a picture file onto the photo magnet.
  stage.addEventListener("dragover", (e) => {
    const el = e.target.closest(".photo-tile");
    if (!el) return;
    e.preventDefault();
    el.classList.add("drag-over");
  });
  stage.addEventListener("dragleave", (e) => {
    const el = e.target.closest(".photo-tile");
    if (el) el.classList.remove("drag-over");
  });
  stage.addEventListener("drop", (e) => {
    const el = e.target.closest(".photo-tile");
    if (!el) return;
    e.preventDefault();
    el.classList.remove("drag-over");
    setPhotoFromFile(e.dataTransfer.files[0]);
  });
  // Dropping a file anywhere else on the page shouldn't navigate away from it.
  window.addEventListener("dragover", (e) => e.preventDefault());
  window.addEventListener("drop", (e) => e.preventDefault());

  /* ---------- Saving the front page as a picture ---------- */
  const COLOURS = { "": ["#fff", "#111"], shock: ["#d7141a", "#fff"], hi: ["#ffd400", "#111"], inv: ["#111", "#fff"] };
  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }
  function frameDate() {
    return new Date().toLocaleDateString("en-ZA", { weekday: "long", day: "numeric", month: "long", year: "numeric" }).replace(",", "");
  }
  function renderFrame(S = 2) {
    const black = state.page === "black";
    const paper = black ? "#121212" : "#fbfaf5", ink = black ? "#f3f1ea" : "#111";
    const c = document.createElement("canvas");
    c.width = 440 * S; c.height = 640 * S;
    const ctx = c.getContext("2d");
    ctx.scale(S, S);
    roundRect(ctx, 0, 0, 440, 640, 10);
    ctx.fillStyle = "#1b1b1b";
    ctx.fill();
    ctx.save();
    ctx.beginPath();
    ctx.rect(BORDER, BORDER, INNER.w, INNER.h);
    ctx.clip();
    ctx.translate(BORDER, BORDER);
    ctx.fillStyle = paper;
    ctx.fillRect(0, 0, INNER.w, INNER.h);

    // masthead
    ctx.fillStyle = "#d7141a";
    ctx.fillRect(0, 0, INNER.w, 100);
    ctx.fillStyle = "#111";
    ctx.fillRect(0, 100, INNER.w, 4);
    ctx.font = "48px Anton";
    const nameW = ctx.measureText("Daily Magnet").width;
    const gx = (INNER.w - (54 + 12 + nameW)) / 2;
    ctx.save();
    ctx.translate(gx, 21);
    ctx.lineWidth = 3;
    ctx.strokeStyle = "#111";
    const shoe = new Path2D("M6 4 h14 v26 a7 7 0 0 0 14 0 v-26 h14 v26 a21 21 0 0 1 -42 0z");
    ctx.fillStyle = "#fff"; ctx.fill(shoe); ctx.stroke(shoe);
    ctx.fillStyle = "#c9cdd1";
    for (const x of [6, 34]) { ctx.fillRect(x, 4, 14, 10); ctx.strokeRect(x, 4, 14, 10); }
    ctx.restore();
    const nm = ctx.measureText("Daily Magnet");
    const ny = 50 + (nm.actualBoundingBoxAscent - nm.actualBoundingBoxDescent) / 2;
    ctx.save();
    ctx.translate(gx + 66, ny);
    ctx.transform(1, 0, -Math.tan((8 * Math.PI) / 180), 1, 0, 0);
    ctx.fillStyle = "#9c0b10"; ctx.fillText("Daily Magnet", 3, 3);
    ctx.fillStyle = "#fff"; ctx.fillText("Daily Magnet", 0, 0);
    ctx.restore();

    // dateline
    ctx.fillStyle = black ? "#ffd400" : ink;
    ctx.fillRect(0, 130, INNER.w, 2);
    ctx.fillStyle = ink;
    ctx.font = "700 11px Oswald";
    if ("letterSpacing" in ctx) ctx.letterSpacing = "0.9px";
    ctx.textBaseline = "alphabetic";
    ctx.textAlign = "left";
    ctx.fillText(frameDate().toUpperCase(), 14, 121);
    ctx.textAlign = "right";
    ctx.fillText("MZANSI'S NO.1 FRIDGE PAPER", INNER.w - 14, 121);

    // photo (under the words)
    const ph = photoTile();
    if (ph && ph.f) {
      const { w, h } = sizeOf(ph);
      ctx.save();
      ctx.translate(ph.x + w / 2, ph.y + h / 2);
      ctx.rotate((ph.r * Math.PI) / 180);
      ctx.shadowColor = "rgba(0,0,0,.25)";
      ctx.shadowBlur = 10 * S;
      ctx.shadowOffsetY = 5 * S;
      ctx.fillStyle = "#fff";
      ctx.fillRect(-w / 2, -h / 2, w, h);
      ctx.shadowColor = "transparent";
      const b = (w - PHOTO.w) / 2;
      if (photoCanvas) {
        ctx.drawImage(photoCanvas, -w / 2 + b, -h / 2 + b, PHOTO.w, PHOTO.h);
      } else {
        ctx.fillStyle = "#b9b9b9";
        ctx.fillRect(-w / 2 + b, -h / 2 + b, PHOTO.w, PHOTO.h);
        ctx.fillStyle = "#8a8a8a";
        for (let y = 3; y < PHOTO.h; y += 6) for (let x = 3; x < PHOTO.w; x += 6) {
          ctx.beginPath(); ctx.arc(-w / 2 + b + x, -h / 2 + b + y, 1.2, 0, Math.PI * 2); ctx.fill();
        }
      }
      ctx.restore();
    }

    // magnets
    ctx.textAlign = "center";
    for (const t of state.tiles.filter((t) => t.f && isWord(t))) {
      const { w, h } = sizeOf(t);
      // on a black page the white and black magnets swap, as on screen
      const col = black && (t.c === "" || t.c === "inv") ? (t.c === "" ? "inv" : "") : t.c;
      const [bg, fg] = COLOURS[col] || COLOURS[""];
      ctx.save();
      ctx.translate(t.x + w / 2, t.y + h / 2);
      ctx.rotate((t.r * Math.PI) / 180);
      ctx.fillStyle = "rgba(0,0,0,.28)";
      ctx.fillRect(-w / 2, -h / 2 + 2, w, h);
      ctx.shadowColor = "rgba(0,0,0,.18)";
      ctx.shadowBlur = 9 * S;
      ctx.shadowOffsetY = 5 * S;
      ctx.fillStyle = bg;
      ctx.fillRect(-w / 2, -h / 2, w, h);
      ctx.shadowColor = "transparent";
      if (col === "inv") {
        ctx.strokeStyle = "rgba(255,255,255,.22)";
        ctx.lineWidth = 1;
        ctx.strokeRect(-w / 2 + 0.5, -h / 2 + 0.5, w - 1, h - 1);
      }
      const cs = getComputedStyle(els.get(t.id)); // same font as on screen
      ctx.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
      ctx.fillStyle = fg;
      const txt = t.t.toUpperCase();
      const m = ctx.measureText(txt);
      ctx.fillText(txt, 0, (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2);
      ctx.restore();
    }
    ctx.restore();
    return c;
  }
  function headlineText() {
    // Read the front page top-to-bottom, left-to-right, roughly by row.
    return state.tiles
      .filter((t) => t.f && isWord(t))
      .map((t) => ({ t, ...sizeOf(t) }))
      .sort((a, b) => {
        const ra = Math.round((a.t.y + a.h) / 40), rb = Math.round((b.t.y + b.h) / 40);
        return ra - rb || a.t.x - b.t.x;
      })
      .map(({ t }) => t.t.toUpperCase())
      .join(" ")
      .replace(/ (['!?-])/g, (m, p) => (p === "-" ? "" : p)) // glue endings onto words
      .replace(/-/g, "");
  }
  async function savePicture() {
    if (!state.tiles.some((t) => t.f && isWord(t))) { say("Your front page is empty! Add some words first."); return; }
    await document.fonts.ready;
    const canvas = renderFrame(2);
    canvas.toBlob(async (blob) => {
      const name = `daily-magnet-${todayKey()}.png`;
      const file = new File([blob], name, { type: "image/png" });
      if (navigator.canShare && navigator.canShare({ files: [file] }) && matchMedia("(pointer: coarse)").matches) {
        try { await navigator.share({ files: [file], title: "Daily Magnet" }); return; } catch { /* fall through */ }
      }
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = name;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 4000);
      say("Front page saved!");
    }, "image/png");
  }

  /* ---------- Share links ---------- */
  const b64url = (s) => btoa(unescape(encodeURIComponent(s))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  const unb64url = (s) => decodeURIComponent(escape(atob(s.replace(/-/g, "+").replace(/_/g, "/"))));
  function shareUrl() {
    const words = state.tiles.filter((t) => t.f && isWord(t)).map((t) => [t.t, t.s, t.c, t.x, t.y, t.r]);
    const payload = b64url(JSON.stringify({ v: 1, pg: state.page, w: words }));
    return location.href.split("#")[0] + "#p=" + payload;
  }
  async function share() {
    if (!state.tiles.some((t) => t.f && isWord(t))) { say("Your front page is empty! Add some words first."); return; }
    const url = shareUrl();
    const text = headlineText();
    if (navigator.share && matchMedia("(pointer: coarse)").matches) {
      try { await navigator.share({ title: "Daily Magnet", text, url }); return; } catch { /* fall through */ }
    }
    try {
      await navigator.clipboard.writeText(url);
      say("Link copied! Send it to your chommies");
    } catch {
      window.prompt("Copy this link:", url);
    }
  }
  function readSharedPage() {
    const m = location.hash.match(/^#p=([\w-]+)/);
    if (!m) return null;
    try {
      const data = JSON.parse(unb64url(m[1]));
      if (!Array.isArray(data.w)) return null;
      const sizes = ["xl", "l", "m", "s"], styles = ["", "shock", "hi", "inv"];
      return {
        page: data.pg === "white" ? "white" : "black",
        words: data.w
          .filter((w) => Array.isArray(w) && typeof w[0] === "string" && sizes.includes(w[1]) && styles.includes(w[2]))
          .slice(0, 80)
          .map(([t, s, c, x, y, r]) => ({ t: t.slice(0, 24), s, c, x: clamp(+x || 0, 0, 400), y: clamp(+y || 0, 0, 600), r: clamp(+r || 0, -8, 8) })),
      };
    } catch {
      return null;
    }
  }

  /* ---------- Toolbar ---------- */
  toolbar.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-action]");
    if (!btn) return;
    unlockAudio();
    const action = btn.dataset.action;
    if (action === "headline") {
      makeHeadline();
    } else if (action === "pack") {
      replaceLooseWith(buildPack((Math.random() * 2 ** 32) >>> 0));
      say("Fresh words, hot off the press!");
    } else if (action === "shuffle") {
      scatter(state.tiles.filter((t) => !t.f), { animate: true });
    } else if (action === "clear") {
      if (!state.tiles.some((t) => t.f)) { say("The page is already empty"); return; }
      clearPage();
    } else if (action === "save") {
      savePicture();
      return;
    } else if (action === "share") {
      share();
      return;
    }
    clack();
    save();
  });
  function removeTiles(tiles) {
    const gone = new Set(tiles.map((t) => t.id));
    for (const id of gone) { els.get(id).remove(); els.delete(id); }
    state.tiles = state.tiles.filter((t) => !gone.has(t.id));
  }
  /* Words on the page go back to the fridge; words the headline maker brought just disappear. */
  function clearPage({ keepPhoto = false } = {}) {
    removeTiles(state.tiles.filter((t) => t.f && t.auto));
    const back = state.tiles.filter((t) => t.f && !(keepPhoto && isPhoto(t)));
    scatter(back, { animate: true });
  }
  function replaceLooseWith(words, { animate = true } = {}) {
    removeTiles(state.tiles.filter((t) => !t.f && isWord(t)));
    const fresh = words.map((w) => newTile(w.t, w.s, w.c));
    state.tiles.push(...fresh);
    fresh.forEach(createEl);
    restack();
    // start them off-screen-ish at the top so they fly in
    if (animate) fresh.forEach((t) => { t.x = L.w / 2; t.y = -80; place(t); });
    void stage.offsetWidth;
    scatter(fresh, { animate });
  }

  /* ---------- Headline maker ---------- */
  const pick = (arr, used) => {
    const pool = arr.filter((w) => !used.has(w));
    const w = (pool.length ? pool : arr)[Math.floor(Math.random() * (pool.length || arr.length))];
    used.add(w);
    return w;
  };
  /* Fill a template like "^{interj} / {creature} *{pastT}" into rows of [word, style]. */
  function fillTemplate(tpl, used) {
    const B = window.HEADLINE_BITS;
    return tpl.split("/").map((row) =>
      row.trim().split(/\s+/).map((tok) => {
        const style = { "^": "shock", "*": "hi", "#": "inv" }[tok[0]] || "";
        if (style) tok = tok.slice(1);
        const word = tok.replace(/\{(\w+)\}/g, (m, k) => pick(B[k], used));
        return [word, style];
      }));
  }
  /* If the photo is on the page and a magnet at x would sit on it, move x past the photo. */
  function pastPhoto(x, y, w, h) {
    const ph = photoTile();
    if (!ph || !ph.f) return x;
    const p = sizeOf(ph);
    const overlaps = x < ph.x + p.w + 4 && x + w > ph.x - 4 && y < ph.y + p.h + 4 && y + h > ph.y - 4;
    return overlaps ? ph.x + p.w + 10 : x;
  }
  /* Lay out rows of new magnets on a frame zone, shrinking a row until it fits. */
  function layOut(rows, zoneName, sizes) {
    const z = FRAME_ZONES[zoneName];
    const gap = 8;
    const created = [];
    let rowIdx = 0;
    for (const row of rows) {
      if (rowIdx >= z.rules.length) break;
      const tiles = row.map(([t, c]) => newTile(t, sizes[0], c, { auto: true, f: true }));
      state.tiles.push(...tiles);
      tiles.forEach(createEl);
      const width = () => tiles.reduce((s, t) => s + sizeOf(t).w, 0) + gap * (tiles.length - 1);
      for (const size of sizes.slice(1)) {
        if (width() <= z.w - 4) break;
        tiles.forEach((t) => setSize(t, size));
      }
      let x = z.x + 2 + Math.random() * 10;
      for (const t of tiles) {
        const { w, h } = sizeOf(t);
        t.y = z.rules[rowIdx] - h - 1;
        const nx = pastPhoto(x, t.y, w, h);
        if (nx + w <= z.x + z.w) x = nx; // only dodge the photo if the word still fits
        t.x = Math.round(x);
        t.r = +(Math.random() * 4 - 2).toFixed(1);
        x += w + gap;
      }
      created.push(...tiles);
      rowIdx++;
    }
    return created;
  }
  /* Sub-headline words flow across the small lines, wrapping as needed. */
  function flowSub(words) {
    const z = FRAME_ZONES.sub;
    const tiles = words.map(([t, c]) => newTile(t, "s", c, { auto: true, f: true }));
    state.tiles.push(...tiles);
    tiles.forEach(createEl);
    let row = 0, x = z.x + 2;
    for (const t of tiles) {
      const { w, h } = sizeOf(t);
      for (let guard = 0; guard < 6 && row < z.rules.length; guard++) {
        x = pastPhoto(x, z.rules[row] - h - 1, w, h);
        if (x + w <= z.x + z.w) break;
        row++; x = z.x + 2;
      }
      if (row >= z.rules.length) { removeTiles([t]); continue; }
      t.x = Math.round(x);
      t.y = z.rules[row] - h - 1;
      t.r = +(Math.random() * 4 - 2).toFixed(1);
      x += w + 6;
    }
    return tiles.filter((t) => els.has(t.id));
  }
  function composePage(head, sub, { otherSubs = [] } = {}) {
    const created = layOut(head, "head", ["xl", "l", "m"]);
    // If a sub-headline doesn't fit in full (say, next to the photo), try another rather than cut it off.
    for (const words of [sub, ...otherSubs]) {
      const subTiles = flowSub(words);
      if (subTiles.length === words.length) { created.push(...subTiles); break; }
      removeTiles(subTiles);
    }
    restack();
    return created;
  }
  function makeHeadline() {
    clearPage({ keepPhoto: true });
    const used = new Set();
    const T = window.HEADLINE_TEMPLATES;
    const head = fillTemplate(T.head[Math.floor(Math.random() * T.head.length)], used);
    const subs = T.sub.slice().sort(() => Math.random() - 0.5).slice(0, 6).map((tpl) => fillTemplate(tpl, used).flat());
    const created = composePage(head, subs[0], { otherSubs: subs.slice(1) });
    // drop them in from above the frame
    const final = created.map((t) => ({ t, x: t.x, y: t.y }));
    created.forEach((t) => { t.y = t.y - 260 - Math.random() * 120; place(t); });
    void stage.offsetWidth;
    final.forEach(({ t, x, y }) => { t.x = x; t.y = y; });
    fly(created);
    created.forEach(place);
  }

  /* ---------- Persistence ---------- */
  let saveTimer;
  function save() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => {
      state.layout = layoutKey;
      try {
        localStorage.setItem(STORE_KEY, JSON.stringify(state));
      } catch {
        if (state.photo) {
          try {
            localStorage.setItem(STORE_KEY, JSON.stringify({ ...state, photo: null }));
            say("Your photo is too big to remember next time");
          } catch { /* storage unavailable */ }
        }
      }
    }, 250);
  }
  function load() {
    try {
      const raw = localStorage.getItem(STORE_KEY);
      if (!raw) return false;
      const s = JSON.parse(raw);
      if (!Array.isArray(s.tiles)) return false;
      state = { ...state, ...s };
      return true;
    } catch {
      return false;
    }
  }

  /* ---------- Layout ---------- */
  function applyLayout() {
    const port = innerWidth < innerHeight * 0.85;
    const key = port ? "port" : "land";
    const changed = key !== layoutKey;
    layoutKey = key;
    L = LAYOUTS[key];
    scale = port ? Math.min(innerWidth / L.w, 1.15) : Math.min(innerWidth / L.w, innerHeight / L.h);
    document.body.classList.toggle("portrait", port);
    document.body.classList.toggle("landscape", !port);
    stage.style.width = L.w + "px";
    stage.style.height = L.h + "px";
    stage.style.transform = `scale(${scale})`;
    viewport.style.width = L.w * scale + "px";
    viewport.style.height = L.h * scale + "px";
    frame.style.left = L.frame.x + "px";
    frame.style.top = L.frame.y + "px";
    toolbar.style.left = L.toolbar.x + "px";
    toolbar.style.top = L.toolbar.y + "px";
    toolbar.style.width = L.toolbar.w + "px";
    return changed;
  }
  function drawRules() {
    for (const [name, z] of Object.entries(FRAME_ZONES)) {
      const el = document.getElementById("zone-" + name);
      Object.assign(el.style, { left: z.x + "px", top: z.y + "px", width: z.w + "px", height: z.h + "px" });
      for (const r of z.rules) {
        const line = document.createElement("div");
        line.className = "rule";
        line.style.top = r - z.y + "px";
        el.appendChild(line);
      }
    }
  }

  /* ---------- Start up ---------- */
  async function start() {
    stage.style.opacity = "0";
    $("#dateText").textContent = frameDate();
    drawRules();
    applyLayout();

    // Wait (briefly) for the fonts so magnets are measured at their real size.
    await Promise.race([
      Promise.all(["46px Anton", "700 18px Oswald"].map((f) => document.fonts.load(f))),
      new Promise((r) => setTimeout(r, 2500)),
    ]).catch(() => {});

    const today = todayKey();
    const hadSave = load();
    const shared = readSharedPage();

    if (!hadSave) {
      // First visit: today's words plus a starter front page (unless a shared page is coming).
      state.day = today;
      state.tiles = [newTile("photo", "photo", "", { kind: "photo" })];
      const loose = buildPack(hashStr(today)).map((w) => newTile(w.t, w.s, w.c));
      state.tiles.push(...loose);
      renderAll();
      if (!shared) {
        const st = window.STARTER_PAGE;
        composePage(st.head, st.sub).forEach((t) => { delete t.auto; place(t); });
      }
      scatter(state.tiles.filter((t) => !t.f));
    } else {
      renderAll();
      if ((state.v || 1) < STATE_VERSION) {
        // Older saves: re-seat page words on the current lines (sizes may have changed).
        reseatPage();
        state.tiles.forEach(place);
        scatter(state.tiles.filter((t) => !t.f)); // fridge words grew, so spread them out again
        state.v = STATE_VERSION;
      }
      if (!photoTile()) {
        const ph = newTile("photo", "photo", "", { kind: "photo" });
        state.tiles.unshift(ph);
        createEl(ph);
        scatter([ph]);
        restack();
      }
      if (state.day !== today) {
        state.day = today;
        replaceLooseWith(buildPack(hashStr(today)), { animate: false });
      } else if (state.layout !== layoutKey) {
        scatter(state.tiles.filter((t) => !t.f));
      }
    }

    if (shared) {
      // Someone sent a front page: show theirs, and put the current page's words back on the fridge.
      removeTiles(state.tiles.filter((t) => t.f && t.auto));
      const mine = state.tiles.filter((t) => t.f && isWord(t));
      state.page = shared.page;
      const theirs = shared.words.map((w) => Object.assign(newTile(w.t, w.s, w.c), { f: true, x: w.x, y: w.y, r: w.r }));
      state.tiles.push(...theirs);
      theirs.forEach(createEl);
      theirs.forEach(place);
      restack();
      scatter(mine);
      history.replaceState(null, "", location.href.split("#")[0]);
      setTimeout(() => say("Someone sent you a front page!"), 400);
    }

    applyPage();
    applySound();
    applyLines();
    await showPhoto();
    save();
    stage.style.transition = "opacity .3s";
    stage.style.opacity = "1";
  }

  let resizeTimer;
  addEventListener("resize", () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      if (applyLayout()) { scatter(state.tiles.filter((t) => !t.f)); save(); }
    }, 80);
  });

  start();
})();
