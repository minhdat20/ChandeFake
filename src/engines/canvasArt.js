import { PORTRAITS, ROSTER } from '../data/bootcamp.js';
import { playShapeReveal, bakeFujiFilm, ditherCanvas, scrambleText } from './revealFx.js';
import { getBubbleState, registerBubbleLure } from './glassBubble.js';

export function initPreloader() {
  const backdrop = document.getElementById('preloader');
  const cv = document.getElementById('preloader-dither');
  const pctEl = document.getElementById('loader-pct');
  const fillEl = document.getElementById('loader-fill');
  const barEl = document.getElementById('loader-bar');
  const segEl = document.getElementById('loader-segs');
  if (!backdrop || !cv) return;

  document.documentElement.classList.add('cl-loading');

  const ctx = cv.getContext('2d');
  cv.width = window.innerWidth;
  cv.height = window.innerHeight;

  const BAYER = [
    [0, 8, 2, 10],
    [12, 4, 14, 6],
    [3, 11, 1, 9],
    [15, 7, 13, 5]
  ];

  function drawPixelDissolve(fadeOutRatio) {
    ctx.clearRect(0, 0, cv.width, cv.height);
    if (fadeOutRatio <= 0.001) {
      ctx.fillStyle = '#0f1513';
      ctx.fillRect(0, 0, cv.width, cv.height);
      return;
    }

    const coarse = 26;
    const cols = Math.ceil(cv.width / coarse);
    const rows = Math.ceil(cv.height / coarse);

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const b = (BAYER[r & 3][c & 3] + 0.5) / 16;
        const hash = ((r * 73 + c * 139) % 17) / 17;
        const threshold = b * 0.65 + hash * 0.35;

        if (fadeOutRatio < threshold - 0.14) {
          ctx.fillStyle = '#0f1513';
          ctx.fillRect(c * coarse, r * coarse, coarse, coarse);
        } else if (fadeOutRatio < threshold + 0.08) {
          const sub = coarse * 0.5;
          for (let sr = 0; sr < 2; sr++) {
            for (let sc = 0; sc < 2; sc++) {
              const pick = (r * 7 + c * 11 + sr * 3 + sc * 5) % 5;
              if (pick === 0 || pick === 1) ctx.fillStyle = '#68f12b';
              else if (pick === 2) ctx.fillStyle = '#f4f3eb';
              else if (pick === 3) ctx.fillStyle = '#0f1513';
              else continue;
              ctx.fillRect(c * coarse + sc * sub, r * coarse + sr * sub, sub - 1, sub - 1);
            }
          }
        }
      }
    }
  }

  let progress = 0;
  let phase = 'loading';
  const start = performance.now();
  const loadDuration = 950;
  let slideStart = 0;

  function draw(now) {
    if (phase === 'loading') {
      const raw = Math.min(1, (now - start) / loadDuration);
      progress = 1 - Math.pow(1 - raw, 2.2);
      const pct = Math.round(progress * 100);
      if (pctEl) pctEl.textContent = `${String(pct).padStart(2, '0')}%`;
      if (fillEl) fillEl.style.width = `${(progress * 100).toFixed(1)}%`;
      if (segEl) {
        const activeSegs = Math.round(progress * 6);
        segEl.innerHTML = Array.from(
          { length: 6 },
          (_, i) => `<i class="${i < activeSegs ? 'is-on' : ''}"></i>`
        ).join('');
      }
      drawPixelDissolve(0);

      if (raw >= 1) {
        phase = 'sliding';
        slideStart = now;
        barEl?.classList.add('is-sliding');
        backdrop.style.background = 'transparent';
      }
      requestAnimationFrame(draw);
    } else if (phase === 'sliding') {
      const sp = Math.min(1, (now - slideStart) / 620);
      drawPixelDissolve(sp);
      if (sp >= 1) {
        phase = 'done';
        backdrop.classList.add('is-done');
        document.documentElement.classList.remove('cl-loading');
      } else {
        requestAnimationFrame(draw);
      }
    }
  }

  requestAnimationFrame(draw);
}

/* ----------------------------------------------------- Portrait Baking --- */
function bakePortraitCanvas(img, w, h, levels) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d', { willReadFrequently: true });
  ctx.fillStyle = '#0f1513';
  ctx.fillRect(0, 0, w, h);
  if (img && img.complete && img.naturalWidth) {
    const ir = img.naturalWidth / img.naturalHeight;
    const br = w / h;
    let dw = w;
    let dh = h;
    let dx = 0;
    let dy = 0;
    if (ir > br) {
      dw = h * ir;
      dx = (w - dw) * 0.5;
    } else {
      dh = w / ir;
      dy = (h - dh) * 0.5;
    }
    ctx.drawImage(img, dx, dy, dw, dh);
    bakeFujiFilm(c, w / 234);
    if (levels >= 2) ditherCanvas(c, levels);
  }
  return c;
}

