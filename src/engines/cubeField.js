/**
 * Chande Slats + Mosaic 2D WebGL Shader Engine
 * Ported faithfully from chande-field.js + tuned chande-settings.js preset:
 * - Slats column ramp ("Radioactive" palette) with harmonic pluck + staggered queue
 * - Mosaic rounded bricks, hairline gaps, top-left bevel highlight, central circular stud
 * - Pointer "scatter" / "drift" hover displacing whole bricks into neighboring cells + auto bg reveal
 * - Grouped WebGL viewport/scissor compositor with LRU context budgeting (MAX_LIVE)
 */

const WEBKIT =
  /^((?!chrome|chromium|android|edg).)*safari/i.test(navigator.userAgent) ||
  /iP(hone|ad|od)/.test(navigator.userAgent);

const CONFIG = {
  colors: ['#000000', '#0f6b2a', '#5cf11e', '#e9ffd1'],
  columns: 4,
  lineOffset: 0.06,
  lineOrder: 0,
  softness: 0.55,
  mosaic: true,
  tiles: 40,
  gap: 0.01,
  corners: 0.24,
  bevel: 0.32,
  studs: 0.56,
  contrast: 1.06,
  saturation: 1.08,
  vignette: 0.18,
  grain: 0.04,
  grainSize: 1.4,
  loop: 3,
  pauseOnSwap: false,
  fps: 60,
  maxDpr: 2,
  hover: true,
  hoverPreset: 'drift',
  hoverMode: 'scatter',
  hoverRipple: 3,
  hoverRadius: 7,
  hoverShrink: 0,
  hoverPush: 1,
  hoverWarp: 0.4,
  hoverGlow: 0.1,
  hoverGapAuto: true,
  imgTiles: true,
  hoverGapColor: '#ffffff',
  hoverFlat: 1,
  hoverEase: 0.15
};

const DEFAULTS = structuredClone(CONFIG);
const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
const finePointer = window.matchMedia('(pointer: fine)');
const narrowViewport = window.matchMedia('(max-width: 899px)');

const HOVER_PRESETS = {
  lens: {
    hoverMode: 'push',
    hoverRadius: 6,
    hoverShrink: 0.45,
    hoverPush: 0.9,
    hoverWarp: 1.6,
    hoverGlow: 0.25,
    hoverFlat: 1,
    hoverEase: 0.18
  },
  scatter: {
    hoverMode: 'push',
    hoverRadius: 8,
    hoverShrink: 0.8,
    hoverPush: 1,
    hoverWarp: 0,
    hoverGlow: 0,
    hoverFlat: 1,
    hoverEase: 0.12
  },
  magnet: {
    hoverMode: 'push',
    hoverRadius: 6,
    hoverShrink: 0.3,
    hoverPush: -1,
    hoverWarp: -1.2,
    hoverGlow: 0.35,
    hoverFlat: 1,
    hoverEase: 0.2
  },
  drift: {
    hoverMode: 'scatter',
    hoverRadius: 7,
    hoverShrink: 0,
    hoverPush: 1,
    hoverWarp: 0.4,
    hoverGlow: 0.1,
    hoverFlat: 1,
    hoverEase: 0.15
  },
  ripple: {
    hoverMode: 'ripple',
    hoverRipple: 3,
    hoverRadius: 10,
    hoverShrink: 0.6,
    hoverPush: 0.5,
    hoverWarp: 0.6,
    hoverGlow: 0.2,
    hoverFlat: 1,
    hoverEase: 0.15
  }
};

function applyHoverPreset(name) {
  const p = HOVER_PRESETS[name];
  if (!p) return;
  Object.assign(CONFIG, p);
  CONFIG.hoverPreset = name;
}

const VERT = `
attribute vec2 aPosition;
varying vec2 vUv;
void main() {
  vUv = aPosition * 0.5 + 0.5;
  gl_Position = vec4(aPosition, 0.0, 1.0);
}`;

