/**
 * Chande Reveal, Fuji Film & Scramble Engines
 * Ported faithfully from chande-reveal.js + chande-film.js + chande-scramble.js
 */

/* ---------------------------------------------------------- Reveal Config --- */
const REVEAL_CONFIG = {
  colors: ['#68f12b', '#f4f3eb', '#236c3c', '#c4ff6b', '#182220'],
  gap: 0.1,
  gapFalloff: 1,
  easing: 'power3',
  easeMode: 'inOut',
  speed: 0.4,
  duration: 790,
  coverHold: 0,
  carFit: 'scale',
  autoAngle: true,
  angle: 127,
  dither: true
};

const FILM_CONFIG = {
  enabled: true,
  strength: 0.47,
  contrast: 1.06,
  saturate: 0.9,
  brightness: 1.02,
  sepia: 0.12,
  hue: -8,
  grain: 0.1,
  grainScale: 1
};

const BASE_EASE = {
  linear: (t) => t,
  sine: (t) => 1 - Math.cos((t * Math.PI) / 2),
  power2: (t) => t * t,
  power3: (t) => t * t * t,
  power4: (t) => t * t * t * t,
  expo: (t) => (t <= 0 ? 0 : Math.pow(2, 10 * t - 10)),
  circ: (t) => 1 - Math.sqrt(1 - t * t),
  back: (t) => 2.70158 * t * t * t - 1.70158 * t * t
};

const clamp01 = (t) => (t < 0 ? 0 : t > 1 ? 1 : t);

function curve(t) {
  const x = clamp01(t);
  const f = BASE_EASE[REVEAL_CONFIG.easing] || BASE_EASE.power3;
  const mode = REVEAL_CONFIG.easeMode;
  if (mode === 'hold') return x >= 1 ? 1 : 0;
  if (REVEAL_CONFIG.easing === 'linear') return x;
  if (mode === 'in') return f(x);
  if (mode === 'out') return 1 - f(1 - x);
  return x < 0.5 ? f(2 * x) / 2 : 1 - f(2 - 2 * x) / 2;
}

export function revealTiming(nColors = REVEAL_CONFIG.colors.length) {
  const n = Math.max(0, nColors);
  const speed = Math.max(0.05, REVEAL_CONFIG.speed);
  const dur = REVEAL_CONFIG.duration / speed;
  const cum = [0];
  let gap = Math.max(0.05, REVEAL_CONFIG.gap);
  const falloff = Math.min(1, Math.max(0.2, REVEAL_CONFIG.gapFalloff));
  for (let j = 0; j < n; j++) {
    cum.push(cum[j] + Math.min(0.95, gap));
    gap *= falloff;
  }
  const tail = cum[n];
  const span = 1 + tail;
  const move = (dur * span) / 2;
  const legIn = move / span;
  const legOut = (move * tail) / span;
  const cover = Math.max(0, REVEAL_CONFIG.coverHold) / speed;
  const anim = legIn + cover + legOut;
  const T = { n, cum, tail, span, legIn, legOut, cover, anim };
  T.coverAt = coverTime(T);
  return T;
}

function headAt(T, local) {
  if (T.cover <= 0) return -1 + curve(local / T.anim) * T.span;
  if (local <= T.legIn) return -1 + curve(local / T.legIn);
  if (local <= T.legIn + T.cover) return 0;
  return curve((local - T.legIn - T.cover) / T.legOut) * T.tail;
}

function coverTime(T) {
  if (T.cover > 0) return T.legIn + T.cover / 2;
  let lo = 0;
  let hi = T.anim;
  for (let i = 0; i < 30; i++) {
    const mid = (lo + hi) / 2;
    if (headAt(T, mid) < 0) lo = mid;
    else hi = mid;
  }
  return hi;
}

function direction(W, H) {
  const deg = REVEAL_CONFIG.autoAngle ? 180 - (Math.atan2(H, W) * 180) / Math.PI : REVEAL_CONFIG.angle;
  const rad = (deg * Math.PI) / 180;
  return { x: Math.cos(rad), y: -Math.sin(rad) };
}

function legFor(dir, W, H) {
  const ax = Math.abs(dir.x);
  const ay = Math.abs(dir.y);
  const lx = ax > 1e-6 ? W / ax : Infinity;
  const ly = ay > 1e-6 ? H / ay : Infinity;
  return Math.min(lx, ly);
}

