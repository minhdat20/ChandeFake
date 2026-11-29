import { PORTRAITS, ROSTER } from '../data/bootcamp.js';

const BASE_MEDIA = [
  { img: '/assets/gallery-01.jpg', title: 'MISTY LAKE PIER', ratio: '1.33' },
  { img: '/assets/gallery-02.jpg', title: 'EMERALD KAYAK', ratio: '1.33' },
  { img: '/assets/gallery-03.jpg', title: 'TATAMI WORKSHOP', ratio: '1.33' },
  { img: '/assets/gallery-04.jpg', title: 'GARDEN CREW', ratio: '1.33' },
  { img: '/assets/gallery-05.jpg', title: 'PAVILION LUNCH', ratio: '0.78' },
  { img: '/assets/gallery-06.jpg', title: 'MORNING POUR-OVER', ratio: '0.78' },
  { img: '/assets/gallery-07.jpg', title: 'HOLOGRAPHIC ZINES', ratio: '0.78' },
  { img: '/assets/gallery-08.jpg', title: 'GOLDEN POOLSIDE', ratio: '0.78' },
  { img: '/assets/gallery-09.jpg', title: 'PINE FOREST DJ', ratio: '1.33' },
  { img: '/assets/gallery-10.jpg', title: 'TERRACOTTA HANDS', ratio: '1.33' },
  { img: '/assets/gallery-11.jpg', title: 'GRASS EASEL JAM', ratio: '1.33' },
  { img: '/assets/gallery-12.jpg', title: 'DECK PUPPIES & FILM', ratio: '1.33' },
  { img: '/assets/agenda-1.jpg', title: 'CABIN MORNING', ratio: '1.33' },
  { img: '/assets/story-walk.jpg', title: 'MISTY PINE TRAIL', ratio: '1.33' },
  { img: '/assets/agenda-2.jpg', title: 'CAMPFIRE NIGHTS', ratio: '0.82' },
  { img: '/assets/agenda-3.jpg', title: 'PICNIC WORKSHOP', ratio: '1.33' },
  { img: '/assets/story-invite.jpg', title: 'PRINTED INVITES', ratio: '1.33' },
  { img: '/assets/land-bg.jpg', title: 'CRAFT TABLE', ratio: '1.45' },
  { img: '/assets/about-butterfly.jpg', title: 'FLORA & FLUTTER', ratio: '1.33' },
  { img: '/assets/quote-meadow.jpg', title: 'HIGHLAND MEADOW', ratio: '0.78' },
  ...PORTRAITS.map((src, i) => ({
    img: src,
    title: ROSTER[i]?.name || `CREATIVE 0${i + 1}`,
    ratio: '1.0'
  }))
];

// 30 slots distributed radially across 3D Z-depth tunnel (true perspective fly-through!)
const Z_SPAN = 1800;
const Z_NEAR = 140;
const FOCAL = 460;

const TUNNEL_SLOTS = Array.from({ length: 30 }, (_, i) => {
  const golden = 2.3999632297; // golden angle for natural non-grid scatter
  const angle = i * golden + ((i % 3) - 1) * 0.14;
  const ringDist = 0.24 + ((i * 0.37) % 0.72);
  return {
    idx: i,
    angle,
    radiusX: ringDist * 1.18,
    radiusY: ringDist * 0.86,
    baseW: 135 + ((i * 47) % 130),
    z0: (i / 30) * Z_SPAN,
    mediaIdx: i % BASE_MEDIA.length
  };
});

const EMOJIS = ['🐺', '🐻', '🦊', '🐯', '🐶', '🐟', '🐷', '👨‍🌾'];

