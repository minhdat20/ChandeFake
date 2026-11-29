import gsap from 'gsap';
import { PORTRAITS, QUOTES, ROSTER, WALL_ITEMS } from '../data/bootcamp.js';

export function initUI(lenis) {
  // Smooth scroll-to links (delegated so dynamic subpages work seamlessly)
  document.addEventListener('click', (e) => {
    const el = e.target.closest('[data-scroll-to]');
    if (!el) return;
    const target = el.dataset.scrollTo;
    if (!target) return;
    e.preventDefault();
    closeMenu();
    const homeView = document.querySelector('[data-route-view="/"]');
    const doScroll = () => {
      if (target === 'top') {
        lenis.scrollTo(0);
      } else {
        const node = document.querySelector(target);
        if (node) lenis.scrollTo(node, { offset: -75 });
      }
    };
    if (homeView?.hidden) {
      document.querySelector('.cl__cell--brand')?.click();
      setTimeout(doScroll, 1080);
    } else {
      doScroll();
    }
  });

  // Fullscreen 12x6 Grid Menu with portrait photo & green/white/black block-scan wipe
  const menuBtn = document.getElementById('menu-toggle');
  const menuEl = document.getElementById('cmenu');
  const gridEl = document.getElementById('cmenu-grid');
  const menuCells = [];
  let scanTimer = 0;

  if (gridEl) {
    // 12x6 exact layout matching reference menu:
    // Row 1 (cols 1..12): ROSTER[0..11]
    // Row 2 (cols 1..12): ROSTER[12..23]
    // Row 3 (cols 1..12): ROSTER[24..35]
    // Row 4: col 1 empty, cols 2..5 BECOME A PARTNER, col 6 empty, cols 7..12 ROSTER[36..41]
    // Row 5: col 1 empty, cols 2..5 REGISTER FOR THE NEXT EVENT, col 6 empty, cols 7..12 ROSTER[42..47]
    // Row 6: cols 1..5 Socials, col 6 Credit, cols 7..9 empty, cols 10..12 CONTACT
    const cellsHtml = [];

    const makePersonCell = (person, idx, col, row) => {
      const portrait = PORTRAITS[idx % PORTRAITS.length];
      return `
        <div
          class="cmenu__cell cmenu__person"
          data-menu-idx="${idx}"
          style="grid-column:${col};grid-row:${row};"
        >
          <img class="cmenu__photo" src="${portrait}" alt="${person.name}" loading="lazy" />
          <div class="cmenu__wipe" aria-hidden="true">
            <span class="cmenu__bar cmenu__bar--1"></span>
            <span class="cmenu__bar cmenu__bar--2"></span>
            <span class="cmenu__bar cmenu__bar--3"></span>
          </div>
          <span class="cmenu__name mono">${person.name}</span>
        </div>`;
    };

    // Row 1, 2, 3 (36 members)
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 12; c++) {
        const idx = r * 12 + c;
        if (ROSTER[idx]) cellsHtml.push(makePersonCell(ROSTER[idx], idx, c + 1, r + 1));
      }
    }

    // Row 4 & 5: empty divider cells + partner/register + 12 more members on cols 7..12
    cellsHtml.push(`<div class="cmenu__cell cmenu__blank" style="grid-column:1;grid-row:4;"></div>`);
    cellsHtml.push(`<div class="cmenu__cell cmenu__blank" style="grid-column:6;grid-row:4;"></div>`);
    cellsHtml.push(`<div class="cmenu__cell cmenu__blank" style="grid-column:1;grid-row:5;"></div>`);
    cellsHtml.push(`<div class="cmenu__cell cmenu__blank" style="grid-column:6;grid-row:5;"></div>`);

    cellsHtml.push(`
      <button type="button" class="cmenu__cell cmenu__action" style="grid-column:2 / 6;grid-row:4;" data-modal-open="partner">
        <span class="cmenu__huge">BECOME A<br />PARTNER</span>
      </button>
    `);
    cellsHtml.push(`
      <button type="button" class="cmenu__cell cmenu__action" style="grid-column:2 / 6;grid-row:5;" data-modal-open="register">
        <span class="cmenu__huge">REGISTER FOR<br />THE NEXT EVENT</span>
      </button>
    `);

    for (let c = 0; c < 6; c++) {
      const idx4 = 36 + c;
      if (ROSTER[idx4]) cellsHtml.push(makePersonCell(ROSTER[idx4], idx4, 7 + c, 4));
      const idx5 = 42 + c;
      if (ROSTER[idx5]) cellsHtml.push(makePersonCell(ROSTER[idx5], idx5, 7 + c, 5));
    }

    // Row 6: Horizontal Socials (cols 1..5), Credit (col 6), blanks (7..9), CONTACT (cols 10..12)
    const socials = ['FACEBOOK', 'YOUTUBE', 'INSTAGRAM', 'LINKEDIN', 'PATREON'];
    socials.forEach((soc, i) => {
      cellsHtml.push(`
        <a href="#section-foot" class="cmenu__cell cmenu__soc mono" style="grid-column:${i + 1};grid-row:6;" data-scroll-to="#section-foot">
          <span>${soc}</span>
        </a>
      `);
    });
    cellsHtml.push(`
      <div class="cmenu__cell cmenu__credit mono" style="grid-column:6;grid-row:6;">
        <span>MADE BY LUMEN<br />DESIGN BY KAIXA</span>
      </div>
    `);
    for (let c = 7; c <= 9; c++) {
      cellsHtml.push(`<div class="cmenu__cell cmenu__blank" style="grid-column:${c};grid-row:6;"></div>`);
    }
    cellsHtml.push(`
      <button type="button" class="cmenu__cell cmenu__contact" style="grid-column:10 / 13;grid-row:6;" data-scroll-to="#section-foot">
        <span class="cmenu__contact-txt">CONTACT</span>
      </button>
    `);

    gridEl.innerHTML = cellsHtml.join('');

    const personNodes = Array.from(gridEl.querySelectorAll('.cmenu__person'));
    personNodes.forEach((cell) => {
      menuCells.push(cell);
      cell.addEventListener('pointerenter', () => {
        cell.classList.remove('is-scanning');
        void cell.offsetWidth;
        cell.classList.add('is-hover', 'is-scanning');
      });
      cell.addEventListener('pointerleave', () => {
        cell.classList.remove('is-hover');
        setTimeout(() => {
          if (!cell.classList.contains('is-hover') && !cell.classList.contains('is-wave')) {
            cell.classList.remove('is-scanning');
          }
        }, 420);
      });
    });
  }

  // Single Row-1 wave on open (opens -> closes cleanly), then hover-only (Video 01:20-01:32)
  const triggerIntroRowWave = () => {
    if (!menuEl?.classList.contains('is-open') || !menuCells.length) return;
    const row1Count = Math.min(12, menuCells.length);
    for (let k = 0; k < row1Count; k++) {
      const cell = menuCells[k];
      if (!cell) continue;
      setTimeout(() => {
        if (!menuEl.classList.contains('is-open')) return;
        cell.classList.add('is-wave', 'is-scanning');
        setTimeout(() => {
          cell.classList.remove('is-wave');
          if (!cell.classList.contains('is-hover')) {
            cell.classList.remove('is-scanning');
          }
        }, 1450);
      }, k * 70);
    }
  };

  function closeMenu() {
    if (!menuEl || !menuBtn) return;
    menuEl.classList.remove('is-open');
    menuEl.setAttribute('aria-hidden', 'true');
    menuBtn.classList.remove('is-open');
    menuBtn.setAttribute('aria-expanded', 'false');
    document.body.classList.remove('menu-open');
    if (scanTimer) {
      clearTimeout(scanTimer);
      scanTimer = 0;
    }
    menuCells.forEach((c) => c.classList.remove('is-wave', 'is-hover', 'is-scanning'));
  }

  if (menuBtn && menuEl) {
    menuBtn.addEventListener('click', () => {
      const opening = !menuEl.classList.contains('is-open');
      menuEl.classList.toggle('is-open', opening);
      menuEl.setAttribute('aria-hidden', String(!opening));
      menuBtn.classList.toggle('is-open', opening);
      menuBtn.setAttribute('aria-expanded', String(opening));
      document.body.classList.toggle('menu-open', opening);
      if (opening) {
        triggerIntroRowWave();
      } else {
        menuCells.forEach((c) => c.classList.remove('is-wave', 'is-hover', 'is-scanning'));
      }
    });
  }

  // Section 8: Agenda Day Sliders (supports segmented 6-bar progress + dual frames)
  document.querySelectorAll('.agenda__slider, .agenda__dual').forEach((slider) => {
    const imgs = Array.from(slider.querySelectorAll('.agenda__slides img'));
    const segs = Array.from(slider.querySelectorAll('.agenda__prog-segs i'));
    const btns = slider.querySelectorAll('.agenda__btn');
    if (!imgs.length) return;

    let idx = 0;
    let start = performance.now();
    const dur = 4200;

    const show = (nextIdx) => {
      idx = (nextIdx + imgs.length) % imgs.length;
      imgs.forEach((im, i) => im.classList.toggle('is-active', i === idx));
      start = performance.now();
    };

    btns.forEach((btn) => {
      btn.addEventListener('click', () => {
        const dir = Number(btn.dataset.dir || 1);
        show(idx + dir);
      });
    });

    const tick = (now) => {
      const p = Math.min(1, (now - start) / dur);
      if (segs.length) {
        const activeCount = Math.ceil(p * segs.length);
        segs.forEach((seg, si) => seg.classList.toggle('is-on', si < activeCount));
      }
      if (p >= 1) show(idx + 1);
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });

  // Section 9: Photo Wall (Frameless/Stamp Photos + Graphic Stickers, Draggable!)
  const wallBoard = document.getElementById('wall-board');
  if (wallBoard) {
    wallBoard.innerHTML = WALL_ITEMS.map((item) => {
      if (item.kind === 'sticker') {
        const cls = item.shape === 'chip' ? 'wall__piece wall__sticker is-chip' : 'wall__piece wall__sticker';
        return `
        <div
          class="${cls}"
          data-rot="${item.rot}"
          style="left:${item.x}%;top:${item.y}%;width:${(item.w / 16).toFixed(2)}rem;transform:rotate(${item.rot}deg);background:${item.bg};color:${item.fg};--st-accent:${item.accent};"
        >
          <div class="wall__sticker-inner">
            <span class="wall__sticker-sub mono">${item.sub}</span>
            <strong class="wall__sticker-title">${item.title}</strong>
          </div>
        </div>`;
      }
      return `
      <figure
        class="wall__piece wall__photo"
        data-rot="${item.rot}"
        style="left:${item.x}%;top:${item.y}%;width:${(item.w / 16).toFixed(2)}rem;transform:rotate(${item.rot}deg);"
      >
        <img src="${item.img}" alt="Bootcamp moment" loading="lazy" draggable="false" />
      </figure>`;
    }).join('');

    let topZ = 70;
    wallBoard.querySelectorAll('.wall__piece').forEach((piece) => {
      let dragging = false;
      let startX = 0;
      let startY = 0;
      let origLeft = 0;
      let origTop = 0;

      piece.addEventListener('pointerdown', (e) => {
        dragging = true;
        piece.setPointerCapture(e.pointerId);
        piece.classList.add('is-drag');
        piece.style.zIndex = String(++topZ);
        piece.style.transform = 'rotate(0deg) scale(1.04)';
        startX = e.clientX;
        startY = e.clientY;
        origLeft = piece.offsetLeft;
        origTop = piece.offsetTop;
      });

      piece.addEventListener('pointermove', (e) => {
        if (!dragging) return;
        const dx = e.clientX - startX;
        const dy = e.clientY - startY;
        piece.style.left = `${origLeft + dx}px`;
        piece.style.top = `${origTop + dy}px`;
      });

      const stopDrag = () => {
        if (!dragging) return;
        dragging = false;
        piece.classList.remove('is-drag');
        const rot = piece.dataset.rot || '0';
        piece.style.transform = `rotate(${rot}deg)`;
      };

      piece.addEventListener('pointerup', stopDrag);
      piece.addEventListener('pointercancel', stopDrag);
    });
  }

  // Section 10: Quote Carousel + Animated SVG Handwritten Signature
  const qPortrait = document.getElementById('quote-portrait');
  const qText = document.getElementById('quote-text');
  const qAuthor = document.getElementById('quote-author');
  const qRole = document.getElementById('quote-role');
  const qSigPath = document.getElementById('quote-sig-path');
  const qPrev = document.getElementById('quote-prev');
  const qNext = document.getElementById('quote-next');
  let qIdx = 0;

  function drawSignature() {
    if (!qSigPath) return;
    const len = qSigPath.getTotalLength();
    gsap.fromTo(
      qSigPath,
      { strokeDasharray: len, strokeDashoffset: len },
      { strokeDashoffset: 0, duration: 1.05, ease: 'power2.out' }
    );
  }

  function setQuote(next) {
    qIdx = (next + QUOTES.length) % QUOTES.length;
    const q = QUOTES[qIdx];
    if (qPortrait) qPortrait.style.opacity = '0';
    if (qText) qText.style.opacity = '0';

    setTimeout(() => {
      if (qPortrait) {
        qPortrait.src = q.portrait;
        qPortrait.style.opacity = '1';
      }
      if (qText) {
        qText.textContent = q.text;
        qText.style.opacity = '1';
      }
      if (qAuthor) qAuthor.textContent = q.author;
      if (qRole) qRole.textContent = q.role;
      if (qSigPath) {
        qSigPath.setAttribute('d', q.sigPath);
        drawSignature();
      }
    }, 180);
  }

  drawSignature();
  if (qPrev) qPrev.addEventListener('click', () => setQuote(qIdx - 1));
  if (qNext) qNext.addEventListener('click', () => setQuote(qIdx + 1));

  // Footer credits list grouped in 3 blocks matching reference video
  const creditsEl = document.getElementById('footer-credits');
  if (creditsEl) {
    const groups = [ROSTER.slice(0, 24), ROSTER.slice(24, 36), ROSTER.slice(36, 48)];
    creditsEl.innerHTML = groups
      .map((grp) => `<p class="hs-foot__names-group">${grp.map((r) => r.name).join(' · ')}</p>`)
      .join('');
  }

  // Interactive Modal System (Gallery, Video Recap, Partner, Register)
  const modal = document.getElementById('cmodal');
  const modalTag = document.getElementById('cmodal-tag');
  const modalBody = document.getElementById('cmodal-body');

  function openModal(kind) {
    if (!modal || !modalBody || !modalTag) return;
    closeMenu();

    if (kind === 'gallery') {
      modalTag.textContent = '[ 01 — WORKJAM PHOTO GALLERY ]';
      const photos = [...PORTRAITS, '/assets/story-walk.jpg', '/assets/story-invite.jpg', '/assets/agenda-1.jpg', '/assets/agenda-2.jpg', '/assets/agenda-3.jpg', '/assets/land-bg.jpg', '/assets/about-butterfly.jpg', '/assets/quote-meadow.jpg'];
      modalBody.innerHTML = `<div class="cmodal__grid">${photos
        .map((src) => `<img src="${src}" alt="Bootcamp highlight" />`)
        .join('')}</div>`;
    } else if (kind === 'recap') {
      modalTag.textContent = '[ VIDEO RECAP — SEASON 06 HIGHLIGHT ]';
      modalBody.innerHTML = `
        <div style="display:flex;flex-direction:column;gap:1.25rem;">
          <img src="/assets/agenda-2.jpg" alt="Campfire highlight" style="width:100%;max-height:52vh;object-fit:cover;border:2px solid #68f12b;" />
          <p class="mono" style="margin:0;color:#c9d1cc;line-height:1.5;">
            03 DAYS · 46 CREATIVE DESIGNERS · WORKJAM, CERAMICS, FOREST TRAILS &amp; CAMPFIRE STORIES.
          </p>
        </div>`;
    } else if (kind === 'partner' || kind === 'register') {
      const isPartner = kind === 'partner';
      modalTag.textContent = isPartner
        ? '[ 03 — BECOME A PARTNER ]'
        : '[ 04 — REGISTER FOR THE NEXT EVENT ]';
      modalBody.innerHTML = `
        <form class="cmodal__form" id="modal-form">
          <h3 class="d48" style="color:#68f12b;">${isPartner ? 'PARTNER WITH CHANDE' : 'JOIN SEASON 07'}</h3>
          <input type="text" required placeholder="YOUR NAME / STUDIO" />
          <input type="email" required placeholder="EMAIL ADDRESS" />
          <textarea rows="4" placeholder="${isPartner ? 'TELL US HOW YOU WOULD LIKE TO COLLABORATE...' : 'YOUR ROLE (3D / MOTION / BRAND / TECH) & PORTFOLIO LINK...'}"></textarea>
          <button type="submit" class="pill-cta pill-cta--lime" style="align-self:flex-start;">
            ${isPartner ? 'SEND PARTNERSHIP REQUEST' : 'SUBMIT REGISTRATION'}
          </button>
        </form>`;
      const form = document.getElementById('modal-form');
      if (form) {
        form.addEventListener('submit', (ev) => {
          ev.preventDefault();
          modalBody.innerHTML = `<div style="padding:2rem 0;"><h3 class="d48" style="color:#68f12b;">RECEIVED (✓)</h3><p class="mono" style="margin-top:1rem;">THANK YOU! WE HAVE LOGGED YOUR REQUEST FOR CHANDE BOOTCAMP.</p></div>`;
        });
      }
    }

    modal.classList.add('is-open');
    modal.setAttribute('aria-hidden', 'false');
  }

  function closeModal() {
    if (!modal) return;
    if (document.activeElement && modal.contains(document.activeElement)) {
      document.activeElement.blur();
    }
    modal.classList.remove('is-open');
    modal.setAttribute('aria-hidden', 'true');
  }

  document.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-modal-open]');
    if (btn) {
      openModal(btn.dataset.modalOpen);
      return;
    }
    if (e.target.closest('[data-modal-close]')) {
      closeModal();
    }
  });
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      closeModal();
      closeMenu();
    }
  });

  return { closeMenu, closeModal };
}