const FRAG = `
precision highp float;
#define TAU 6.2831853071795864
varying vec2 vUv;
uniform vec2 uResolution;
uniform vec3 uColors[4];
uniform float uPhase;
uniform float uLineCount;
uniform float uLineOffset;
uniform float uLineOrder;
uniform float uSoftness;
uniform float uMosaicOn;
uniform float uMosaicDetail;
uniform float uMosaicGap;
uniform float uMosaicCorners;
uniform float uMosaicBevel;
uniform float uMosaicStuds;
uniform float uContrast;
uniform float uSaturation;
uniform float uVignette;
uniform float uGrainAmount;
uniform float uGrainSize;
uniform float uFlip;
uniform vec2 uMouse;
uniform float uHover;
uniform float uHoverRadius;
uniform float uHoverShrink;
uniform float uHoverPush;
uniform float uHoverWarp;
uniform float uHoverGlow;
uniform vec3 uHoverGap;
uniform float uHoverFlat;
uniform vec2 uPad;
uniform float uHoverMode;
uniform float uHoverTime;
uniform float uIntro;

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
}

vec3 rampColor(float t) {
  float s = clamp(t, 0.0, 1.0) * 3.0;
  vec3 c = uColors[0];
  for (int i = 0; i < 3; i++) {
    float w = clamp(s - float(i), 0.0, 1.0);
    float aa = clamp(RAMP_AA(s) * 0.5, 0.0004, 0.5);
    float crisp = smoothstep(0.5 - aa, 0.5 + aa, w);
    c = mix(c, uColors[i + 1], mix(crisp, smoothstep(0.0, 1.0, w), uSoftness));
  }
  return c;
}

float lineQueue(float line, float count) {
  float centre = (count - 1.0) * 0.5;
  float fromCentre = abs(line - centre) / max(centre, 1.0);
  if (uLineOrder < 0.5) return fromCentre;
  if (uLineOrder < 1.5) return line / max(count - 1.0, 1.0);
  if (uLineOrder < 2.5) return mod(line, 2.0);
  if (uLineOrder < 3.5) return 1.0 - fromCentre;
  return hash(vec2(line, 7.0));
}

float slatPluck(float t) {
  float s = -0.2132;
  s += 0.2610 * cos(TAU * t + 1.242);
  s += 0.0920 * cos(TAU * 2.0 * t + 0.114);
  s += 0.0384 * cos(TAU * 3.0 * t - 0.549);
  s += 0.0202 * cos(TAU * 4.0 * t - 1.081);
  s += 0.0106 * cos(TAU * 5.0 * t - 1.681);
  s += 0.0046 * cos(TAU * 6.0 * t - 2.294);
  return s;
}

vec3 shadeAt(vec2 uv) {
  float column = floor(uv.x * uLineCount);
  float queue = lineQueue(column, uLineCount);
  float f = fract(uv.y + slatPluck(uPhase - queue * uLineOffset));
  return rampColor(fract(f));
}

vec3 saturate3(vec3 color, float amount) {
  float grey = dot(color, vec3(0.2126, 0.7152, 0.0722));
  return mix(vec3(grey), color, amount);
}

float brickAt(vec2 g, vec2 c, vec2 grid, float scatter, out vec3 lit, out float infl) {
  vec2 cellUv = (c + 0.5) / grid;
  vec2 dCells = (cellUv - uMouse) * grid;
  float dist = length(dCells);
  infl = uHover * (1.0 - smoothstep(0.0, uHoverRadius, dist));
  infl *= infl * (3.0 - 2.0 * infl);
  if (uHoverMode > 0.5 && uHoverMode < 1.5) {
    float wave = 0.5 + 0.5 * sin(dist * 1.1 - uHoverTime * 5.0);
    infl *= mix(0.15, 1.0, wave);
  }
  vec2 away = dist > 1e-4 ? dCells / dist : vec2(0.0);
  vec3 tint = shadeAt(cellUv - away / grid * infl * uHoverWarp);

  float extent = (0.5 - uMosaicGap * 0.5) * (1.0 - uHoverShrink * infl);
  if (uIntro < 0.999) {
    float seed = fract(sin(dot(c, vec2(12.9898, 78.233))) * 43758.5453);
    float order = (c.y / max(grid.y, 1.0)) * 0.6 + seed * 0.4;
    float ik = clamp((uIntro * 1.35 - order) / 0.35, 0.0, 1.0);
    extent *= ik * ik * (3.0 - 2.0 * ik);
  }
  vec2 local = g - (c + 0.5);
  if (scatter > 0.5) {
    local -= away * clamp(uHoverPush * infl, 0.0, 1.0) * 0.9;
  } else {
    float room = 0.5 - extent;
    local -= clamp(away * room * uHoverPush * infl, -room, room);
  }
  float radius = uMosaicCorners * extent;
  vec2 corner = max(abs(local) - (extent - radius), 0.0);
  float brickDistance = length(corner) - radius;
  float edgeAA = max(grid.x / max(uResolution.x, 1.0), 0.0008);
  float brick = 1.0 - smoothstep(-edgeAA, edgeAA, brickDistance);

  vec2 key = normalize(vec2(-0.7, 0.7));
  vec2 slope = local / max(extent, 0.001);
  float rim = smoothstep(0.25, 1.0, max(abs(slope.x), abs(slope.y)));
  float flatK = 1.0 - uHoverFlat * infl;
  float relief = dot(normalize(slope + vec2(1e-5)), key) * rim * flatK;
  lit = tint * (1.0 + uMosaicBevel * relief) * (1.0 + uHoverGlow * infl);

  if (uMosaicStuds > 0.001) {
    float studRadius = uMosaicStuds * extent * 0.62;
    float studDistance = length(local) - studRadius;
    float stud = 1.0 - smoothstep(-edgeAA, edgeAA, studDistance);
    float studSlope = clamp(length(local) / max(studRadius, 0.001), 0.0, 1.0);
    float studRelief = dot(normalize(local + vec2(1e-5)), key) * studSlope * flatK;
    lit = mix(
      lit,
      tint * (1.0 + uMosaicBevel * (0.25 * flatK + studRelief)) * (1.0 + uHoverGlow * infl),
      stud
    );
  }
  return brick;
}

void main() {
  vec2 vu = vUv * (1.0 + 2.0 * uPad) - uPad;
  vec2 uv = vec2(vu.x, uFlip > 0.5 ? 1.0 - vu.y : vu.y);
  float inside = step(0.0, uv.x) * step(uv.x, 1.0) * step(0.0, uv.y) * step(uv.y, 1.0);
  float alpha = inside;
  float aspect = uResolution.x / max(uResolution.y, 1.0);
  vec2 centered = (uv - 0.5) * vec2(aspect, 1.0);
  float angle = uPhase * TAU;
  vec3 color;
  float reveal = 0.0;

  if (uMosaicOn > 0.5) {
    vec2 grid = vec2(uMosaicDetail, max(1.0, floor(uMosaicDetail / max(aspect, 0.001) + 0.5)));
    vec2 g = uv * grid;
    vec2 cell = floor(g);
    vec3 lit;
    float infl;
    float brick = brickAt(g, cell, grid, 0.0, lit, infl) * inside;
    float inflMax = infl * inside;

    if (uHoverMode > 1.5 && uHover > 0.001) {
      float dc = length(((cell + 0.5) / grid - uMouse) * grid);
      if (dc < uHoverRadius + 2.0) {
        float best = -1.0;
        vec3 bestLit = vec3(0.0);
        float bestBrick = 0.0;
        for (int j = -1; j <= 1; j++) {
          for (int i = -1; i <= 1; i++) {
            vec2 nc = cell + vec2(float(i), float(j));
            if (nc.x < 0.0 || nc.y < 0.0 || nc.x > grid.x - 1.0 || nc.y > grid.y - 1.0) continue;
            vec3 l;
            float f;
            float b = brickAt(g, nc, grid, 1.0, l, f);
            inflMax = max(inflMax, f);
            float score = b * 10.0 + f;
            if (b > 0.001 && score > best) {
              best = score;
              bestLit = l;
              bestBrick = b;
            }
          }
        }
        lit = bestLit;
        brick = bestBrick;
      }
    }

    color = mix(rampColor(0.0) * 0.3, clamp(lit, 0.0, 1.0), brick);
    if (uIntro < 0.999) alpha *= mix(brick, 1.0, smoothstep(0.85, 1.0, uIntro));
    reveal = (1.0 - brick) * smoothstep(0.0, 0.15, inflMax) * inside;
    if (inside < 0.5) {
      color = clamp(lit, 0.0, 1.0);
      alpha = brick;
    }
  } else {
    color = shadeAt(uv);
  }

  color = clamp((color - 0.5) * uContrast + 0.5, 0.0, 1.0);
  color = clamp(saturate3(color, uSaturation), 0.0, 1.0);
  float edge = length(centered * vec2(1.0 / max(aspect, 0.001), 1.0)) * 1.35;
  color *= mix(1.0, smoothstep(1.15, 0.25, edge), uVignette);
  vec2 grainCell = floor(gl_FragCoord.xy / max(uGrainSize, 0.25));
  float grain = hash(grainCell + vec2(sin(angle) * 37.0, cos(angle) * 61.0)) - 0.5;
  color = clamp(color + grain * uGrainAmount, 0.0, 1.0);
  color = mix(color, uHoverGap, reveal);
  gl_FragColor = vec4(color * alpha, alpha);
}`;

