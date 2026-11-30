import Lenis from 'lenis';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { getBubbleState, registerBubbleLure } from '../engines/glassBubble.js';

gsap.registerPlugin(ScrollTrigger);

const NS = 'http://www.w3.org/2000/svg';
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const mobileMQ = window.matchMedia('(max-width: 899px)');
const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
const smooth = (t) => t * t * (3 - 2 * t);

let cleanups = [];

/* ------------------------------------------- Interactive Eye (Intro / Bar) --- */
function mountSingleEye(box, readyFn, atRatio = 0.7) {
  if (!box || box.dataset.eyeMounted === '1') return () => {};
  box.dataset.eyeMounted = '1';

  const W = 70;
  const H = 42;
  const CX = 34.2;
  const CY = 21.1;
  const RX = 28.9;
  const RY = 15.3;
  const PR = 12.4;
  const ALMOND = `M${CX - RX} ${CY} Q${CX} ${CY - 2 * RY} ${CX + RX} ${CY} Q${CX} ${CY + 2 * RY} ${CX - RX} ${CY} Z`;
  const id = `eyeclip-${Math.random().toString(36).slice(2, 7)}`;

  box.innerHTML = `<svg class="hs-eye" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true"
    style="position:absolute; inset:0; width:100%; height:100%; overflow:visible">
    <defs><clipPath id="${id}"><path d="${ALMOND}"/></clipPath></defs>
    <g class="hs-eye__lid" style="transform-box:view-box; transform-origin:${CX}px ${CY}px">
      <path d="${ALMOND}" fill="#f8e7bf"/>
      <g clip-path="url(#${id})"><circle class="hs-eye__pupil" cx="${CX}" cy="${CY}" r="${PR}" fill="#151611"/></g>
    </g>
  </svg>`;

  const lid = box.querySelector('.hs-eye__lid');
  const pupil = box.querySelector('.hs-eye__pupil');
  if (reducedMotion.matches) {
    return () => {
      delete box.dataset.eyeMounted;
    };
  }

  lid.style.transform = 'scaleY(0.04)';
  lid.style.opacity = '0';

  let active = true;
  let opened = false;
  let following = false;
  let idling = false;
  let fluttering = false;
  let inView = false;
  let mx = null;
  let my = null;
  let px = 0;
  let py = 0;
  let raf = 0;
  let idleTimer = 0;
  let timers = [];
  const dx = RX * 0.42;

  const wait = (ms) =>
    new Promise((res) => {
      const t = setTimeout(res, ms);
      timers.push(t);
    });

  const blink = () => {
    if (!active) return Promise.resolve();
    const a = lid.animate(
      [{ transform: 'scaleY(1)' }, { transform: 'scaleY(0.06)', offset: 0.45 }, { transform: 'scaleY(1)' }],
      { duration: 260, easing: 'ease-in-out', fill: 'none' }
    );
    return a.finished.catch(() => {});
  };

  const lookTo = (x, y, ms = 420) => {
    if (!active) return Promise.resolve();
    const a = pupil.animate([{ transform: `translate(${x}px, ${y}px)` }], {
      duration: ms,
      easing: 'cubic-bezier(.5,0,.2,1)',
      fill: 'forwards'
    });
    return a.finished
      .then(() => {
        px = x;
        py = y;
        pupil.style.transform = `translate(${x}px, ${y}px)`;
        a.cancel();
      })
      .catch(() => {});
  };

  async function idleLoop() {
    while (active && idling && inView) {
      await lookTo(-dx, -1.5);
      if (!active || !idling) break;
      await wait(650);
      await lookTo(dx, 1);
      if (!active || !idling) break;
      await wait(700);
      await lookTo(0, 0, 350);
      if (!active || !idling) break;
      await wait(900);
    }
  }

  const armIdle = () => {
    clearTimeout(idleTimer);
    idleTimer = setTimeout(() => {
      if (!following || idling || !active) return;
      idling = true;
      cancelAnimationFrame(raf);
      raf = 0;
      idleLoop();
    }, 2500);
  };

  function step() {
    raf = 0;
    if (!active || !following || idling || !inView) return;
    let gx = 0;
    let gy = 0;
    if (mx !== null) {
      const r = box.getBoundingClientRect();
      const vx = mx - (r.left + (CX / W) * r.width);
      const vy = my - (r.top + (CY / H) * r.height);
      const d = Math.hypot(vx, vy) || 1;
      const k = Math.min(1, d / (window.innerWidth * 0.35));
      gx = (vx / d) * k * dx;
      gy = (vy / d) * k * RY * 0.35;
    }
    px += (gx - px) * 0.18;
    py += (gy - py) * 0.18;
    pupil.style.transform = `translate(${px.toFixed(2)}px, ${py.toFixed(2)}px)`;
    if (Math.abs(gx - px) + Math.abs(gy - py) > 0.02) raf = requestAnimationFrame(step);
  }

  function follow() {
    if (!raf && following && !idling && inView && active) raf = requestAnimationFrame(step);
  }

  async function blinks() {
    while (active && inView) {
      await wait(2500 + Math.random() * 3000);
      if (!active || !inView) break;
      await blink();
      if (Math.random() < 0.25) await blink();
    }
  }

  async function open() {
    opened = true;
    lid.style.opacity = '';
    const a = lid.animate(
      [
        { transform: 'scaleY(0.04)', opacity: 0 },
        { transform: 'scaleY(0.04)', opacity: 1, offset: 0.12 },
        { transform: 'scaleY(1.08)', offset: 0.7 },
        { transform: 'scaleY(1)', opacity: 1 }
      ],
      { duration: 650, easing: 'cubic-bezier(.3,.7,.3,1)', fill: 'forwards' }
    );
    await a.finished.catch(() => {});
    if (!active) return;
    await wait(250);
    await blink();
    await lookTo(-dx, -1.5);
    await wait(500);
    await lookTo(dx, 1);
    await wait(550);
    await lookTo(0, 0, 350);
    following = true;
    follow();
    blinks();
    armIdle();
  }

  const onMove = (e) => {
    mx = e.clientX;
    my = e.clientY;
    if (idling) {
      idling = false;
      pupil.style.transform = `translate(${px}px, ${py}px)`;
    }
    if (following) armIdle();
    follow();
    const r = box.getBoundingClientRect();
    const over = mx > r.left && mx < r.right && my > r.top && my < r.bottom;
    if (over && !fluttering && opened) {
      fluttering = true;
      (async () => {
        while (active && fluttering && inView) {
          await blink();
          await wait(80 + Math.random() * 80);
        }
      })();
    }
    fluttering = over && opened;
  };

  const check = () => {
    if (!active || !box.isConnected) return;
    const r = box.getBoundingClientRect();
    const was = inView;
    inView = r.width > 0 && r.bottom > 0 && r.top < window.innerHeight;
    if (!opened && readyFn() && r.width > 0 && r.top < window.innerHeight * atRatio && r.bottom > 0) {
      open();
    } else if (following && inView && !was) {
      follow();
      blinks();
    }
  };

  const mo = new MutationObserver(check);
  mo.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
  mo.observe(document.body, { attributes: true, attributeFilter: ['class', 'data-page'] });
  window.addEventListener('pointermove', onMove, { passive: true });
  window.addEventListener('scroll', check, { passive: true });
  window.addEventListener('resize', check, { passive: true });
  check();

  return () => {
    active = false;
    cancelAnimationFrame(raf);
    clearTimeout(idleTimer);
    timers.forEach(clearTimeout);
    mo.disconnect();
    window.removeEventListener('pointermove', onMove);
    window.removeEventListener('scroll', check);
    window.removeEventListener('resize', check);
    delete box.dataset.eyeMounted;
  };
}

