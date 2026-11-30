import gsap from 'gsap';
import { PORTRAITS, QUOTES, ROSTER, WALL_ITEMS } from '../data/bootcamp.js';
import { initScrambleDelegation, playShapeReveal } from '../engines/revealFx.js';

const ARROW_DOTS = [
  [3, 3, -6, -6, 0],
  [10, 3, 0, -7, 1],
  [17, 3, 6, -6, 2],
  [17, 10, 7, 0, 3],
  [17, 17, 6, 6, 4],
  [10, 10, 0, 0, 5],
  [3, 17, -6, 6, 6]
];

function createArrowSvg(cls = 'cmenu__arr') {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox', '0 0 20 20');
  svg.setAttribute('fill', 'none');
  svg.setAttribute('aria-hidden', 'true');
  svg.classList.add(cls);
  ARROW_DOTS.forEach(([cx, cy, dx, dy, i]) => {
    const c = document.createElementNS(ns, 'circle');
    c.setAttribute('cx', String(cx));
    c.setAttribute('cy', String(cy));
    c.setAttribute('r', '2.1');
    c.setAttribute('fill', 'currentColor');
    c.style.setProperty('--dx', `${dx}px`);
    c.style.setProperty('--dy', `${dy}px`);
    c.style.setProperty('--i', String(i));
    svg.appendChild(c);
  });
  return svg;
}

