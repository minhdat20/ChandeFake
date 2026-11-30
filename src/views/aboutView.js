import gsap from 'gsap';
import { playShapeReveal } from '../engines/revealFx.js';

const EVENTS = [
  { title: 'UI visual Patreon', year: '2019', label: 'UI visual Patreon', img: '/assets/gallery-04.jpg' },
  { title: 'Amazing race', year: '2020', label: 'Amazing race', img: '/assets/gallery-07.jpg' },
  { title: 'Mingg Design Challenge', year: '2022', label: 'Mingg Design Challenge', img: '/assets/story-walk.jpg' },
  { title: '30days layout practice', year: '2023', label: '30days layout practice', img: '/assets/gallery-08.jpg' },
  { title: 'DHVL - Design battle', year: '2024', label: 'DHVL - Design battle', img: '/assets/agenda-2.jpg' },
  { title: 'Chande SS1: Design challenge', year: '2025', label: 'Chande season 01', img: '/assets/agenda-1.jpg' },
  { title: 'Chande SS2: Bootcamp', year: '2026', label: 'Chande Bootcamp 06', img: '/assets/gallery-12.jpg' }
];

const KEY_MEMBERS = [
  { name: 'Huu Phap', role: 'Co-host', meta: '1993 - Hanoi', img: '/assets/portrait-1.jpg', peek: '/assets/agenda-1.jpg' },
  { name: 'Kaixa', role: 'Co-host', meta: '1995 - Hanoi', img: '/assets/portrait-2.jpg', peek: '/assets/gallery-02.jpg' },
  { name: 'Blacknuts', role: 'Co-host', meta: '1997 - Namdinh', img: '/assets/portrait-3.jpg', peek: '/assets/story-walk.jpg' },
  { name: 'Duongg Vu', role: 'The player', meta: '2002 - Longbien', img: '/assets/portrait-4.jpg', peek: '/assets/agenda-2.jpg' },
  { name: 'Leno Nguyen', role: 'The joker', meta: '1997 - Caobang', img: '/assets/portrait-5.jpg', peek: '/assets/gallery-05.jpg' },
  { name: 'Chien Pham', role: 'Smartypants', meta: '2000 - HaTinh', img: '/assets/portrait-6.jpg', peek: '/assets/agenda-3.jpg' },
  { name: 'Hai Motion', role: 'Mèn mén', meta: '2003 - Laocai', img: '/assets/portrait-7.jpg', peek: '/assets/gallery-09.jpg' }
];

const JOURNEY_IMAGES = Array.from({ length: 12 }, (_, i) => `/assets/gallery-${String(i + 1).padStart(2, '0')}.jpg`);

