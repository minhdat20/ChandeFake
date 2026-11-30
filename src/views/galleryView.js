const GALLERY_ITEMS = [
  { name: 'KE RETREAT MORNING', img: '/assets/gallery-01.jpg' },
  { name: 'PINE TRAIL 06', img: '/assets/gallery-02.jpg' },
  { name: 'CABIN GATHERING', img: '/assets/gallery-03.jpg' },
  { name: 'OUTDOOR CRITIQUE', img: '/assets/gallery-04.jpg' },
  { name: 'CERAMIC HANDS', img: '/assets/gallery-05.jpg' },
  { name: 'GREENHOUSE SKETCH', img: '/assets/gallery-06.jpg' },
  { name: 'LATE STUDIO JAM', img: '/assets/gallery-07.jpg' },
  { name: 'STILT HOUSE TALK', img: '/assets/gallery-08.jpg' },
  { name: 'CHANDE NIGHT 02AM', img: '/assets/gallery-09.jpg' },
  { name: 'FOREST PICNIC', img: '/assets/gallery-10.jpg' },
  { name: 'WORKJAM TABLE', img: '/assets/gallery-11.jpg' },
  { name: 'LAST MORNING FAREWELL', img: '/assets/gallery-12.jpg' },
  { name: 'HILL CLIMB', img: '/assets/agenda-1.jpg' },
  { name: 'DESIGN SESSION', img: '/assets/agenda-2.jpg' },
  { name: 'MORNING DEW', img: '/assets/agenda-3.jpg' },
  { name: 'WALK UPHILL', img: '/assets/story-walk.jpg' },
  { name: 'INVITATION CARDS', img: '/assets/story-invite.jpg' },
  { name: 'BUTTERFLY GARDEN', img: '/assets/about-butterfly.jpg' },
  { name: 'MEADOW LANDSCAPE', img: '/assets/land-bg.jpg' },
  { name: 'MEADOW WIND', img: '/assets/quote-meadow.jpg' }
];

const NOTES_STORAGE_KEY = 'chande_g3_notes_v1';

const DEFAULT_NOTES = {
  'KE RETREAT MORNING': [
    { who: 'MINGG', emoji: '🌿', msg: 'Waking up at 6AM to pine fog and filter coffee.' },
    { who: 'KAIXA', emoji: '✨', msg: 'Best opener of Season 06.' }
  ],
  'CERAMIC HANDS': [
    { who: 'HANLION', emoji: '🔥', msg: 'Zero screens for 3 hours straight.' }
  ],
  'CHANDE NIGHT 02AM': [
    { who: 'HUY PHAN', emoji: '🎵', msg: 'Still hearing those basslines in the woods.' }
  ]
};

function readNotes(name) {
  try {
    const raw = JSON.parse(localStorage.getItem(NOTES_STORAGE_KEY) || '{}');
    const custom = Array.isArray(raw[name]) ? raw[name] : [];
    const base = DEFAULT_NOTES[name] || [];
    return [...base, ...custom];
  } catch {
    return DEFAULT_NOTES[name] || [];
  }
}

function saveNote(name, note) {
  try {
    const raw = JSON.parse(localStorage.getItem(NOTES_STORAGE_KEY) || '{}');
    if (!Array.isArray(raw[name])) raw[name] = [];
    raw[name].push(note);
    localStorage.setItem(NOTES_STORAGE_KEY, JSON.stringify(raw));
  } catch {
    // Ignore storage quota errors
  }
}