function makeStickerUrl(item) {
  const isChip = item.shape === 'chip';
  const w = isChip ? 320 : 380;
  const h = isChip ? 320 : 196;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');

  if (isChip) {
    const cx = w / 2;
    const cy = h / 2;
    const r = 136;
    ctx.fillStyle = item.bg;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = item.accent;
    ctx.lineWidth = 18;
    ctx.setLineDash([28, 22]);
    ctx.beginPath();
    ctx.arc(cx, cy, r - 18, 0, Math.PI * 2);
    ctx.stroke();

    ctx.setLineDash([]);
    ctx.strokeStyle = item.fg;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(cx, cy, r - 44, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = item.fg;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '800 38px "Oswald", sans-serif';
    ctx.fillText(item.title, cx, cy - 10);
    ctx.fillStyle = item.accent;
    ctx.font = '600 16px "Geist Mono", monospace';
    ctx.fillText(item.sub, cx, cy + 32);
    return c.toDataURL('image/png');
  }

  // Ticket / label sticker with serrated left & right edge
  const pad = 16;
  const rw = w - pad * 2;
  const rh = h - pad * 2;
  ctx.fillStyle = item.bg;
  ctx.beginPath();
  ctx.moveTo(pad, pad);
  ctx.lineTo(w - pad, pad);
  const teeth = 7;
  for (let i = 0; i <= teeth; i++) {
    const yy = pad + (i / teeth) * rh;
    const xx = i % 2 === 0 ? w - pad : w - pad - 8;
    ctx.lineTo(xx, yy);
  }
  ctx.lineTo(pad, h - pad);
  for (let i = teeth; i >= 0; i--) {
    const yy = pad + (i / teeth) * rh;
    const xx = i % 2 === 0 ? pad : pad + 8;
    ctx.lineTo(xx, yy);
  }
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = item.accent;
  ctx.lineWidth = 4;
  ctx.strokeRect(pad + 14, pad + 12, rw - 28, rh - 24);

  ctx.fillStyle = item.fg;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '800 44px "Oswald", sans-serif';
  ctx.fillText(item.title, w / 2, h / 2 - 12);

  ctx.fillStyle = item.accent;
  ctx.fillRect(w / 2 - 92, h / 2 + 22, 184, 24);
  ctx.fillStyle = item.bg === '#fab700' || item.bg === '#68f12b' ? '#0f1513' : item.fg;
  ctx.font = '700 13px "Geist Mono", monospace';
  ctx.fillText(item.sub, w / 2, h / 2 + 34);
  return c.toDataURL('image/png');
}

function makeBigTile({ tag = 'button', cls, col, row, num, lines, href, modal, target }) {
  const el = document.createElement(tag);
  el.className = cls;
  el.style.gridColumn = col;
  el.style.gridRow = row;
  if (tag === 'button') el.type = 'button';
  if (modal) el.dataset.modalOpen = modal;
  if (href) el.href = href;
  if (target) {
    el.target = target;
    el.rel = 'noopener';
  }

  const buildInner = () => {
    const frag = document.createDocumentFragment();
    if (num) {
      const n = document.createElement('span');
      n.className = 'cmenu__num';
      n.textContent = num;
      frag.appendChild(n);
    }
    const label = document.createElement('span');
    label.className = cls === 'cmenu__contact' ? 'cmenu__huge' : 'cmenu__bt';
    lines.forEach((line, idx) => {
      const ln = document.createElement('span');
      ln.className = 'cmenu__ln';
      ln.style.setProperty('--l', String(idx));
      const inner = document.createElement('i');
      inner.textContent = line;
      ln.appendChild(inner);
      label.appendChild(ln);
    });
    frag.appendChild(label);
    frag.appendChild(createArrowSvg());
    return frag;
  };

  el.appendChild(buildInner());
  const ink = document.createElement('span');
  ink.className = 'cmenu__ink';
  ink.setAttribute('aria-hidden', 'true');
  ink.appendChild(buildInner());
  el.appendChild(ink);
  return el;
}

function initMenu(lenis, onOpenModal) {
  const toggleBtn = document.getElementById('menu-toggle');
  const menu = document.getElementById('cmenu');
  const linesGrid = document.getElementById('cmenu-lines');
  const itemsGrid = document.getElementById('cmenu-grid');
  const mobileWrap = document.getElementById('cmenu-mobile');
  if (!toggleBtn || !menu || !linesGrid || !itemsGrid) return () => {};

  const lineTiles = [];
  const lineTimers = new WeakMap();
  linesGrid.innerHTML = '';
  for (let r = 0; r < 6; r++) {
    for (let c = 0; c < 12; c++) {
      const cell = document.createElement('i');
      cell.style.setProperty('--ld', `${((c + r) * 0.03 + 0.15).toFixed(2)}s`);
      linesGrid.appendChild(cell);
      lineTiles.push(cell);
    }
  }

  const sweepTimers = new WeakMap();
  const triggerSweep = (tile, ms = 680) => {
    if (!tile) return;
    tile.classList.add('is-on');
    clearTimeout(sweepTimers.get(tile));
    sweepTimers.set(
      tile,
      setTimeout(() => {
        tile.classList.remove('is-on');
      }, ms)
    );
  };

  itemsGrid.innerHTML = '';
  const sweepPool = [];
  for (let i = 0; i < 48; i++) {
    const m = ROSTER[i % ROSTER.length];
    const col = (i % 12) + 1;
    const row = Math.floor(i / 12) + 1;
    const cell = document.createElement('div');
    cell.className = 'cmenu__member';
    cell.style.gridColumn = String(col);
    cell.style.gridRow = String(row);

    const fx = document.createElement('div');
    fx.className = 'cmenu__fx';
    for (let k = 0; k < 5; k++) fx.appendChild(document.createElement('i'));
    const img = document.createElement('img');
    img.src = PORTRAITS[i % PORTRAITS.length];
    img.alt = m.name;
    img.loading = 'lazy';
    fx.appendChild(img);

    const num = document.createElement('span');
    num.textContent = m.num;
    cell.appendChild(fx);
    cell.appendChild(num);

    cell.addEventListener('pointerenter', () => {
      clearTimeout(sweepTimers.get(cell));
      cell.classList.add('is-on');
    });
    cell.addEventListener('pointerleave', () => {
      triggerSweep(cell, 280);
    });

    itemsGrid.appendChild(cell);
    sweepPool.push(cell);
  }

  // Row 5 & Row 6 Numbers (03, 04)
  [
    { col: '1', row: '5', num: '03' },
    { col: '1', row: '6', num: '04' }
  ].forEach(({ col, row, num }) => {
    const n = document.createElement('span');
    n.className = 'cmenu__num';
    n.style.gridColumn = col;
    n.style.gridRow = row;
    n.setAttribute('aria-hidden', 'true');
    n.textContent = num;
    itemsGrid.appendChild(n);
  });

  // Big Action Tiles (Become a partner / Register / Contact)
  itemsGrid.appendChild(
    makeBigTile({
      tag: 'button',
      cls: 'cmenu__big',
      col: '2 / 6',
      row: '5',
      lines: ['Become a', 'partner'],
      modal: 'partner'
    })
  );
  itemsGrid.appendChild(
    makeBigTile({
      tag: 'button',
      cls: 'cmenu__big',
      col: '2 / 6',
      row: '6',
      lines: ['Register for', 'the next event'],
      modal: 'register'
    })
  );
  itemsGrid.appendChild(
    makeBigTile({
      tag: 'a',
      cls: 'cmenu__contact',
      col: '10 / 13',
      row: '5 / 7',
      num: '05',
      lines: ['Contact'],
      href: 'mailto:phap22011994@gmail.com'
    })
  );

  // Social Cells & Mingg Patreon & Lumen Credit
  const socials = [
    { label: 'Facebook', href: 'https://www.facebook.com/profile.php?id=61574988325950', col: '6', row: '5' },
    { label: 'Youtube', href: 'https://www.youtube.com/@chandedesign', col: '7', row: '5' },
    { label: 'Instagram', href: 'https://www.instagram.com/design.chande/', col: '8', row: '5' },
    { label: 'LinkedIn', href: 'https://www.linkedin.com/company/chande123/posts/?viewAsMember=true', col: '9', row: '5' },
    { label: 'Mingg Patreon', href: 'https://www.patreon.com/cw/minggg', col: '6', row: '6' }
  ];
  socials.forEach((s) => {
    const a = document.createElement('a');
    a.className = 'cmenu__social';
    a.href = s.href;
    a.target = '_blank';
    a.rel = 'noopener';
    a.style.gridColumn = s.col;
    a.style.gridRow = s.row;
    a.appendChild(createArrowSvg());
    const sp = document.createElement('span');
    sp.textContent = s.label;
    a.appendChild(sp);
    itemsGrid.appendChild(a);
  });

  const credit = document.createElement('p');
  credit.className = 'cmenu__credit';
  credit.style.gridColumn = '7';
  credit.style.gridRow = '6';
  credit.innerHTML =
    '<span>Made by <a href="https://www.lumen-studio.co/" target="_blank" rel="noopener">Lumen Stu.</a></span>';
  itemsGrid.appendChild(credit);

  // Empty Sweepers in remaining Row 6 slots
  for (let col = 8; col <= 9; col++) {
    const emp = document.createElement('div');
    emp.className = 'cmenu__member cmenu__member--empty';
    emp.style.gridColumn = String(col);
    emp.style.gridRow = '6';
    emp.setAttribute('aria-hidden', 'true');
    const fx = document.createElement('div');
    fx.className = 'cmenu__fx';
    for (let k = 0; k < 5; k++) fx.appendChild(document.createElement('i'));
    emp.appendChild(fx);
    emp.addEventListener('pointerenter', () => triggerSweep(emp, 900));
    itemsGrid.appendChild(emp);
    sweepPool.push(emp);
  }

  // Mobile Menu Drawer Markup
  if (mobileWrap) {
    mobileWrap.innerHTML = `
      <div class="cmenu__mmain">
        <ul class="cmenu__mlinks">
          <li><a href="/" data-route="/">Home</a></li>
          <li><a href="/gallery" data-route="/gallery">Gallery</a></li>
          <li><a href="/about" data-route="/about">About us</a></li>
          <li><a href="mailto:phap22011994@gmail.com">Contact</a></li>
        </ul>
        <button type="button" class="cmenu__mpartner" data-modal-open="partner">Become a partner</button>
      </div>
      <div class="cmenu__mgrid">
        <ul class="cmenu__msocial">
          <li><a href="https://www.facebook.com/profile.php?id=61574988325950" target="_blank" rel="noopener">Facebook</a></li>
          <li><a href="https://www.youtube.com/@chandedesign" target="_blank" rel="noopener">Youtube</a></li>
          <li><a href="https://www.instagram.com/design.chande/" target="_blank" rel="noopener">Instagram</a></li>
          <li><a href="https://www.linkedin.com/company/chande123/posts/?viewAsMember=true" target="_blank" rel="noopener">LinkedIn</a></li>
        </ul>
        <button type="button" class="cmenu__mreg" data-modal-open="register">
          <span>[ 04 ]</span>
          <span>REGISTER FOR<br />THE NEXT EVENT</span>
        </button>
      </div>
      <div class="cmenu__mfoot">
        <a href="https://www.patreon.com/cw/minggg" target="_blank" rel="noopener">[ Mingg Patreon ]</a>
        <a href="https://www.lumen-studio.co/" target="_blank" rel="noopener">[ Lumen Stu. ]</a>
      </div>
    `;
  }

  const lightCellAt = (clientX, clientY) => {
    const rect = linesGrid.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    if (clientX < rect.left || clientX > rect.right || clientY < rect.top || clientY > rect.bottom) return;
    const c = Math.max(0, Math.min(11, Math.floor(((clientX - rect.left) / rect.width) * 12)));
    const r = Math.max(0, Math.min(5, Math.floor(((clientY - rect.top) / rect.height) * 6)));
    const tile = lineTiles[r * 12 + c];
    if (!tile) return;
    tile.style.setProperty('--lt', '0s');
    tile.style.setProperty('--la', '1');
    clearTimeout(lineTimers.get(tile));
    lineTimers.set(
      tile,
      setTimeout(() => {
        tile.style.setProperty('--lt', '0.7s');
        tile.style.setProperty('--la', '0');
      }, 45)
    );
  };

  menu.addEventListener(
    'pointermove',
    (e) => {
      if (!menu.classList.contains('is-open')) return;
      const list = typeof e.getCoalescedEvents === 'function' ? e.getCoalescedEvents() : [e];
      (list.length ? list : [e]).forEach((pt) => lightCellAt(pt.clientX, pt.clientY));
    },
    { passive: true }
  );

  menu.addEventListener('pointerleave', () => {
    lineTiles.forEach((tile) => {
      tile.style.setProperty('--lt', '0.4s');
      tile.style.setProperty('--la', '0');
    });
  });

  let open = false;
  let idleTimer = 0;

  const setOpen = (next) => {
    open = next;
    menu.classList.toggle('is-open', open);
    menu.setAttribute('aria-hidden', String(!open));
    toggleBtn.classList.toggle('is-open', open);
    toggleBtn.setAttribute('aria-expanded', String(open));
    document.documentElement.classList.toggle('menu-open', open);
    clearInterval(idleTimer);
    if (open) {
      lenis?.stop?.();
      [1, 14, 28, 40].forEach((idx, k) => {
        setTimeout(() => {
          if (open && sweepPool[idx]) triggerSweep(sweepPool[idx], 1100);
        }, 240 + k * 90);
      });
      idleTimer = window.setInterval(() => {
        if (!open) return;
        const pick = sweepPool[Math.floor(Math.random() * sweepPool.length)];
        triggerSweep(pick, 950);
      }, 2200);
    } else {
      lenis?.start?.();
    }
  };

  const closeMenu = () => {
    if (open) setOpen(false);
  };

  toggleBtn.addEventListener('click', () => setOpen(!open));

  menu.addEventListener('click', (e) => {
    const modalTrigger = e.target.closest('[data-modal-open]');
    if (modalTrigger) {
      closeMenu();
      onOpenModal(modalTrigger.dataset.modalOpen);
      return;
    }
    if (e.target.closest('a[data-route]')) closeMenu();
  });

  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && open) closeMenu();
  });

  return closeMenu;
}