export function initHeroCards() {
  const cardEls = Array.from(document.querySelectorAll('.hero-card'));
  const progBar = document.getElementById('hero-card-prog');
  if (!cardEls.length) return;

  const imgs = PORTRAITS.map((src) => {
    const img = new Image();
    img.src = src;
    return img;
  });

  const renderedCache = new Map();
  function getBakedPortrait(idx, w, h, levels) {
    const pIdx = ((idx % imgs.length) + imgs.length) % imgs.length;
    const key = `${pIdx}|${w}|${h}|${levels}`;
    const img = imgs[pIdx];
    if (renderedCache.has(key) && img.complete && img.naturalWidth) return renderedCache.get(key);
    const cv = bakePortraitCanvas(img, w, h, levels);
    if (img.complete && img.naturalWidth) renderedCache.set(key, cv);
    return cv;
  }

  const state = cardEls.map((el, i) => {
    const cv = el.querySelector('.hero-card__cv');
    const media = el.querySelector('.hero-card__media');
    const levels = parseInt(el.dataset.levels || '4', 10);
    return {
      el,
      media,
      cv,
      ctx: cv.getContext('2d'),
      numEl: el.querySelector('.hero-card__num'),
      nameEl: el.querySelector('.hero-card__name'),
      levels,
      rosterIdx: i,
      drawn: false
    };
  });

  function drawStaticCard(item, rosterIdx) {
    const { cv, ctx, levels } = item;
    const baked = getBakedPortrait(rosterIdx, cv.width, cv.height, levels);
    ctx.clearRect(0, 0, cv.width, cv.height);
    ctx.drawImage(baked, 0, 0, cv.width, cv.height);
    const p = ROSTER[rosterIdx % ROSTER.length];
    if (item.numEl && !item.swapping) item.numEl.textContent = p.num;
    if (item.nameEl && !item.swapping) item.nameEl.textContent = p.name;
  }

  imgs.forEach((img) => {
    img.addEventListener('load', () => {
      state.forEach((item) => {
        if (!item.swapping) drawStaticCard(item, item.rosterIdx);
      });
    });
  });

  state.forEach((item) => drawStaticCard(item, item.rosterIdx));

  function swapCaption(el, newText) {
    if (!el) return;
    el.textContent = newText;
    scrambleText(el, 0);
  }

  const CYCLE_MS = 6000;
  const RETRACT_MS = 750;
  const STAGGER_MS = 240;
  let cyclePhase = 'fill';
  let phaseStart = performance.now();
  let stepOffset = 0;
  let swapping = false;

  async function triggerSwap() {
    if (swapping) return;
    swapping = true;
    stepOffset += 4;

    const reveals = state.map((item, idx) => {
      const nextIdx = (stepOffset + idx) % ROSTER.length;
      const fromCv = getBakedPortrait(item.rosterIdx, item.cv.width, item.cv.height, item.levels);
      const toCv = getBakedPortrait(nextIdx, item.cv.width, item.cv.height, item.levels);
      const person = ROSTER[nextIdx];
      item.swapping = true;

      const r = playShapeReveal(item.media, {
        from: fromCv,
        to: toCv,
        levels: item.levels,
        delay: idx * STAGGER_MS,
        onCover: () => {
          swapCaption(item.numEl, person.num);
          swapCaption(item.nameEl, person.name);
        },
        onDone: () => {
          item.rosterIdx = nextIdx;
          item.swapping = false;
          item.ctx.clearRect(0, 0, item.cv.width, item.cv.height);
          item.ctx.drawImage(toCv, 0, 0, item.cv.width, item.cv.height);
        }
      });
      return r.finished;
    });

    await Promise.all(reveals);
    swapping = false;
    document.dispatchEvent(new CustomEvent('chande-hero:swap-end'));
  }

  function tick(now) {
    const dt = now - phaseStart;
    if (cyclePhase === 'fill') {
      const p = Math.min(1, dt / CYCLE_MS);
      if (progBar) progBar.style.transform = `scaleX(${p.toFixed(4)})`;
      if (dt >= CYCLE_MS) {
        cyclePhase = 'retract';
        phaseStart = now;
        triggerSwap();
      }
    } else {
      const p = Math.max(0, 1 - dt / RETRACT_MS);
      if (progBar) progBar.style.transform = `scaleX(${p.toFixed(4)})`;
      if (dt >= RETRACT_MS && !swapping) {
        cyclePhase = 'fill';
        phaseStart = now;
      }
    }
    requestAnimationFrame(tick);
  }

  requestAnimationFrame(tick);
}