function smoothstep(edge0, edge1, x) {
  const t = Math.min(1, Math.max(0, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

export function mountGalleryView(container) {
  if (!container) return () => {};

  const notesByIdx = new Map();
  notesByIdx.set(0, [
    { em: '🐺', name: 'HẢI PHẠM', msg: 'GIA ĐÌNH NHÀY XÔI TÔI YÊU' },
    { em: '🐻', name: 'MINGG', msg: 'BỨC ẢNH CHỤP ĐẦU TIÊN CỦA NĂM 2026' }
  ]);

  container.innerHTML = `
    <div class="g3-stage" id="g3-stage">
      <div class="g3-topo" aria-hidden="true"></div>
      <div class="g3-field" id="g3-field">
        ${TUNNEL_SLOTS.map((slot, i) => {
          const media = BASE_MEDIA[slot.mediaIdx];
          return `
          <button
            type="button"
            class="g3-photo"
            data-g3-idx="${i}"
            style="width:${(slot.baseW / 16).toFixed(2)}rem;"
          >
            <img src="${media.img}" alt="${media.title}" style="aspect-ratio:${media.ratio};" draggable="false" />
          </button>`;
        }).join('')}
      </div>
    </div>

    <!-- Lightbox & Horizontal 2-Column 3D Flippable Postage-Stamp Postcard -->
    <div class="g3-lb" id="g3-lb" aria-hidden="true">
      <div class="g3-lb__backdrop" id="g3-lb-close-bg"></div>
      <div class="g3-lb__wrap" id="g3-lb-wrap">
        <div class="g3-card" id="g3-card">
          <div class="g3-card__face g3-card__front">
            <img id="g3-lb-img" src="" alt="" />
          </div>
          <div class="g3-card__face g3-card__back">
            <div class="g3-postcard">
              <div class="g3-postcard__left">
                <div class="g3-notes" id="g3-notes"></div>
              </div>
              <div class="g3-postcard__right">
                <form class="g3-chat__form" id="g3-chat-form">
                  <label class="g3-field-label mono" for="g3-name">YOUR NAME</label>
                  <input type="text" id="g3-name" required placeholder="ENTER YOUR NAME" />

                  <span class="g3-field-label mono">YOUR AVATAR</span>
                  <div class="g3-emojis" id="g3-emojis">
                    ${EMOJIS.map((em, i) => `<button type="button" class="g3-em ${i === 0 ? 'is-active' : ''}" data-em="${em}">${em}</button>`).join('')}
                  </div>

                  <label class="g3-field-label mono" for="g3-heart">SHARE YOUR HEART</label>
                  <textarea rows="3" id="g3-heart" required placeholder="WRITE SOMETHING GOOD"></textarea>

                  <div class="g3-postcard__foot">
                    <button type="submit" class="g3-send-btn mono">
                      <span>SEND THE LOVE</span>
                      <span>→</span>
                    </button>
                    <div class="g3-postal-stamp" aria-hidden="true">
                      <svg viewBox="0 0 110 110">
                        <circle cx="55" cy="55" r="44" fill="none" stroke="#d93822" stroke-width="3" />
                        <circle cx="55" cy="55" r="35" fill="none" stroke="#d93822" stroke-width="1.5" stroke-dasharray="4 3" />
                        <text x="55" y="48" text-anchor="middle" fill="#d93822" font-size="18" font-weight="700" font-family="Phudu, sans-serif">Chande</text>
                        <text x="55" y="68" text-anchor="middle" fill="#d93822" font-size="9" font-family="Geist Mono, monospace">SEASON 06</text>
                      </svg>
                    </div>
                  </div>
                </form>
              </div>
            </div>
          </div>
        </div>

        <div class="g3-bar">
          <button type="button" class="g3-icon-btn g3-spread-btn" id="g3-chat-btn" aria-label="Spread the warmth" title="Spread the warmth">
            <span class="g3-spread-ico">☺</span>
            <span class="g3-spread-txt mono">SPREAD THE WARMTH!</span>
          </button>
          <button type="button" class="g3-icon-btn" id="g3-flip" aria-label="Flip postcard" title="Flip postcard">↻</button>
          <button type="button" class="g3-icon-btn is-close" id="g3-lb-close" aria-label="Close" title="Close">×</button>
        </div>
      </div>
    </div>
  `;

  const stage = container.querySelector('#g3-stage');
  const photos = Array.from(container.querySelectorAll('.g3-photo'));
  const photoImgs = photos.map((el) => el.querySelector('img'));

  let scrollDepth = 260;
  let targetDepth = 260;
  let panX = 0;
  let panY = 0;
  let targetPanX = 0;
  let targetPanY = 0;
  let mouseNX = 0;
  let mouseNY = 0;
  let smoothMouseX = 0;
  let smoothMouseY = 0;
  let dragging = false;
  let moved = false;
  let sx = 0;
  let sy = 0;
  let lastX = 0;
  let lastY = 0;
  let intro = 0;
  let raf = 0;

  const currentCycle = new Int32Array(TUNNEL_SLOTS.length);
  const slotMediaIdx = TUNNEL_SLOTS.map((s) => s.mediaIdx);

  function pickUniqueMedia(slotIdx) {
    const used = new Set();
    for (let j = 0; j < slotMediaIdx.length; j++) {
      if (j !== slotIdx) used.add(slotMediaIdx[j]);
    }
    const start = (slotMediaIdx[slotIdx] + 7) % BASE_MEDIA.length;
    for (let offset = 0; offset < BASE_MEDIA.length; offset++) {
      const candidate = (start + offset) % BASE_MEDIA.length;
      if (!used.has(candidate)) return candidate;
    }
    return start;
  }

  const loop = () => {
    intro = Math.min(1, intro + 0.032);
    const introEase = 1 - Math.pow(1 - intro, 3);

    // Gentle constant ambient forward drift + interactive wheel Z-travel
    targetDepth += 0.35;
    scrollDepth += (targetDepth - scrollDepth) * 0.075;
    smoothMouseX += (mouseNX - smoothMouseX) * 0.08;
    smoothMouseY += (mouseNY - smoothMouseY) * 0.08;

    if (!dragging) {
      targetPanX *= 0.95;
      targetPanY *= 0.95;
    }
    panX += (targetPanX - panX) * 0.1;
    panY += (targetPanY - panY) * 0.1;

    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const rootFont = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
    const topBarH = (parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--bar')) || 5) * rootFont;
    const centerX = vw * 0.5;
    const centerY = topBarH + (vh - topBarH) * 0.5;
    const spreadScale = Math.min(vw, vh) * 0.68;
    const mobileScale = vw <= 900 ? 0.65 : 1;

    for (let i = 0; i < TUNNEL_SLOTS.length; i++) {
      const slot = TUNNEL_SLOTS[i];
      const el = photos[i];

      const rawPos = (slot.z0 - scrollDepth) / Z_SPAN;
      const cycle = Math.floor(rawPos);
      // normDepth: 1 = far vanishing center, 0 = near camera
      const normDepth = rawPos - cycle;
      const z = Z_NEAR + normDepth * (Z_SPAN - Z_NEAR);

      if (cycle !== currentCycle[i]) {
        currentCycle[i] = cycle;
        const nextIdx = pickUniqueMedia(i);
        slotMediaIdx[i] = nextIdx;
        const nextMedia = BASE_MEDIA[nextIdx];
        const imgEl = photoImgs[i];
        if (imgEl && imgEl.getAttribute('src') !== nextMedia.img) {
          imgEl.src = nextMedia.img;
          imgEl.alt = nextMedia.title;
          imgEl.style.aspectRatio = nextMedia.ratio;
        }
      }

      // True 3D perspective projection outward from center
      const proj = FOCAL / z;
      const rx = Math.cos(slot.angle) * slot.radiusX * spreadScale;
      const ry = Math.sin(slot.angle) * slot.radiusY * spreadScale;
      const x = centerX + (rx + panX - smoothMouseX * 140) * proj;
      const y = centerY + (ry + panY - smoothMouseY * 100) * proj;

      // Fade cleanly at far horizon & near camera clip
      let opacity = 1;
      if (normDepth > 0.78) {
        opacity = 1 - smoothstep(0.78, 0.98, normDepth);
      } else if (normDepth < 0.12) {
        opacity = smoothstep(0.01, 0.12, normDepth);
      }
      opacity *= introEase;

      const scale = proj * 2.1 * mobileScale * (0.45 + 0.55 * introEase);
      const blur = normDepth > 0.72 ? (normDepth - 0.72) * 8 : 0;

      el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) translate(-50%, -50%) scale(${scale.toFixed(3)})`;
      el.style.opacity = opacity.toFixed(3);
      el.style.filter = blur > 0.15 ? `blur(${blur.toFixed(2)}px)` : 'none';
      el.style.zIndex = String(Math.round((1 - normDepth) * 1000));
      el.style.pointerEvents = opacity > 0.25 ? 'auto' : 'none';
    }

    raf = requestAnimationFrame(loop);
  };
  raf = requestAnimationFrame(loop);

  const onDown = (e) => {
    dragging = true;
    moved = false;
    stage.classList.add('is-grabbing');
    sx = lastX = e.clientX;
    sy = lastY = e.clientY;
  };

  const onMove = (e) => {
    mouseNX = e.clientX / Math.max(1, window.innerWidth) - 0.5;
    mouseNY = e.clientY / Math.max(1, window.innerHeight) - 0.5;

    if (!dragging) return;
    const dx = e.clientX - lastX;
    const dy = e.clientY - lastY;
    if (Math.hypot(e.clientX - sx, e.clientY - sy) > 6) moved = true;
    targetPanX = Math.max(-360, Math.min(360, targetPanX + dx * 1.4));
    targetPanY = Math.max(-260, Math.min(260, targetPanY + dy * 1.4));
    lastX = e.clientX;
    lastY = e.clientY;
  };

  const onUp = () => {
    dragging = false;
    stage.classList.remove('is-grabbing');
  };

  const onWheel = (e) => {
    e.preventDefault();
    targetDepth += e.deltaY * 1.65;
  };

  stage.addEventListener('pointerdown', onDown);
  window.addEventListener('pointermove', onMove, { passive: true });
  window.addEventListener('pointerup', onUp);
  stage.addEventListener('wheel', onWheel, { passive: false });

  // Lightbox + Horizontal Postage-Stamp Postcard Flip
  const lb = container.querySelector('#g3-lb');
  const lbWrap = container.querySelector('#g3-lb-wrap');
  const card = container.querySelector('#g3-card');
  const lbImg = container.querySelector('#g3-lb-img');
  const notesEl = container.querySelector('#g3-notes');
  let activeItemIdx = 0;
  let activeEmoji = EMOJIS[0];

  const syncFlipState = (flipped) => {
    card.classList.toggle('is-flipped', flipped);
    lbWrap.classList.toggle('is-postcard', flipped);
  };

  const renderNotes = () => {
    const list = notesByIdx.get(activeItemIdx) || [];
    if (!list.length) {
      notesEl.innerHTML = `<p class="g3-notes__empty mono">NO MESSAGES ON THIS PHOTO YET. BE THE FIRST!</p>`;
      return;
    }
    notesEl.innerHTML = list
      .map(
        (n) => `
        <div class="g3-note-card">
          <div class="g3-note-card__who mono">${n.em} ${n.name}</div>
          <div class="g3-note-card__msg mono">${n.msg}</div>
        </div>`
      )
      .join('');
  };

  photos.forEach((st) => {
    st.addEventListener('click', () => {
      if (moved) return;
      activeItemIdx = Number(st.dataset.g3Idx || 0);
      const item = BASE_MEDIA[slotMediaIdx[activeItemIdx]];
      if (!item) return;
      lbImg.src = item.img;
      lbImg.alt = item.title;
      syncFlipState(false);
      renderNotes();
      lb.classList.add('is-open');
      lb.setAttribute('aria-hidden', 'false');
    });
  });

  const closeLb = () => {
    if (document.activeElement && lb.contains(document.activeElement)) {
      document.activeElement.blur();
    }
    lb.classList.remove('is-open');
    lb.setAttribute('aria-hidden', 'true');
  };

  container.querySelector('#g3-flip')?.addEventListener('click', () => {
    syncFlipState(!card.classList.contains('is-flipped'));
  });
  container.querySelector('#g3-chat-btn')?.addEventListener('click', () => {
    syncFlipState(true);
    setTimeout(() => container.querySelector('#g3-name')?.focus(), 320);
  });
  container.querySelector('#g3-lb-close')?.addEventListener('click', closeLb);
  container.querySelector('#g3-lb-close-bg')?.addEventListener('click', closeLb);

  container.querySelectorAll('.g3-em').forEach((btn) => {
    btn.addEventListener('click', () => {
      container.querySelectorAll('.g3-em').forEach((b) => b.classList.remove('is-active'));
      btn.classList.add('is-active');
      activeEmoji = btn.dataset.em || '🐺';
    });
  });

  container.querySelector('#g3-chat-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const nameInput = container.querySelector('#g3-name');
    const heartInput = container.querySelector('#g3-heart');
    const list = notesByIdx.get(activeItemIdx) ? [...notesByIdx.get(activeItemIdx)] : [];
    list.push({
      em: activeEmoji,
      name: nameInput.value.trim().toUpperCase(),
      msg: heartInput.value.trim().toUpperCase()
    });
    notesByIdx.set(activeItemIdx, list);
    nameInput.value = '';
    heartInput.value = '';
    renderNotes();
  });

  return () => {
    cancelAnimationFrame(raf);
    window.removeEventListener('pointermove', onMove);
    window.removeEventListener('pointerup', onUp);
  };
}