function initAgenda() {
  const sec = document.getElementById('section-agenda');
  if (!sec) return;

  // 1. Setup 3D date flippers inside .agenda__dates
  const datesEl = sec.querySelector('.agenda__dates');
  const heads = Array.from(sec.querySelectorAll('h2.agenda__head[data-day]'));
  const spans = datesEl ? Array.from(datesEl.querySelectorAll('p > span')) : [];

  const cubes = spans.map((sp) => {
    const initTxt = sp.textContent || '';
    sp.innerHTML = `<span class="dc"><span class="dc__f">${initTxt}</span><span class="dc__b is-down">${initTxt}</span></span>`;
    const dc = sp.querySelector('.dc');
    return {
      dc,
      front: sp.querySelector('.dc__f'),
      back: sp.querySelector('.dc__b'),
      cur: initTxt
    };
  });

  const syncDepth = () => {
    cubes.forEach((c) => {
      const h = c.dc?.offsetHeight || 96;
      c.dc?.style.setProperty('--dh', `${h}px`);
    });
  };
  syncDepth();
  window.addEventListener('resize', syncDepth, { passive: true });

  let activeDay = 0;
  let dayAnimating = false;
  const setDay = (nextIdx) => {
    if (nextIdx === activeDay || !heads[nextIdx] || !cubes.length) return;
    const dirDown = nextIdx > activeDay;
    activeDay = nextIdx;
    const nextVals = (heads[nextIdx].dataset.day || '').split('|');
    if (dayAnimating) gsap.killTweensOf(cubes.map((c) => c.dc));
    dayAnimating = true;

    cubes.forEach((c, i) => {
      const nv = nextVals[i] ?? c.cur;
      if (!c.dc || !c.front || !c.back) return;
      c.back.textContent = nv;
      c.back.classList.toggle('is-down', dirDown);
      c.back.classList.toggle('is-up', !dirDown);
      gsap.set(c.dc, { rotationX: 0 });
      gsap.to(c.dc, {
        rotationX: dirDown ? 90 : -90,
        duration: 0.55,
        delay: i * 0.04,
        ease: 'power3.inOut',
        onComplete: () => {
          c.cur = nv;
          c.front.textContent = nv;
          gsap.set(c.dc, { rotationX: 0 });
          if (i === cubes.length - 1) dayAnimating = false;
        }
      });
    });
  };

  // Scroll sync for active day + Day 2 .is-dark toggle
  const pairEl = sec.querySelector('.agenda__pair');
  const syncAgendaScroll = () => {
    const vh = window.innerHeight || 900;
    const mid = vh * 0.55;
    let best = 0;
    heads.forEach((h, i) => {
      if (h.getBoundingClientRect().top <= mid) best = i;
    });
    setDay(best);

    if (pairEl) {
      const r = pairEl.getBoundingClientRect();
      const on = r.top < vh * 0.72 && r.bottom > vh * 0.25;
      sec.classList.toggle('is-dark', on);
    }
  };
  window.addEventListener('scroll', syncAgendaScroll, { passive: true });
  syncAgendaScroll();

  // 2. Day 1 Auto Gallery ([data-agenda-auto])
  const autoFig = sec.querySelector('[data-agenda-auto]');
  if (autoFig) {
    const img = autoFig.querySelector('img');
    const progBar = autoFig.querySelector('.agenda__prog b');
    const autoSrcs = ['/assets/agenda-1.jpg', '/assets/gallery-02.jpg', '/assets/gallery-04.jpg', '/assets/gallery-07.jpg'];
    let idx = 0;
    let inView = false;
    let tween = null;

    const cycle = () => {
      if (!inView || !img || !progBar) return;
      tween?.kill();
      gsap.set(progBar, { scaleX: 0 });
      tween = gsap.to(progBar, {
        scaleX: 1,
        duration: 6,
        ease: 'none',
        onComplete: () => {
          idx = (idx + 1) % autoSrcs.length;
          playShapeReveal(autoFig, {
            from: img,
            to: autoSrcs[idx],
            levels: 0,
            plain: true,
            smooth: true
          }).finished.then(() => {
            if (inView) cycle();
          });
        }
      });
    };

    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((en) => {
          inView = en.isIntersecting;
          if (inView) cycle();
          else tween?.pause();
        });
      },
      { threshold: 0.15 }
    );
    io.observe(autoFig);
  }

  // 3. Day 2 Dual Pair Slider
  const leftBox = sec.querySelector('[data-agenda-slides="left"]');
  const rightBox = sec.querySelector('[data-agenda-slides="right"]');
  const prevBtn = document.getElementById('agenda-prev');
  const nextBtn = document.getElementById('agenda-next');
  const pairs = [
    ['/assets/agenda-2.jpg', '/assets/agenda-3.jpg'],
    ['/assets/gallery-01.jpg', '/assets/gallery-08.jpg'],
    ['/assets/story-walk.jpg', '/assets/gallery-11.jpg']
  ];
  let pairIdx = 0;
  let pairBusy = false;

  const swapPair = (dir) => {
    if (pairBusy || !leftBox || !rightBox) return;
    pairBusy = true;
    pairIdx = (pairIdx + dir + pairs.length) % pairs.length;
    const [srcL, srcR] = pairs[pairIdx];
    const imgL = leftBox.querySelector('img');
    const imgR = rightBox.querySelector('img');
    Promise.all([
      playShapeReveal(leftBox, { from: imgL, to: srcL, levels: 0, plain: true, fromLeft: dir < 0 }).finished,
      playShapeReveal(rightBox, { from: imgR, to: srcR, delay: 90, levels: 0, plain: true, fromLeft: dir < 0 }).finished
    ]).finally(() => {
      pairBusy = false;
    });
  };

  prevBtn?.addEventListener('click', () => swapPair(-1));
  nextBtn?.addEventListener('click', () => swapPair(1));

  // 4. Day 3 Night Switcher (Mobile)
  const nightBox = sec.querySelector('[data-agenda-night]');
  if (nightBox) {
    const nightImg = nightBox.querySelector('img');
    const nights = ['/assets/gallery-09.jpg', '/assets/gallery-12.jpg', '/assets/gallery-03.jpg'];
    let nIdx = 0;
    let nBusy = false;
    nightBox.querySelectorAll('[data-night-nav]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (nBusy || !nightImg) return;
        nBusy = true;
        const step = Number(btn.dataset.nightNav || '1');
        nIdx = (nIdx + step + nights.length) % nights.length;
        playShapeReveal(nightBox, {
          from: nightImg,
          to: nights[nIdx],
          levels: 0,
          plain: true,
          fromLeft: step < 0
        }).finished.finally(() => {
          nBusy = false;
        });
      });
    });
  }
}