/* ------------------------------------------- Interactive Chips (Wave/Mouth) --- */
function mountChips(scope) {
  const yellow = scope.querySelector('.hs-intro .chip--yellow, .ab-pill--1');
  const green = scope.querySelector('.hs-intro .chip--green, .ab-pill--2');
  if (!yellow && !green) return () => {};
  if (yellow?.dataset.chipInit === '1' || green?.dataset.chipInit === '1') return () => {};
  if (yellow) yellow.dataset.chipInit = '1';
  if (green) green.dataset.chipInit = '1';

  const makeEl = (tag, attrs, parent) => {
    const n = document.createElementNS(NS, tag);
    for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
    parent.append(n);
    return n;
  };

  let waveEl = null;
  let ysvg = null;
  if (yellow) {
    ysvg = document.createElementNS(NS, 'svg');
    ysvg.setAttribute('class', 'chip__icon');
    ysvg.setAttribute('viewBox', '0 -27 278 54');
    ysvg.setAttribute('aria-hidden', 'true');
    yellow.append(ysvg);
    const gid = `wgrad-${Math.random().toString(36).slice(2, 7)}`;
    const grad = makeEl(
      'linearGradient',
      { id: gid, gradientUnits: 'userSpaceOnUse', x1: 0, y1: 0, x2: 278, y2: 0 },
      makeEl('defs', {}, ysvg)
    );
    [
      [0, '#fab700'],
      [0.2, '#fffef8'],
      [0.8, '#fffef8'],
      [1, '#fab700']
    ].forEach(([o, c]) => makeEl('stop', { offset: o, 'stop-color': c }, grad));
    waveEl = makeEl('path', { fill: `url(#${gid})`, d: '' }, ysvg);
  }

  let mouth = null;
  if (green) {
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('class', 'chip__icon chip__icon--mouth');
    svg.setAttribute('viewBox', '-92 -27 184 54');
    svg.setAttribute('aria-hidden', 'true');
    svg.style.setProperty('--mouth-fill', '#f8e7bf');
    svg.style.setProperty('--mouth-ink', '#151611');
    green.append(svg);

    const g = makeEl(
      'g',
      { fill: 'none', stroke: '#f4f3eb', 'stroke-width': 2.2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' },
      svg
    );
    mouth = {
      svg,
      inside: makeEl('path', { fill: 'var(--mouth-fill)', stroke: 'none' }, g),
      upper: makeEl('path', {}, g),
      lower: makeEl('path', {}, g),
      dl: makeEl('circle', { r: 3.4, fill: '#f4f3eb', stroke: 'none' }, svg),
      dr: makeEl('circle', { r: 3.4, fill: '#f4f3eb', stroke: 'none' }, svg)
    };
  }

  const WAVE = { x0: -8, x1: 286, line: 1.2, step: 44, first: 51, push: 0.55 };
  const STR = { n: 24, tension: 22000, damp: 7, grab: 5, snap: 8 };
  const sy = new Float32Array(STR.n + 1);
  const sv = new Float32Array(STR.n + 1);
  const pull = { on: false, x: 0, y: 0, ly: null };
  const SX = (i) => WAVE.x0 + ((WAVE.x1 - WAVE.x0) * i) / STR.n;
  const stringY = (x) => {
    const f = clamp01((x - WAVE.x0) / (WAVE.x1 - WAVE.x0)) * STR.n;
    const i = Math.min(STR.n - 1, Math.floor(f));
    return sy[i] + (sy[i + 1] - sy[i]) * (f - i);
  };

  function wavePath(t) {
    const period = 1.7;
    const k = (t / period) % 1;
    const shift = smooth(clamp01(k / WAVE.push)) * WAVE.step;
    const A = WAVE.first;
    const B = A + 4 * WAVE.step;
    const blobs = [];
    for (let i = -1; i <= 4; i++) {
      const c = A + i * WAVE.step + shift;
      if (c <= A || c >= B) continue;
      const u = (c - A) / (B - A);
      const edge = smooth(clamp01(Math.min(u, 1 - u) / 0.25));
      const big = 0.5 - 0.5 * Math.cos(4 * Math.PI * u);
      blobs.push({ c, H: edge * (4.9 + 5 * big), W: Math.max(1, edge * (11.5 + 9 * big)) });
    }
    const half = (x) => {
      let h = WAVE.line;
      for (const b of blobs) {
        const v = (x - b.c) / b.W;
        if (Math.abs(v) < 1) {
          h = Math.max(h, WAVE.line + Math.max(0, b.H - WAVE.line) * Math.cos((v * Math.PI) / 2) ** 2);
        }
      }
      return h;
    };
    const top = [];
    const bot = [];
    for (let x = WAVE.x0; x <= WAVE.x1; x += 1) {
      const h = half(x);
      const y = stringY(x);
      top.push(`${x},${(y - h).toFixed(2)}`);
      bot.push(`${x},${(y + h).toFixed(2)}`);
    }
    return `M${top.join('L')}L${bot.reverse().join('L')}Z`;
  }

  let active = true;
  let inView = false;
  let waveT = 0;
  let last = 0;
  let s = 0;
  let v = 0;
  let goal = 0;
  let talkCycle = null;
  const eat = { phase: null, t0: 0, k: 0, mouth: null };
  const mouse = { dx: 0, dy: 0, t: 0, on: false, cx: -1e4, cy: -1e4 };
  const look = { x: 0, y: 0 };

  const CLOSED = { lx: -37.5, ly: 0, rx: 37.5, ry: 0, up: 0, low: 0 };
  const OPEN = { lx: -46, ly: 0, rx: 46, ry: 0, up: 0, low: 20 };
  const EAT_OPEN = { lx: -27, ly: 0, rx: 27, ry: 0, up: -11, low: 15 };

  const lureKey = `chip-${Math.random().toString(36).slice(2, 6)}`;
  registerBubbleLure(() => {
    if (!inView || !eat.phase || !eat.mouth || !mouth) return null;
    const m = eat.mouth;
    const r = mouth.svg.getBoundingClientRect();
    if (!r.width) return null;
    const sc = r.width / 184;
    const cx = (m.lx + m.rx) / 2;
    const cy = (m.ly + m.ry) / 2 + (m.up + m.low) / 2;
    return {
      x: r.left + (cx + 92) * sc,
      y: r.top + (cy + 27) * sc,
      r: Math.max(1, ((m.low - m.up) / 2) * sc * 0.75),
      hide: eat.phase !== 'open'
    };
  }, lureKey);

  const onMove = (e) => {
    if (ysvg) {
      const r = ysvg.getBoundingClientRect();
      if (r.width) {
        const x = ((e.clientX - r.left) / r.width) * 278;
        const y = ((e.clientY - r.top) / r.height) * 54 - 27;
        const inX = x > 4 && x < 274;
        if (pull.on) {
          if (!inX || Math.abs(y) > STR.snap) pull.on = false;
          else Object.assign(pull, { x, y });
        } else if (inX && Math.abs(y) < 27) {
          const s0 = stringY(x);
          const crossed = pull.ly != null && (pull.ly - s0) * (y - s0) < 0;
          if (Math.abs(y - s0) < STR.grab || crossed) {
            Object.assign(pull, { on: true, x, y: Math.max(-STR.snap, Math.min(STR.snap, y)) });
          }
        }
        pull.ly = inX && Math.abs(y) < 27 ? y : null;
      }
    }
    if (green) {
      const r = green.getBoundingClientRect();
      if (r.width) {
        const nx = (e.clientX - (r.left + r.width / 2)) / (window.innerWidth * 0.5);
        const ny = (e.clientY - (r.top + r.height / 2)) / (window.innerHeight * 0.5);
        mouse.dx = 14 * Math.max(-1, Math.min(1, nx));
        mouse.dy = 5 * Math.max(-1, Math.min(1, ny));
        mouse.t = performance.now();
        mouse.on = true;
        mouse.cx = e.clientX;
        mouse.cy = e.clientY;
      }
    }
  };

  let raf = 0;
  const tick = (now) => {
    raf = 0;
    if (!active) return;
    const dt = Math.min(0.05, last ? (now - last) / 1000 : 1 / 60);
    last = now;

    if (waveEl) {
      waveT += dt;
      const sub = Math.ceil(dt / 0.002);
      const h = dt / sub;
      for (let k = 0; k < sub; k++) {
        for (let i = 1; i < STR.n; i++) sv[i] += (STR.tension * (sy[i - 1] - 2 * sy[i] + sy[i + 1]) - STR.damp * sv[i]) * h;
        for (let i = 1; i < STR.n; i++) sy[i] += sv[i] * h;
      }
      if (pull.on) {
        for (let i = 1; i < STR.n; i++) {
          const x = SX(i);
          const w = x < pull.x ? (x - WAVE.x0) / (pull.x - WAVE.x0) : (WAVE.x1 - x) / (WAVE.x1 - pull.x);
          const y = pull.y * w;
          sv[i] = (y - sy[i]) / Math.max(dt, 1e-3);
          sy[i] = y;
        }
      }
      waveEl.setAttribute('d', wavePath(waveT));
    }

    if (mouth) {
      const opening = goal > s;
      const k = 400 * (opening ? 1 : 0.55);
      const z = opening ? 0.55 : 0.8;
      v += (k * (goal - s) - 2 * z * Math.sqrt(k) * v) * dt;
      s += v * dt;

      const tSec = now / 1000;
      if (!talkCycle || tSec > talkCycle.t0 + talkCycle.on + talkCycle.off) {
        talkCycle = { t0: tSec, on: 2.6 + Math.random() * 1.6, off: 1.2 + Math.random() };
      }
      const tx = tSec - talkCycle.t0;
      const talkAmt =
        tx <= talkCycle.on
          ? smooth(clamp01(tx / 0.35)) *
            smooth(clamp01((talkCycle.on - tx) / 0.4)) *
            (0.35 + 0.65 * Math.abs(Math.sin(tx * 5.2) * Math.sin(tx * 1.7 + 1.2)))
          : 0;
      const openAmt = s * talkAmt;

      const m = {
        lx: CLOSED.lx + (OPEN.lx - CLOSED.lx) * openAmt,
        ly: 0,
        rx: CLOSED.rx + (OPEN.rx - CLOSED.rx) * openAmt,
        ry: 0,
        up: CLOSED.up + (OPEN.up - CLOSED.up) * openAmt,
        low: CLOSED.low + (OPEN.low - CLOSED.low) * openAmt
      };

      if (mouse.on && green) {
        const gr = green.getBoundingClientRect();
        const ex = Math.max(0, Math.abs(mouse.cx - (gr.left + gr.width / 2)) - gr.width / 2);
        const ey = Math.max(0, Math.abs(mouse.cy - (gr.top + gr.height / 2)) - gr.height / 2);
        const d = Math.hypot(ex, ey) / Math.max(1, gr.width);
        if (!eat.phase && d < 0.45) Object.assign(eat, { phase: 'open', t0: now });
        else if (eat.phase && d > 0.9) eat.phase = null;
        else if (eat.phase === 'open' && now - eat.t0 > 650) Object.assign(eat, { phase: 'chomp', t0: now });
        else if (eat.phase === 'chomp' && now - eat.t0 > 520) eat.phase = 'full';
      }

      const want = eat.phase === 'open' ? 1 : 0;
      eat.k += (want - eat.k) * (1 - Math.exp(-dt * (want ? 9 : 16)));
      if (eat.k > 0.002) {
        for (const prop in EAT_OPEN) m[prop] = m[prop] + (EAT_OPEN[prop] - m[prop]) * eat.k;
      }

      const still = now - mouse.t > 2500;
      const f = 1 - Math.exp(-dt * 6);
      look.x += ((still || !mouse.on ? 0 : mouse.dx) - look.x) * f;
      look.y += ((still || !mouse.on ? 0 : mouse.dy) - look.y) * f;
      m.lx += look.x;
      m.rx += look.x;
      m.ly += look.y;
      m.ry += look.y;
      eat.mouth = m;

      const L = [m.lx, m.ly];
      const R = [m.rx, m.ry];
      const mid = [(L[0] + R[0]) / 2, (L[1] + R[1]) / 2];
      const cu = [mid[0], mid[1] + 2 * m.up];
      const cl = [mid[0], mid[1] + 2 * m.low];
      const pt = (P) => `${P[0].toFixed(2)},${P[1].toFixed(2)}`;
      const upper = `M${pt(L)}Q${pt(cu)} ${pt(R)}`;
      const lower = `M${pt(L)}Q${pt(cl)} ${pt(R)}`;
      const inside = `M${pt(L)}Q${pt(cu)} ${pt(R)}Q${pt(cl)} ${pt(L)}Z`;
      mouth.upper.setAttribute('d', upper);
      mouth.lower.setAttribute('d', lower);
      mouth.inside.setAttribute('d', inside);
      mouth.dl.setAttribute('cx', L[0].toFixed(2));
      mouth.dl.setAttribute('cy', L[1].toFixed(2));
      mouth.dr.setAttribute('cx', R[0].toFixed(2));
      mouth.dr.setAttribute('cy', R[1].toFixed(2));
    }

    if (inView) raf = requestAnimationFrame(tick);
  };

  const checkScroll = () => {
    const refEl = green || yellow;
    if (!refEl) return;
    const r = refEl.getBoundingClientRect();
    const visibleNow = r.bottom > -80 && r.top < window.innerHeight + 80;
    if (visibleNow && !inView) {
      inView = true;
      if (!raf) raf = requestAnimationFrame(tick);
    }
    if (!green) return;
    const c = r.top + r.height / 2;
    goal = clamp01((window.innerHeight * 0.95 - c) / (window.innerHeight * 0.5));
  };

  if (waveEl) waveEl.setAttribute('d', wavePath(0.2));
  checkScroll();
  if (!raf && inView) raf = requestAnimationFrame(tick);

  const io = new IntersectionObserver(
    (entries) => {
      inView = entries.some((e) => e.isIntersecting);
      if (inView && !raf) {
        checkScroll();
        raf = requestAnimationFrame(tick);
      }
    },
    { rootMargin: '100px 0px' }
  );
  if (yellow) io.observe(yellow);
  if (green) io.observe(green);

  window.addEventListener('pointermove', onMove, { passive: true });
  window.addEventListener('scroll', checkScroll, { passive: true });

  return () => {
    active = false;
    cancelAnimationFrame(raf);
    io.disconnect();
    registerBubbleLure(null, lureKey);
    window.removeEventListener('pointermove', onMove);
    window.removeEventListener('scroll', checkScroll);
  };
}

/* ------------------------------------------- Bayer 8x8 Per-Line TitleFX --- */
function mountTitleFx(scope) {
  if (reducedMotion.matches) return () => {};
  const els = [...scope.querySelectorAll('.hs-about__statement, .ab-aim')].filter(
    (el) => el.dataset.tfxInit !== '1'
  );
  if (!els.length) return () => {};

  const BAYER8 = [
    0, 32, 8, 40, 2, 34, 10, 42, 48, 16, 56, 24, 50, 18, 58, 26,
    12, 44, 4, 36, 14, 46, 6, 38, 60, 28, 52, 20, 62, 30, 54, 22,
    3, 35, 11, 43, 1, 33, 9, 41, 51, 19, 59, 27, 49, 17, 57, 25,
    15, 47, 7, 39, 13, 45, 5, 37, 63, 31, 55, 23, 61, 29, 53, 21
  ];
  const ramps = new Map();
  const rampUrl = (cols, color) => {
    const key = `${cols}|${color}`;
    if (ramps.has(key)) return ramps.get(key);
    const c = document.createElement('canvas');
    c.width = cols;
    c.height = 8;
    const g = c.getContext('2d');
    g.fillStyle = color;
    for (let x = 0; x < cols; x++) {
      const t = (x + 0.5) / cols;
      for (let y = 0; y < 8; y++) if ((BAYER8[y * 8 + (x % 8)] + 0.5) / 64 < 1 - t) g.fillRect(x, y, 1, 1);
    }
    const url = `url(${c.toDataURL()})`;
    ramps.set(key, url);
    return url;
  };

  const titles = els.map((el) => {
    el.dataset.tfxInit = '1';
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    const nodes = [];
    while (walker.nextNode()) if (walker.currentNode.nodeValue.trim()) nodes.push(walker.currentNode);
    nodes.forEach((t) => {
      const frag = document.createDocumentFragment();
      t.nodeValue.split(/(\s+)/).forEach((part) => {
        if (!part) return;
        if (/^\s+$/.test(part)) frag.appendChild(document.createTextNode(part));
        else {
          const w = document.createElement('span');
          w.className = 'tfx-w';
          w.style.display = 'inline';
          w.textContent = part;
          frag.appendChild(w);
        }
      });
      t.replaceWith(frag);
    });
    return { el, words: [...el.querySelectorAll('.tfx-w')], lines: [], layers: [], on: false };
  });

  if (!document.getElementById('tfx-style')) {
    const style = document.createElement('style');
    style.id = 'tfx-style';
    style.textContent =
      '.tfx-on{color:#000 !important}.tfx-ln{position:absolute;overflow:hidden;mix-blend-mode:lighten;pointer-events:none}' +
      '.tfx-ln > i{position:absolute;left:0;top:0;height:100%;will-change:transform;image-rendering:pixelated}';
    document.head.appendChild(style);
  }

  function buildLines(t) {
    t.layers.forEach((n) => n.remove());
    t.layers = [];
    if (getComputedStyle(t.el).position === 'static') t.el.style.position = 'relative';
    const base = t.el.getBoundingClientRect();
    if (!base.width) return;

    const lines = [];
    t.words.forEach((w) => {
      const r = w.getBoundingClientRect();
      const top = r.top - base.top;
      let ln = lines.find((l) => Math.abs(l.top - top) < r.height / 4);
      if (!ln) {
        ln = { top, h: r.height, left: Infinity, right: -Infinity, p: 0 };
        lines.push(ln);
      }
      ln.left = Math.min(ln.left, r.left - base.left);
      ln.right = Math.max(ln.right, r.right - base.left);
    });
    lines.forEach((l) => (l.width = Math.max(1, l.right - l.left)));
    t.lines = lines;
    t.el.classList.add('tfx-on');

    const pad = (parseFloat(getComputedStyle(t.el).fontSize) || 16) * 0.2;
    const x0 = Math.min(...lines.map((l) => l.left)) - pad;
    const W = Math.max(...lines.map((l) => l.right)) + pad - x0;
    const mid = (i) => lines[i].top + lines[i].h / 2;
    const bas = 'rgb(225,224,216)';
    const fin = '#000000';
    const acc = '#85fc56';

    lines.forEach((l, i) => {
      const y0 = i ? (mid(i - 1) + mid(i)) / 2 : mid(i) - l.h * 0.36;
      const y1 = i < lines.length - 1 ? (mid(i) + mid(i + 1)) / 2 : mid(i) + l.h * 0.65;
      const b = Math.max(8, Math.round(0.18 * l.width));
      const ln = document.createElement('i');
      ln.className = 'tfx-ln';
      ln.setAttribute('aria-hidden', 'true');
      Object.assign(ln.style, { left: `${x0}px`, top: `${y0}px`, width: `${W}px`, height: `${y1 - y0}px`, background: bas });

      const done = document.createElement('i');
      done.style.width = `${W + 2 * pad}px`;
      done.style.background = fin;

      const band = document.createElement('i');
      band.style.width = `${2 * b}px`;
      band.style.backgroundImage = `${rampUrl(b, fin)}, ${rampUrl(b, acc)}, linear-gradient(90deg, ${acc} ${b}px, ${bas} ${b}px)`;
      band.style.backgroundSize = `${b}px 8px, ${b}px 8px, 100% 100%`;
      band.style.backgroundPosition = `0 0, ${b}px 0, 0 0`;
      band.style.backgroundRepeat = 'repeat-y, repeat-y, no-repeat';

      ln.append(done, band);
      t.el.append(ln);
      t.layers.push(ln);
      Object.assign(l, { W, dw: W + 2 * pad, b, o: l.left - pad - x0, run: l.width + 2 * pad + 2 * b, done, band, key: '' });
    });
  }

  function paint(t) {
    t.lines.forEach((l) => {
      if (!l.band) return;
      let x = l.o - 2 * l.b + l.p * l.run;
      if (l.p <= 0) x = -2 * l.b - 1;
      else if (l.p >= 1) x = l.W + 1;
      x = Math.round(x);
      if (l.key === x) return;
      l.key = x;
      l.band.style.transform = `translate3d(${x}px,0,0)`;
      l.done.style.transform = `translate3d(${x - l.dw}px,0,0)`;
    });
  }

  let raf = 0;
  let last = 0;
  let alive = true;
  const frame = (t0) => {
    raf = 0;
    if (!alive) return;
    const dt = last ? Math.min(0.1, (t0 - last) / 1000) : 1 / 60;
    last = t0;
    const ease = 1 - Math.pow(0.8, dt * 60);
    let moving = false;
    const vh = window.innerHeight;
    const a = 0.94 * vh;
    const span = Math.max(1, (0.94 - 0.45) * vh);

    for (const t of titles) {
      if (!t.on || !t.lines.length) continue;
      const top = t.el.getBoundingClientRect().top;
      t.lines.forEach((l) => {
        const goal = clamp01((a - (top + l.top)) / span);
        l.p += (goal - l.p) * ease;
        if (Math.abs(goal - l.p) < 0.001) l.p = goal;
        else moving = true;
      });
      paint(t);
    }
    if (moving) raf = requestAnimationFrame(frame);
    else last = 0;
  };
  const kick = () => {
    if (!raf && alive) raf = requestAnimationFrame(frame);
  };

  titles.forEach((t) => buildLines(t));
  const io = new IntersectionObserver(
    (es) => {
      es.forEach((e) => {
        const t = titles.find((x) => x.el === e.target);
        if (t) t.on = e.isIntersecting;
      });
      kick();
    },
    { rootMargin: '20% 0px' }
  );
  titles.forEach((t) => io.observe(t.el));

  const ro = new ResizeObserver(() => {
    titles.forEach((t) => {
      buildLines(t);
      paint(t);
    });
    kick();
  });
  titles.forEach((t) => ro.observe(t.el));
  window.addEventListener('scroll', kick, { passive: true });
  document.fonts?.ready.then(() => {
    titles.forEach((t) => {
      buildLines(t);
      paint(t);
    });
    kick();
  });

  return () => {
    alive = false;
    cancelAnimationFrame(raf);
    io.disconnect();
    ro.disconnect();
    window.removeEventListener('scroll', kick);
    titles.forEach((t) => {
      t.el.classList.remove('tfx-on');
      t.layers.forEach((n) => n.remove());
      delete t.el.dataset.tfxInit;
    });
  };
}

/* ------------------------------------------- Story BL Wipe & Pinned Zoom --- */
function mountStoryZoom(scope) {
  const section = scope.querySelector('.hs-story[data-story-zoom]');
  if (!section || reducedMotion.matches || section.dataset.storyInit === '1') return () => {};
  section.dataset.storyInit = '1';

  const media = section.querySelector('.hs-story__media');
  const col = section.querySelector('.hs-story__col');
  const small = section.querySelector('.hs-story__small');
  const imgs = [section.querySelector('.hs-story__photo'), small].filter(Boolean);
  if (!media || imgs.length < 2) return () => {};

  const palette = ['#68f12b', '#f4f3eb', '#236c3c', '#c4ff6b', '#182220'];
  const bands = palette.map((c) => {
    const b = document.createElement('span');
    b.className = 'hs-story__band-c';
    b.style.background = c;
    b.style.zIndex = '2';
    media.append(b);
    return b;
  });

  let W = 0;
  let H = 0;
  let bar = 0;
  let pin = 0;
  let raf = 0;

  const paint = () => {
    raf = 0;
    if (!pin) return;
    const top = section.getBoundingClientRect().top + media.offsetTop;
    const t = Math.min(pin, Math.max(0, bar - top));
    media.style.transform = `translate3d(0, ${t}px, 0)`;
    if (col) col.style.transform = `translate3d(0, ${t}px, 0)`;

    const f = clamp01(t / pin);
    const nb = bands.length;
    const lag = 0.055;
    const span = 1 + nb * lag;
    const ease = (q) => 1 - (1 - clamp01(q)) ** 3;
    let full = -1;

    bands.forEach((b, j) => {
      const q = ease(f * span - j * lag);
      if (t <= 0 || q <= 0.001 || f >= 1) {
        b.style.visibility = 'hidden';
        return;
      }
      if (q >= 0.999) full = j;
      b.style.visibility = 'visible';
      b.style.left = '0px';
      b.style.top = `${(H - H * q).toFixed(2)}px`;
      b.style.width = `${(W * q).toFixed(2)}px`;
      b.style.height = `${(H * q).toFixed(2)}px`;
    });
    bands.forEach((b, j) => j < full && (b.style.visibility = 'hidden'));

    const qi = t <= 0 ? 0 : ease(f * span - 0.14);
    if (qi > 0.001) {
      small.style.visibility = 'visible';
      small.style.left = '0px';
      small.style.top = `${(H - H * qi).toFixed(2)}px`;
      small.style.width = `${(W * qi).toFixed(2)}px`;
      small.style.height = `${(H * qi).toFixed(2)}px`;
      small.style.zIndex = '4';
    } else {
      small.style.visibility = 'hidden';
    }
  };

  const measure = () => {
    const on = !mobileMQ.matches;
    section.classList.toggle('is-zoom', on);
    media.style.transform = '';
    if (col) col.style.transform = '';
    bands.forEach((b) => (b.style.visibility = 'hidden'));
    small.style.cssText = '';

    if (!on) {
      pin = 0;
      section.style.removeProperty('--story-pin');
      return;
    }
    W = media.clientWidth;
    H = media.clientHeight;
    bar = window.innerHeight - H;
    pin = Math.round(H);
    section.style.setProperty('--story-pin', `${pin}px`);
    paint();
  };

  const onScroll = () => {
    if (!raf) raf = requestAnimationFrame(paint);
  };
  const ro = new ResizeObserver(measure);
  ro.observe(section);
  window.addEventListener('scroll', onScroll, { passive: true });
  measure();

  return () => {
    ro.disconnect();
    window.removeEventListener('scroll', onScroll);
    cancelAnimationFrame(raf);
    bands.forEach((b) => b.remove());
    small.style.cssText = '';
    section.classList.remove('is-zoom');
    delete section.dataset.storyInit;
  };
}

/* ------------------------------------------- Dynamic Sub/Route FX --- */
export function refreshDynamicScrollEffects() {
  cleanups.splice(0).forEach((fn) => fn());

  // 1. 90-degree Cube-Flip Scheme bars ([data-flip3d])
  const FLIP_STAGGER = 0.07;
  document.querySelectorAll('[data-flip3d]').forEach((sc) => {
    if (!sc.getClientRects().length) return;
    const lines = [...sc.children].sort((a, b) => a.getBoundingClientRect().top - b.getBoundingClientRect().top);
    const n = lines.length;
    if (n < 2) return;
    const cols = lines.map((l) => getComputedStyle(l).backgroundColor);
    lines.forEach((l, i) => {
      l.style.setProperty('--cf', cols[i]);
      l.style.setProperty('--cb', cols[n - 1 - i]);
    });
    const setH = () => {
      const h = lines[0].offsetHeight || 60;
      const p = parseFloat(getComputedStyle(sc).perspective) || 1600;
      sc.style.setProperty('--h', `${h}px`);
      sc.style.setProperty('--k', (p / (p + h / 2)).toFixed(5));
    };
    setH();
    sc.classList.add('is-3d');

    const cur = new Array(n).fill(0);
    const goal = new Array(n).fill(0);
    let raf = 0;
    let last = 0;
    let active = true;

    const tick = (now) => {
      raf = 0;
      if (!active) return;
      const dt = last ? Math.min(0.1, (now - last) / 1000) : 1 / 60;
      last = now;
      const k = 1 - Math.exp(-dt * 9);
      let moving = false;
      lines.forEach((l, i) => {
        cur[i] += (goal[i] - cur[i]) * k;
        if (Math.abs(goal[i] - cur[i]) < 0.001) cur[i] = goal[i];
        else moving = true;
        l.style.setProperty('--t', cur[i].toFixed(4));
      });
      if (moving) raf = requestAnimationFrame(tick);
      else last = 0;
    };

    const update = () => {
      const r = sc.getBoundingClientRect();
      if (r.bottom < -window.innerHeight || r.top > window.innerHeight * 2) return;
      const c = (r.top + r.bottom) / 2;
      const t = clamp01((window.innerHeight * 0.85 - c) / (window.innerHeight * 0.3));
      const span = 1 - (n - 1) * FLIP_STAGGER;
      lines.forEach((_, i) => {
        const x = clamp01((t - i * FLIP_STAGGER) / span);
        goal[i] = smooth(x);
      });
      if (!raf) raf = requestAnimationFrame(tick);
    };
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', setH, { passive: true });
    update();
    cleanups.push(() => {
      active = false;
      cancelAnimationFrame(raf);
      window.removeEventListener('scroll', update);
      window.removeEventListener('resize', setH);
    });
  });

  // 2. Marquee Pause Outside Viewport
  const marqueeIo = new IntersectionObserver(
    (entries) => entries.forEach((e) => e.target.classList.toggle('is-off', !e.isIntersecting)),
    { rootMargin: '100px 0px' }
  );
  document.querySelectorAll('[data-marquee]').forEach((el) => {
    el.classList.add('is-off');
    marqueeIo.observe(el);
  });
  cleanups.push(() => marqueeIo.disconnect());

  // 3. Intro / About Chips + Eyes
  const activeView = document.querySelector('.page-view:not([hidden])') || document;
  const chipClean = mountChips(activeView);
  const eyeBox = activeView.querySelector('.hs-intro__eye, .ab-eye');
  const isIntro = eyeBox?.classList.contains('hs-intro__eye');
  const eyeClean = eyeBox
    ? mountSingleEye(
        eyeBox,
        () => !isIntro || mobileMQ.matches || document.documentElement.classList.contains('hero-row-dark'),
        0.92
      )
    : () => {};

  // 4. Story BL Zoom & TitleFX Bayer8 Halftone Sweep
  const storyClean = mountStoryZoom(activeView);
  const titleClean = mountTitleFx(activeView);

  cleanups.push(chipClean, eyeClean, storyClean, titleClean);
  ScrollTrigger.refresh();
}

/* ------------------------------------------- Main Scroll Entrypoint --- */
export function initScrollExperience() {
  const lenis = new Lenis({
    duration: 1.15,
    easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
    smoothWheel: true
  });

  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((time) => {
    lenis.raf(time * 1000);
  });
  gsap.ticker.lagSmoothing(0);

  // Scroll Progress Bar via CSS variable --sp
  const trackEl = document.getElementById('scroll-track');
  const updateProgress = () => {
    const scrollable = document.documentElement.scrollHeight - window.innerHeight;
    const p = scrollable > 4 ? Math.min(1, Math.max(0, window.scrollY / scrollable)) : 0;
    if (trackEl) trackEl.style.setProperty('--sp', p.toFixed(4));
    document.body.classList.toggle('has-sp', p > 0.01);
  };
  window.addEventListener('scroll', updateProgress, { passive: true });
  updateProgress();

  // Live Hanoi GMT+7 Clock
  const clockEl = document.getElementById('hanoi-clock');
  const updateClock = () => {
    if (!clockEl) return;
    const now = new Date();
    const utc = now.getTime() + now.getTimezoneOffset() * 60000;
    const hanoi = new Date(utc + 7 * 3600000);
    const hh = String(hanoi.getHours()).padStart(2, '0');
    const mm = String(hanoi.getMinutes()).padStart(2, '0');
    clockEl.innerHTML = `<span>HANOI</span><span>${hh}:${mm} GMT+7</span>`;
  };
  updateClock();
  setInterval(updateClock, 15000);

  // Menu & About Topbar Eye
  const barEye = document.querySelector('.cl__eye');
  if (barEye) {
    mountSingleEye(
      barEye,
      () =>
        document.documentElement.classList.contains('menu-open') ||
        (document.body.dataset.page === 'about' && document.body.classList.contains('has-sp')),
      1.2
    );
  }

  // Hero Dark-on-Row Trigger & Travel Split Clip (--split / .is-short)
  const heroSection = document.getElementById('section-hero');
  const heroStage = heroSection?.querySelector('.hero__stage');
  const heroSlots = [...document.querySelectorAll('[data-hero-slot]')];
  const travel = document.querySelector('[data-travel]');
  const travelText = travel?.querySelector('.hero__intro-text');
  if (travelText && !travelText.querySelector('.it-light')) {
    const raw = travelText.innerHTML;
    travelText.innerHTML = `<div class="it-light">${raw}</div><div class="it-dark" aria-hidden="true">${raw}</div>`;
  }

  let rowDark = null;
  let splitVal = -1;
  let onLight = null;
  const checkHeroAndTravel = () => {
    const homeActive = heroStage && heroStage.getClientRects().length;
    if (!homeActive) {
      if (rowDark) {
        rowDark = false;
        document.documentElement.classList.remove('hero-row-dark');
      }
      return;
    }

    const rects = heroSlots.map((s) => s.getBoundingClientRect());
    const tops = rects.map((r) => r.top);
    const isRow = !mobileMQ.matches && rects.length === 4 && Math.max(...tops) - Math.min(...tops) < 1.5;
    const touch = heroStage.getBoundingClientRect().bottom <= Math.max(...rects.map((r) => r.bottom)) + 1.5;
    const dark = isRow && touch;
    if (dark !== rowDark) {
      rowDark = dark;
      document.documentElement.classList.toggle('hero-row-dark', dark);
    }

    if (travel && travelText) {
      const t = travelText.getBoundingClientRect();
      const edge = heroStage.getBoundingClientRect().bottom;
      const midLight = (t.top + t.bottom) / 2 > edge;
      if (midLight !== onLight) travel.classList.toggle('is-on-light', (onLight = midLight));
      const s = Math.round(dark ? t.height + 1 : Math.min(Math.max(edge - t.top, 0), t.height + 1));
      if (s !== splitVal) travelText.style.setProperty('--split', `${(splitVal = s)}px`);
    }
  };

  const fitTravelShort = () => {
    if (!travel || !heroStage) return;
    travel.classList.remove('is-short');
    if (mobileMQ.matches) return;
    const prog = heroStage.querySelector('.hero__progress');
    const intro = travel.querySelector('.travel__intro');
    if (!prog || !intro) return;
    const u = heroStage.getBoundingClientRect().width / 1920;
    const top0 = window.innerHeight - (parseFloat(getComputedStyle(intro).bottom) || 0) - intro.offsetHeight;
    const bar0 = prog.getBoundingClientRect().bottom + window.scrollY;
    travel.classList.toggle('is-short', top0 < bar0 + 24 * u);
  };
  fitTravelShort();
  window.addEventListener('resize', () => {
    fitTravelShort();
    checkHeroAndTravel();
  });

  // Section 5: Staged hs-land cutouts (.is-staged)
  const land = document.querySelector('.hs-land');
  const landPieces = [...document.querySelectorAll('.hs-land [data-land-step]')].sort(
    (a, b) => +a.dataset.landStep - +b.dataset.landStep
  );
  if (land && landPieces.length) land.classList.add('is-staged');
  let landShown = -1;

  const onHomeScroll = () => {
    checkHeroAndTravel();
    if (land && land.getClientRects().length) {
      const r = land.getBoundingClientRect();
      const span = Math.max(1, r.height - window.innerHeight * 2);
      const p = clamp01(-r.top / span);
      const n = Math.min(landPieces.length, Math.floor(p * (landPieces.length + 1)));
      if (n !== landShown) {
        landShown = n;
        landPieces.forEach((el, i) => el.classList.toggle('is-in', i < n));
      }
    }
  };

  window.addEventListener('scroll', onHomeScroll, { passive: true });
  onHomeScroll();

  refreshDynamicScrollEffects();
  return lenis;
}