const UNIFORMS = [
  'uResolution', 'uPhase', 'uLineCount', 'uLineOffset', 'uLineOrder', 'uSoftness',
  'uMosaicOn', 'uMosaicDetail', 'uMosaicGap', 'uMosaicCorners', 'uMosaicBevel',
  'uMosaicStuds', 'uContrast', 'uSaturation', 'uVignette', 'uGrainAmount', 'uGrainSize',
  'uFlip', 'uMouse', 'uHover', 'uHoverRadius', 'uHoverShrink', 'uHoverPush',
  'uHoverWarp', 'uHoverGlow', 'uHoverGap', 'uHoverFlat', 'uHoverMode',
  'uHoverTime', 'uPad', 'uIntro'
];

const hexToRgb = (hex) => {
  const n = parseInt(String(hex).replace('#', ''), 16) || 0;
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
};

const clock = { phase: 0, holds: 0, parked: false, waiters: [], t: 0 };
const intro = { v: 1, t0: 0, dur: 0 };

function createRenderer(canvas) {
  const gl = canvas.getContext('webgl', { alpha: true, antialias: false, powerPreference: 'low-power' });
  if (!gl) return null;
  const deriv = !!gl.getExtension('OES_standard_derivatives');
  const prelude = deriv
    ? '#extension GL_OES_standard_derivatives : enable\n#define RAMP_AA(v) fwidth(v)\n'
    : '#define RAMP_AA(v) 0.004\n';

  const sh = (type, src) => {
    const s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
    return s;
  };

  const prog = gl.createProgram();
  gl.attachShader(prog, sh(gl.VERTEX_SHADER, VERT));
  gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, prelude + FRAG));
  gl.bindAttribLocation(prog, 0, 'aPosition');
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));

  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.useProgram(prog);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

  const u = {};
  UNIFORMS.forEach((n) => (u[n] = gl.getUniformLocation(prog, n)));
  const uColors = [0, 1, 2, 3].map((i) => gl.getUniformLocation(prog, `uColors[${i}]`));

  gl.enable(gl.SCISSOR_TEST);
  gl.clearColor(0, 0, 0, 0);

  return {
    begin(w, h) {
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      gl.scissor(0, 0, w, h);
      gl.clear(gl.COLOR_BUFFER_BIT);
    },
    draw(x, y, w, h, phase, o, pixelScale, flip, mouse = null, pad = 0) {
      const gy = canvas.height - y - h;
      gl.viewport(x - pad, gy - pad, w + 2 * pad, h + 2 * pad);
      gl.scissor(x - pad, gy - pad, w + 2 * pad, h + 2 * pad);
      gl.uniform2f(u.uPad, pad / w, pad / h);
      gl.uniform1f(u.uIntro, intro.v);
      gl.uniform1f(u.uFlip, flip ? 1 : 0);
      gl.uniform2f(u.uMouse, mouse ? mouse.x : -9, mouse ? mouse.y : -9);
      gl.uniform1f(u.uHover, mouse ? mouse.on : 0);
      gl.uniform1f(u.uHoverRadius, o.hoverRadius);
      gl.uniform1f(u.uHoverShrink, o.hoverShrink);
      gl.uniform1f(u.uHoverPush, o.hoverPush);
      gl.uniform1f(u.uHoverWarp, o.hoverWarp);
      gl.uniform1f(u.uHoverGlow, o.hoverGlow);
      gl.uniform3fv(u.uHoverGap, o.hoverGapRGB || hexToRgb(o.hoverGapColor));
      gl.uniform1f(u.uHoverFlat, o.hoverFlat);
      gl.uniform1f(u.uHoverMode, { ripple: 1, scatter: 2 }[o.hoverMode] || 0);
      gl.uniform1f(u.uHoverTime, ((performance.now() / 1000) * o.hoverRipple) % 1000);
      o.colors.forEach((c, i) => gl.uniform3fv(uColors[i], hexToRgb(c)));
      gl.uniform2f(u.uResolution, w, h);
      gl.uniform1f(u.uPhase, phase);
      gl.uniform1f(u.uLineCount, o.columns);
      gl.uniform1f(u.uLineOffset, o.lineOffset);
      gl.uniform1f(u.uLineOrder, o.lineOrder);
      gl.uniform1f(u.uSoftness, o.softness);
      gl.uniform1f(u.uMosaicOn, o.mosaic ? 1 : 0);
      gl.uniform1f(u.uMosaicDetail, o.tiles);
      gl.uniform1f(u.uMosaicGap, o.gap);
      gl.uniform1f(u.uMosaicCorners, o.corners);
      gl.uniform1f(u.uMosaicBevel, o.bevel);
      gl.uniform1f(u.uMosaicStuds, o.studs);
      gl.uniform1f(u.uContrast, o.contrast);
      gl.uniform1f(u.uSaturation, o.saturation);
      gl.uniform1f(u.uVignette, o.vignette);
      gl.uniform1f(u.uGrainAmount, o.grain);
      gl.uniform1f(u.uGrainSize, o.grainSize * pixelScale);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    dispose() {
      gl.deleteBuffer(buf);
      gl.deleteProgram(prog);
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    }
  };
}