function initWall() {
  const board = document.getElementById('wall-board');
  if (!board) return;
  board.innerHTML = '';

  let topZ = 20;
  WALL_ITEMS.forEach((item, idx) => {
    const el = document.createElement('img');
    el.className = 'wall__piece';
    el.src = item.kind === 'photo' ? item.img : makeStickerUrl(item);
    el.alt = item.kind === 'sticker' ? item.title : `Bootcamp memory ${idx + 1}`;
    el.loading = 'lazy';
    el.draggable = false;

    let x = item.x;
    let y = item.y;
    let mx = item.mx ?? Math.round((item.x / 1920) * 320);
    let my = item.my ?? Math.round((item.y / 1556) * 1280);
    el.style.setProperty('--x', String(x));
    el.style.setProperty('--y', String(y));
    el.style.setProperty('--w', String(item.w));
    el.style.setProperty('--r', String(item.rot));
    el.style.setProperty('--mx', String(mx));
    el.style.setProperty('--my', String(my));
    el.style.setProperty('--mw', String(item.mw ?? Math.round(item.w * 0.55)));
    el.style.setProperty('--mr', String(item.mr ?? item.rot));
    el.style.zIndex = String(idx + 2);

    let dragging = false;
    let startX = 0;
    let startY = 0;
    let baseX = 0;
    let baseY = 0;
    let unitPx = 1;

    el.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      dragging = true;
      topZ += 1;
      el.style.zIndex = String(topZ);
      el.classList.add('is-drag');
      el.setPointerCapture?.(e.pointerId);
      const isMob = window.innerWidth <= 899;
      unitPx = Math.max(0.1, board.getBoundingClientRect().width / (isMob ? 375 : 1920));
      startX = e.clientX;
      startY = e.clientY;
      baseX = isMob ? mx : x;
      baseY = isMob ? my : y;
    });

    el.addEventListener('pointermove', (e) => {
      if (!dragging) return;
      const isMob = window.innerWidth <= 899;
      const nx = baseX + (e.clientX - startX) / unitPx;
      const ny = baseY + (e.clientY - startY) / unitPx;
      if (isMob) {
        mx = nx;
        my = ny;
        el.style.setProperty('--mx', nx.toFixed(1));
        el.style.setProperty('--my', ny.toFixed(1));
      } else {
        x = nx;
        y = ny;
        el.style.setProperty('--x', nx.toFixed(1));
        el.style.setProperty('--y', ny.toFixed(1));
      }
    });

    const endDrag = (e) => {
      if (!dragging) return;
      dragging = false;
      el.classList.remove('is-drag');
      if (el.hasPointerCapture?.(e.pointerId)) el.releasePointerCapture(e.pointerId);
    };
    el.addEventListener('pointerup', endDrag);
    el.addEventListener('pointercancel', endDrag);

    board.appendChild(el);
  });
}