export function mountGalleryView(root) {
  if (!root) return () => { };

  root.innerHTML = `
    <div class="g3 g3-stage" id="g3-stage" aria-label="Chande Infinite Stamp Gallery">
      <div class="g3-topo" aria-hidden="true"></div>
      <div class="g3-field" id="g3-field"></div>

      <div class="g3-lb" id="g3-lb" aria-hidden="true">
        <div class="g3-lb__backdrop" id="g3-lb-close-bg"></div>
        <div class="g3-lb__wrap" id="g3-lb-wrap">
          <div class="g3-card" id="g3-card">
            <div class="g3-card__face g3-card__front">
              <img id="g3-front-img" src="" alt="" />
            </div>
            <div class="g3-card__face g3-card__back">
              <div class="g3-postcard">
                <div class="g3-postcard__left">
                  <div class="mono" style="font-size:0.75rem;font-weight:600;margin-bottom:0.85rem">[ POSTCARD WALL · <span id="g3-post-title"></span> ]</div>
                  <div class="g3-notes" id="g3-notes"></div>
                </div>
                <div class="g3-postcard__right">
                  <form class="g3-chat__form" id="g3-note-form">
                    <span class="g3-field-label mono">MOOD STAMP</span>
                    <div class="g3-emojis" id="g3-emojis">
                      <button type="button" class="g3-em is-active" data-em="🌿">🌿</button>
                      <button type="button" class="g3-em" data-em="✨">✨</button>
                      <button type="button" class="g3-em" data-em="🔥">🔥</button>
                      <button type="button" class="g3-em" data-em="🍵">🍵</button>
                      <button type="button" class="g3-em" data-em="📸">📸</button>
                    </div>
                    <label class="g3-field-label mono" for="g3-who">YOUR NAME</label>
                    <input id="g3-who" required maxlength="28" placeholder="DESIGNER / ALIAS" />
                    <label class="g3-field-label mono" for="g3-msg">POSTCARD NOTE</label>
                    <textarea id="g3-msg" required rows="3" maxlength="180" placeholder="Leave a memory for the crew..."></textarea>
                    <div class="g3-postcard__foot">
                      <button type="submit" class="g3-send-btn mono">
                        <span>SEND THE LOVE</span>
                        <span>→</span>
                      </button>
                      <svg class="g3-postal-stamp" viewBox="0 0 100 100" aria-hidden="true">
                        <circle cx="50" cy="50" r="42" fill="none" stroke="#c83728" stroke-width="2.2" stroke-dasharray="4 3" />
                        <circle cx="50" cy="50" r="30" fill="none" stroke="#c83728" stroke-width="1.5" />
                        <text x="50" y="46" text-anchor="middle" font-family="Geist Mono, monospace" font-size="9" font-weight="600" fill="#c83728">CHANDE</text>
                        <text x="50" y="59" text-anchor="middle" font-family="Geist Mono, monospace" font-size="8" fill="#c83728">2026·VN</text>
                      </svg>
                    </div>
                  </form>
                </div>
              </div>
            </div>
          </div>

          <div class="g3-bar" role="toolbar" aria-label="Postcard controls">
            <button type="button" class="g3-icon-btn" id="g3-prev" data-tip="Previous photo" aria-label="Previous photo">←</button>
            <button type="button" class="g3-icon-btn g3-icon-btn--msg" id="g3-flip" data-tip="Flip postcard">FLIP POSTCARD</button>
            <button type="button" class="g3-icon-btn" id="g3-dl" data-tip="Download" aria-label="Download image">↓</button>
            <button type="button" class="g3-icon-btn" id="g3-next" data-tip="Next photo" aria-label="Next photo">→</button>
            <button type="button" class="g3-icon-btn" id="g3-close" data-tip="Close" aria-label="Close lightbox">×</button>
          </div>
        </div>
      </div>
    </div>
  `;

  const stage = root.querySelector('#g3-stage');
  const field = root.querySelector('#g3-field');
  const lb = root.querySelector('#g3-lb');
  const lbWrap = root.querySelector('#g3-lb-wrap');
  const card = root.querySelector('#g3-card');
  const frontImg = root.querySelector('#g3-front-img');
  const postTitle = root.querySelector('#g3-post-title');
  const notesEl = root.querySelector('#g3-notes');
  const noteForm = root.querySelector('#g3-note-form');
  const whoInput = root.querySelector('#g3-who');
  const msgInput = root.querySelector('#g3-msg');

  const CHUNK_W = 1480;
  const CHUNK_H = 1040;
  const DEPTH = 1200;

  const tiles = [];
  const seeded = (n) => {
    const x = Math.sin(n * 9999.13) * 10000;
    return x - Math.floor(x);
  };

  for (let i = 0; i < 36; i++) {
    const item = GALLERY_ITEMS[i % GALLERY_ITEMS.length];
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'g3-photo';
    btn.setAttribute('aria-label', item.name);

    const w = Math.round(180 + seeded(i * 3 + 1) * 115);
    const h = Math.round(w * (0.72 + seeded(i * 5 + 2) * 0.62));
    const im = document.createElement('img');
    im.src = item.img;
    im.alt = item.name;
    im.loading = 'lazy';
    im.style.height = `${h}px`;
    btn.style.width = `${w}px`;
    btn.appendChild(im);
    field.appendChild(btn);

    const x = (seeded(i * 7 + 3) - 0.5) * CHUNK_W * 1.45;
    const y = (seeded(i * 11 + 5) - 0.5) * CHUNK_H * 1.45;
    const z = seeded(i * 13 + 7) * DEPTH;
    const rot = (seeded(i * 17 + 11) - 0.5) * 10;

    tiles.push({ btn, itemIndex: i % GALLERY_ITEMS.length, baseX: x, baseY: y, baseZ: z, rot, w, h });
  }

  let camX = 0;
  let camY = 0;
  let camZ = 0;
  let velX = 0;
  let velY = 0;
  let velZ = 0;
  let introProgress = 0;
  const introStart = performance.now();

  let dragging = false;
  let moved = false;
  let dragStartX = 0;
  let dragStartY = 0;

  let activeIndex = -1;
  let selectedEmoji = '🌿';

  const renderNotes = (name) => {
    const list = readNotes(name);
    if (!list.length) {
      notesEl.innerHTML = `<p class="g3-notes__empty mono">[ NO POSTCARD NOTES YET — BE THE FIRST ]</p>`;
      return;
    }
    notesEl.innerHTML = list
      .map(
        (n) => `
        <div class="g3-note-card">
          <div class="g3-note-card__who mono">${n.emoji || '🌿'} [ ${n.who} ]</div>
          <div class="g3-note-card__msg">${n.msg.replace(/[<>&]/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;' }[c]))}</div>
        </div>
      `
      )
      .join('');
  };

  const openLightbox = (idx) => {
    activeIndex = (idx + GALLERY_ITEMS.length) % GALLERY_ITEMS.length;
    const item = GALLERY_ITEMS[activeIndex];
    frontImg.src = item.img;
    frontImg.alt = item.name;
    postTitle.textContent = item.name;
    renderNotes(item.name);
    card.classList.remove('is-flipped');
    lbWrap.classList.remove('is-postcard');
    lb.classList.add('is-open');
    lb.setAttribute('aria-hidden', 'false');
  };

  const closeLightbox = () => {
    lb.classList.remove('is-open');
    lb.setAttribute('aria-hidden', 'true');
    card.classList.remove('is-flipped');
    lbWrap.classList.remove('is-postcard');
  };

  tiles.forEach((t) => {
    t.btn.addEventListener('click', () => {
      if (moved) return;
      openLightbox(t.itemIndex);
    });
  });

  root.querySelector('#g3-emojis')?.addEventListener('click', (e) => {
    const b = e.target.closest('.g3-em');
    if (!b) return;
    selectedEmoji = b.dataset.em || '🌿';
    root.querySelectorAll('.g3-em').forEach((el) => el.classList.toggle('is-active', el === b));
  });

  noteForm?.addEventListener('submit', (e) => {
    e.preventDefault();
    if (activeIndex < 0) return;
    const who = whoInput.value.trim().toUpperCase();
    const msg = msgInput.value.trim();
    if (!who || !msg) return;
    const name = GALLERY_ITEMS[activeIndex].name;
    saveNote(name, { who, emoji: selectedEmoji, msg });
    msgInput.value = '';
    renderNotes(name);
  });

  root.querySelector('#g3-flip')?.addEventListener('click', () => {
    const flipped = card.classList.toggle('is-flipped');
    lbWrap.classList.toggle('is-postcard', flipped);
  });
  root.querySelector('#g3-prev')?.addEventListener('click', () => openLightbox(activeIndex - 1));
  root.querySelector('#g3-next')?.addEventListener('click', () => openLightbox(activeIndex + 1));
  root.querySelector('#g3-dl')?.addEventListener('click', () => {
    if (activeIndex < 0) return;
    const item = GALLERY_ITEMS[activeIndex];
    const a = document.createElement('a');
    a.href = item.img;
    a.download = `${item.name.toLowerCase().replace(/\s+/g, '-')}.jpg`;
    a.click();
  });
  root.querySelector('#g3-close')?.addEventListener('click', closeLightbox);
  root.querySelector('#g3-lb-close-bg')?.addEventListener('click', closeLightbox);

  const onPointerDown = (e) => {
    if (lb.classList.contains('is-open')) return;
    dragging = true;
    moved = false;
    dragStartX = e.clientX;
    dragStartY = e.clientY;
    stage.classList.add('is-grabbing');
  };

  const onPointerMove = (e) => {
    if (!dragging) return;
    const dx = e.clientX - dragStartX;
    const dy = e.clientY - dragStartY;
    if (Math.hypot(dx, dy) > 5) moved = true;
    velX += -dx * 0.48;
    velY += -dy * 0.48;
    dragStartX = e.clientX;
    dragStartY = e.clientY;
  };

  const onPointerUp = () => {
    dragging = false;
    stage.classList.remove('is-grabbing');
  };

  const onWheel = (e) => {
    if (lb.classList.contains('is-open')) return;
    e.preventDefault();
    velZ += (e.deltaY || e.deltaX) * 0.65;
  };

  const keys = new Set();
  const onKeyDown = (e) => {
    if (e.key === 'Escape' && lb.classList.contains('is-open')) {
      closeLightbox();
      return;
    }
    if (lb.classList.contains('is-open')) {
      if (e.key === 'ArrowRight') openLightbox(activeIndex + 1);
      if (e.key === 'ArrowLeft') openLightbox(activeIndex - 1);
      return;
    }
    keys.add(e.key.toLowerCase());
  };
  const onKeyUp = (e) => keys.delete(e.key.toLowerCase());

  stage.addEventListener('pointerdown', onPointerDown);
  window.addEventListener('pointermove', onPointerMove, { passive: true });
  window.addEventListener('pointerup', onPointerUp);
  stage.addEventListener('wheel', onWheel, { passive: false });
  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);

  let rafId = 0;
  const wrap = (v, period) => ((((v + period * 0.5) % period) + period) % period) - period * 0.5;

  const tick = (now) => {
    if (!root.isConnected) return;
    if (!lb.classList.contains('is-open')) {
      if (keys.has('w') || keys.has('arrowup')) velZ += 2.2;
      if (keys.has('s') || keys.has('arrowdown')) velZ -= 2.2;
      if (keys.has('a') || keys.has('arrowleft')) velX -= 2.4;
      if (keys.has('d') || keys.has('arrowright')) velX += 2.4;
      if (keys.has('q')) velY -= 2.0;
      if (keys.has('e')) velY += 2.0;

      camX += velX;
      camY += velY;
      camZ += velZ;
      velX *= 0.88;
      velY *= 0.88;
      velZ *= 0.88;
    }

    introProgress = Math.min(1, (now - introStart) / 950);
    const introEase = 1 - Math.pow(1 - introProgress, 3);
    const vw = stage.clientWidth || window.innerWidth;
    const vh = stage.clientHeight || window.innerHeight;
    const spanW = Math.max(vw * 1.45, CHUNK_W);
    const spanH = Math.max(vh * 1.45, CHUNK_H);

    tiles.forEach((t) => {
      const rz = (((t.baseZ - camZ) % DEPTH) + DEPTH) % DEPTH;
      const distNorm = rz / DEPTH; // 0 = near, 1 = far
      const scale = (0.34 + (1 - distNorm) * 0.92) * introEase;
      const rx = wrap(t.baseX - camX, spanW) * (0.55 + (1 - distNorm) * 0.65);
      const ry = wrap(t.baseY - camY, spanH) * (0.55 + (1 - distNorm) * 0.65);
      const sx = vw * 0.5 + rx * introEase - t.w * 0.5;
      const sy = vh * 0.5 + ry * introEase - t.h * 0.5;

      let alpha = 1;
      if (distNorm > 0.72) alpha = Math.max(0.08, 1 - (distNorm - 0.72) / 0.28);
      if (distNorm < 0.08) alpha = Math.max(0.15, distNorm / 0.08);
      alpha *= introEase;

      t.btn.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0) scale(${scale.toFixed(3)}) rotate(${t.rot.toFixed(2)}deg)`;
      t.btn.style.opacity = alpha.toFixed(3);
      t.btn.style.zIndex = String(Math.round((1 - distNorm) * 1000));
      t.btn.style.filter = distNorm > 0.65 ? `blur(${((distNorm - 0.65) * 4).toFixed(1)}px)` : 'none';
    });

    rafId = requestAnimationFrame(tick);
  };
  rafId = requestAnimationFrame(tick);

  return () => {
    cancelAnimationFrame(rafId);
    stage.removeEventListener('pointerdown', onPointerDown);
    window.removeEventListener('pointermove', onPointerMove);
    window.removeEventListener('pointerup', onPointerUp);
    stage.removeEventListener('wheel', onWheel);
    window.removeEventListener('keydown', onKeyDown);
    window.removeEventListener('keyup', onKeyUp);
  };
}
