import { PORTRAITS, ROSTER } from '../data/bootcamp.js';

const SCRAMBLE_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789?%=';

export function initPreloader() {
  const backdrop = document.getElementById('preloader');
  const cv = document.getElementById('preloader-dither');
  const pctEl = document.getElementById('loader-pct');
  const fillEl = document.getElementById('loader-fill');
  const barEl = document.getElementById('loader-bar');
  const segEl = document.getElementById('loader-segs');
  if (!backdrop || !cv) return;

  const ctx = cv.getContext('2d');
  cv.width = window.innerWidth;
  cv.height = window.innerHeight;

  // 2-scale pixel Bayer mosaic dissolve matching Video 00:06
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
          // Solid dark cover block
          ctx.fillStyle = '#0f1513';
          ctx.fillRect(c * coarse, r * coarse, coarse, coarse);
        } else if (fadeOutRatio < threshold + 0.08) {
          // Active transition edge: scattered lime, cream, and black sub-pixels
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
  let phase = 'loading'; // 'loading' -> 'sliding' -> 'done'
  const start = performance.now();
  const loadDuration = 1050;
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
        segEl.innerHTML = Array.from({ length: 6 }, (_, i) =>
          `<i class="${i < activeSegs ? 'is-on' : ''}"></i>`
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
      const sp = Math.min(1, (now - slideStart) / 680);
      drawPixelDissolve(sp);
      if (sp >= 1) {
        phase = 'done';
        backdrop.classList.add('is-done');
      } else {
        requestAnimationFrame(draw);
      }
    }
  }

  requestAnimationFrame(draw);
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

  const wipePalette = ['#68f12b', '#fffef8', '#0f1513', '#236c3c'];
  const state = cardEls.map((el, i) => ({
    el,
    cv: el.querySelector('.hero-card__cv'),
    numEl: el.querySelector('.hero-card__num'),
    nameEl: el.querySelector('.hero-card__name'),
    rosterIdx: i * 3,
    nextRosterIdx: i * 3,
    wipe: 1
  }));

  function scrambleText(el, targetText) {
    if (!el) return;
    let frame = 0;
    const total = 14;
    const timer = setInterval(() => {
      frame++;
      const locked = Math.floor((frame / total) * targetText.length);
      let out = '';
      for (let i = 0; i < targetText.length; i++) {
        if (targetText[i] === ' ') out += ' ';
        else if (i < locked) out += targetText[i];
        else out += SCRAMBLE_CHARS[Math.floor(Math.random() * SCRAMBLE_CHARS.length)];
      }
      el.textContent = out;
      if (frame >= total) {
        el.textContent = targetText;
        clearInterval(timer);
      }
    }, 34);
  }

  function drawCover(ctx, img, w, h) {
    if (!img.complete || !img.naturalWidth) return;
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
  }

  function drawCard(item, cardIndex) {
    const { cv, rosterIdx, nextRosterIdx, wipe } = item;
    const ctx = cv.getContext('2d');
    const w = cv.width;
    const h = cv.height;

    const curImg = imgs[rosterIdx % imgs.length];
    const nxtImg = imgs[nextRosterIdx % imgs.length];

    ctx.fillStyle = '#0f1513';
    ctx.fillRect(0, 0, w, h);
    drawCover(ctx, curImg, w, h);

    if (wipe < 1) {
      // Center-expanding concentric rectangle wipe in lime / cream / black (Video 00:04-00:05)
      const rings = 3;
      for (let r = rings; r >= 1; r--) {
        const ratio = Math.min(1, Math.max(0, wipe * 1.38 - r * 0.14));
        const sw = w * ratio;
        const sh = h * ratio;
        ctx.fillStyle = wipePalette[(r + cardIndex) % wipePalette.length];
        ctx.fillRect((w - sw) * 0.5, (h - sh) * 0.5, sw, sh);
      }
      const revealRatio = Math.max(0, (wipe - 0.24) / 0.76);
      if (revealRatio > 0) {
        const rw = w * revealRatio;
        const rh = h * revealRatio;
        const rx = (w - rw) * 0.5;
        const ry = (h - rh) * 0.5;
        ctx.save();
        ctx.beginPath();
        ctx.rect(rx, ry, rw, rh);
        ctx.clip();
        drawCover(ctx, nxtImg, w, h);
        ctx.restore();
        ctx.strokeStyle = '#68f12b';
        ctx.lineWidth = 4;
        ctx.strokeRect(rx, ry, rw, rh);
      }
    }
  }

  let cycleStart = performance.now();
  const cycleMs = 3600;
  let stepOffset = 0;

  function triggerNextCycle() {
    stepOffset += 4;
    state.forEach((item, i) => {
      const target = ROSTER[(stepOffset + i * 3) % ROSTER.length];
      item.nextRosterIdx = (stepOffset + i * 3) % ROSTER.length;
      item.wipe = 0;
      scrambleText(item.numEl, target.num);
      scrambleText(item.nameEl, target.name);
    });
  }

  function tick(now) {
    const elapsed = now - cycleStart;
    const p = Math.min(1, elapsed / cycleMs);
    if (progBar) progBar.style.width = `${(p * 100).toFixed(1)}%`;

    state.forEach((item, idx) => {
      if (item.wipe < 1) {
        item.wipe = Math.min(1, item.wipe + 0.042);
        if (item.wipe >= 1) item.rosterIdx = item.nextRosterIdx;
      }
      drawCard(item, idx);
    });

    if (elapsed >= cycleMs) {
      cycleStart = now;
      triggerNextCycle();
    }

    requestAnimationFrame(tick);
  }

  requestAnimationFrame(tick);
}