function splitLinesPreserve(el, rawText) {
  el.textContent = '';
  const words = rawText.trim().split(/\s+/);
  const wordSpans = words.map((w, i) => {
    const s = document.createElement('span');
    s.textContent = w + (i < words.length - 1 ? ' ' : '');
    s.style.display = 'inline';
    el.appendChild(s);
    return s;
  });

  const groups = [];
  let curTop = null;
  let curLine = [];
  wordSpans.forEach((s) => {
    const top = Math.round(s.getBoundingClientRect().top);
    if (curTop === null || Math.abs(top - curTop) <= 8) {
      curLine.push(s.textContent);
      if (curTop === null) curTop = top;
    } else {
      groups.push(curLine.join('').trim());
      curLine = [s.textContent];
      curTop = top;
    }
  });
  if (curLine.length) groups.push(curLine.join('').trim());

  el.innerHTML = groups
    .map(
      (line) =>
        `<span class="text-line-mask"><span class="text-line">${line}</span></span>`
    )
    .join(' ');
  return Array.from(el.querySelectorAll('.text-line'));
}

function renderSignature(signEl, sigText) {
  if (!signEl) return;
  signEl.textContent = sigText || 'HuyP';
  gsap.fromTo(
    signEl,
    { clipPath: 'inset(0 100% 0 0)', opacity: 0.64 },
    { clipPath: 'inset(0 0% 0 0)', opacity: 0.64, duration: 1.05, ease: 'power2.out', delay: 0.22 }
  );
}