/* -------------------------------------------------------- Recap Canvas --- */
export function initRecapPreview() {
  const cv = document.getElementById('recap-canvas') || document.getElementById('recap-preview-canvas');
  if (!cv) return;
  const ctx = cv.getContext('2d');
  const frames = [
    '/assets/story-walk.jpg',
    '/assets/agenda-1.jpg',
    '/assets/agenda-2.jpg',
    '/assets/agenda-3.jpg',
    '/assets/land-bg.jpg'
  ].map((src) => {
    const img = new Image();
    img.src = src;
    return img;
  });

  const start = performance.now();
  function tick(now) {
    const t = Math.max(0, (now - start) * 0.001);
    const idx = Math.floor(t / 1.6) % frames.length;
    const nextIdx = (idx + 1) % frames.length;
    const local = (t % 1.6) / 1.6;

    const a = frames[idx];
    const b = frames[nextIdx];
    ctx.fillStyle = '#0f1513';
    ctx.fillRect(0, 0, cv.width, cv.height);

    if (a.complete && a.naturalWidth) {
      const zoom = 1 + local * 0.08;
      const zw = cv.width * zoom;
      const zh = cv.height * zoom;
      ctx.drawImage(a, (cv.width - zw) * 0.5, (cv.height - zh) * 0.5, zw, zh);
    }

    if (local > 0.78 && b.complete && b.naturalWidth) {
      ctx.save();
      ctx.globalAlpha = (local - 0.78) / 0.22;
      ctx.drawImage(b, 0, 0, cv.width, cv.height);
      ctx.restore();
    }

    ctx.fillStyle = 'rgba(104, 241, 43, 0.14)';
    ctx.fillRect(0, Math.floor((t * 140) % cv.height), cv.width, 3);

    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
}

/* --------------------------------------------------------- Land Cutouts --- */
export function initLandCutouts() {
  // 1. Receipt piece
  const receipt = document.querySelector('[data-cutout="receipt"]');
  if (receipt) {
    receipt.width = 920;
    receipt.height = 1040;
    const ctx = receipt.getContext('2d');
    const w = receipt.width;
    const h = receipt.height;
    ctx.clearRect(0, 0, w, h);

    ctx.save();
    ctx.beginPath();
    ctx.moveTo(40, 68);
    for (let x = 40; x <= w - 40; x += 28) {
      ctx.lineTo(x + 14, 44);
      ctx.lineTo(x + 28, 68);
    }
    ctx.lineTo(w - 40, h - 48);
    for (let x = w - 40; x >= 40; x -= 28) {
      ctx.lineTo(x - 14, h - 24);
      ctx.lineTo(x - 28, h - 48);
    }
    ctx.closePath();
    ctx.fillStyle = '#f5f2ea';
    ctx.fill();
    ctx.strokeStyle = '#182220';
    ctx.lineWidth = 4;
    ctx.stroke();

    ctx.fillStyle = '#68f12b';
    ctx.fillRect(88, 120, 224, 54);
    ctx.fillStyle = '#0f1513';
    ctx.font = '700 38px "Phudu", sans-serif';
    ctx.fillText('03 DAYS', 110, 160);

    ctx.font = '700 130px "Phudu", sans-serif';
    ctx.fillText('WORKJAM', 86, 330);
    ctx.fillStyle = '#245535';
    ctx.fillText('CHILL & FUN', 86, 456);

    ctx.strokeStyle = 'rgba(15, 21, 19, 0.25)';
    ctx.setLineDash([8, 8]);
    ctx.beginPath();
    ctx.moveTo(86, 515);
    ctx.lineTo(w - 86, 515);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.font = '600 26px "Geist Mono", monospace';
    ctx.fillStyle = '#0f1513';
    ctx.fillText('LOCATION : KE RETREAT, HANOI', 88, 580);
    ctx.fillText('DATE     : 02 - 04 OCT 2026', 88, 626);
    ctx.fillText('MEMBERS  : 46 DESIGNERS', 88, 672);

    for (let n = 1; n <= 5; n++) {
      const cx = 120 + n * 80;
      ctx.fillStyle = '#0f1513';
      ctx.fillText(String(n), cx - 8, 760);
      if (n <= 3) {
        ctx.strokeStyle = '#d93822';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.ellipse(cx, 751, 22, 26, -0.2, 0, Math.PI * 2);
        ctx.stroke();
      }
    }

    // Barcode at bottom
    ctx.fillStyle = '#0f1513';
    for (let bx = 92; bx < w - 120; bx += 14) {
      const bw = ((bx * 37) % 7) + 3;
      ctx.fillRect(bx, h - 180, bw, 84);
    }

    // Red (CHAN) stamp
    ctx.translate(w * 0.76, h * 0.7);
    ctx.rotate(-0.18);
    ctx.strokeStyle = '#d93822';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.arc(0, 0, 128, 0, Math.PI * 2);
    ctx.stroke();
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, 110, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#d93822';
    ctx.font = '700 66px "Phudu", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('(CHAN)', 0, 22);
    ctx.restore();
  }

  // 2. Jagged Postage Stamp + Red Starburst & Mini Group Photo
  const stamp = document.querySelector('[data-cutout="stamp"]');
  if (stamp) {
    stamp.width = 560;
    stamp.height = 660;
    const ctx = stamp.getContext('2d');
    const w = stamp.width;
    const h = stamp.height;
    const pStamp = new Image();
    pStamp.src = '/assets/agenda-3.jpg';

    const paintStamp = () => {
      ctx.clearRect(0, 0, w, h);

      ctx.fillStyle = '#f4f3eb';
      ctx.beginPath();
      const pad = 22;
      ctx.moveTo(pad, pad);
      const steps = 14;
      for (let i = 0; i < steps; i++) ctx.arc(pad + ((w - pad * 2) * (i + 0.5)) / steps, pad, 12, Math.PI, 0, true);
      for (let i = 0; i < steps; i++) ctx.arc(w - pad, pad + ((h - pad * 2) * (i + 0.5)) / steps, 12, -Math.PI * 0.5, Math.PI * 0.5, true);
      for (let i = steps - 1; i >= 0; i--) ctx.arc(pad + ((w - pad * 2) * (i + 0.5)) / steps, h - pad, 12, 0, Math.PI, true);
      for (let i = steps - 1; i >= 0; i--) ctx.arc(pad, pad + ((h - pad * 2) * (i + 0.5)) / steps, 12, Math.PI * 0.5, -Math.PI * 0.5, true);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#182220';
      ctx.fillRect(46, 46, w - 92, h - 92);

      // Framed gathering photo
      const px = 72;
      const py = 144;
      const pw = w - 144;
      const ph = 340;
      ctx.save();
      ctx.beginPath();
      ctx.rect(px, py, pw, ph);
      ctx.clip();
      if (pStamp.complete && pStamp.naturalWidth) {
        const ir = pStamp.naturalWidth / pStamp.naturalHeight;
        const br = pw / ph;
        const dw = ir > br ? ph * ir : pw;
        const dh = ir > br ? ph : pw / ir;
        ctx.drawImage(pStamp, px + (pw - dw) * 0.5, py + (ph - dh) * 0.5, dw, dh);
      } else {
        ctx.fillStyle = '#245535';
        ctx.fillRect(px, py, pw, ph);
      }
      ctx.restore();

      // Iconic red halftone floral burst overlapping top corner
      ctx.save();
      ctx.translate(w * 0.5, 290);
      ctx.strokeStyle = '#d93822';
      ctx.fillStyle = 'rgba(217, 56, 34, 0.9)';
      for (let k = 0; k < 12; k++) {
        ctx.save();
        ctx.rotate((k * Math.PI * 2) / 12);
        ctx.beginPath();
        ctx.ellipse(0, -68, 18, 52, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      ctx.fillStyle = '#fffef8';
      ctx.beginPath();
      ctx.arc(0, 0, 38, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#0f1513';
      ctx.font = '700 28px "Phudu", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('06', 0, 10);
      ctx.restore();

      ctx.fillStyle = '#68f12b';
      ctx.fillRect(66, 62, w - 132, 60);
      ctx.fillStyle = '#0f1513';
      ctx.font = '700 40px "Phudu", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('46 DESIGNERS', w * 0.5, 106);

      ctx.fillStyle = '#fffef8';
      ctx.font = '700 42px "Phudu", sans-serif';
      ctx.fillText('JOINED CHANDE', w * 0.5, h - 78);
      ctx.textAlign = 'left';
    };

    paintStamp();
    pStamp.addEventListener('load', paintStamp);
  }

  // 3. Nature + NHẬU Collage Cluster
  const cluster = document.querySelector('[data-cutout="clusters"]');
  if (cluster) {
    cluster.width = 960;
    cluster.height = 900;
    const ctx = cluster.getContext('2d');
    const w = cluster.width;
    const h = cluster.height;

    const drawCluster = (p1, p2) => {
      ctx.clearRect(0, 0, w, h);

      // Back polaroid frame (IMMERSED IN NATURE)
      ctx.save();
      ctx.translate(40, 30);
      ctx.fillStyle = '#e9e2c8';
      ctx.fillRect(0, 0, 560, 620);
      ctx.strokeStyle = '#0f1513';
      ctx.lineWidth = 6;
      ctx.strokeRect(0, 0, 560, 620);
      if (p1 && p1.complete && p1.naturalWidth) ctx.drawImage(p1, 28, 96, 504, 410);
      else {
        ctx.fillStyle = '#236c3c';
        ctx.fillRect(28, 96, 504, 410);
      }
      ctx.fillStyle = '#0f1513';
      ctx.font = '700 58px "Phudu", sans-serif';
      ctx.fillText('IMMERSED IN NATURE', 28, 72, 504);

      // Tape accent
      ctx.save();
      ctx.translate(80, 12);
      ctx.rotate(-0.18);
      ctx.fillStyle = 'rgba(250, 183, 0, 0.85)';
      ctx.fillRect(-60, -18, 120, 36);
      ctx.restore();
      ctx.restore();

      // Second offset card (SHARE TO UNDERSTAND)
      ctx.save();
      ctx.translate(330, 310);
      ctx.rotate(0.05);
      ctx.fillStyle = '#f4f3eb';
      ctx.fillRect(0, 0, 560, 480);
      ctx.strokeStyle = '#0f1513';
      ctx.lineWidth = 6;
      ctx.strokeRect(0, 0, 560, 480);
      if (p2 && p2.complete && p2.naturalWidth) ctx.drawImage(p2, 24, 24, 512, 340);
      else {
        ctx.fillStyle = '#1c2e22';
        ctx.fillRect(24, 24, 512, 340);
      }
      ctx.fillStyle = '#0f1513';
      ctx.fillRect(24, 380, 512, 74);
      ctx.fillStyle = '#68f12b';
      ctx.font = '700 46px "Phudu", sans-serif';
      ctx.fillText('SHARE TO UNDERSTAND', 42, 434, 476);
      ctx.restore();

      // CHILL pill sticker
      ctx.save();
      ctx.fillStyle = '#2c82c9';
      ctx.beginPath();
      ctx.roundRect(70, 595, 340, 88, 44);
      ctx.fill();
      ctx.strokeStyle = '#0f1513';
      ctx.lineWidth = 6;
      ctx.stroke();
      ctx.fillStyle = '#68f12b';
      ctx.font = '700 56px "Phudu", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('CHILL', 240, 658);
      ctx.restore();

      // NHẬU sticker
      ctx.save();
      ctx.translate(770, 260);
      ctx.rotate(-0.2);
      ctx.fillStyle = '#fab700';
      ctx.fillRect(-130, -52, 260, 104);
      ctx.strokeStyle = '#0f1513';
      ctx.lineWidth = 6;
      ctx.strokeRect(-130, -52, 260, 104);
      ctx.fillStyle = '#0f1513';
      ctx.font = '700 64px "Phudu", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('NHẬU', 0, 22);
      ctx.restore();
    };

    const img1 = new Image();
    img1.src = '/assets/story-walk.jpg';
    const img2 = new Image();
    img2.src = '/assets/agenda-3.jpg';
    drawCluster(null, null);
    img1.addEventListener('load', () => drawCluster(img1, img2));
    img2.addEventListener('load', () => drawCluster(img1, img2));
  }

  // 4. Agenda Stamp Badge between Day 2 shot and house
  const agStamp = document.getElementById('agenda-stamp-cv');
  if (agStamp) {
    const ctx = agStamp.getContext('2d');
    const w = agStamp.width;
    const h = agStamp.height;
    const cx = w / 2;
    const cy = h / 2;
    ctx.clearRect(0, 0, w, h);

    ctx.beginPath();
    ctx.arc(cx, cy, w * 0.46, 0, Math.PI * 2);
    ctx.fillStyle = '#68f12b';
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#0f1513';
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(cx, cy, w * 0.28, 0, Math.PI * 2);
    ctx.strokeStyle = '#0f1513';
    ctx.lineWidth = 3;
    ctx.stroke();

    const text = 'CHANDE BOOTCAMP • KE RETREAT • ';
    ctx.font = '700 17px "Geist Mono", monospace';
    ctx.fillStyle = '#0f1513';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (let i = 0; i < text.length; i++) {
      const a = (i / text.length) * Math.PI * 2 - Math.PI / 2;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(a);
      ctx.fillText(text[i], 0, -w * 0.37);
      ctx.restore();
    }

    ctx.font = '700 28px "Phudu", sans-serif';
    ctx.fillText('©26', cx, cy + 2);
  }
}

/* ------------------------------------------- Circle Rings & Bubble Peek --- */
let refreshRingsFn = () => {};

export function refreshRingCanvases() {
  refreshRingsFn();
}

export function initRingCanvases() {
  const CFG = {
    grow: 1.6,
    size: 1.12,
    reveal: 1.05,
    cells: 18,
    gap: 0.12,
    edge: 2.2,
    spin: 14,
    spinIn: 0.55
  };

  const fine = window.matchMedia('(pointer: fine)');
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const jit = Array.from({ length: 997 }, () => Math.random() - 0.5);

  let items = [];
  let near = null;
  let raf = 0;
  let lastT = 0;
  const ptr = { x: -1e9, y: -1e9 };

  const updateNear = () => {
    near = null;
    if (!fine.matches) return;
    for (const o of items) {
      if (!o.c.isConnected || !o.c.getClientRects().length) continue;
      const k = o.core.getBoundingClientRect();
      if (!k.width) continue;
      const outerR = k.width / 2;
      const kr = o.core === o.c ? outerR * o.coreRatio : outerR;
      const cx = k.left + outerR;
      const cy = k.top + outerR;
      if (Math.hypot(ptr.x - cx, ptr.y - cy) < kr * CFG.grow) {
        near = kr * CFG.size;
        break;
      }
    }
  };

  window.addEventListener(
    'pointermove',
    (e) => {
      if (e.pointerType !== 'mouse') return;
      ptr.x = e.clientX;
      ptr.y = e.clientY;
      updateNear();
    },
    { passive: true }
  );

  registerBubbleLure(() => {
    updateNear();
    return near ? { r: near } : null;
  }, 'circles');

  function hexToRgbStr(hex) {
    const n = parseInt(String(hex || '#182220').replace('#', ''), 16) || 0;
    return `${(n >> 16) & 255},${(n >> 8) & 255},${n & 255}`;
  }

  function makeCreaturePondCanvas(creature) {
    const cv = document.createElement('canvas');
    cv.width = 512;
    cv.height = 512;
    const ctx = cv.getContext('2d');
    const isKoi = creature === 'koi' || creature === 'bird';
    const bg = ctx.createRadialGradient(256, 256, 40, 256, 256, 280);
    bg.addColorStop(0, isKoi ? '#5e7e2e' : '#3e7b31');
    bg.addColorStop(0.55, isKoi ? '#365522' : '#1d4d27');
    bg.addColorStop(1, '#102418');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 512, 512);

    // Sunlit ripple ovals
    for (let i = 0; i < 18; i++) {
      const rx = 70 + ((i * 89) % 370);
      const ry = 70 + ((i * 137) % 370);
      const r = 18 + (i % 5) * 14;
      ctx.fillStyle = i % 3 === 0 ? 'rgba(182, 238, 110, 0.28)' : 'rgba(24, 54, 28, 0.42)';
      ctx.beginPath();
      ctx.arc(rx, ry, r, 0, Math.PI * 2);
      ctx.fill();
    }

    if (isKoi) {
      // Lily pads + vivid orange/white Koi fish silhouette
      [
        [150, 180, 54, 0.4],
        [340, 140, 44, -0.5],
        [170, 355, 48, 0.9],
        [350, 330, 58, 2.2]
      ].forEach(([lx, ly, lr, ang]) => {
        ctx.fillStyle = '#4e8a2e';
        ctx.beginPath();
        ctx.moveTo(lx, ly);
        ctx.arc(lx, ly, lr, ang + 0.25, ang + Math.PI * 2 - 0.25);
        ctx.closePath();
        ctx.fill();
      });

      const drawKoi = (fx, fy, rot, colA, colB) => {
        ctx.save();
        ctx.translate(fx, fy);
        ctx.rotate(rot);
        ctx.fillStyle = colA;
        ctx.beginPath();
        ctx.ellipse(0, 0, 58, 22, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(-48, 0);
        ctx.lineTo(-82, -22);
        ctx.lineTo(-74, 0);
        ctx.lineTo(-82, 22);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = colB;
        ctx.beginPath();
        ctx.ellipse(14, -4, 20, 12, 0.2, 0, Math.PI * 2);
        ctx.ellipse(-18, 5, 16, 10, -0.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      };
      drawKoi(230, 235, -0.55, '#fffaf0', '#f65500');
      drawKoi(305, 340, 2.35, '#ff7714', '#ffffff');
    } else {
      // Emerald mossy leaves & bright lime frog accent
      for (let i = 0; i < 9; i++) {
        ctx.save();
        ctx.translate(256 + Math.cos(i) * 110, 256 + Math.sin(i * 1.4) * 110);
        ctx.rotate(i * 0.7);
        ctx.fillStyle = i % 2 === 0 ? '#68f12b' : '#96d84e';
        ctx.globalAlpha = 0.55;
        ctx.beginPath();
        ctx.ellipse(0, 0, 44, 20, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      ctx.globalAlpha = 1;
      ctx.fillStyle = '#c8ff66';
      ctx.beginPath();
      ctx.ellipse(256, 256, 48, 34, -0.3, 0, Math.PI * 2);
      ctx.fill();
    }
    return cv;
  }

  function setupCircles() {
    items = [];
    document
      .querySelectorAll('.hs-about .circle, .ab-circles .circle, .ab-member[data-members]')
      .forEach((c) => {
        const baseCv = c.querySelector('.circle-base');
        const peekCv = c.querySelector('.peek-cv');
        if (!peekCv) return;

        const peekSrc = c.dataset.peekSrc || '';
        const peekFill = c.dataset.peekFill || '';
        const creature = c.dataset.creature || '';
        let peekImg = null;
        if (!peekFill) {
          if (creature === 'koi' || creature === 'frog' || creature === 'bird' || !peekSrc) {
            peekImg = makeCreaturePondCanvas(creature);
          } else {
            peekImg = new Image();
            peekImg.src = peekSrc;
          }
        }

        const ringColor = c.dataset.ring || '#68f12b';
        const coreColor = c.dataset.core || '#182220';
        const isDim = c.dataset.dim === '1';

        items.push({
          c,
          baseCv,
          bctx: baseCv ? baseCv.getContext('2d') : null,
          peekCv,
          pctx: peekCv.getContext('2d'),
          core: c.querySelector('.core, .ab-member__face') || c,
          ringColor,
          coreColor,
          tint: hexToRgbStr(coreColor),
          isDim,
          peekImg,
          peekFill,
          rot: 0,
          vel: 0,
          drawn: false,
          coreRatio: c.classList.contains('ab-member') ? 216 / 936 : 324 / 468
        });
      });
  }

  function drawBaseRing(o) {
    if (!o.baseCv || !o.bctx) return;
    const W = o.c.clientWidth || 468;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const px = Math.round(W * dpr);
    if (o.baseCv.width !== px) o.baseCv.width = o.baseCv.height = px;

    const ctx = o.bctx;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, W);

    const cx = W / 2;
    const cy = W / 2;

    // Outer thick ring (468 outer, 324 inner -> middle ring stroke)
    ctx.beginPath();
    ctx.arc(cx, cy, W * 0.422, 0, Math.PI * 2);
    ctx.strokeStyle = o.ringColor;
    ctx.lineWidth = W * 0.156;
    ctx.stroke();

    // Fine tick marks ring spinning smoothly inside outer rim (.tex)
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate((o.rot * Math.PI) / 180);
    const tickCount = 120;
    const rOuter = (W * 452) / (468 * 2);
    const rInner = rOuter - W * 0.022;
    const spinGlow = Math.min(1, Math.abs(o.vel) / CFG.spin);
    ctx.strokeStyle = o.isDim
      ? `rgba(255,255,255,${(0.08 + 0.14 * spinGlow).toFixed(2)})`
      : `rgba(255,255,255,${(0.14 + 0.35 * spinGlow).toFixed(2)})`;
    ctx.lineWidth = Math.max(1, W * 0.0025);
    for (let i = 0; i < tickCount; i++) {
      const a = (i / tickCount) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * rInner, Math.sin(a) * rInner);
      ctx.lineTo(Math.cos(a) * rOuter, Math.sin(a) * rOuter);
      ctx.stroke();
    }
    ctx.restore();

    // Core disc
    ctx.beginPath();
    ctx.arc(cx, cy, (W * o.coreRatio) / 2, 0, Math.PI * 2);
    ctx.fillStyle = o.coreColor;
    ctx.fill();
  }

  function paintPeek(o, bx, by, R) {
    const cv = o.peekCv;
    const W = cv.clientWidth;
    if (!W) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const targetPx = Math.round(W * dpr);
    if (cv.width !== targetPx) cv.width = cv.height = targetPx;

    const ctx = o.pctx;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, W);
    o.drawn = false;

    const hasCanvas = o.peekImg instanceof HTMLCanvasElement;
    const hasImg = hasCanvas || (o.peekImg && o.peekImg.complete && o.peekImg.naturalWidth > 0);
    if (R < 1 || (!o.peekFill && !hasImg)) return;

    const D = W * o.coreRatio;
    const co = (W - D) / 2;
    const c = D / CFG.cells;
    const nn = Math.ceil(W / c);
    const band = c * CFG.edge;
    const inner = R - band;

    const imgW = hasCanvas ? o.peekImg.width : o.peekImg?.naturalWidth || 1;
    const imgH = hasCanvas ? o.peekImg.height : o.peekImg?.naturalHeight || 1;
    const sc = o.peekFill ? 1 : Math.max(D / imgW, D / imgH);
    const ox = o.peekFill ? 0 : co + (D - imgW * sc) / 2;
    const oy = o.peekFill ? 0 : co + (D - imgH * sc) / 2;

    const disc = (r) => {
      ctx.beginPath();
      ctx.arc(bx, by, r, 0, Math.PI * 2);
    };

    // Layer 1: outer ring under bubble switches smoothly to core tint
    ctx.save();
    ctx.beginPath();
    ctx.arc(W / 2, W / 2, W / 2, 0, Math.PI * 2);
    ctx.clip();
    ctx.fillStyle = `rgb(${o.tint})`;
    disc(R);
    ctx.fill();
    ctx.restore();

    // Layer 2: core peek fill/image + mosaic cell perimeter
    ctx.save();
    ctx.beginPath();
    ctx.arc(W / 2, W / 2, D / 2, 0, Math.PI * 2);
    ctx.clip();

    if (inner > 0) {
      ctx.save();
      disc(inner);
      ctx.clip();
      if (o.peekFill) {
        ctx.fillStyle = o.peekFill;
        ctx.fillRect(0, 0, W, W);
      } else {
        ctx.drawImage(o.peekImg, ox, oy, imgW * sc, imgH * sc);
      }
      ctx.restore();
    }

    for (let j = 0; j < nn; j++) {
      for (let i = 0; i < nn; i++) {
        const x = (i + 0.5) * c;
        const y = (j + 0.5) * c;
        const d = Math.hypot(x - bx, y - by);
        const e = (R + jit[(j * 97 + i) % jit.length] * c * 0.9 - d) / band;
        if (e <= 0 || d + c * 0.71 < inner) continue;
        const k = Math.min(1, e);
        const sz = c * (1 - CFG.gap) * (0.35 + 0.65 * k);
        const dx = x - sz / 2;
        const dy = y - sz / 2;
        if (o.peekFill) {
          ctx.fillStyle = o.peekFill;
          ctx.fillRect(dx, dy, sz, sz);
        } else {
          ctx.drawImage(o.peekImg, (dx - ox) / sc, (dy - oy) / sc, sz / sc, sz / sc, dx, dy, sz, sz);
        }
        if (k < 1) {
          ctx.fillStyle = `rgba(${o.tint},${((1 - k) * 0.95).toFixed(3)})`;
          ctx.fillRect(dx, dy, sz, sz);
        }
      }
    }
    ctx.restore();
    o.drawn = true;
  }

  function tick(now = performance.now()) {
    const dt = lastT ? Math.min(0.1, (now - lastT) / 1000) : 0;
    lastT = now;

    const B = getBubbleState();
    const R = B ? (B.size + B.swell) * B.presence * CFG.reveal : 0;
    near = null;

    for (const o of items) {
      if (!o.c.isConnected || !o.c.getClientRects().length) continue;

      if (o.baseCv && !o.baseDrawnOnce) {
        drawBaseRing(o);
        o.baseDrawnOnce = true;
      }

      const k = o.core.getBoundingClientRect();
      if (!k.width) continue;
      const outerR = k.width / 2;
      const kr = o.core === o.c ? outerR * o.coreRatio : outerR;
      const cx = k.left + outerR;
      const cy = k.top + outerR;

      if (fine.matches && Math.hypot(ptr.x - cx, ptr.y - cy) < kr * CFG.grow) {
        near = kr * CFG.size;
      }

      if (fine.matches && !reduced.matches) {
        const inside = B && B.presence > 0.3 && Math.hypot(B.x - cx, B.y - cy) < kr * CFG.spinIn;
        o.vel += ((inside ? CFG.spin : 0) - o.vel) * (1 - Math.exp(-dt * 2.5));
        if (Math.abs(o.vel) < 0.01 && !inside) o.vel = 0;
        if (o.vel) {
          o.rot = (o.rot + o.vel * dt) % 360;
          drawBaseRing(o);
        }
      }

      const p = o.peekCv.getBoundingClientRect();
      const over =
        B &&
        R >= 1 &&
        Math.hypot(B.x - (p.left + p.width / 2), B.y - (p.top + p.height / 2)) < R + p.width / 2;
      if (over) paintPeek(o, B.x - p.left, B.y - p.top, R);
      else if (o.drawn) paintPeek(o, 0, 0, 0);
    }

    raf = requestAnimationFrame(tick);
  }

  setupCircles();
  items.forEach((o) => drawBaseRing(o));
  if (!raf) raf = requestAnimationFrame(tick);

  window.addEventListener('resize', () => {
    items.forEach((o) => {
      o.baseDrawnOnce = false;
      drawBaseRing(o);
    });
  });

  refreshRingsFn = () => {
    setupCircles();
    items.forEach((o) => {
      o.baseDrawnOnce = false;
      drawBaseRing(o);
    });
  };
}

let refreshHeroTilesFn = () => {};

export function refreshHeroTileBurst() {
  refreshHeroTilesFn();
}

export function initHeroTileBurst() {
  const fine = window.matchMedia('(pointer: fine)');
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  if (!fine.matches || reduced.matches) return;

  const SELECTOR = '.hero-card__cv, .ab-journey__track img, .ab-journey-track img';
  const CFG = {
    radius: 7,
    shrink: 0,
    push: 1,
    glow: 0.1,
    corners: 0.24,
    ease: 0.15,
    mode: 2, // scatter
    rippleSpeed: 3
  };

  const VERT = `
    attribute vec2 aPos;
    varying vec2 vUv;
    void main() {
      vUv = aPos * 0.5 + 0.5;
      gl_Position = vec4(aPos, 0.0, 1.0);
    }
  `;

  const FRAG = `
    precision highp float;
    varying vec2 vUv;
    uniform sampler2D uTex;
    uniform vec2 uRes;
    uniform vec2 uPad;
    uniform vec2 uGrid;
    uniform vec2 uMouse;
    uniform float uOn;
    uniform float uRadius, uShrink, uPush, uGlow, uCorners, uMode, uTime;
    uniform vec3 uGap;

    float brickAt(vec2 g, vec2 c, out vec3 col, out float infl) {
      vec2 d = (c + 0.5) - uMouse * uGrid;
      float dist = length(d);
      infl = uOn * (1.0 - smoothstep(0.0, uRadius, dist));
      infl *= infl * (3.0 - 2.0 * infl);
      if (uMode > 0.5 && uMode < 1.5) {
        infl *= mix(0.15, 1.0, 0.5 + 0.5 * sin(dist * 1.1 - uTime * 5.0));
      }
      vec2 away = dist > 1e-4 ? d / dist : vec2(0.0);
      float amt = max(
        uShrink * infl,
        (uMode > 1.5 ? 0.9 : 0.5 - 0.5 * (1.0 - uShrink * infl)) * clamp(uPush * infl, 0.0, 1.0)
      );
      float k = smoothstep(0.02, 0.15, amt);
      float extent = 0.5 * (1.0 - uShrink * infl);
      vec2 local = g - (c + 0.5);
      if (uMode > 1.5) {
        local -= away * clamp(uPush * infl, 0.0, 1.0) * 0.9;
      } else {
        float room = 0.5 - extent;
        local -= clamp(away * room * uPush * infl, -room, room);
      }
      float radius = uCorners * extent * k;
      vec2 q = abs(local) - (extent - radius);
      float bd = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - radius;
      float aa = max(uGrid.x / max(uRes.x, 1.0), 0.0008);
      float brick = 1.0 - smoothstep(-aa, aa, bd);
      vec2 src = (c + 0.5 + local * (0.5 / max(extent, 0.001))) / uGrid;
      col = texture2D(uTex, clamp(src, 0.0005, 0.9995)).rgb * (1.0 + uGlow * infl);
      return brick;
    }

    void main() {
      vec2 uv = vUv * (1.0 + 2.0 * uPad) - uPad;
      uv.y = 1.0 - uv.y;
      float inside = step(0.0, uv.x) * step(uv.x, 1.0) * step(0.0, uv.y) * step(uv.y, 1.0);
      vec2 g = uv * uGrid;
      vec2 cell = floor(g);
      vec3 sum = vec3(0.0);
      float cover = 0.0;
      for (int j = -1; j <= 1; j++) {
        for (int i = -1; i <= 1; i++) {
          vec2 nc = cell + vec2(float(i), float(j));
          if (nc.x < 0.0 || nc.y < 0.0 || nc.x > uGrid.x - 1.0 || nc.y > uGrid.y - 1.0) continue;
          vec3 c;
          float f;
          float b = brickAt(g, nc, c, f);
          sum += c * b;
          cover += b;
        }
      }
      vec3 col = cover > 0.0001 ? sum / cover : vec3(0.0);
      cover = min(cover, 1.0);
      vec3 outCol = mix(uGap, col, cover);
      float a = inside > 0.5 ? 1.0 : cover;
      if (inside < 0.5) outCol = col;
      gl_FragColor = vec4(outCol * a, a);
    }
  `;

  let overlay = null;
  let gl = null;
  let prog = null;
  let tex = null;
  const U = {};
  const snap = document.createElement('canvas');
  const sctx = snap.getContext('2d');

  function ensureGL() {
    if (gl) return true;
    overlay = document.createElement('canvas');
    overlay.className = 'cimgtiles';
    overlay.setAttribute('aria-hidden', 'true');
    document.body.appendChild(overlay);
    gl = overlay.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false });
    if (!gl) return false;

    const compile = (type, source) => {
      const s = gl.createShader(type);
      gl.shaderSource(s, source);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
        throw new Error(gl.getShaderInfoLog(s) || 'Shader compile error');
      }
      return s;
    };

    prog = gl.createProgram();
    gl.attachShader(prog, compile(gl.VERTEX_SHADER, VERT));
    gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, FRAG));
    gl.bindAttribLocation(prog, 0, 'aPos');
    gl.linkProgram(prog);
    gl.useProgram(prog);

    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

    const names = [
      'uTex',
      'uRes',
      'uPad',
      'uGrid',
      'uMouse',
      'uOn',
      'uRadius',
      'uShrink',
      'uPush',
      'uGlow',
      'uCorners',
      'uMode',
      'uTime',
      'uGap'
    ];
    names.forEach((n) => {
      U[n] = gl.getUniformLocation(prog, n);
    });

    tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.uniform1i(U.uTex, 0);
    return true;
  }

  function gapColorFor(el) {
    if (el.closest('.hero-card')) {
      return document.documentElement.classList.contains('hero-row-dark')
        ? [0.059, 0.082, 0.075]
        : [0.957, 0.953, 0.922];
    }
    let p = el.parentElement;
    while (p) {
      const m = getComputedStyle(p).backgroundColor.match(/[\d.]+/g);
      if (m && (m.length < 4 || +m[3] > 0.5)) {
        return [+m[0] / 255, +m[1] / 255, +m[2] / 255];
      }
      p = p.parentElement;
    }
    return [0.957, 0.953, 0.922];
  }

  function cellSizeFor(el, rect) {
    if (!el.closest('.hero-card')) {
      const abField = document.querySelector('.ab-hero__field, .ab-hero__gl');
      const fw = abField?.getBoundingClientRect().width;
      if (fw > 40) return fw / 40;
    }
    return Math.max(8, rect.width / 10);
  }

  function capture(el, w, h) {
    if (snap.width !== w || snap.height !== h) {
      snap.width = w;
      snap.height = h;
    }
    sctx.clearRect(0, 0, w, h);
    if (el instanceof HTMLImageElement) {
      if (!el.complete || !el.naturalWidth) return;
      const k = Math.max(w / el.naturalWidth, h / el.naturalHeight);
      const sw = w / k;
      const sh = h / k;
      sctx.drawImage(
        el,
        (el.naturalWidth - sw) * 0.5,
        (el.naturalHeight - sh) * 0.5,
        sw,
        sh,
        0,
        0,
        w,
        h
      );
      return;
    }
    if (el instanceof HTMLCanvasElement && el.width > 0 && el.height > 0) {
      sctx.drawImage(el, 0, 0, w, h);
    }
  }

  let targets = [];
  let active = null;
  let raf = 0;
  let lastT = 0;

  function hideOverlay() {
    if (overlay) overlay.style.display = 'none';
    active = null;
    lastT = 0;
  }

  function frame(now) {
    raf = 0;
    if (!active) return;

    const { el, target, m } = active;
    if (!el.isConnected || el.closest('[hidden]')) {
      hideOverlay();
      return;
    }

    const r = el.getBoundingClientRect();
    if (r.width <= 0 || r.height <= 0) {
      hideOverlay();
      return;
    }

    const dt = lastT ? Math.min(0.1, (now - lastT) / 1000) : 1 / 60;
    lastT = now;
    const scale = dt * 30;
    const ease = 1 - Math.pow(1 - Math.min(CFG.ease, 0.999), scale);
    const easeP = 1 - Math.pow(1 - Math.min(CFG.ease * 1.6, 0.999), scale);

    m.x += (target.x - m.x) * easeP;
    m.y += (target.y - m.y) * easeP;
    m.on += (target.on - m.on) * ease;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const cell = cellSizeFor(el, r);
    const pad = Math.ceil(cell) + 2;
    const w = Math.max(1, Math.round(r.width * dpr));
    const h = Math.max(1, Math.round(r.height * dpr));
    const cw = Math.max(1, Math.round((r.width + 2 * pad) * dpr));
    const ch = Math.max(1, Math.round((r.height + 2 * pad) * dpr));

    if (overlay.width !== cw || overlay.height !== ch) {
      overlay.width = cw;
      overlay.height = ch;
    }
    overlay.style.width = `${r.width + 2 * pad}px`;
    overlay.style.height = `${r.height + 2 * pad}px`;
    overlay.style.transform = `translate3d(${r.left - pad}px, ${r.top - pad}px, 0)`;
    overlay.style.display = 'block';

    capture(el, w, h);

    gl.viewport(0, 0, cw, ch);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, snap);

    gl.uniform2f(U.uRes, w, h);
    gl.uniform2f(U.uPad, pad / r.width, pad / r.height);
    gl.uniform2f(
      U.uGrid,
      Math.max(1, Math.round(r.width / cell)),
      Math.max(1, Math.round(r.height / cell))
    );
    gl.uniform2f(U.uMouse, m.x, m.y);
    gl.uniform1f(U.uOn, m.on);
    gl.uniform1f(U.uRadius, CFG.radius);
    gl.uniform1f(U.uShrink, CFG.shrink);
    gl.uniform1f(U.uPush, CFG.push);
    gl.uniform1f(U.uGlow, CFG.glow);
    gl.uniform1f(U.uCorners, CFG.corners);
    gl.uniform1f(U.uMode, CFG.mode);
    gl.uniform1f(U.uTime, ((now / 1000) * CFG.rippleSpeed) % 1000);
    gl.uniform3fv(U.uGap, gapColorFor(el));
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    if (target.on === 0 && m.on < 0.003) {
      hideOverlay();
      return;
    }
    raf = requestAnimationFrame(frame);
  }

  function kick() {
    if (!raf) raf = requestAnimationFrame(frame);
  }

  function onMove(e) {
    if (e.pointerType === 'touch') return;
    const el = e.currentTarget;
    if (!ensureGL()) return;
    const r = el.getBoundingClientRect();
    if (!r.width || !r.height) return;
    const x = (e.clientX - r.left) / r.width;
    const y = (e.clientY - r.top) / r.height;
    if (!active || active.el !== el) {
      active = {
        el,
        target: { x, y, on: 1 },
        m: { x, y, on: 0 }
      };
    }
    active.target.x = x;
    active.target.y = y;
    active.target.on = 1;
    kick();
  }

  function onLeave(e) {
    if (active && active.el === e.currentTarget) {
      active.target.on = 0;
      kick();
    }
  }

  function bindTargets() {
    targets.forEach((el) => {
      el.removeEventListener('pointerenter', onMove);
      el.removeEventListener('pointermove', onMove);
      el.removeEventListener('pointerleave', onLeave);
    });
    targets = Array.from(document.querySelectorAll(SELECTOR));
    targets.forEach((el) => {
      el.addEventListener('pointerenter', onMove, { passive: true });
      el.addEventListener('pointermove', onMove, { passive: true });
      el.addEventListener('pointerleave', onLeave);
    });
    if (active && !targets.includes(active.el)) {
      hideOverlay();
    }
  }

  refreshHeroTilesFn = bindTargets;
  bindTargets();
}