function makeStampDataUrl() {
  const w = 218;
  const h = 254;
  const cv = document.createElement('canvas');
  cv.width = w;
  cv.height = h;
  const ctx = cv.getContext('2d');

  ctx.fillStyle = '#fffef8';
  ctx.fillRect(0, 0, w, h);

  ctx.globalCompositeOperation = 'destination-out';
  const r = 6;
  const step = 18;
  for (let x = 0; x <= w; x += step) {
    ctx.beginPath();
    ctx.arc(x, 0, r, 0, Math.PI * 2);
    ctx.arc(x, h, r, 0, Math.PI * 2);
    ctx.fill();
  }
  for (let y = 0; y <= h; y += step) {
    ctx.beginPath();
    ctx.arc(0, y, r, 0, Math.PI * 2);
    ctx.arc(w, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalCompositeOperation = 'source-over';

  ctx.fillStyle = '#182220';
  ctx.fillRect(18, 18, w - 36, h - 72);

  ctx.fillStyle = '#68f12b';
  ctx.beginPath();
  ctx.arc(w / 2, 102, 54, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#0f1513';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '700 28px "Phudu", sans-serif';
  ctx.fillText('CHANDE', w / 2, 92);
  ctx.font = '600 13px "Geist Mono", monospace';
  ctx.fillText('VN • 2026', w / 2, 122);

  ctx.fillStyle = '#182220';
  ctx.font = '700 18px "Geist Mono", monospace';
  ctx.fillText('[ ARCHIVE 06 ]', w / 2, h - 28);

  return cv.toDataURL('image/png');
}

function makePillRunMarkup(count = 16) {
  return `<div class="pillrun pillrun--sm" data-marquee><div class="pillrun__track">${'<i></i>'.repeat(count)}</div></div>`;
}

export function mountAboutView(root, onOpenModal) {
  if (!root) return () => {};
  const openModal = typeof onOpenModal === 'function' ? onOpenModal : onOpenModal?.openModal;

  const trackImgs = [...JOURNEY_IMAGES, ...JOURNEY_IMAGES]
    .map((src, idx) => `<img src="${src}" alt="Chande 2020-2026 journey moment ${idx + 1}" loading="lazy" />`)
    .join('');

  root.innerHTML = `
    <div class="page page--about">
      <!-- HERO ABOUT -->
      <section class="ab-hero" aria-label="About Chande Bootcamp">
        <div class="ab-hero__stage field-root" data-field-root>
          <div class="ab-hero__photo">
            <img src="/assets/about-hero-glass.jpg" alt="Chande glass logo standing in wildflower meadow" />
          </div>
          <div class="ab-hero__dark">
            <div class="ab-hero__intro">
              <p>Mingg Patreon<br />Established in 2020</p>
              <p>A community connecting event<br />for Vietnamese designers.<br />In the most peaceful way.</p>
            </div>
            <p class="ab-hero__years">2020 – 2026</p>
          </div>
          <div class="ab-hero__cream">
            <div class="ab-hero__bar" aria-hidden="true">${makePillRunMarkup(16)}</div>
            <h1 class="ab-hero__title">A design<br />community<br class="m" /> that<br class="d" /> stands<br class="m" /> apart</h1>
            <p class="ab-hero__year" aria-hidden="true">(<span>©</span>26)</p>
          </div>
          <div class="ab-hero__field field" data-field></div>
        </div>
      </section>

      <!-- STORY -->
      <section class="hs ab-story" aria-label="Mingg Patreon Story">
        <div class="dotrun" data-marquee aria-hidden="true"><div class="dotrun__track"></div></div>
        <p class="abs ab-say ab-say--1">
          <span>Mingg Patreon was founded</span>
          <span class="ab-say__in">by Khac Minh Nguyen (Mingg).</span>
          <span class="ab-say__gap" aria-hidden="true"></span>
          <span>as a place to share what he knows about UI/UX design with anyone eager to learn.</span>
        </p>
        <p class="abs ab-say ab-say--2">
          <span>Over time,</span>
          <span class="ab-say__gap" aria-hidden="true"></span>
          <span>the group grew into a close-knit community, one that now reaches well beyond design.</span>
        </p>

        <i class="abs ab-pill ab-pill--1" aria-hidden="true"></i>
        <i class="abs ab-pill ab-pill--2" aria-hidden="true"></i>
        <i class="abs ab-pill ab-pill--3" aria-hidden="true">
          <span class="ab-eye" id="ab-eye-box">
            <svg viewBox="0 0 70 42" width="100%" height="100%" aria-hidden="true">
              <path d="M2 21 Q35 -6 68 21 Q35 48 2 21 Z" fill="#fffef8" stroke="#0f1513" stroke-width="2" />
              <circle cx="35" cy="21" r="10.5" fill="#0f1513" />
              <circle cx="38" cy="18" r="2.6" fill="#fff" />
            </svg>
          </span>
        </i>

        <div class="abs ab-founder__pin">
          <img class="ab-founder" src="/assets/portrait-8.jpg" alt="Khac Minh Nguyen (Mingg)" loading="lazy" />
        </div>

        <div class="abs ab-circles" aria-hidden="true">
          <div class="circle" data-creature="bird" data-ring="#68f12b" data-core="#182220" data-peek-src="/assets/gallery-02.jpg">
            <canvas class="circle-base"></canvas>
            <canvas class="peek-cv"></canvas>
            <span class="circle__t">Visual</span>
          </div>
          <div class="circle" data-creature="flower" data-ring="#245535" data-core="#e9e2c8" data-dim="1" data-peek-src="/assets/gallery-10.jpg">
            <canvas class="circle-base"></canvas>
            <canvas class="peek-cv"></canvas>
            <span class="circle__t">Effort</span>
          </div>
        </div>

        <div class="abs ab-note">
          <p>A journey of diligent<br />effort then<br /><span class="ab-note__in">suddenly showing</span></p>
          <span>(Talent)</span>
        </div>

        <div class="abs ab-cols">
          <div class="ab-col">
            <div class="ab-stripes" aria-hidden="true"><i></i><i></i><i></i><i></i></div>
            <article class="ab-panel ab-panel--a">
              <h3 class="ab-panel__t"><span class="only-d">Visual focus</span><span class="only-m">06 years</span></h3>
              <div class="ab-panel__text mono">
                <p><span class="only-d">[ Focus on building the visual foundation ]</span><span class="only-m">[ Focus on visual foundation ]</span></p>
                <p>With the videos on Patreon, along with the help of key members who have knowledge in UI visual design. The group focuses on building aesthetic sense, while not neglecting logical thinking to produce high-quality standard products.</p>
              </div>
            </article>
            <div class="ab-field field" data-field></div>
          </div>

          <div class="ab-col">
            <div class="ab-run" aria-hidden="true">${makePillRunMarkup(16)}</div>
            <div class="ab-field field" data-field data-field-shift="0.3"></div>
            <article class="ab-panel ab-panel--b">
              <h3 class="ab-panel__t">Sharing<br class="m" /> &amp; learning</h3>
              <div class="ab-panel__text mono">
                <p>[ A community of learning ]</p>
                <p>Regardless of age or level, we hope to discover passion and enthusiasm in every individual. This group does not follow a teacher-student model - we aim for a spirit of mutual learning, growing together in design and all aspects of life.</p>
              </div>
            </article>
          </div>
        </div>

        <img class="abs ab-group" src="/assets/agenda-3.jpg" alt="Chande group gathering among pine trees" loading="lazy" />
        <div class="abs ab-scheme">
          <div class="scheme" data-flip3d aria-hidden="true">
            <i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i>
          </div>
        </div>
      </section>

      <!-- EVENTS (07) + KEY MEMBERS + VISION + JOURNEY -->
      <section class="hs ab-events" id="ab-events-sec" aria-label="Memorable Events">
        <div class="abs ab-events__dark">
          <svg class="ab-events__logo" viewBox="0 0 46.4 32" fill="none" aria-hidden="true">
            <path fill="#fff" d="M10.7594 32H0V21.3333H10.7594V32ZM46.4 32H35.6406V21.3333H46.4V32ZM21.5188 10.6667V14.6667C21.5188 18.3486 18.5081 21.3333 14.7942 21.3333H10.7594V10.6667H0V0H10.7594L21.5188 10.6667ZM35.6406 21.3333H31.6058C27.8919 21.3333 24.8812 18.3486 24.8812 14.6667V10.6667L35.6406 0H46.4V10.6667H35.6406V21.3333Z" />
          </svg>
          <h2 class="ab-events__t"><span>Memorable</span><span>Events&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;<em>(07)</em></span></h2>
        </div>

        <div class="abs ab-events__field field" data-field></div>

        <div class="abs ab-events__notepin">
          <div class="mono ab-events__note">
            <p>Every year,</p>
            <p>Mingg Patreon community holds a major event in the group to maintain connection and strengthen the bonds among its members.</p>
            <span class="ab-events__chande">(Chande)</span>
          </div>
        </div>

        <div class="abs ab-events__pin" data-steps>
          <div class="ab-events__stick" data-steps-stick>
            <p class="mono ab-events__cap" aria-live="polite">
              <span id="ab-step-year">[ 2019 ]</span>
              <span id="ab-step-name">[ UI visual Patreon ]</span>
            </p>
            <div class="ab-events__img" id="ab-steps-media">
              <img class="is-on" src="${EVENTS[0].img}" alt="${EVENTS[0].label}" />
            </div>
          </div>
        </div>

        <h2 class="abs d48 ab-events__ach">What we have<br />achieved&nbsp;&nbsp;(together)</h2>
        <div class="abs ab-events__listbox">
          <ul class="ab-events__list" id="ab-events-list">
            ${EVENTS.map((ev, i) => `<li class="${i === 0 ? 'is-active' : ''}" data-ev-idx="${i}">${ev.title} <span>${ev.year}</span></li>`).join('')}
          </ul>
          <div class="ab-stripes ab-stripes--thin" aria-hidden="true"><i></i><i></i><i></i><i></i></div>
        </div>

        <!-- Giant Key Members Ring -->
        <div class="abs ab-member" data-creature="frog" data-ring="#68f12b" data-core="#21392a" data-peek-tint="#21392a" data-peek-src="${KEY_MEMBERS[0].peek}" id="ab-member-ring">
          <canvas class="circle-base"></canvas>
          <canvas class="peek-cv"></canvas>
          <div class="ab-member__core">
            <p class="mono ab-member__t">[ Key members ]</p>
            <div class="ab-member__row">
              <p class="mono" id="ab-member-name">[ ${KEY_MEMBERS[0].name} ]</p>
              <div class="ab-member__face" id="ab-member-face">
                <img class="core" id="ab-member-img" src="${KEY_MEMBERS[0].img}" alt="${KEY_MEMBERS[0].name} — ${KEY_MEMBERS[0].role}" loading="lazy" />
                <svg class="ab-member__arc" viewBox="0 0 216 216" aria-hidden="true">
                  <circle cx="108" cy="108" r="107" pathLength="100" id="ab-member-bar" />
                </svg>
              </div>
              <p class="mono" id="ab-member-role">[ ${KEY_MEMBERS[0].role} ]</p>
            </div>
            <p class="mono ab-member__t" id="ab-member-meta">[ ${KEY_MEMBERS[0].meta} ]</p>
          </div>
        </div>

        <div class="abs ab-vision">
          <div class="ab-stripes ab-stripes--thin ab-stripes--rev" aria-hidden="true"><i></i><i></i><i></i><i></i></div>
          <p class="ab-vision__title">(Vision &amp; Mission)</p>
          <div class="d48 ab-vision__box">
            <div class="ab-vision__text">
              <p>Through countless events and the dedication of its core members, the Mingg Patreon Discord has become a place that brings people together: to talk design, &amp; to share every other part of life too.</p>
              <p>We&rsquo;re building a community where anyone can share, connect, and learn, whatever their level. All it takes is a positive spirit and a willingness to grow, and our members will always be there to help you get better.</p>
            </div>
            <span class="ab-vision__tag ab-vision__tag--v">(Vision)</span>
            <span class="ab-vision__tag ab-vision__tag--m">(Our mission)</span>
          </div>
          <div class="ab-vision__m">
            <p>Through countless events and the dedication of its core members, the Mingg Patreon Discord has become a place that brings people together: to talk design, &amp; to share every other part of life too. We&rsquo;re building a community where anyone can share, connect, &amp; learn, whatever their level.</p>
            <p style="margin-top:16px">All it takes is a positive spirit and a willingness to grow, and our members will always be there to (help you) get better.</p>
          </div>
        </div>

        <i class="abs ab-events__hr" aria-hidden="true"></i>

        <div class="abs ab-journey">
          <p class="mono ab-journey__cap">
            <span class="only-d" data-scramble>[ 2020-2026 ]</span>
            <span class="only-d" data-scramble>[ An exciting journey ]</span>
            <span class="only-m" data-scramble>[ 2020-2026 - An exciting journey ]</span>
          </p>
          <div class="ab-journey__run">
            <div class="ab-journey__track">${trackImgs}</div>
          </div>
        </div>

        <div class="abs ab-aim" data-titlefx>
          <p>We aim to take Vietnamese pride global, proven by quality, professionalism, and the respect of leading designers.</p>
          <p>A hard road, but worth it.</p>
        </div>

        <img class="abs ab-stamp" id="ab-stamp-img" src="${makeStampDataUrl()}" alt="" width="218" height="254" loading="lazy" />
        <nav class="abs pills mono ab-events__cta" aria-label="Contact">
          <button type="button" class="pill pill--green" id="ab-partner-btn">Become a partner</button>
          <a class="pill pill--lime" href="mailto:phap22011994@gmail.com">Contact</a>
        </nav>
      </section>

      <!-- ALWAYS A COMMUNITY -->
      <section class="hs ab-comm" aria-label="Always a community">
        <div class="abs scheme ab-comm__scheme" data-flip3d aria-hidden="true">
          <i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i>
        </div>
        <img class="abs ab-comm__img" src="/assets/story-invite.jpg" alt="Chande Bootcamp cards resting outdoors" loading="lazy" />
        <div class="abs ab-comm__field field" data-field></div>
        <div class="abs ab-comm__band">
          <div class="dotrun" data-marquee aria-hidden="true"><div class="dotrun__track"></div></div>
          <h2 class="d106">Always a community.</h2>
        </div>
      </section>

      <!-- TWO LARGE PHOTOS -->
      <section class="hs ab-pics" aria-label="Community photography">
        <img class="abs ab-pics__l" src="/assets/gallery-09.jpg" alt="Evening lights at Chande cabin" loading="lazy" />
        <div class="abs ab-pics__field field" data-field data-field-shift="0.4"></div>
        <img class="abs ab-pics__r" src="/assets/about-butterfly.jpg" alt="Butterfly resting on hand in garden" loading="lazy" />
      </section>

      <!-- SCHEME -->
      <section class="hs hs-colors" aria-hidden="true">
        <div class="scheme" data-flip3d>
          <i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i>
        </div>
      </section>
    </div>
  `;

  // 1. Dynamic --vx offset on .ab-events
  const evSec = root.querySelector('#ab-events-sec');
  const syncVx = () => {
    if (!evSec) return;
    if (window.innerWidth <= 899) {
      evSec.style.setProperty('--vx', '0px');
      return;
    }
    const bar = document.getElementById('topbar')?.offsetHeight || 72;
    const u = (root.querySelector('.page--about')?.clientWidth || window.innerWidth) / 1920;
    const vx = Math.max(0, window.innerHeight - bar - 1000 * u);
    evSec.style.setProperty('--vx', `${vx.toFixed(1)}px`);
  };
  syncVx();
  window.addEventListener('resize', syncVx, { passive: true });

  // 2. Partner button
  root.querySelector('#ab-partner-btn')?.addEventListener('click', () => {
    if (openModal) openModal('partner');
  });

  // 3. Memorable Events (07) Interactive Switcher
  const stepYear = root.querySelector('#ab-step-year');
  const stepName = root.querySelector('#ab-step-name');
  const stepMedia = root.querySelector('#ab-steps-media');
  const stepImg = stepMedia?.querySelector('img');
  const evLis = Array.from(root.querySelectorAll('#ab-events-list li'));
  let curEv = 0;

  const setEvent = (idx) => {
    if (idx === curEv || !EVENTS[idx]) return;
    curEv = idx;
    evLis.forEach((li, i) => li.classList.toggle('is-active', i === idx));
    if (stepYear) stepYear.textContent = `[ ${EVENTS[idx].year} ]`;
    if (stepName) stepName.textContent = `[ ${EVENTS[idx].label} ]`;
    if (stepMedia && stepImg) {
      playShapeReveal(stepMedia, { from: stepImg, to: EVENTS[idx].img, levels: 0, plain: true, smooth: true });
    }
  };

  evLis.forEach((li, i) => {
    li.addEventListener('pointerenter', () => setEvent(i));
    li.addEventListener('click', () => setEvent(i));
  });

  // Auto-cycle slowly through events on scroll progress through .ab-events__pin
  const pinBox = root.querySelector('.ab-events__pin');
  const onScrollEvents = () => {
    if (!pinBox || window.innerWidth <= 899) return;
    const r = pinBox.getBoundingClientRect();
    const total = Math.max(1, pinBox.offsetHeight - window.innerHeight * 0.65);
    if (r.top < window.innerHeight * 0.45 && r.bottom > window.innerHeight * 0.25) {
      const p = Math.max(0, Math.min(0.999, (window.innerHeight * 0.45 - r.top) / total));
      const idx = Math.floor(p * EVENTS.length);
      if (idx !== curEv) setEvent(idx);
    }
  };
  window.addEventListener('scroll', onScrollEvents, { passive: true });

  // 4. Key Members Ring 6-Second Arc Timer + Radial Reveal
  const mRing = root.querySelector('#ab-member-ring');
  const mFace = root.querySelector('#ab-member-face');
  const mImg = root.querySelector('#ab-member-img');
  const mBar = root.querySelector('#ab-member-bar');
  const mName = root.querySelector('#ab-member-name');
  const mRole = root.querySelector('#ab-member-role');
  const mMeta = root.querySelector('#ab-member-meta');

  let mIdx = 0;
  let mTween = null;
  let mVisible = false;

  const advanceMember = () => {
    if (!mRing || !mFace || !mImg || !mBar) return;
    mTween?.kill();
    mBar.style.strokeDashoffset = '100';
    mTween = gsap.to(mBar, {
      strokeDashoffset: 0,
      duration: 6,
      ease: 'none',
      onComplete: () => {
        mIdx = (mIdx + 1) % KEY_MEMBERS.length;
        const m = KEY_MEMBERS[mIdx];
        mRing.dataset.peekSrc = m.peek;
        if (mName) mName.textContent = `[ ${m.name} ]`;
        if (mRole) mRole.textContent = `[ ${m.role} ]`;
        if (mMeta) mMeta.textContent = `[ ${m.meta} ]`;
        playShapeReveal(mFace, { from: mImg, to: m.img, levels: 0, plain: true, smooth: true }).finished.then(() => {
          if (mVisible) advanceMember();
        });
      }
    });
  };

  let mObserver = null;
  if (mRing) {
    mObserver = new IntersectionObserver(
      (entries) => {
        mVisible = Boolean(entries[0]?.isIntersecting);
        if (mVisible) advanceMember();
        else mTween?.pause();
      },
      { threshold: 0.2 }
    );
    mObserver.observe(mRing);
  }

  return () => {
    window.removeEventListener('resize', syncVx);
    window.removeEventListener('scroll', onScrollEvents);
    mObserver?.disconnect();
    mTween?.kill();
  };
}