const groups = new Set();
let io = null;
let ro = null;
let raf = 0;
let last = 0;
let frameScale = 1;
let warmTimer = 0;

function regionOptions(el, regionW = 0) {
  const d = el.dataset;
  let tiles = +d.fieldTiles || 0;
  if (!tiles) {
    if (!narrowViewport.matches && regionW > 20) {
      const halfVw = Math.max(450, document.documentElement.clientWidth * 0.5);
      tiles = Math.max(4, Math.round((regionW / halfVw) * CONFIG.tiles));
    } else {
      tiles = CONFIG.tiles;
    }
  }
  return {
    ...CONFIG,
    columns: +d.fieldCols || CONFIG.columns,
    tiles
  };
}

function playIntro(ms = 1400) {
  intro.v = 0;
  intro.t0 = performance.now();
  intro.dur = Math.max(1, ms);
  kick();
}

function stepIntro(now) {
  if (!intro.dur) return;
  intro.v = Math.min(1, (now - intro.t0) / intro.dur);
  if (intro.v >= 1) intro.dur = 0;
}

function settleWaiters() {
  clock.waiters.splice(0).forEach((fn) => fn());
}

function advance(now) {
  const dt = clock.t ? Math.min(0.1, (now - clock.t) / 1000) : 0;
  clock.t = now;
  if (clock.parked) return;
  const next = clock.phase + dt / Math.max(0.5, CONFIG.loop);
  if (next < 1) {
    clock.phase = next;
    return;
  }
  clock.phase = clock.holds > 0 ? 0 : next % 1;
  if (clock.holds > 0) {
    clock.parked = true;
    settleWaiters();
  }
}