function cornerBlock(at, dir, W, H) {
  const leg = legFor(dir, W, H);
  const dx = dir.x * at * leg;
  const dy = dir.y * at * leg;
  let x0 = dx;
  let x1 = W + dx;
  if (dir.x <= 0) x1 = Math.max(x1, W);
  else x0 = Math.min(x0, 0);
  let y0 = dy;
  let y1 = H + dy;
  if (dir.y <= 0) y1 = Math.max(y1, H);
  else y0 = Math.min(y0, 0);
  return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
}

/* ---------------------------------------------------------- Bayer 16x16 --- */
const N = 16;
const BAYER16 = (() => {
  const build = (n) => {
    if (n === 1) return [[0]];
    const small = build(n / 2);
    const m = n / 2;
    const out = [];
    for (let y = 0; y < n; y++) {
      out[y] = [];
      for (let x = 0; x < n; x++) {
        const qx = Math.floor(x / m);
        const qy = Math.floor(y / m);
        const q = qy === 0 && qx === 0 ? 0 : qy === 0 && qx === 1 ? 2 : qy === 1 && qx === 0 ? 3 : 1;
        out[y][x] = small[y % m][x % m] * 4 + q;
      }
    }
    return out;
  };
  const m = build(N);
  const t = new Float32Array(N * N);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) t[y * N + x] = (m[y][x] + 0.5) / (N * N);
  return t;
})();

const ditherTiles = new Map();
function ditherTile(hex, levels) {
  const key = `${hex}/${levels}`;
  if (ditherTiles.has(key)) return ditherTiles.get(key);
  const c = document.createElement('canvas');
  c.width = c.height = N;
  const ctx = c.getContext('2d', { willReadFrequently: true });
  ctx.fillStyle = hex;
  ctx.fillRect(0, 0, N, N);
  const img = ctx.getImageData(0, 0, N, N);
  const d = img.data;
  const L = levels - 1;
  for (let i = 0, p = 0; i < d.length; i += 4, p++) {
    const off = (BAYER16[p] - 0.5) / L;
    for (let k = 0; k < 3; k++) {
      const v = Math.round((d[i + k] / 255 + off) * L) / L;
      d[i + k] = v <= 0 ? 0 : v >= 1 ? 255 : Math.round(v * 255);
    }
  }
  ctx.putImageData(img, 0, 0);
  ditherTiles.set(key, c);
  return c;
}

export function ditherCanvas(canvas, levels = 4) {
  if (!canvas || levels < 2) return canvas;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return canvas;
  const w = canvas.width;
  const h = canvas.height;
  if (!w || !h) return canvas;
  const img = ctx.getImageData(0, 0, w, h);
  const d = img.data;
  const L = levels - 1;
  for (let y = 0; y < h; y++) {
    const rowOff = (y & 15) * 16;
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      if (d[i + 3] === 0) continue;
      const off = (BAYER16[rowOff + (x & 15)] - 0.5) / L;
      for (let k = 0; k < 3; k++) {
        const v = Math.round((d[i + k] / 255 + off) * L) / L;
        d[i + k] = v <= 0 ? 0 : v >= 1 ? 255 : Math.round(v * 255);
      }
    }
  }
  ctx.putImageData(img, 0, 0);
  return canvas;
}

/* ----------------------------------------------------------- Fuji Film --- */
const filmK = () => Math.min(1, Math.max(0, FILM_CONFIG.strength ?? 1));
const filmMix = (v, base) => +(base + (v - base) * filmK()).toFixed(3);
const filmColorCSS = () =>
  `contrast(${filmMix(FILM_CONFIG.contrast, 1)}) saturate(${filmMix(FILM_CONFIG.saturate, 1)}) ` +
  `brightness(${filmMix(FILM_CONFIG.brightness, 1)}) sepia(${filmMix(FILM_CONFIG.sepia, 0)}) hue-rotate(${filmMix(FILM_CONFIG.hue, 0)}deg)`;

let grainCv = null;
let grainCvKey = '';
function getGrainCanvas() {
  const gr = Math.min(1, Math.max(0, FILM_CONFIG.grain * filmK()));
  const key = `${gr}`;
  if (grainCv && key === grainCvKey) return grainCv;
  const G = 128;
  grainCv = document.createElement('canvas');
  grainCv.width = grainCv.height = G;
  const g = grainCv.getContext('2d');
  const img = g.createImageData(G, G);
  const a = Math.round(gr * 255);
  for (let i = 0; i < img.data.length; i += 4) {
    const v = 128 + (Math.random() - 0.5) * 255;
    img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
    img.data[i + 3] = a;
  }
  g.putImageData(img, 0, 0);
  grainCvKey = key;
  return grainCv;
}

