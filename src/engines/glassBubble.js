/**
 * Chande Liquid Glass Bubble + Refraction Lens Engine
 * Ported from chande-bubble.js with tuned settings from chande-settings.js:
 * - Ray-marched WebGL2 metaball film shader + SVG #cbubble-lens displacement map
 * - Active inside .hs-about .circles, .ab-circles, .ab-member (zoneOn: true)
 * - Supports lure() for magnetic attraction by rings/chips, and lead() for [data-bubble-logo]
 */

const CONFIG = {
  enabled: true,
  size: 6,
  trail: 24,
  follow: 0.14,
  blend: 11.5,
  speed: 2,
  shine: 0.25,
  rim: 0.5,
  iridescence: 1,
  intensity: 0.9,
  tint: '#ffffff',
  tintStrength: 0.23,
  colorA: '#d1d1d1',
  colorB: '#c2c2c2',
  fallbackOpacity: 0.63,
  filmDark: 0.75,
  refract: true,
  refraction: 80,
  dispersion: 0.5,
  lensScale: 0.92,
  frost: 0,
  maxDpr: 0.75,
  shrinkOn: true,
  shrinkFrom: '.hs-intro',
  shrinkScale: 0.5,
  hideIn: '.hs-land, .hs-poster, .cmenu, .g3',
  zoneOn: true,
  zoneSel: '.hs-about .circles, .ab-circles, .ab-member',
  zonePad: 24,
  hoverOn: true,
  hoverScale: 0.25,
  scale: 0.7,
  offsetX: 70,
  offsetY: 50,
  hoverSel: 'a, button, [role="button"], [role="tab"], .cl__cell--nav, label, select, input, textarea',
  hoverTitleSel: '.hs-about__roles li',
  hoverTitleScale: 0.15,
  hoverEyeSel: '.hs-intro__eye',
  hoverEyeScale: 0.5,
  push: true,
  pushReach: 1.6,
  pushForce: 3000,
  pushHit: 2.2,
  pushSpring: 26,
  pushDamping: 5,
  pushMax: 420,
  dent: true,
  dentSize: 0.7,
  dentDepth: 0.25,
  dentSoft: 0.9,
  dentSpring: 70,
  dentDamping: 12,
  logoWidth: 790,
  logoRound: 0.095,
  logoAngle: 0,
  logoDepth: 0.12,
  logoTurn: 0,
  logoSpinOn: false,
  logoSpin: 60,
  logoX: 0,
  logoY: -1,
  logoLight: 0.06,
  logoDispersion: false,
  logoShadow: 0,
  logoShadowBlur: 0.005,
  logoShadowX: -0.3,
  logoShadowY: -0.3
};

const MAX_TRAIL = 24;
const WEBKIT =
  /^((?!chrome|chromium|android|edg).)*safari/i.test(navigator.userAgent) ||
  /iP(hone|ad|od)/.test(navigator.userAgent);

const rgb = (hex) => {
  const n = parseInt(String(hex).replace('#', ''), 16) || 0;
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
};

const VERT = `#version 300 es
precision highp float;
layout(location = 0) in vec2 aPos;
void main() {
  gl_Position = vec4(aPos, 0.0, 1.0);
}`;