function park() {
  clock.holds++;
  if (clock.parked) return Promise.resolve();
  const anyVisible = [...groups].some((g) => g.visible && g.r);
  if (!anyVisible || reduced.matches) {
    clock.phase = 0;
    clock.parked = true;
    return Promise.resolve();
  }
  kick();
  return new Promise((res) => clock.waiters.push(res));
}

function release() {
  clock.holds = Math.max(0, clock.holds - 1);
  if (clock.holds === 0 && clock.parked) {
    clock.parked = false;
    clock.t = 0;
    kick();
  }
}

function padFor(g) {
  if (g.root.hasAttribute('data-field-root') || !finePointer.matches) return 0;
  const cw = g.root.clientWidth;
  if (cw < 2) return 0;
  return Math.ceil(cw / Math.max(1, regionOptions(g.root).tiles)) + 2;
}

function measure(g) {
  if (!g.root.isConnected || !g.root.getClientRects().length) {
    g.cssW = 0;
    g.cssH = 0;
    return;
  }
  const rr = g.root.getBoundingClientRect();
  const p = padFor(g);
  if (p !== g.pad) {
    g.pad = p;
    Object.assign(
      g.canvas.style,
      p
        ? { inset: `-${p}px`, width: `calc(100% + ${2 * p}px)`, height: `calc(100% + ${2 * p}px)` }
        : { inset: '', width: '', height: '' }
    );
    g.root.style.overflow = p ? 'visible' : '';
  }
  g.regions.forEach((rg) => {
    const r = rg.el.getBoundingClientRect();
    rg.x = r.left - rr.left + p;
    rg.y = r.top - rr.top + p;
    rg.w = r.width;
    rg.h = r.height;
  });
  g.cssW = g.root.clientWidth + 2 * p;
  g.cssH = g.root.clientHeight + 2 * p;
}