function initQuotes() {
  const sec = document.getElementById('section-quote');
  const meadowEl = document.getElementById('quote-meadow');
  const cardEl = document.getElementById('quote-card');
  const photoEl = document.getElementById('quote-photo');
  const textEl = document.getElementById('quote-text');
  const byEl = document.getElementById('quote-by');
  const authorEl = document.getElementById('quote-author');
  const roleEl = document.getElementById('quote-role');
  const signEl = document.getElementById('quote-sign');
  const barEl = document.getElementById('quote-bar');
  const prevBtn = document.getElementById('quote-prev');
  const nextBtn = document.getElementById('quote-next');
  if (!sec || !cardEl || !photoEl || !textEl) return;

  let cur = 0;
  let busy = false;
  let visible = false;

  // Initial wrap + signature
  splitLinesPreserve(textEl, QUOTES[0].text);
  renderSignature(signEl, QUOTES[0].sigText);
  if (authorEl) {
    authorEl.dataset.scramble = '';
    authorEl.dataset.baseText = QUOTES[0].author;
  }

  const resetBar = () => {
    if (!barEl) return;
    barEl.classList.remove('is-run');
    void barEl.offsetWidth;
    if (visible) barEl.classList.add('is-run');
  };

  const go = (nextIdx, dir = 1) => {
    if (busy) return;
    busy = true;
    cur = (nextIdx + QUOTES.length) % QUOTES.length;
    const q = QUOTES[cur];
    const oldLines = Array.from(textEl.querySelectorAll('.text-line'));

    byEl?.classList.remove('is-enter');
    byEl?.classList.add('is-out');
    textEl.querySelectorAll('.text-line-mask').forEach((m) => m.classList.add('is-out'));

    if (signEl) {
      gsap.to(signEl, { opacity: 0, duration: 0.25, ease: 'power2.in' });
    }

    if (meadowEl && q.meadow) {
      gsap.to(meadowEl, {
        opacity: 0.25,
        duration: 0.3,
        onComplete: () => {
          meadowEl.src = q.meadow;
          gsap.to(meadowEl, { opacity: 1, duration: 0.45 });
        }
      });
    }

    const revealJob = playShapeReveal(cardEl, {
      from: photoEl,
      to: q.portrait,
      levels: 0,
      plain: true,
      smooth: true,
      fromLeft: dir < 0
    });

    gsap.to(oldLines, {
      yPercent: dir > 0 ? -145 : 145,
      opacity: 0,
      duration: 0.38,
      stagger: 0.025,
      ease: 'power3.in',
      onComplete: () => {
        const newLines = splitLinesPreserve(textEl, q.text);
        if (authorEl) {
          authorEl.textContent = q.author;
          authorEl.href = q.href || '#';
          authorEl.dataset.baseText = q.author;
        }
        if (roleEl) roleEl.textContent = q.role;

        if (byEl) {
          byEl.classList.remove('is-out');
          void byEl.offsetWidth;
          byEl.classList.add('is-enter');
        }
        if (signEl) {
          signEl.style.opacity = '0.64';
          renderSignature(signEl, q.sigText);
        }

        gsap.fromTo(
          newLines,
          { yPercent: dir > 0 ? 145 : -145, opacity: 0 },
          {
            yPercent: 0,
            opacity: 1,
            duration: 0.52,
            stagger: 0.04,
            ease: 'power3.out',
            onComplete: () => {
              revealJob.finished.finally(() => {
                busy = false;
                resetBar();
              });
            }
          }
        );
      }
    });
  };

  prevBtn?.addEventListener('click', () => go(cur - 1, -1));
  nextBtn?.addEventListener('click', () => go(cur + 1, 1));
  barEl?.addEventListener('animationiteration', () => {
    if (visible && !busy) go(cur + 1, 1);
  });

  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((en) => {
        visible = en.isIntersecting;
        barEl?.classList.toggle('is-run', visible);
      });
    },
    { threshold: 0.25 }
  );
  io.observe(sec);
}