export function initRecapPreview() {
  const cv = document.getElementById('recap-preview-canvas');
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

export function initLandCutouts() {
  // 1. 03 DAYS Ticket with perforated notch, numbered red circles 1..5 & (CHAN) stamp (Video 00:25)
  const ticket = document.getElementById('cutout-ticket');
  if (ticket) {
    const ctx = ticket.getContext('2d');
    const w = ticket.width;
    const h = ticket.height;
    ctx.clearRect(0, 0, w, h);

    ctx.save();
    ctx.fillStyle = '#f5f2ea';
    ctx.beginPath();
    ctx.roundRect(18, 18, w - 36, h - 36, 18);
    ctx.fill();
    ctx.strokeStyle = '#0f1513';
    ctx.lineWidth = 6;
    ctx.stroke();

    // Perforated notches along tear column
    ctx.fillStyle = '#0f1513';
    for (let y = 52; y < h - 42; y += 36) {
      ctx.beginPath();
      ctx.arc(w * 0.68, y, 5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Header label + giant 03 DAYS
    ctx.fillStyle = '#68f12b';
    ctx.fillRect(58, 52, 230, 52);
    ctx.fillStyle = '#0f1513';
    ctx.font = '700 40px "Phudu", sans-serif';
    ctx.fillText('03 DAYS', 78, 92);

    ctx.font = '700 132px "Phudu", sans-serif';
    ctx.fillText('WORKJAM', 56, 265);
    ctx.fillStyle = '#245535';
    ctx.fillText('CHILL & FUN', 56, 392);

    // Days numbered row 1..5 with red circled 3
    ctx.font = '700 26px "Geist Mono", monospace';
    ctx.fillStyle = '#0f1513';
    ctx.fillText('DAYS AT CAMP:', 58, 470);
    for (let n = 1; n <= 5; n++) {
      const cx = 310 + n * 58;
      ctx.fillStyle = '#0f1513';
      ctx.fillText(String(n), cx - 8, 470);
      if (n <= 3) {
        ctx.strokeStyle = '#e03e22';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.ellipse(cx, 461, 20, 24, -0.2, 0, Math.PI * 2);
        ctx.stroke();
      }
    }

    ctx.fillStyle = '#5e6464';
    ctx.font = '600 28px "Geist Mono", monospace';
    ctx.fillText('CHANDEBOOTCAMP.COM  ·  SEASON 06', 58, 690);

    // Big red (CHAN) circular stamp on right stub
    ctx.translate(w * 0.83, h * 0.48);
    ctx.rotate(-0.18);
    ctx.strokeStyle = '#d93822';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.arc(0, 0, 124, 0, Math.PI * 2);
    ctx.stroke();
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, 108, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#d93822';
    ctx.font = '700 72px "Phudu", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('(CHAN)', 0, 24);
    ctx.restore();
  }

  // 2. 46 DESIGNERS JOINED CHAN Jagged Postage Stamp with rich shaded pixel-art duck
  const duck = document.getElementById('cutout-duck');
  if (duck) {
    const ctx = duck.getContext('2d');
    const w = duck.width;
    const h = duck.height;
    ctx.clearRect(0, 0, w, h);

    // Scalloped stamp silhouette
    ctx.fillStyle = '#f4f3eb';
    ctx.beginPath();
    const pad = 22;
    ctx.moveTo(pad, pad);
    const steps = 16;
    for (let i = 0; i < steps; i++) {
      const x = pad + ((w - pad * 2) * (i + 0.5)) / steps;
      ctx.arc(x, pad, 12, Math.PI, 0, true);
    }
    for (let i = 0; i < steps; i++) {
      const y = pad + ((h - pad * 2) * (i + 0.5)) / steps;
      ctx.arc(w - pad, y, 12, -Math.PI * 0.5, Math.PI * 0.5, true);
    }
    for (let i = steps - 1; i >= 0; i--) {
      const x = pad + ((w - pad * 2) * (i + 0.5)) / steps;
      ctx.arc(x, h - pad, 12, 0, Math.PI, true);
    }
    for (let i = steps - 1; i >= 0; i--) {
      const y = pad + ((h - pad * 2) * (i + 0.5)) / steps;
      ctx.arc(pad, y, 12, Math.PI * 0.5, -Math.PI * 0.5, true);
    }
    ctx.closePath();
    ctx.fill();

    // Inner dark field
    ctx.fillStyle = '#182220';
    ctx.fillRect(46, 46, w - 92, h - 92);

    // Richer shaded halftone duck sprite (16x14)
    const art = [
      '.....KKKKKK.....',
      '...KKYYYYYYKK...',
      '..KYYYYBYYYYYKK.',
      '..KYYYYYYYYOOOO.',
      '..KYYYYYYYYYYK..',
      '...KKYYYYYYKK...',
      '....KCCCCCCK....',
      '..KKCCCCCCCCKK..',
      '.KCCLLCCCCCCLLK.',
      '.KCCCCCCCCCCCCK.',
      '..KCCCCCCCCCCK..',
      '...KKKKKKKKKK...',
      '.....OO..OO.....',
      '....OOO..OOO....'
    ];
    const palette = {
      K: '#0f1513',
      Y: '#fffef8',
      B: '#0f1513',
      O: '#f65500',
      C: '#d8d2ba',
      L: '#68f12b'
    };
    const px = 18;
    const ox = (w - 16 * px) * 0.5;
    const oy = 172;
    art.forEach((row, r) => {
      [...row].forEach((ch, c) => {
        if (ch === '.') return;
        ctx.fillStyle = palette[ch] || '#fffef8';
        ctx.fillRect(ox + c * px, oy + r * px, px - 2, px - 2);
      });
    });

    // Stamp badge top & bottom
    ctx.fillStyle = '#68f12b';
    ctx.fillRect(66, 68, w - 132, 66);
    ctx.fillStyle = '#0f1513';
    ctx.font = '700 44px "Phudu", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('46 DESIGNERS', w * 0.5, 116);

    ctx.fillStyle = '#fffef8';
    ctx.font = '700 42px "Phudu", sans-serif';
    ctx.fillText('JOINED CHAN', w * 0.5, h - 76);

    // Red corner stamp accent
    ctx.strokeStyle = '#d93822';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(w - 102, h - 140, 44, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#d93822';
    ctx.font = '700 18px "Geist Mono", monospace';
    ctx.fillText('2026', w - 102, h - 134);
    ctx.textAlign = 'left';
  }

  // 3. IMMERSED IN NATURE Collage Card + CHILL pill (Video 00:29-00:33)
  const nature = document.getElementById('cutout-nature');
  if (nature) {
    const ctx = nature.getContext('2d');
    const w = nature.width;
    const h = nature.height;

    const renderNature = (photo) => {
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = '#e9e2c8';
      ctx.fillRect(24, 24, w - 48, h - 130);
      ctx.strokeStyle = '#0f1513';
      ctx.lineWidth = 7;
      ctx.strokeRect(24, 24, w - 48, h - 130);

      if (photo && photo.complete && photo.naturalWidth) {
        ctx.drawImage(photo, 64, 155, w - 128, 520);
      } else {
        ctx.fillStyle = '#236c3c';
        ctx.fillRect(64, 155, w - 128, 520);
      }

      ctx.save();
      ctx.translate(120, 145);
      ctx.rotate(-0.18);
      ctx.fillStyle = 'rgba(250, 183, 0, 0.85)';
      ctx.fillRect(-90, -24, 180, 48);
      ctx.restore();

      ctx.fillStyle = '#0f1513';
      ctx.font = '700 84px "Phudu", sans-serif';
      ctx.fillText('IMMERSED IN NATURE', 64, 120, w - 128);

      // Separated CHILL pill underneath
      ctx.fillStyle = '#2c82c9';
      ctx.beginPath();
      ctx.roundRect(140, h - 122, 420, 102, 51);
      ctx.fill();
      ctx.strokeStyle = '#0f1513';
      ctx.lineWidth = 6;
      ctx.stroke();
      ctx.fillStyle = '#68f12b';
      ctx.font = '700 68px "Phudu", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('CHILL', 350, h - 46);
      ctx.textAlign = 'left';
    };

    renderNature(null);
    const img = new Image();
    img.src = '/assets/story-walk.jpg';
    img.addEventListener('load', () => renderNature(img));
  }

  // 4. SHARE TO UNDERSTAND + NHẬU Collage Piece (Video 00:29-00:33)
  const share = document.getElementById('cutout-share');
  if (share) {
    const ctx = share.getContext('2d');
    const w = share.width;
    const h = share.height;

    const renderShare = (photo) => {
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = '#f4f3eb';
      ctx.fillRect(24, 24, w - 150, h - 90);
      ctx.strokeStyle = '#0f1513';
      ctx.lineWidth = 6;
      ctx.strokeRect(24, 24, w - 150, h - 90);

      if (photo && photo.complete && photo.naturalWidth) {
        ctx.drawImage(photo, 48, 48, w - 198, h - 220);
      } else {
        ctx.fillStyle = '#1c2e22';
        ctx.fillRect(48, 48, w - 198, h - 220);
      }

      // SHARE TO UNDERSTAND green banner
      ctx.fillStyle = '#0f1513';
      ctx.fillRect(48, h - 170, w - 210, 86);
      ctx.fillStyle = '#68f12b';
      ctx.font = '700 62px "Phudu", sans-serif';
      ctx.fillText('SHARE TO UNDERSTAND', 68, h - 104, w - 250);

      // Tilted NHẬU stamp on right side
      ctx.save();
      ctx.translate(w - 150, h * 0.45);
      ctx.rotate(-0.26);
      ctx.fillStyle = '#fab700';
      ctx.fillRect(-130, -52, 260, 104);
      ctx.strokeStyle = '#0f1513';
      ctx.lineWidth = 6;
      ctx.strokeRect(-130, -52, 260, 104);
      ctx.fillStyle = '#0f1513';
      ctx.font = '700 66px "Phudu", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('NHẬU', 0, 24);
      ctx.restore();
      ctx.textAlign = 'left';
    };

    renderShare(null);
    const img = new Image();
    img.src = '/assets/agenda-3.jpg';
    img.addEventListener('load', () => renderShare(img));
  }
}

let refreshRingsFn = () => {};

export function refreshRingCanvases() {
  refreshRingsFn();
}

export function initRingCanvases() {
  let cvs = Array.from(document.querySelectorAll('.peek-cv'));
  refreshRingsFn = () => {
    cvs = Array.from(document.querySelectorAll('.peek-cv'));
  };
  if (!cvs.length) return;

  function drawRing(cv, angleOffset) {
    const ctx = cv.getContext('2d');
    const w = cv.width;
    const h = cv.height;
    const cx = w * 0.5;
    const cy = h * 0.5;
    const outerColor = cv.dataset.outer || '#68f12b';
    const innerColor = cv.dataset.inner || '#182220';
    const label = cv.dataset.label || '';

    ctx.clearRect(0, 0, w, h);

    // Clean bold target ring (no clock tick spikes around outer rim)
    ctx.beginPath();
    ctx.arc(cx, cy, w * 0.41, 0, Math.PI * 2);
    ctx.strokeStyle = outerColor;
    ctx.lineWidth = w * 0.16;
    ctx.stroke();

    // Inner core circle
    ctx.beginPath();
    ctx.arc(cx, cy, w * 0.23, 0, Math.PI * 2);
    ctx.fillStyle = innerColor;
    ctx.fill();

    // Subtle curved perimeter label rotating cleanly inside ring
    if (label) {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(angleOffset);
      const ringR = w * 0.41;
      const text = `${label} · ${label} · ${label} · `;
      ctx.font = `700 ${Math.round(w * 0.045)}px "Geist Mono", monospace`;
      ctx.fillStyle = outerColor === '#68f12b' ? '#0f1513' : 'rgba(244, 243, 235, 0.72)';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      for (let i = 0; i < text.length; i++) {
        const a = (i / text.length) * Math.PI * 2;
        ctx.save();
        ctx.rotate(a);
        ctx.translate(0, -ringR);
        ctx.fillText(text[i], 0, 0);
        ctx.restore();
      }
      ctx.restore();
    }
  }

  let rot = 0;
  function tick() {
    const scrollRot = window.scrollY * 0.0011;
    rot += 0.0025;
    cvs.forEach((cv, i) => {
      drawRing(cv, rot * (i % 2 === 0 ? 1 : -1) + scrollRot);
    });
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
}

export function initHeroTileBurst() {
  const portraitCanvases = Array.from(document.querySelectorAll('.hero-card__cv'));
  if (!portraitCanvases.length) return;

  const overlay = document.createElement('canvas');
  overlay.className = 'cimgtiles';
  document.body.appendChild(overlay);
  const ctx = overlay.getContext('2d');

  let activeTarget = null;
  let localX = 0;
  let localY = 0;
  let smoothX = 0;
  let smoothY = 0;
  let intensity = 0;
  let hovering = false;

  const attachTarget = (cv) => {
    const updatePos = (e) => {
      const rect = cv.getBoundingClientRect();
      localX = e.clientX - rect.left;
      localY = e.clientY - rect.top;
      if (!hovering) {
        smoothX = localX;
        smoothY = localY;
      }
      hovering = true;
      activeTarget = cv;

      const w = Math.round(rect.width);
      const h = Math.round(rect.height);
      if (overlay.width !== w || overlay.height !== h) {
        overlay.width = w;
        overlay.height = h;
      }
      overlay.style.width = `${w}px`;
      overlay.style.height = `${h}px`;
      overlay.style.left = `${rect.left}px`;
      overlay.style.top = `${rect.top}px`;
      overlay.style.display = 'block';
    };

    cv.addEventListener('pointerenter', updatePos);
    cv.addEventListener('pointermove', updatePos);
    cv.addEventListener('pointerleave', () => {
      if (activeTarget === cv) hovering = false;
    });
  };

  portraitCanvases.forEach(attachTarget);

  const start = performance.now();
  function render(now) {
    const t = Math.max(0, (now - start) * 0.001);
    intensity += ((hovering ? 1 : 0) - intensity) * 0.24;

    if (activeTarget && intensity > 0.02) {
      const rect = activeTarget.getBoundingClientRect();
      overlay.style.left = `${rect.left}px`;
      overlay.style.top = `${rect.top}px`;

      smoothX += (localX - smoothX) * 0.36;
      smoothY += (localY - smoothY) * 0.36;

      const w = overlay.width;
      const h = overlay.height;
      ctx.clearRect(0, 0, w, h);

      // Crisp horizontal glitch/mirror white & dark bands around pointer matching Video 00:02-00:03 & 00:09-00:11
      const bandH = 9;
      const rows = Math.ceil(h / bandH);
      const radius = 78 * intensity;

      for (let r = 0; r < rows; r++) {
        const cy = (r + 0.5) * bandH;
        const dy = Math.abs(cy - smoothY);
        if (dy > radius) continue;

        const rowPower = 1 - dy / radius;
        const bandW = (32 + Math.abs(Math.sin(r * 1.9 + t * 8)) * 90) * rowPower * intensity;
        const jitterX = Math.sin(r * 3.7 + Math.floor(t * 16) * 1.3) * 14 * rowPower;
        const x0 = Math.max(0, smoothX - bandW * 0.5 + jitterX);
        const bw = Math.min(w - x0, bandW);
        if (bw <= 2) continue;

        // Alternate bright white flash bands & dark/lime digital slit blocks
        if ((r + Math.floor(t * 12)) % 4 === 0) {
          ctx.fillStyle = 'rgba(15, 21, 19, 0.82)';
        } else if ((r + Math.floor(t * 10)) % 7 === 0) {
          ctx.fillStyle = 'rgba(104, 241, 43, 0.85)';
        } else {
          ctx.fillStyle = 'rgba(255, 255, 255, 0.94)';
        }
        ctx.fillRect(x0, r * bandH, bw, bandH - 1);

        // Inner bright white square core right under cursor
        if (dy < 26 * intensity) {
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(smoothX - 24 * intensity, r * bandH, 48 * intensity, bandH);
        }
      }
    } else if (!hovering && overlay.style.display !== 'none') {
      ctx.clearRect(0, 0, overlay.width, overlay.height);
      overlay.style.display = 'none';
      activeTarget = null;
    }

    requestAnimationFrame(render);
  }
  requestAnimationFrame(render);
}