function bgBehind(g, rg) {
  let el = (g.root.hasAttribute('data-field-root') ? rg.el : g.root).parentElement;
  while (el) {
    const m = getComputedStyle(el).backgroundColor.match(/[\d.]+/g);
    if (m && (m.length < 4 || +m[3] > 0.5)) return [+m[0] / 255, +m[1] / 255, +m[2] / 255];
    el = el.parentElement;
  }
  return null;
}

function easeMouse(rg) {
  const t = rg.target;
  if (!t || !CONFIG.hover) return null;
  const m = (rg.m ||= { x: t.x, y: t.y, on: 0 });
  const k = 1 - Math.pow(1 - Math.min(CONFIG.hoverEase, 0.999), frameScale);
  const kp = 1 - Math.pow(1 - Math.min(CONFIG.hoverEase * 1.6, 0.999), frameScale);
  m.x += (t.x - m.x) * kp;
  m.y += (t.y - m.y) * kp;
  m.on += (t.on - m.on) * k;
  if (t.on === 0 && m.on < 0.003) {
    rg.m = null;
    rg.target = null;
    return null;
  }
  return m;
}

function flipped(el) {
  return el.dataset.fieldFlip === 'y' || (el.dataset.fieldFlipNarrow === 'y' && narrowViewport.matches);
}

function drawGroup(g) {
  if (!g.r || g.cssW < 2 || g.cssH < 2) return;
  const dpr = Math.min(
    window.devicePixelRatio || 1,
    WEBKIT ? 1 : CONFIG.maxDpr,
    Math.sqrt((WEBKIT ? 2e6 : 3.2e6) / Math.max(1, g.cssW * g.cssH))
  );
  g.r.begin(Math.max(1, Math.round(g.cssW * dpr)), Math.max(1, Math.round(g.cssH * dpr)));
  const order = [...g.regions].sort((a, b) => (a.target ? 1 : 0) - (b.target ? 1 : 0));
  order.forEach((rg) => {
    if (rg.w < 1 || rg.h < 1) return;
    const inner = g.pad > 0;
    const x = inner ? Math.round(rg.x * dpr) : Math.floor(rg.x * dpr);
    const y = inner ? Math.round(rg.y * dpr) : Math.floor(rg.y * dpr);
    const w = Math.min(g.canvas.width, inner ? Math.floor((rg.x + rg.w) * dpr) : Math.ceil((rg.x + rg.w) * dpr)) - x;
    const h = Math.min(g.canvas.height, inner ? Math.floor((rg.y + rg.h) * dpr) : Math.ceil((rg.y + rg.h) * dpr)) - y;
    if (w < 1 || h < 1) return;
    const phase = (clock.phase + (+rg.el.dataset.fieldShift || 0)) % 1;
    const o = regionOptions(rg.el, rg.w);
    const mouse = easeMouse(rg);
    if (mouse && CONFIG.hoverGapAuto) o.hoverGapRGB = bgBehind(g, rg);
    const pad = mouse && o.hoverMode === 'scatter' ? Math.ceil(w / Math.max(1, o.tiles)) + 2 : 0;
    g.r.draw(x, y, w, h, phase, o, dpr, flipped(rg.el), mouse, pad);
  });
}