let filmScratch = null;
export function bakeFujiFilm(canvas, pxScale = 1) {
  if (!FILM_CONFIG.enabled || !canvas?.width || !canvas?.height) return canvas;
  try {
    const ctx = canvas.getContext('2d');
    if (!ctx) return canvas;
    const w = canvas.width;
    const h = canvas.height;
    if ('filter' in ctx) {
      filmScratch ||= document.createElement('canvas');
      filmScratch.width = w;
      filmScratch.height = h;
      const sx = filmScratch.getContext('2d');
      if (sx) {
        sx.drawImage(canvas, 0, 0);
        ctx.save();
        ctx.filter = filmColorCSS();
        ctx.drawImage(filmScratch, 0, 0);
        ctx.restore();
      }
      filmScratch.width = filmScratch.height = 1;
    }
    if (FILM_CONFIG.grain * filmK() > 0) {
      const pat = ctx.createPattern(getGrainCanvas(), 'repeat');
      const sc = pxScale * Math.max(0.5, FILM_CONFIG.grainScale || 1);
      pat?.setTransform?.(new DOMMatrix().scale(sc, sc));
      ctx.save();
      ctx.globalCompositeOperation = 'overlay';
      ctx.fillStyle = pat;
      ctx.fillRect(0, 0, w, h);
      ctx.restore();
    }
  } catch {
    // keep canvas clean on error
  }
  return canvas;
}

/* ----------------------------------------------------------- Draw Frame --- */
function sizeOf(src) {
  return [src.naturalWidth || src.width || 300, src.naturalHeight || src.height || 300];
}

function coverBox(src, W, H) {
  const [iw, ih] = sizeOf(src);
  const s = Math.max(W / iw, H / ih);
  return { w: iw * s, h: ih * s, x: (W - iw * s) / 2, y: (H - ih * s) / 2 };
}

function drawFrame(ctx, W, H, T, local, from, to, fills, fromLeft = false, smooth = false) {
  const head = headAt(T, local);
  const dir = direction(W, H);
  if (fromLeft) dir.x = -dir.x;
  ctx.clearRect(0, 0, W, H);
  ctx.imageSmoothingEnabled = true;
  if (from) {
    const b = coverBox(from, W, H);
    ctx.drawImage(from, b.x, b.y, b.w, b.h);
  }
  for (let k = 0; k < T.n; k++) {
    const at = head - T.cum[k];
    if (at <= -1) continue;
    const r = cornerBlock(at, dir, W, H);
    ctx.fillStyle = fills[k];
    ctx.fillRect(r.x, r.y, r.w, r.h);
  }
  const carAt = head - T.tail;
  if (carAt <= -1 || !to) return;
  const r = cornerBlock(carAt, dir, W, H);
  const left = Math.max(0, r.x);
  const top = Math.max(0, r.y);
  const vw = Math.min(W, r.x + r.w) - left;
  const vh = Math.min(H, r.y + r.h) - top;
  if (vw <= 0.5 || vh <= 0.5) return;
  ctx.save();
  ctx.beginPath();
  ctx.rect(left, top, vw, vh);
  ctx.clip();
  if (REVEAL_CONFIG.carFit === 'crop') {
    const b = coverBox(to, W, H);
    ctx.drawImage(to, b.x, b.y, b.w, b.h);
  } else {
    ctx.imageSmoothingEnabled = smooth;
    if (smooth) ctx.imageSmoothingQuality = 'high';
    const b = coverBox(to, vw, vh);
    ctx.drawImage(to, left + b.x, top + b.y, b.w, b.h);
  }
  ctx.restore();
}