const FRAG = `#version 300 es
precision highp float;
out vec4 outColor;
uniform sampler2D uContent;
uniform vec2 uResolution;
uniform float uMaxX;
uniform float uDpr;
uniform float uTime;
uniform float uHasContent;
uniform int uCount;
uniform vec2 uTrail[${MAX_TRAIL}];
uniform float uBaseRadius;
uniform float uBlend;
uniform float uRefraction;
uniform float uDispersion;
uniform float uFrost;
uniform float uShine;
uniform float uRim;
uniform float uIridescence;
uniform float uIntensity;
uniform vec3 uTint;
uniform float uTintStrength;
uniform vec3 uColorA;
uniform vec3 uColorB;
uniform float uFallbackAlpha;
uniform float uFilmDark;
uniform vec4 uDent;
uniform float uDentSoft;
uniform float uShape;
uniform sampler2D uLogo;
uniform vec2 uLogoC;
uniform float uLogoW;
uniform vec4 uLogoMap;
uniform float uLogoR;
uniform vec2 uLogoRot;
uniform vec2 uLogoTurn;
uniform float uLogoH;
uniform float uVeil;
uniform vec4 uShadow;

const float EPS = 1e-4;
const int ITR = 16;

float rnd3D(vec3 p) {
  return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453123);
}

float noise3D(vec3 p) {
  vec3 i = floor(p);
  vec3 f = fract(p);
  float a000 = rnd3D(i);
  float a100 = rnd3D(i + vec3(1.0, 0.0, 0.0));
  float a010 = rnd3D(i + vec3(0.0, 1.0, 0.0));
  float a110 = rnd3D(i + vec3(1.0, 1.0, 0.0));
  float a001 = rnd3D(i + vec3(0.0, 0.0, 1.0));
  float a101 = rnd3D(i + vec3(1.0, 0.0, 1.0));
  float a011 = rnd3D(i + vec3(0.0, 1.0, 1.0));
  float a111 = rnd3D(i + vec3(1.0, 1.0, 1.0));
  vec3 u = f * f * (3.0 - 2.0 * f);
  float k0 = a000;
  float k1 = a100 - a000;
  float k2 = a010 - a000;
  float k3 = a001 - a000;
  float k4 = a000 - a100 - a010 + a110;
  float k5 = a000 - a010 - a001 + a011;
  float k6 = a000 - a100 - a001 + a101;
  float k7 = -a000 + a100 + a010 - a110 + a001 - a101 - a011 + a111;
  return k0 + k1 * u.x + k2 * u.y + k3 * u.z + k4 * u.x * u.y + k5 * u.y * u.z + k6 * u.z * u.x + k7 * u.x * u.y * u.z;
}

float smoothMin(float d1, float d2, float k) {
  float h = exp(-k * d1) + exp(-k * d2);
  return -log(max(h, 1e-12)) / k;
}

float logo2D(vec2 q) {
  q /= uLogoW;
  q.y = -q.y;
  vec2 uv = (q + uLogoMap.xy) / uLogoMap.zw;
  vec2 cuv = clamp(uv, vec2(0.0), vec2(1.0));
  float d = texture(uLogo, cuv).r + length((uv - cuv) * uLogoMap.zw);
  return d * uLogoW;
}

float logoSDF(vec3 p) {
  vec2 d = p.xy - uLogoC;
  vec2 q = vec2(d.x * uLogoRot.x - d.y * uLogoRot.y, d.x * uLogoRot.y + d.y * uLogoRot.x);
  vec3 l = vec3(q.x * uLogoTurn.x + p.z * uLogoTurn.y, q.y, -q.x * uLogoTurn.y + p.z * uLogoTurn.x);
  float h = uLogoH * uLogoW;
  float r = min(uLogoR * uLogoW, h);
  vec2 w = vec2(logo2D(l.xy) + r, abs(l.z) - h + r);
  return min(max(w.x, w.y), 0.0) + length(max(w, 0.0)) - r;
}

float map(vec3 p) {
  float radius = uBaseRadius * float(uCount);
  float d = 1e5;
  if (uShape > 0.5) {
    d = logoSDF(p);
  } else {
    for (int i = 0; i < ${MAX_TRAIL}; i++) {
      if (i >= uCount) break;
      float sphere = length(p - vec3(uTrail[i], 0.0)) - (radius - uBaseRadius * float(i));
      d = smoothMin(d, sphere, uBlend);
    }
  }
  if (uDent.w > 0.0) {
    float b = -(length(p - uDent.xyz) - uDent.w);
    float h = clamp(0.5 - 0.5 * (b - d) / uDentSoft, 0.0, 1.0);
    d = mix(b, d, h) + uDentSoft * h * (1.0 - h);
  }
  return d;
}

vec3 generateNormal(vec3 p) {
  const vec2 k = vec2(1.0, -1.0);
  return normalize(
    k.xyy * map(p + k.xyy * EPS) +
    k.yyx * map(p + k.yyx * EPS) +
    k.yxy * map(p + k.yxy * EPS) +
    k.xxx * map(p + k.xxx * EPS)
  );
}

float lowerBound(vec2 p) {
  if (uShape > 0.5) return length(p - uLogoC) - (0.61 + uLogoH) * uLogoW;
  float radius = uBaseRadius * float(uCount);
  float d = 1e5;
  for (int i = 0; i < ${MAX_TRAIL}; i++) {
    if (i >= uCount) break;
    d = min(d, length(p - uTrail[i]) - (radius - uBaseRadius * float(i)));
  }
  return d - log(float(uCount) + 1.0) / uBlend;
}

vec3 dropletColor(vec3 normal, vec3 rayDir) {
  vec3 reflectDir = reflect(rayDir, normal);
  float noisePosTime = noise3D(reflectDir * 2.0 + uTime);
  float noiseNegTime = noise3D(reflectDir * 2.0 - uTime);
  return (uColorA * noisePosTime + uColorB * noiseNegTime) * uIntensity;
}

float shadowA = 0.0;
vec4 overShadow(vec4 c) {
  return c + vec4(vec3(0.02, 0.035, 0.03) * shadowA, shadowA) * (1.0 - c.a);
}

void main() {
  vec2 frag = gl_FragCoord.xy;
  float minRes = min(uResolution.x, uResolution.y);
  vec2 p = (frag * 2.0 - uResolution) / minRes;
  if (uShape > 0.5 && uShadow.x > 0.0) {
    vec2 sp = p - uShadow.zw;
    if (length(sp - uLogoC) < (0.61 + uLogoH) * uLogoW + uShadow.y) {
      float sd = logoSDF(vec3(sp, 0.0));
      float k = 1.0 - smoothstep(-0.35 * uShadow.y, uShadow.y, sd);
      shadowA = uShadow.x * k * k;
    }
  }
  if (lowerBound(p) > 3.0 / minRes) {
    outColor = overShadow(vec4(0.0));
    return;
  }

  vec3 ray = vec3(p, 1.0);
  vec3 rayDir = vec3(0.0, 0.0, -1.0);
  float dist = 0.0;
  for (int i = 0; i < ITR; ++i) {
    dist = map(ray);
    ray += rayDir * dist;
    if (dist < EPS || dist > 8.0) break;
  }

  float cov = 1.0 - smoothstep(0.0, 3.0 / minRes, dist);
  if (!(cov > 0.001)) {
    outColor = overShadow(vec4(0.0));
    return;
  }

  vec3 n = generateNormal(ray);
  vec3 glints = pow(max(dropletColor(n, rayDir), 0.0), vec3(7.0));
  vec3 L = normalize(vec3(-0.5, 0.7, 0.6));
  float spec = pow(max(dot(reflect(-L, n), vec3(0.0, 0.0, 1.0)), 0.0), 60.0);

  float edge = pow(1.0 - clamp(n.z, 0.0, 1.0), 1.5);
  vec3 filmTint = mix(vec3(0.9), uTint, clamp(uTintStrength, 0.0, 1.0));
  float fade = cov * clamp(uFallbackAlpha, 0.0, 1.0);
  float veil = mix(1.0, uVeil, uShape);
  vec3 light = glints * uIridescence * 0.65 + vec3(spec * uShine * 1.5) + filmTint * (0.55 * max(uRim, 0.4) * edge + 0.03 * veil);
  float a = fade * clamp(0.08 * veil + 0.4 * edge, 0.0, 1.0);
  if (uFilmDark > 0.0) {
    float aD = fade * clamp(uFilmDark, 0.0, 1.0) * (0.12 + 0.75 * pow(edge, 2.0));
    vec3 dark = vec3(0.06, 0.08, 0.07) * aD;
    outColor = overShadow(vec4(light * fade + dark * (1.0 - a), a + aD * (1.0 - a)));
    return;
  }
  outColor = overShadow(vec4(light * fade, a));
}`;

const LOGO_PATH =
  'M10.7594 32H0V21.3333H10.7594V32ZM46.4 32H35.6406V21.3333H46.4V32ZM21.5188 10.6667V14.6667C21.5188 18.3486 18.5081 21.3333 14.7942 21.3333H10.7594V10.6667H0V0H10.7594L21.5188 10.6667ZM35.6406 21.3333H31.6058C27.8919 21.3333 24.8812 18.3486 24.8812 14.6667V10.6667L35.6406 0H46.4V10.6667H35.6406V21.3333Z';
const LOGO_W = 46.4;
const LOGO_H = 32;

const bubbleState = {
  x: window.innerWidth / 2,
  y: window.innerHeight / 2,
  size: 0,
  swell: 0,
  count: 1,
  presence: 0,
  moving: false,
  pushX: 0,
  pushY: 0,
  dent: 0
};

let bubbleApi = null;
const pendingLures = new Map();

export function getBubbleState() {
  return bubbleState;
}

export function registerBubbleLure(fn, key = 'default') {
  if (typeof fn === 'function') pendingLures.set(key, fn);
  else pendingLures.delete(key);
  bubbleApi?.lure?.(fn, key);
}

export function refreshGlassBubble() {
  bubbleApi?.syncShape?.();
  bubbleApi?.refresh?.();
}