function initFootNames() {
  const foot = document.getElementById('section-foot');
  const faceBox = document.getElementById('foot-face');
  const faceImg = document.getElementById('foot-face-img');
  if (!foot || !faceBox || !faceImg) return;

  const portraitByIdx = (n) => PORTRAITS[n % PORTRAITS.length];
  let nameIdx = 0;

  // Split slash-delimited spans inside n1, n2 > div, and n3
  foot.querySelectorAll('.hs-foot__n1 > span, .hs-foot__n2 > div > span, .hs-foot__n3 > span').forEach((line) => {
    const parts = (line.textContent || '').split('/');
    line.textContent = '';
    parts.forEach((raw, idx) => {
      const clean = raw.trim();
      if (clean) {
        const sp = document.createElement('span');
        sp.className = 'nm';
        sp.textContent = clean;
        sp.dataset.portrait = portraitByIdx(nameIdx++);
        line.appendChild(sp);
      }
      if (idx < parts.length - 1) {
        line.appendChild(document.createTextNode(' / '));
      }
    });
  });

  // Also wire existing .pair spans in n2
  foot.querySelectorAll('.hs-foot__n2 .pair > span').forEach((sp) => {
    sp.classList.add('nm');
    sp.dataset.portrait = portraitByIdx(nameIdx++);
  });

  let activeNm = null;
  let swapPending = false;
  let queuedSrc = null;

  const showFace = (nm) => {
    if (window.matchMedia('(max-width: 899px)').matches) return;
    const targetSrc = nm.dataset.portrait || PORTRAITS[0];
    if (activeNm && activeNm !== nm) activeNm.classList.remove('is-active');
    activeNm = nm;
    nm.classList.add('is-active');

    const wasOn = faceBox.classList.contains('is-on');
    faceBox.classList.add('is-on');
    if (faceImg.getAttribute('src') === targetSrc) return;

    if (!wasOn) {
      faceImg.src = targetSrc;
      return;
    }

    if (swapPending) {
      queuedSrc = targetSrc;
      return;
    }

    swapPending = true;
    playShapeReveal(faceBox, {
      from: faceImg,
      to: targetSrc,
      levels: 0,
      plain: true,
      smooth: true
    }).finished.finally(() => {
      swapPending = false;
      if (queuedSrc && queuedSrc !== faceImg.getAttribute('src')) {
        const next = queuedSrc;
        queuedSrc = null;
        playShapeReveal(faceBox, { from: faceImg, to: next, levels: 0, plain: true, smooth: true });
      }
    });
  };

  foot.addEventListener('pointerover', (e) => {
    const nm = e.target.closest('.nm');
    if (nm) showFace(nm);
  });

  foot.querySelectorAll('.names').forEach((grp) => {
    grp.addEventListener('pointerleave', () => {
      if (activeNm && !foot.querySelector('.nm:hover')) {
        activeNm.classList.remove('is-active');
        activeNm = null;
        faceBox.classList.remove('is-on');
      }
    });
  });
}