export function playShapeReveal(
  box,
  { from = null, to, levels = 0, delay = 0, fromLeft = false, plain = false, smooth = plain, onCover = null, onDone = null } = {}
) {
  if (!box || !to) {
    return {
      finished: Promise.resolve(),
      timing: revealTiming(0),
      cancel() {}
    };
  }
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const colors = plain ? [] : REVEAL_CONFIG.colors;
  const T = revealTiming(colors.length);
  if (reduced) {
    onCover?.();
    onDone?.();
    return { finished: Promise.resolve(), timing: T, cancel() {} };
  }

  const [W0, H0] = sizeOf(to);
  const W = Math.max(box.clientWidth || W0, 64);
  const H = Math.max(box.clientHeight || H0, 64);
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(W);
  canvas.height = Math.round(H);
  canvas.setAttribute('aria-hidden', 'true');
  canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block;pointer-events:none;z-index:4';
  const ctx = canvas.getContext('2d');
  const fills = colors.map((hex) =>
    REVEAL_CONFIG.dither && levels >= 2 ? ctx.createPattern(ditherTile(hex, levels), 'repeat') : hex
  );

  let raf = 0;
  let done = false;
  let covered = false;
  let resolve;
  const finished = new Promise((res) => {
    resolve = res;
  });

  let elapsed = -Math.max(0, delay);
  let last = performance.now();
  const tick = (now) => {
    if (done) return;
    elapsed += Math.min(100, now - last);
    last = now;
    if (elapsed >= 0 && !canvas.isConnected) box.append(canvas);
    if (elapsed >= T.coverAt && !covered) {
      covered = true;
      onCover?.();
    }
    if (elapsed >= 0) drawFrame(ctx, canvas.width, canvas.height, T, Math.min(elapsed, T.anim), from, to, fills, fromLeft, smooth);
    if (elapsed >= T.anim) {
      done = true;
      onDone?.();
      resolve();
      requestAnimationFrame(() => canvas.remove());
      return;
    }
    raf = requestAnimationFrame(tick);
  };
  raf = requestAnimationFrame(tick);

  return {
    finished,
    canvas,
    timing: T,
    cancel() {
      if (done) return;
      done = true;
      cancelAnimationFrame(raf);
      canvas.remove();
      resolve();
    }
  };
}

/* ----------------------------------------------------- Scramble Hover FX --- */
const GLYPHS = '!<>-_\\/[]{}=+*^?#%&$01';
let scrambleMounted = false;

function textNodes(el) {
  const out = [];
  const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  while (w.nextNode()) if (w.currentNode.nodeValue.trim()) out.push(w.currentNode);
  return out;
}

export function scrambleText(el, delay = 0) {
  if (!el || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const old = el._scr;
  if (old && old.nodes.some((n) => !el.contains(n))) {
    cancelAnimationFrame(old.raf);
    if (old.lock) el.style.minWidth = old.lock.minWidth;
    el._scr = null;
  }
  if (!el._scr) el._scr = { nodes: textNodes(el) };
  const st = el._scr;
  st.orig = st.nodes.map((n) => n.nodeValue);
  const total = st.orig.reduce((a, t) => a + t.length, 0);
  if (!total) return;
  cancelAnimationFrame(st.raf);
  if (!st.lock) {
    const w = el.getBoundingClientRect().width;
    st.lock = { minWidth: el.style.minWidth };
    el.style.minWidth = `${w}px`;
  }
  const t0 = performance.now() + delay;
  const dur = 260 + total * 18;
  const tick = (now) => {
    const k = Math.max(0, (now - t0) / dur);
    let seen = 0;
    st.nodes.forEach((n, i) => {
      const src = st.orig[i];
      let out = '';
      for (let c = 0; c < src.length; c++, seen++) {
        const ch = src[c];
        out += ch === ' ' || seen < k * total ? ch : GLYPHS[(Math.random() * GLYPHS.length) | 0];
      }
      n.nodeValue = out;
    });
    if (k < 1) {
      st.raf = requestAnimationFrame(tick);
    } else {
      st.nodes.forEach((n, i) => (n.nodeValue = st.orig[i]));
      if (st.lock) el.style.minWidth = st.lock.minWidth;
      st.lock = null;
    }
  };
  if (delay <= 0) tick(performance.now());
  else st.raf = requestAnimationFrame(tick);
}

export function initScrambleDelegation() {
  if (scrambleMounted) return;
  scrambleMounted = true;
  document.addEventListener(
    'pointerover',
    (e) => {
      const el = e.target.closest?.('[data-scramble]');
      if (!el || el.contains(e.relatedTarget)) return;
      scrambleText(el);
    },
    { passive: true }
  );
  window.CHANDE_SCRAMBLE = { run: scrambleText };
}

window.CHANDE_REVEAL = {
  config: REVEAL_CONFIG,
  timing: revealTiming,
  play: playShapeReveal
};

window.CHANDE_FILM = {
  config: FILM_CONFIG,
  filterCSS: filmColorCSS,
  bake: bakeFujiFilm
};