function onPointer(rg, e) {
  const r = rg.el.getBoundingClientRect();
  if (r.width < 1 || r.height < 1) return;
  const x = (e.clientX - r.left) / r.width;
  const yDom = (e.clientY - r.top) / r.height;
  const y = flipped(rg.el) ? yDom : 1 - yDom;
  rg.target = { x, y, on: 1 };
  kick();
}

function kick() {
  if (!raf) raf = requestAnimationFrame(loop);
}

function loop(t) {
  raf = 0;
  let any = false;
  const fps = CONFIG.fps;
  if (t - last >= 1000 / fps - 1) {
    frameScale = last ? Math.min(4, (t - last) / (1000 / 30)) : 1;
    last = t;
    advance(t);
    stepIntro(t);
    groups.forEach((g) => {
      if (!g.visible || !g.root.isConnected || !g.root.getClientRects().length) return;
      any = true;
      drawGroup(g);
    });
  } else {
    any = [...groups].some((g) => g.visible && g.root.isConnected && g.root.getClientRects().length);
  }
  if (!any && clock.waiters.length) {
    clock.phase = 0;
    clock.parked = true;
    settleWaiters();
  }
  if (any && !reduced.matches) raf = requestAnimationFrame(loop);
}

const MAX_LIVE = /Android/i.test(navigator.userAgent) ? 4 : 8;

function freeGroup(g) {
  g.r?.dispose();
  g.r = null;
  g.root.classList.remove('is-live');
  const c = g.canvas;
  g.canvas = c.cloneNode(false);
  c.remove();
}

function makeRoom(g, evict) {
  const live = [...groups].filter((x) => x.r && x !== g);
  while (live.length >= MAX_LIVE) {
    if (!evict) return false;
    const off = live
      .filter((x) => !x.visible || !x.root.getClientRects().length)
      .sort((a, b) => (a.seen || 0) - (b.seen || 0));
    if (!off.length) return false;
    freeGroup(off[0]);
    live.splice(live.indexOf(off[0]), 1);
  }
  return true;
}

function ensureRenderer(g, evict = true) {
  if (g.r || g.failed) return;
  if (!makeRoom(g, evict)) return;
  try {
    g.r = createRenderer(g.canvas);
  } catch (e) {
    console.warn('[cubeField] WebGL error:', e);
  }
  if (!g.r) {
    g.failed = true;
    return;
  }
  const cv = g.canvas;
  cv.addEventListener('webglcontextlost', () => g.canvas === cv && g.r && freeGroup(g), { once: true });
  if (g.root.hasAttribute('data-field-root')) g.root.prepend(g.canvas);
  else g.root.appendChild(g.canvas);
  g.root.classList.add('is-live');
}

function addGroup(root, regionEls) {
  if (root.__fieldGroup) return;
  const canvas = document.createElement('canvas');
  canvas.className = 'field__gl';
  canvas.setAttribute('aria-hidden', 'true');
  const g = { root, canvas, r: null, visible: false, pad: 0, regions: regionEls.map((el) => ({ el })) };
  root.__fieldGroup = g;
  groups.add(g);
  measure(g);
  io.observe(root);
  ro.observe(root);
  regionEls.forEach((el) => el !== root && ro.observe(el));
  if (!reduced.matches && finePointer.matches) {
    g.regions.forEach((rg) => {
      rg.onMove = (e) => onPointer(rg, e);
      rg.onLeave = () => {
        if (rg.target) rg.target.on = 0;
        kick();
      };
      rg.el.addEventListener('pointermove', rg.onMove, { passive: true });
      rg.el.addEventListener('pointerleave', rg.onLeave);
    });
  }
}