function initModals(lenis) {
  const modal = document.getElementById('cmodal');
  const tag = document.getElementById('cmodal-tag');
  const body = document.getElementById('cmodal-body');

  const closeModal = () => {
    if (!modal?.classList.contains('is-open')) return;
    modal.classList.remove('is-open');
    modal.setAttribute('aria-hidden', 'true');
    if (!document.documentElement.classList.contains('menu-open')) {
      lenis?.start?.();
    }
  };

  const openModal = (type) => {
    if (!modal || !tag || !body) return;
    lenis?.stop?.();

    if (type === 'recap') {
      tag.textContent = '[ VIDEO RECAP · CHANDE 2025 ]';
      body.innerHTML = `
        <h3 style="margin-top:0">AFTER-MOVIE RECAP</h3>
        <div class="cmodal__grid">
          <img class="cmodal__img" src="/assets/agenda-1.jpg" alt="Ke Retreat" />
          <img class="cmodal__img" src="/assets/agenda-2.jpg" alt="Workshop session" />
          <img class="cmodal__img" src="/assets/story-walk.jpg" alt="Forest walk" />
          <img class="cmodal__img" src="/assets/agenda-3.jpg" alt="Stilt house" />
        </div>
        <p style="margin-top:16px;font-family:'Geist Mono',ui-monospace,monospace;font-size:12px;color:#555">
          Recorded live at Ke Retreat, Hanoi (Oct 2025) — 46 creative peers across UI/UX, Motion, 3D &amp; Brand.
        </p>
      `;
    } else if (type === 'partner') {
      tag.textContent = '[ BECOME A PARTNER ]';
      body.innerHTML = `
        <h3 style="margin-top:0">SPONSOR OR PARTNER WITH CHANDE 2026</h3>
        <p>Support Vietnam's independent creative design retreat through tools, print prizes, or workshop hosting.</p>
        <form class="cmodal__form" id="modal-form">
          <input required placeholder="ORGANIZATION / STUDIO NAME" />
          <input required type="email" placeholder="CONTACT EMAIL" />
          <textarea rows="3" placeholder="HOW WOULD YOU LIKE TO COLLABORATE?"></textarea>
          <button type="submit">SEND PROPOSAL →</button>
        </form>
      `;
    } else {
      tag.textContent = '[ REGISTER FOR THE NEXT EVENT ]';
      body.innerHTML = `
        <h3 style="margin-top:0">CHANDE BOOTCAMP 2026 (2–4 OCT · HANOI)</h3>
        <p>Join 46 creative minds in a peaceful 3-day retreat at Ke Retreat — zero client decks, pure craft.</p>
        <form class="cmodal__form" id="modal-form">
          <input required placeholder="FULL NAME / ALIAS" />
          <input required type="email" placeholder="EMAIL ADDRESS" />
          <input required placeholder="DISCIPLINE (E.G. MOTION / UI / 3D / BRAND)" />
          <button type="submit">SUBMIT REGISTRATION →</button>
        </form>
      `;
    }

    body.querySelector('#modal-form')?.addEventListener('submit', (e) => {
      e.preventDefault();
      body.innerHTML = `
        <h3>[ RECEIVED ]</h3>
        <p style="margin-top:12px">Thank you! The Chande organizing crew (phap22011994@gmail.com) will reach out shortly.</p>
      `;
    });

    modal.classList.add('is-open');
    modal.setAttribute('aria-hidden', 'false');
  };

  document.addEventListener('click', (e) => {
    const openBtn = e.target.closest('[data-modal-open]');
    if (openBtn && !openBtn.closest('.cmenu')) {
      e.preventDefault();
      openModal(openBtn.dataset.modalOpen);
    }
    if (e.target.closest('[data-modal-close]')) {
      closeModal();
    }
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeModal();
    if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('[data-modal-open][role="button"]')) {
      e.preventDefault();
      openModal(e.target.dataset.modalOpen);
    }
  });

  return { openModal, closeModal };
}

export function initUI(lenis) {
  initScrambleDelegation();

  const { openModal, closeModal } = initModals(lenis);
  const closeMenu = initMenu(lenis, openModal);

  initAgenda();
  initWall();
  initQuotes();
  initFootNames();

  document.addEventListener('click', (e) => {
    const topBtn = e.target.closest('[data-scroll-to="top"]');
    if (!topBtn) return;
    e.preventDefault();
    if (lenis?.scrollTo) lenis.scrollTo(0, { duration: 1.1 });
    else window.scrollTo({ top: 0, behavior: 'smooth' });
  });

  return { closeMenu, closeModal, openModal };
}