export function initGlassBubble() {
  if (bubbleApi) {
    refreshGlassBubble();
    return bubbleApi;
  }

  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  if (reduced.matches) {
    bubbleApi = { config: CONFIG, state: bubbleState, refresh() {}, lure() {}, lead() {}, syncShape() {} };
    window.CHANDE_BUBBLE = bubbleApi;
    return bubbleApi;
  }

  const output = document.createElement('canvas');
  output.className = 'cbubble';
  output.setAttribute('aria-hidden', 'true');
  document.body.appendChild(output);

  const gl = output.getContext('webgl2', {
    alpha: true,
    depth: false,
    stencil: false,
    antialias: false,
    premultipliedAlpha: true
  });
  if (!gl) {
    output.remove();
    bubbleApi = { config: CONFIG, state: bubbleState, refresh() {}, lure() {}, lead() {}, syncShape() {} };
    window.CHANDE_BUBBLE = bubbleApi;
    return bubbleApi;
  }
  output.addEventListener('webglcontextlost', () => output.remove(), { once: true });

  const lensOK = CSS.supports('backdrop-filter', 'url(#a)');
  const SVGNS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(SVGNS, 'svg');
  svg.setAttribute('aria-hidden', 'true');
  svg.style.cssText = 'position:absolute; width:0; height:0; overflow:hidden';
  svg.innerHTML = `<filter id="cbubble-lens" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB">
    <feFlood flood-color="#808080" result="neutral"/>
    <feImage result="mapimg" x="0" y="0" preserveAspectRatio="none"/>
    <feComposite in="mapimg" in2="neutral" operator="over" result="map"/>
    <feGaussianBlur in="SourceGraphic" stdDeviation="0" result="src"/>
    <feDisplacementMap in="src" in2="map" xChannelSelector="R" yChannelSelector="G" result="dr"/>
    <feColorMatrix in="dr" type="matrix" values="1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0" result="r"/>
    <feDisplacementMap in="src" in2="map" xChannelSelector="R" yChannelSelector="G" result="dg"/>
    <feColorMatrix in="dg" type="matrix" values="0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0" result="g"/>
    <feDisplacementMap in="src" in2="map" xChannelSelector="R" yChannelSelector="G" result="db"/>
    <feColorMatrix in="db" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0" result="b"/>
    <feBlend in="r" in2="g" mode="screen" result="rg"/>
    <feBlend in="rg" in2="b" mode="screen"/>
  </filter>
  <filter id="cbubble-lens1" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB">
    <feFlood flood-color="#808080" result="neutral"/>
    <feImage result="mapimg" x="0" y="0" preserveAspectRatio="none"/>
    <feComposite in="mapimg" in2="neutral" operator="over" result="map"/>
    <feDisplacementMap in="SourceGraphic" in2="map" xChannelSelector="R" yChannelSelector="G"/>
  </filter>`;
  document.body.appendChild(svg);

  const lens = document.createElement('div');
  lens.className = 'cbubble-lens';
  lens.setAttribute('aria-hidden', 'true');
  document.body.appendChild(lens);

  const feImgs = [...svg.querySelectorAll('feImage')];
  const feImage = { setAttribute: (k, v) => feImgs.forEach((f) => f.setAttribute(k, v)) };
  const lens1Map = svg.querySelector('#cbubble-lens1 feDisplacementMap');
  const maps = svg.querySelectorAll('#cbubble-lens feDisplacementMap');
  const blur = svg.querySelector('feGaussianBlur');

  const compile = (type, text) => {
    const s = gl.createShader(type);
    gl.shaderSource(s, text);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.error('[glassBubble]', gl.getShaderInfoLog(s));
    return s;
  };
  const program = gl.createProgram();
  gl.attachShader(program, compile(gl.VERTEX_SHADER, VERT));
  gl.attachShader(program, compile(gl.FRAGMENT_SHADER, FRAG));
  gl.linkProgram(program);

  const U = {};
  const nUniforms = gl.getProgramParameter(program, gl.ACTIVE_UNIFORMS);
  for (let i = 0; i < nUniforms; i++) {
    const info = gl.getActiveUniform(program, i);
    U[info.name] = gl.getUniformLocation(program, info.name);
  }

  const quad = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, quad);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

  const emptyTex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, emptyTex);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 0]));

  /* --------------------------------------------------- Logo EDT Support --- */
  let logo = null;
  function edt1(f, n, d, v, z) {
    let k = 0;
    v[0] = 0;
    z[0] = -Infinity;
    z[1] = Infinity;
    for (let q = 1; q < n; q++) {
      let s = (f[q] + q * q - (f[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]);
      while (s <= z[k]) {
        k--;
        s = (f[q] + q * q - (f[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]);
      }
      k++;
      v[k] = q;
      z[k] = s;
      z[k + 1] = Infinity;
    }
    k = 0;
    for (let q = 0; q < n; q++) {
      while (z[k + 1] < q) k++;
      d[q] = (q - v[k]) * (q - v[k]) + f[v[k]];
    }
  }

  function edt2(feat, w, h) {
    const INF = 1e20;
    const g = new Float64Array(w * h);
    for (let i = 0; i < w * h; i++) g[i] = feat[i] ? 0 : INF;
    const n = Math.max(w, h);
    const f = new Float64Array(n), d = new Float64Array(n), v = new Int32Array(n), z = new Float64Array(n + 1);
    for (let x = 0; x < w; x++) {
      for (let y = 0; y < h; y++) f[y] = g[y * w + x];
      edt1(f, h, d, v, z);
      for (let y = 0; y < h; y++) g[y * w + x] = d[y];
    }
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) f[x] = g[y * w + x];
      edt1(f, w, d, v, z);
      for (let x = 0; x < w; x++) g[y * w + x] = d[x];
    }
    return g;
  }

  function buildLogo() {
    if (logo) return logo;
    const ppu = 256;
    const pad = 32;
    const w = ppu + pad * 2;
    const h = Math.round((LOGO_H / LOGO_W) * ppu) + pad * 2;
    const cv = document.createElement('canvas');
    cv.width = w;
    cv.height = h;
    const ctx = cv.getContext('2d');
    ctx.translate(pad, pad);
    ctx.scale(ppu / LOGO_W, ppu / LOGO_W);
    ctx.fill(new Path2D(LOGO_PATH));
    const px = ctx.getImageData(0, 0, w, h).data;
    const inside = new Uint8Array(w * h);
    for (let i = 0; i < w * h; i++) inside[i] = px[i * 4 + 3] >= 128 ? 1 : 0;
    const dOut = edt2(inside, w, h);
    const dIn = edt2(inside.map((b) => 1 - b), w, h);
    const data = new Float32Array(w * h);
    for (let i = 0; i < w * h; i++) {
      data[i] = (inside[i] ? -(Math.sqrt(dIn[i]) - 0.5) : Math.sqrt(dOut[i]) - 0.5) / ppu;
    }
    const t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.R16F, w, h, 0, gl.RED, gl.FLOAT, data);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    logo = { w, h, pad, ppu, data, tex: t };
    return logo;
  }

  function logoDist(qx, qy) {
    const L = logo;
    const x = (qx + 0.5) * L.ppu + L.pad - 0.5;
    const y = (qy + LOGO_H / LOGO_W / 2) * L.ppu + L.pad - 0.5;
    const x0 = Math.min(Math.max(Math.floor(x), 0), L.w - 2);
    const y0 = Math.min(Math.max(Math.floor(y), 0), L.h - 2);
    const fx = Math.min(Math.max(x - x0, 0), 1);
    const fy = Math.min(Math.max(y - y0, 0), 1);
    const D = L.data;
    const a = D[y0 * L.w + x0], b = D[y0 * L.w + x0 + 1];
    const c = D[(y0 + 1) * L.w + x0], d = D[(y0 + 1) * L.w + x0 + 1];
    return (a * (1 - fx) + b * fx) * (1 - fy) + (c * (1 - fx) + d * fx) * fy;
  }

  let spinDeg = 0;
  const logoTurnNow = () => (+CONFIG.logoTurn || 0) + spinDeg;
  let shape = 'circle';
  let logoEl = null;
  const logoPx = () => Math.max(40, CONFIG.logoWidth * (window.innerWidth / 1920));

  let lensR = 0;
  let lensKey = '';
  let lensHW = 0;
  let lensHH = 0;
  let lensSX = -1;

  function buildLogoLens() {
    buildLogo();
    const W = logoPx();
    const ang = ((+CONFIG.logoAngle || 0) * Math.PI) / 180;
    const key = `logo|${W.toFixed(1)}|${CONFIG.logoAngle}|${CONFIG.logoDispersion}|${CONFIG.logoRound}|${CONFIG.logoDepth}|${CONFIG.refraction}|${CONFIG.dispersion}|${CONFIG.frost}`;
    if (key === lensKey) return;
    lensKey = key;
    lensSX = -1;
    const ca0 = Math.cos(ang);
    const sa0 = Math.sin(ang);
    const hw0 = (W * 1.08) / 2;
    const hh0 = (W * (LOGO_H / LOGO_W) + W * 0.08) / 2;
    lensHW = Math.abs(ca0) * hw0 + Math.abs(sa0) * hh0;
    lensHH = Math.abs(sa0) * hw0 + Math.abs(ca0) * hh0;
    const bw = lensHW * 2;
    const bh = lensHH * 2;
    const k2 = Math.min(window.devicePixelRatio || 1, 2);
    const Sw = Math.max(32, Math.min(1400, Math.round(bw * k2)));
    const Sh = Math.max(32, Math.min(1400, Math.round(bh * k2)));
    const r = Math.min(Math.max(CONFIG.logoRound, 0.01), Math.max(CONFIG.logoDepth, 0.01));
    const e = 1 / logo.ppu;
    const edge = 2 / (W * k2);
    const cv = document.createElement('canvas');
    cv.width = Sw;
    cv.height = Sh;
    const ctx = cv.getContext('2d');
    const img = ctx.createImageData(Sw, Sh);
    for (let j = 0; j < Sh; j++) {
      for (let i = 0; i < Sw; i++) {
        const sx = ((i + 0.5) / Sw - 0.5) * (bw / W);
        const sy = ((j + 0.5) / Sh - 0.5) * (bh / W);
        const qx = sx * ca0 + sy * sa0;
        const qy = -sx * sa0 + sy * ca0;
        const d = logoDist(qx, qy);
        let dx = 0;
        let dy = 0;
        if (d < 0 && -d < r) {
          const t = (r + d) / r;
          const gx = logoDist(qx + e, qy) - logoDist(qx - e, qy);
          const gy = logoDist(qx, qy + e) - logoDist(qx, qy - e);
          const gn = Math.hypot(gx, gy) || 1;
          const fade = Math.min(1, -d / edge);
          const k = t * (1 - Math.sqrt(Math.max(0, 1 - t * t))) * fade * fade * (3 - 2 * fade);
          const nx = (gx * ca0 - gy * sa0) / gn;
          const ny = (gx * sa0 + gy * ca0) / gn;
          dx = -nx * k;
          dy = -ny * k;
        }
        const o = (j * Sw + i) * 4;
        img.data[o] = Math.round(127.5 + 127.5 * dx);
        img.data[o + 1] = Math.round(127.5 + 127.5 * dy);
        img.data[o + 2] = 128;
        img.data[o + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
    feImage.setAttribute('href', cv.toDataURL());
    feImage.setAttribute('x', 0);
    feImage.setAttribute('width', Math.round(bw));
    feImage.setAttribute('height', Math.round(bh));
    const ca = Math.max(CONFIG.dispersion, 0) * 0.08;
    const sc = CONFIG.refraction;
    maps[0].setAttribute('scale', sc * (1 + ca));
    maps[1].setAttribute('scale', sc);
    maps[2].setAttribute('scale', sc * (1 - ca));
    blur.setAttribute('stdDeviation', Math.min(Math.max(CONFIG.frost, 0), 1) * 10);
    lens1Map.setAttribute('scale', sc);
    lens.style.backdropFilter = CONFIG.logoDispersion ? '' : 'url(#cbubble-lens1)';
    lens.style.width = `${Math.round(bw)}px`;
    lens.style.height = `${Math.round(bh)}px`;
    lens.style.borderRadius = '0';
    lens.style.clipPath = 'inset(3px)';
  }

  function squashLogoLens() {
    const sx = Math.max(0.002, Math.abs(Math.cos((logoTurnNow() * Math.PI) / 180)));
    if (Math.abs(sx - lensSX) < 0.002) return;
    lensSX = sx;
    const bw = lensHW * 2;
    feImage.setAttribute('x', ((bw * (1 - sx)) / 2).toFixed(2));
    feImage.setAttribute('width', (bw * sx).toFixed(2));
  }

  const count = () => Math.min(Math.max(Math.round(CONFIG.trail), 1), MAX_TRAIL);
  const trailX = new Float32Array(MAX_TRAIL);
  const trailY = new Float32Array(MAX_TRAIL);
  const trailData = new Float32Array(MAX_TRAIL * 2);

  let headX = window.innerWidth / 2;
  let headY = window.innerHeight / 2;
  let targetX = headX;
  let targetY = headY;
  let presence = 0;
  let fade = 1;
  let fadeTarget = 1;
  let presenceTarget = 0;
  let hasPointer = false;
  let time = 0;
  let mul = 1;
  let mulTarget = 1;
  let overBtn = false;
  const leaderLureInit = () => {
    pendingLures.forEach((fn, key) => lures.set(key, fn));
  };
  let leader = null;
  const lures = new Map();
  leaderLureInit();
  let luring = false;
  let ptrIn = false;
  let ptrVX = 0;
  let ptrVY = 0;
  let ptrT = 0;
  let pushX = 0;
  let pushY = 0;
  let pushVX = 0;
  let pushVY = 0;
  let dent = 0;
  let dentV = 0;
  let ptrX = 0;
  let ptrY = 0;

  const effSize = (m = mul) => Math.max(CONFIG.size, 4) * m;
  const effBlend = (m = mul) => Math.max(CONFIG.blend, 0.5) / m;

  function pooledRadius(scale = mul) {
    const c = count();
    const half = Math.min(window.innerWidth, window.innerHeight) / 2;
    const k = effBlend(scale);
    const r0 = effSize(scale) / half;
    let m = 0;
    for (let i = 0; i < c; i++) m += Math.exp(k * (r0 * (c - i)) / c - k * r0);
    return (r0 + Math.log(m) / k) * half;
  }

  const bodyR = () => (shape === 'logo' ? logoPx() * 0.4 : pooledRadius());

  function buildLens() {
    if (shape === 'logo') return buildLogoLens();
    lens.style.borderRadius = '';
    lens.style.clipPath = '';
    lens.style.backdropFilter = '';
    feImage.setAttribute('x', 0);
    const R = Math.max(8, pooledRadius(1) * CONFIG.lensScale);
    const key = `${R.toFixed(1)}|${CONFIG.refraction}|${CONFIG.dispersion}|${CONFIG.frost}`;
    if (key === lensKey) return;
    lensKey = key;
    lensR = R;
    const S = Math.max(64, Math.min(1024, Math.round(2 * R * Math.min(window.devicePixelRatio || 1, 2))));
    const edge = 2.5 / (S / 2);
    const cv = document.createElement('canvas');
    cv.width = cv.height = S;
    const ctx = cv.getContext('2d');
    const img = ctx.createImageData(S, S);
    for (let j = 0; j < S; j++) {
      for (let i = 0; i < S; i++) {
        const x = ((i + 0.5) / S) * 2 - 1;
        const y = ((j + 0.5) / S) * 2 - 1;
        const r2 = x * x + y * y;
        let dx = 0;
        let dy = 0;
        if (r2 < 1) {
          const fade = Math.min(1, (1 - Math.sqrt(r2)) / edge);
          const k = (1 - Math.sqrt(1 - r2)) * fade * fade * (3 - 2 * fade);
          dx = -x * k;
          dy = -y * k;
        }
        const o = (j * S + i) * 4;
        img.data[o] = Math.round(127.5 + 127.5 * dx);
        img.data[o + 1] = Math.round(127.5 + 127.5 * dy);
        img.data[o + 2] = 128;
        img.data[o + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
    const D = Math.round(R * 2);
    feImage.setAttribute('href', cv.toDataURL());
    feImage.setAttribute('width', D);
    feImage.setAttribute('height', D);
    const ca = Math.max(CONFIG.dispersion, 0) * 0.08;
    const sc = CONFIG.refraction;
    maps[0].setAttribute('scale', sc * (1 + ca));
    maps[1].setAttribute('scale', sc);
    maps[2].setAttribute('scale', sc * (1 - ca));
    blur.setAttribute('stdDeviation', Math.min(Math.max(CONFIG.frost, 0), 1) * 10);
    lens.style.width = lens.style.height = `${D}px`;
  }

  function sync() {
    const dpr = Math.min(
      window.devicePixelRatio || 1,
      WEBKIT ? 1 : Math.max(CONFIG.maxDpr, 0.5),
      Math.sqrt(2.6e6 / Math.max(1, window.innerWidth * window.innerHeight))
    );
    const w = Math.max(1, Math.round(window.innerWidth * dpr));
    const h = Math.max(1, Math.round(window.innerHeight * dpr));
    if (output.width !== w || output.height !== h) {
      output.width = w;
      output.height = h;
    }
  }
  sync();

  function zoneRect() {
    if (!CONFIG.zoneOn) return null;
    const p = ((+CONFIG.zonePad || 0) * window.innerWidth) / 1920;
    let best = null;
    let bestD = Infinity;
    for (const el of document.querySelectorAll(CONFIG.zoneSel)) {
      if (!el.getClientRects().length) continue;
      const r = el.getBoundingClientRect();
      if (!r.width) continue;
      const z = { l: r.left - p, t: r.top - p, r: r.right + p, b: r.bottom + p };
      const dx = Math.max(z.l - ptrX, 0, ptrX - z.r);
      const dy = Math.max(z.t - ptrY, 0, ptrY - z.b);
      const d = dx + dy;
      if (d === 0) return z;
      if (d < bestD) {
        bestD = d;
        best = z;
      }
    }
    return best || { l: 0, t: 0, r: -1, b: -1 };
  }

  function hiddenHere() {
    const z = zoneRect();
    if (z && !(ptrX >= z.l && ptrX <= z.r && ptrY >= z.t && ptrY <= z.b)) return true;
    if (!CONFIG.hideIn) return false;
    return !!document.elementFromPoint(ptrX, ptrY)?.closest?.(CONFIG.hideIn);
  }

  function aim() {
    const offK = luring ? 0 : Math.min(mulTarget, 1);
    targetX = ptrX + CONFIG.offsetX * offK;
    targetY = ptrY + CONFIG.offsetY * offK;
    const z = zoneRect();
    if (z && z.r > z.l) {
      targetX = Math.min(Math.max(targetX, z.l), z.r);
      targetY = Math.min(Math.max(targetY, z.t), z.b);
    }
  }

  let drawn = null;
  function clearRect(r) {
    if (!r) return;
    gl.enable(gl.SCISSOR_TEST);
    gl.scissor(r[0], r[1], r[2], r[3]);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
  }

  function render() {
    const dpr = output.width / Math.max(window.innerWidth, 1);
    gl.viewport(0, 0, output.width, output.height);
    clearRect(drawn);
    drawn = null;
    if (presence <= 0.004 || !CONFIG.enabled) {
      gl.disable(gl.SCISSOR_TEST);
      return;
    }
    const isLogo = shape === 'logo';
    if (isLogo) buildLogo();
    const c = isLogo ? 1 : count();
    const minRes = Math.min(output.width, output.height);
    const logoW = logoPx() * dpr * presence;
    const shadowPad =
      CONFIG.logoShadow > 0
        ? Math.hypot(+CONFIG.logoShadowX || 0, +CONFIG.logoShadowY || 0) + Math.max(CONFIG.logoShadowBlur, 0)
        : 0;
    const headRadius = isLogo ? logoW * (0.62 + Math.max(CONFIG.logoDepth, 0.01) + shadowPad) : effSize() * dpr * presence;
    const baseRadius = (headRadius * 2) / (minRes * c);
    const blend = effBlend();
    let minX = Infinity,
      minY = Infinity,
      maxX = -Infinity,
      maxY = -Infinity;
    for (let i = 0; i < c; i++) {
      const dx = trailX[i] * dpr;
      const dy = output.height - trailY[i] * dpr;
      trailData[i * 2] = (dx * 2 - output.width) / minRes;
      trailData[i * 2 + 1] = (dy * 2 - output.height) / minRes;
      minX = Math.min(minX, dx);
      maxX = Math.max(maxX, dx);
      minY = Math.min(minY, dy);
      maxY = Math.max(maxY, dy);
    }
    const pad = headRadius + ((Math.log(c + 1) / blend) * minRes) / 2 + Math.abs(CONFIG.refraction) * dpr * 0.5 + 32 * dpr;
    const sx = Math.max(0, Math.floor(minX - pad));
    const sy = Math.max(0, Math.floor(minY - pad));
    drawn = [
      sx,
      sy,
      Math.max(0, Math.min(output.width - sx, Math.ceil(maxX - minX + pad * 2))),
      Math.max(0, Math.min(output.height - sy, Math.ceil(maxY - minY + pad * 2)))
    ];
    clearRect(drawn);

    gl.useProgram(program);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, emptyTex);
    gl.uniform1i(U.uContent, 0);
    gl.uniform2f(U.uResolution, output.width, output.height);
    gl.uniform1f(U.uMaxX, 1);
    gl.uniform1f(U.uDpr, dpr);
    gl.uniform1f(U.uTime, time);
    gl.uniform1f(U.uHasContent, 0);
    gl.uniform1i(U.uCount, c);
    gl.uniform2fv(U['uTrail[0]'], trailData);
    gl.uniform1f(U.uBaseRadius, baseRadius);
    gl.uniform1f(U.uBlend, blend);
    gl.uniform1f(U.uRefraction, CONFIG.refraction);
    gl.uniform1f(U.uDispersion, Math.max(CONFIG.dispersion, 0));
    gl.uniform1f(U.uFrost, Math.min(Math.max(CONFIG.frost, 0), 1));
    gl.uniform1f(U.uShine, Math.max(CONFIG.shine, 0));
    gl.uniform1f(U.uRim, Math.min(Math.max(CONFIG.rim, 0), 2));
    gl.uniform1f(U.uIridescence, Math.max(CONFIG.iridescence, 0));
    gl.uniform1f(U.uIntensity, Math.max(CONFIG.intensity, 0));
    gl.uniform3f(U.uTint, ...rgb(CONFIG.tint));
    gl.uniform1f(U.uTintStrength, Math.min(Math.max(CONFIG.tintStrength, 0), 1));
    gl.uniform3f(U.uColorA, ...rgb(CONFIG.colorA));
    gl.uniform3f(U.uColorB, ...rgb(CONFIG.colorB));
    gl.uniform1f(U.uFallbackAlpha, Math.min(Math.max(CONFIG.fallbackOpacity, 0), 1));
    gl.uniform1f(U.uFilmDark, lensOK && CONFIG.refract ? 0 : Math.max(CONFIG.filmDark, 0));
    gl.uniform1f(U.uShape, isLogo ? 1 : 0);

    if (isLogo) {
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, logo.tex);
      gl.uniform1i(U.uLogo, 1);
      gl.uniform2f(U.uLogoC, trailData[0], trailData[1]);
      gl.uniform1f(U.uLogoW, Math.max(logoW, 1e-3) / (minRes / 2));
      gl.uniform4f(
        U.uLogoMap,
        0.5 + logo.pad / logo.ppu,
        LOGO_H / LOGO_W / 2 + logo.pad / logo.ppu,
        logo.w / logo.ppu,
        logo.h / logo.ppu
      );
      gl.uniform1f(U.uLogoR, Math.max(CONFIG.logoRound, 0.01));
      const a = ((+CONFIG.logoAngle || 0) * Math.PI) / 180;
      gl.uniform2f(U.uLogoRot, Math.cos(a), Math.sin(a));
      const t = (logoTurnNow() * Math.PI) / 180;
      gl.uniform2f(U.uLogoTurn, Math.cos(t), Math.sin(t));
      gl.uniform1f(U.uLogoH, Math.max(CONFIG.logoDepth, 0.01));
      const flat =
        Math.max(0, 0.116 - Math.min(Math.max(CONFIG.logoRound, 0.01), Math.max(CONFIG.logoDepth, 0.01))) / 0.116;
      gl.uniform1f(U.uVeil, Math.max(0, 1 - flat * 3));
      const wn = Math.max(logoW, 1e-3) / (minRes / 2);
      gl.uniform4f(
        U.uShadow,
        Math.min(Math.max(CONFIG.logoShadow, 0), 1),
        Math.max(CONFIG.logoShadowBlur, 0.005) * wn,
        (+CONFIG.logoShadowX || 0) * wn,
        -(+CONFIG.logoShadowY || 0) * wn
      );
    } else {
      gl.uniform4f(U.uShadow, 0, 0, 0, 0);
    }

    if (dent > 0.002 && CONFIG.dent && !isLogo) {
      const half = minRes / 2;
      const rho = (pooledRadius() * presence * dpr) / half;
      const pr = rho * Math.max(CONFIG.dentSize, 0.05);
      const cx = (ptrX * dpr * 2 - output.width) / minRes;
      const cy = ((output.height - ptrY * dpr) * 2 - output.height) / minRes;
      const hx = (headX * dpr * 2 - output.width) / minRes;
      const hy = ((output.height - headY * dpr) * 2 - output.height) / minRes;
      const rn = Math.min(Math.hypot(cx - hx, cy - hy), rho);
      const zs = Math.sqrt(Math.max(0, rho * rho - rn * rn));
      gl.uniform4f(U.uDent, cx, cy, zs + pr - Math.min(dent, 1.2) * CONFIG.dentDepth * pr, pr);
      gl.uniform1f(U.uDentSoft, Math.max(pr * CONFIG.dentSoft, 1e-4));
    } else {
      gl.uniform4f(U.uDent, 0, 0, 0, 0);
      gl.uniform1f(U.uDentSoft, 1);
    }

    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    gl.disable(gl.SCISSOR_TEST);
  }

  let raf = 0;
  let last = performance.now();
  let running = false;

  function placeLens() {
    bubbleState.x = headX;
    bubbleState.y = headY;
    bubbleState.pushX = pushX;
    bubbleState.pushY = pushY;
    bubbleState.dent = dent;
    bubbleState.size = CONFIG.enabled ? effSize() : 0;
    bubbleState.swell = Math.max(0, pooledRadius() - effSize());
    bubbleState.count = count();
    bubbleState.presence = CONFIG.enabled ? presence * fade : 0;
    const on = lensOK && CONFIG.enabled && CONFIG.refract && presence > 0.02 && fade > 0.001;
    lens.style.visibility = on ? 'visible' : 'hidden';
    if (!on) return;
    buildLens();
    if (shape === 'logo') {
      squashLogoLens();
      lens.style.transform =
        `translate3d(${headX - lensHW}px, ${headY - lensHH}px, 0)` +
        (presence < 0.999 ? ` scale(${presence.toFixed(4)})` : '');
      return;
    }
    const c = count();
    const half = Math.min(window.innerWidth, window.innerHeight) / 2;
    const k = effBlend();
    const r0 = (effSize() * presence) / half;
    let m = 0;
    for (let i = 0; i < c; i++) {
      const d = Math.hypot(trailX[i] - headX, trailY[i] - headY) / half;
      m += Math.exp(k * ((r0 * (c - i)) / c - d) - k * r0);
    }
    const local = Math.max(0, (r0 + Math.log(m) / k) * half * CONFIG.lensScale);
    lens.style.transform = `translate3d(${headX - lensR}px, ${headY - lensR}px, 0) scale(${(local / lensR).toFixed(4)})`;
  }

  function frame(now) {
    const delta = Math.min((now - last) / 1000, 1 / 30);
    last = now;
    time += delta * Math.max(CONFIG.speed, 0) * (shape === 'logo' ? Math.max(+CONFIG.logoLight || 0, 0) : 1);
    if (shape === 'logo' && CONFIG.logoSpinOn && CONFIG.logoSpin) spinDeg = (spinDeg + CONFIG.logoSpin * delta) % 360;
    else if (spinDeg) {
      const w = ((((spinDeg + 180) % 360) + 360) % 360) - 180;
      spinDeg = Math.abs(w) < 0.05 ? 0 : w * Math.exp(-delta * 4);
    }

    const follow = Math.min(Math.max(CONFIG.follow, 0.02), 1);
    const kHead = luring ? 1 - Math.exp(-delta * 16) : follow >= 1 ? 1 : 1 - Math.exp(-delta * (4 + follow * 32));
    const kScale = 1 - Math.exp(-delta * 14);

    if (leader) {
      fadeTarget = 1;
      const p = leader();
      if (p) {
        if (presence < 0.004) {
          headX = p.x;
          headY = p.y;
          trailX.fill(p.x);
          trailY.fill(p.y);
        }
        targetX = p.x;
        targetY = p.y;
        presenceTarget = 1;
        if (p.r) mulTarget = Math.max(0.02, p.r / Math.max(1, pooledRadius(1)));
      } else {
        presenceTarget = 0;
      }
    }

    let lu = null;
    if (!leader) {
      for (const fn of lures.values()) {
        if ((lu = fn())) break;
      }
    }
    if (lu) {
      if (lu.x != null) {
        targetX = lu.x;
        targetY = lu.y;
      } else if (hasPointer) {
        targetX = ptrX;
        targetY = ptrY;
      }
      presenceTarget = lu.hide || (lu.x == null && !hasPointer) ? 0 : 1;
      mulTarget = Math.max(0.02, lu.r / Math.max(1, pooledRadius(1)));
      luring = true;
    } else if (luring) {
      luring = false;
      mulTarget = -1;
      checkShrink();
      if (hasPointer) {
        aim();
        presenceTarget = 1;
      } else if (!leader) {
        presenceTarget = 0;
      }
    }

    headX += (targetX - headX) * kHead;
    if (leader) {
      let ax = -pushX * CONFIG.pushSpring - pushVX * CONFIG.pushDamping;
      let ay = -pushY * CONFIG.pushSpring - pushVY * CONFIG.pushDamping;
      const decay = Math.exp(-delta * 6);
      ptrVX *= decay;
      ptrVY *= decay;
      const R = Math.max(bodyR() * presence, 8);
      const dx = headX - ptrX;
      const dy = headY - ptrY;
      const d = Math.hypot(dx, dy);
      const reach = R * CONFIG.pushReach;
      if (CONFIG.push && ptrIn && d < reach && d > 0.001) {
        const ux = dx / d;
        const uy = dy / d;
        const near = 1 - d / reach;
        const rush = Math.max(0, ptrVX * ux + ptrVY * uy);
        const f = CONFIG.pushForce * near * near + CONFIG.pushHit * rush * near * 8;
        ax += ux * f;
        ay += uy * f;
      }
      pushVX += ax * delta;
      pushVY += ay * delta;
      pushX += pushVX * delta;
      pushY += pushVY * delta;
      const L = Math.hypot(pushX, pushY);
      if (L > CONFIG.pushMax) {
        const nx = pushX / L;
        const ny = pushY / L;
        pushX = nx * CONFIG.pushMax;
        pushY = ny * CONFIG.pushMax;
        const out = pushVX * nx + pushVY * ny;
        if (out > 0) {
          pushVX -= out * nx;
          pushVY -= out * ny;
        }
      }
      targetX += pushX;
      targetY += pushY;
      const touching = CONFIG.dent && shape !== 'logo' && ptrIn && d < R * 1.05;
      dentV += (((touching ? 1 : 0) - dent) * CONFIG.dentSpring - dentV * CONFIG.dentDamping) * delta;
      dent += dentV * delta;
      if (!touching && Math.abs(dent) < 0.001 && Math.abs(dentV) < 0.01) dent = dentV = 0;
    } else {
      dent = dentV = 0;
    }
    headY += (targetY - headY) * kHead;

    for (let i = MAX_TRAIL - 1; i > 0; i--) {
      trailX[i] = trailX[i - 1];
      trailY[i] = trailY[i - 1];
    }
    trailX[0] = headX;
    trailY[0] = headY;

    presence += (presenceTarget - presence) * kScale;
    fade += (fadeTarget - fade) * (1 - Math.exp(-delta * 7));
    if (Math.abs(fadeTarget - fade) < 0.002) fade = fadeTarget;

    const op = fade >= 1 ? '' : fade.toFixed(3);
    if (output.style.opacity !== op) {
      output.style.opacity = op;
      lens.style.opacity = op;
    }
    const vis = fade > 0.001 ? '' : 'hidden';
    if (output.style.visibility !== vis) {
      output.style.visibility = vis;
      lens.style.visibility = vis;
    }
    if (fade <= 0.001 && fadeTarget === 0 && !leader && !lu) {
      running = false;
      bubbleState.moving = false;
      bubbleState.presence = 0;
      return;
    }

    const mulRate = mulTarget > mul ? 18 : 8;
    mul += (mulTarget - mul) * (1 - Math.exp(-delta * mulRate));
    if (Math.abs(mulTarget - mul) < 0.002) mul = mulTarget;

    render();
    placeLens();

    if (presence < 0.004 && presenceTarget === 0 && !leader && !lu) {
      presence = 0;
      running = false;
      bubbleState.moving = false;
      return;
    }

    let spread =
      Math.abs(targetX - headX) +
      Math.abs(targetY - headY) +
      Math.abs(presenceTarget - presence) * 100 +
      Math.abs(mulTarget - mul) * 100 +
      Math.abs(fadeTarget - fade) * 100;
    const c = count();
    for (let i = 1; i < c && spread < 0.25; i++) spread += Math.abs(trailX[i] - headX) + Math.abs(trailY[i] - headY);
    bubbleState.moving = spread >= 0.25;
    if (!bubbleState.moving && !leader && !lu) {
      running = false;
      return;
    }
    raf = requestAnimationFrame(frame);
  }

  function start() {
    if (running || !CONFIG.enabled) return;
    running = true;
    last = performance.now();
    raf = requestAnimationFrame(frame);
  }

  function checkShrink() {
    const el = CONFIG.shrinkOn && CONFIG.shrinkFrom ? document.querySelector(CONFIG.shrinkFrom) : null;
    let t = el && el.getBoundingClientRect().top < window.innerHeight * 0.5 ? Math.min(Math.max(CONFIG.shrinkScale, 0.1), 1) : 1;
    if (overBtn && CONFIG.hoverOn) {
      const k =
        overBtn === 'title' ? CONFIG.hoverTitleScale : overBtn === 'eye' ? CONFIG.hoverEyeScale : CONFIG.hoverScale;
      t = Math.min(t, Math.min(Math.max(k, 0.05), 1));
    }
    t *= Math.min(Math.max(CONFIG.scale, 0.1), 2);
    if (t === mulTarget) return;
    mulTarget = t;
    if (hasPointer) aim();
    if (presence > 0.004) start();
    else mul = t;
  }

  const logoLead = () => {
    if (!logoEl?.isConnected || !logoEl.getClientRects().length) return null;
    if (document.documentElement.classList.contains('menu-open')) return null;
    const r = logoEl.getBoundingClientRect();
    const y = r.top + r.height / 2;
    if (y < -window.innerHeight * 0.5 || y > window.innerHeight * 1.5) return null;
    const k = window.innerWidth / 1920;
    return { x: r.left + r.width / 2 + (+CONFIG.logoX || 0) * k, y: y + (+CONFIG.logoY || 0) * k };
  };

  function syncShape() {
    const el = document.querySelector('[data-bubble-logo]');
    logoEl = el;
    let near = false;
    if (el && el.getClientRects().length) {
      const r = el.getBoundingClientRect();
      const y = r.top + r.height / 2;
      near = y > -window.innerHeight * 0.5 && y < window.innerHeight * 1.5;
    }
    const want = near ? 'logo' : 'circle';
    if (want !== shape) {
      shape = want;
      lensKey = '';
      presence = 0;
    }
    if (near) {
      if (leader !== logoLead) bubbleApi.lead(logoLead);
    } else if (leader === logoLead) {
      bubbleApi.lead(null);
    }
  }

  window.addEventListener(
    'pointermove',
    (e) => {
      if (e.pointerType !== 'mouse' && !leader) return;
      const dt = Math.max(0.008, (e.timeStamp - ptrT) / 1000);
      if (ptrT && dt < 0.2) {
        ptrVX = ptrVX * 0.5 + ((e.clientX - ptrX) / dt) * 0.5;
        ptrVY = ptrVY * 0.5 + ((e.clientY - ptrY) / dt) * 0.5;
      }
      ptrT = e.timeStamp;
      ptrX = e.clientX;
      ptrY = e.clientY;
      ptrIn = true;
      if (leader) return;
      aim();
      const hide = hiddenHere() ? 0 : 1;
      if (hide !== fadeTarget) {
        fadeTarget = hide;
        start();
      }
      const title = !!(CONFIG.hoverOn && CONFIG.hoverTitleSel && e.target?.closest?.(CONFIG.hoverTitleSel));
      const eye = !title && !!(CONFIG.hoverOn && CONFIG.hoverEyeSel && e.target?.closest?.(CONFIG.hoverEyeSel));
      const over = title ? 'title' : eye ? 'eye' : !!(CONFIG.hoverOn && CONFIG.hoverSel && e.target?.closest?.(CONFIG.hoverSel));
      if (over !== overBtn) {
        overBtn = over;
        checkShrink();
      }
      if (!hasPointer) {
        fade = fadeTarget;
        headX = targetX;
        headY = targetY;
        trailX.fill(targetX);
        trailY.fill(targetY);
        hasPointer = true;
      }
      presenceTarget = 1;
      start();
    },
    { passive: true }
  );

  const leave = () => {
    ptrIn = false;
    if (leader) return;
    presenceTarget = 0;
    hasPointer = false;
    start();
  };
  document.documentElement.addEventListener('pointerleave', leave);
  window.addEventListener('blur', leave);

  window.addEventListener(
    'scroll',
    () => {
      checkShrink();
      if (logoEl) syncShape();
      if (leader || !hasPointer) return;
      if (!luring) aim();
      const want = hiddenHere() ? 0 : 1;
      if (want !== fadeTarget) fadeTarget = want;
      start();
    },
    { passive: true }
  );

  window.addEventListener('resize', () => {
    sync();
    lensKey = '';
    start();
  });

  new MutationObserver(() => start()).observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });

  bubbleApi = {
    config: CONFIG,
    state: bubbleState,
    syncShape,
    lead(fn) {
      leader = typeof fn === 'function' ? fn : null;
      if (!leader) {
        presenceTarget = hasPointer ? 1 : 0;
        if (hasPointer) aim();
      }
      start();
    },
    lure(fn, key = 'default') {
      if (typeof fn === 'function') lures.set(key, fn);
      else lures.delete(key);
      start();
    },
    refresh() {
      lensKey = '';
      mulTarget = -1;
      checkShrink();
      sync();
      start();
    }
  };

  checkShrink();
  syncShape();
  window.CHANDE_BUBBLE = bubbleApi;
  return bubbleApi;
}