function pruneDisconnected() {
  groups.forEach((g) => {
    if (g.root.isConnected) return;
    io?.unobserve(g.root);
    ro?.unobserve(g.root);
    g.regions.forEach((rg) => {
      ro?.unobserve(rg.el);
      if (rg.onMove) rg.el.removeEventListener('pointermove', rg.onMove);
      if (rg.onLeave) rg.el.removeEventListener('pointerleave', rg.onLeave);
    });
    g.r?.dispose();
    g.canvas.remove();
    delete g.root.__fieldGroup;
    groups.delete(g);
  });
}

function prewarm() {
  if (warmTimer) return;
  const idle = window.requestIdleCallback || ((f) => setTimeout(() => f({ timeRemaining: () => 50 }), 200));
  const step = () => {
    warmTimer = 0;
    const g = [...groups].find((x) => !x.r && !x.failed && x.root.isConnected && x.root.getClientRects().length);
    if (!g) return;
    ensureRenderer(g, false);
    if (!g.r) return;
    measure(g);
    drawGroup(g);
    warmTimer = idle(step, { timeout: 3000 });
  };
  warmTimer = idle(step, { timeout: 3000 });
}

function mount(scope = document) {
  if (!io) {
    io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          const g = e.target.__fieldGroup;
          if (!g) return;
          g.visible = e.isIntersecting && !!g.root.getClientRects().length;
          g.seen = performance.now();
          if (g.visible) {
            ensureRenderer(g);
            measure(g);
            drawGroup(g);
            kick();
          }
        });
      },
      { rootMargin: '150px 0px' }
    );
    ro = new ResizeObserver((entries) => {
      const touched = new Set();
      entries.forEach((e) => {
        const el = e.target;
        const g = el.__fieldGroup || el.closest('[data-field-root]')?.__fieldGroup;
        if (g) touched.add(g);
      });
      touched.forEach((g) => {
        measure(g);
        if (g.visible) drawGroup(g);
      });
    });
  }

  const all = (sel) => [...(scope.matches?.(sel) ? [scope] : []), ...scope.querySelectorAll(sel)];
  all('[data-field-root]').forEach((root) => {
    const regions = [...root.querySelectorAll('[data-field]')];
    if (regions.length) addGroup(root, regions);
  });
  all('[data-field]').forEach((el) => {
    if (!el.closest('[data-field-root]')) addGroup(el, [el]);
  });
  prewarm();
}

function destroy(scope) {
  groups.forEach((g) => {
    if (scope && !scope.contains(g.root)) return;
    io?.unobserve(g.root);
    ro?.unobserve(g.root);
    g.regions.forEach((rg) => {
      ro?.unobserve(rg.el);
      if (rg.onMove) rg.el.removeEventListener('pointermove', rg.onMove);
      if (rg.onLeave) rg.el.removeEventListener('pointerleave', rg.onLeave);
    });
    g.r?.dispose();
    g.canvas.remove();
    g.root.classList.remove('is-live');
    delete g.root.__fieldGroup;
    groups.delete(g);
  });
}

function refresh() {
  pruneDisconnected();
  mount(document);
  groups.forEach((g) => {
    if (!g.root.isConnected || !g.root.getClientRects().length) {
      g.visible = false;
      return;
    }
    const r = g.root.getBoundingClientRect();
    g.visible = r.bottom > -150 && r.top < window.innerHeight + 150;
    if (g.visible) {
      ensureRenderer(g);
      measure(g);
      drawGroup(g);
    }
  });
  kick();
}

let refreshTargetsFn = () => refresh();

export function refreshCubeFields() {
  refreshTargetsFn();
}

export function initCubeFields() {
  clock.t = 0;
  mount(document);
  refresh();

  document.addEventListener('chande-hero:swap-end', release);
  document.addEventListener('visibilitychange', () => {
    clock.t = 0;
  });

  window.CHANDE_FIELD = {
    config: CONFIG,
    defaults: DEFAULTS,
    mount,
    destroy,
    refresh,
    park,
    release,
    applyHoverPreset,
    HOVER_PRESETS,
    playIntro
  };
}
