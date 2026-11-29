import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { mountGalleryView } from '../views/galleryView.js';
import { mountAboutView } from '../views/aboutView.js';
import { refreshCubeFields } from '../engines/cubeField.js';
import { refreshRingCanvases } from '../engines/canvasArt.js';
import { setButterflyRoute } from '../engines/butterfly.js';
import { refreshDynamicScrollEffects } from './scrollFx.js';

const BAYER4 = [
  [0, 8, 2, 10],
  [12, 4, 14, 6],
  [3, 11, 1, 9],
  [15, 7, 13, 5]
];

const ROUTE_META = {
  '/': { idx: '001', title: 'HOME' },
  '/gallery': { idx: '002', title: 'GALLERY' },
  '/about': { idx: '003', title: 'ABOUT' }
};

function drawBayer16Pass(canvas, progress) {
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const scale = 0.25; // crisp 4px dither blocks while staying 60fps fast
  const w = Math.max(1, Math.floor(window.innerWidth * scale));
  const h = Math.max(1, Math.floor(window.innerHeight * scale));
  if (canvas.width !== w || canvas.height !== h) {
    canvas.width = w;
    canvas.height = h;
  }
  ctx.clearRect(0, 0, w, h);
  if (progress <= 0.01) return;

  const levels = 8;
  for (let r = 0; r < h; r++) {
    for (let c = 0; c < w; c++) {
      const b = (BAYER4[r & 3][c & 3] + 0.5) / 16;
      const quant = Math.floor(progress * levels) / levels;
      if (quant > b) {
        const shade = (r + c) % 5 === 0 ? 'rgba(104, 241, 43, 0.22)' : 'rgba(10, 31, 16, 0.68)';
        ctx.fillStyle = shade;
        ctx.fillRect(c, r, 1, 1);
      }
    }
  }
}

export function initRouter({ lenis, closeMenu, closeModal }) {
  const views = new Map();
  document.querySelectorAll('[data-route-view]').forEach((el) => {
    views.set(el.dataset.routeView, el);
  });

  const ctrans = document.getElementById('ctrans');
  const ctransBg = document.getElementById('ctrans-bg');
  const midCard = document.getElementById('ctrans-mid');
  const ditherCv = document.getElementById('ctrans-dither');
  const idxEl = document.getElementById('ctrans-idx');
  const titleEl = document.getElementById('ctrans-title');
  const topbar = document.getElementById('topbar');

  const nav1 = document.querySelector('.cl__cell--nav1');
  const nav2 = document.querySelector('.cl__cell--nav2');

  let activeRoute = '/';
  let transitioning = false;
  let unmountCurrentSub = null;

  const updateActiveNav = (route) => {
    nav1?.classList.toggle('is-current', route === '/gallery');
    nav2?.classList.toggle('is-current', route === '/about');
  };

  const renderRouteContent = (route) => {
    if (unmountCurrentSub) {
      unmountCurrentSub();
      unmountCurrentSub = null;
    }

    views.forEach((el, key) => {
      const match = key === route;
      el.hidden = !match;
      el.classList.toggle('is-active', match);
    });

    const targetView = views.get(route);
    if (route === '/gallery' && targetView) {
      unmountCurrentSub = mountGalleryView(targetView);
    } else if (route === '/about' && targetView) {
      unmountCurrentSub = mountAboutView(targetView, {
        onSubContentReady: () => {
          refreshCubeFields();
          refreshRingCanvases();
          refreshDynamicScrollEffects();
        }
      });
    } else if (route === '/') {
      refreshCubeFields();
      refreshRingCanvases();
      refreshDynamicScrollEffects();
    }

    setButterflyRoute(route);
    updateActiveNav(route);
    lenis?.scrollTo(0, { immediate: true });
    window.scrollTo(0, 0);
    const fillEl = document.getElementById('scroll-fill');
    if (fillEl) fillEl.style.width = '0%';
    window.dispatchEvent(new Event('scroll'));
    ScrollTrigger.refresh();
  };

  const navigate = (rawRoute, { push = true } = {}) => {
    const route = ROUTE_META[rawRoute] ? rawRoute : '/';
    if (route === activeRoute || transitioning) {
      closeMenu?.();
      closeModal?.();
      return;
    }

    closeMenu?.();
    closeModal?.();
    transitioning = true;

    const outgoingEl = views.get(activeRoute);
    const incomingEl = views.get(route);
    const meta = ROUTE_META[route];

    if (!ctrans || !midCard || !outgoingEl || !incomingEl) {
      activeRoute = route;
      renderRouteContent(route);
      if (push) history.pushState({ route }, '', route);
      transitioning = false;
      return;
    }

    if (idxEl) idxEl.textContent = meta.idx;
    if (titleEl) titleEl.textContent = meta.title;

    // 100% Exact CHANDE_TRANSITION "stack" choreography:
    //   ctransBg (#0f1513): z-index 9440
    //   Back card (incoming view, nextScale 0.8 -> 1.0): z-index 9441
    //   Middle card (#0a1f10, middleScale 0.875, middleY 10vh -> 120vh, lag 0.15s): z-index 9442
    //   Front card (outgoing view, wrapperScale 0.95, wrapperY 20vh -> 130vh): z-index 9443
    ctrans.classList.add('is-active');
    ctrans.setAttribute('aria-hidden', 'false');

    const scrollTop = window.scrollY;

    // Lock outgoing visual viewport snapshot at current scroll offset
    outgoingEl.style.position = 'fixed';
    outgoingEl.style.inset = '0';
    outgoingEl.style.zIndex = '9443';
    outgoingEl.style.overflow = 'hidden';
    outgoingEl.style.transformOrigin = '50% 0%';
    outgoingEl.scrollTop = scrollTop;

    // Mount incoming container as the back 0.8 card
    activeRoute = route;
    if (unmountCurrentSub) {
      unmountCurrentSub();
      unmountCurrentSub = null;
    }
    incomingEl.hidden = false;
    incomingEl.style.position = 'fixed';
    incomingEl.style.inset = '0';
    incomingEl.style.zIndex = '9441';
    incomingEl.style.overflow = 'hidden';
    incomingEl.style.transformOrigin = '50% 0%';

    if (route === '/gallery') {
      unmountCurrentSub = mountGalleryView(incomingEl);
    } else if (route === '/about') {
      unmountCurrentSub = mountAboutView(incomingEl, {
        onSubContentReady: () => {
          refreshCubeFields();
          refreshRingCanvases();
          refreshDynamicScrollEffects();
        }
      });
    } else {
      refreshCubeFields();
      refreshRingCanvases();
      refreshDynamicScrollEffects();
    }
    setButterflyRoute(route);
    updateActiveNav(route);

    const ditherState = { p: 0 };
    const tl = gsap.timeline({
      onComplete: () => {
        outgoingEl.hidden = true;
        outgoingEl.classList.remove('is-active');
        gsap.set(outgoingEl, { clearProps: 'all' });

        incomingEl.classList.add('is-active');
        gsap.set(incomingEl, { clearProps: 'all' });

        ctrans.classList.remove('is-active');
        ctrans.setAttribute('aria-hidden', 'true');
        gsap.set([midCard, ctransBg, topbar], { clearProps: 'all' });
        drawBayer16Pass(ditherCv, 0);

        lenis?.scrollTo(0, { immediate: true });
        window.scrollTo(0, 0);
        const fillEl = document.getElementById('scroll-fill');
        if (fillEl) fillEl.style.width = '0%';
        window.dispatchEvent(new Event('scroll'));
        ScrollTrigger.refresh();
        if (push) history.pushState({ route }, '', route);
        transitioning = false;
      }
    });

    // t = 0.00s: Topbar hides upward (-100%, 0.5s, expo.inOut)
    tl.to(topbar, { y: '-100%', duration: 0.5, ease: 'expo.inOut' }, 0)

      // t = 0.00s: Outgoing front card shrinks 1 -> 0.95 & drops to y: 20vh, radius: 1rem (1.2s)
      .fromTo(
        outgoingEl,
        { scale: 1, y: '0vh', borderRadius: '0rem' },
        { scale: 0.95, y: '20vh', borderRadius: '1rem', duration: 1.2, ease: 'expo.inOut' },
        0
      )

      // t = 0.15s (middleLag): Middle #0a1f10 card shrinks 1 -> 0.875 & settles at y: 10vh, radius: 1rem
      .fromTo(
        midCard,
        { scale: 1, y: '0vh', borderRadius: '0rem' },
        { scale: 0.875, y: '10vh', borderRadius: '1rem', duration: 1.2, ease: 'expo.inOut' },
        0.15
      )

      // Back incoming card sits at scale 0.86, y: 3vh, radius: 1rem leaving bottom HUD visible (Video 01:10, 01:34, 01:42)
      .set(incomingEl, { scale: 0.86, y: '3vh', borderRadius: '1rem' }, 0)

      // Bayer16 dither sweeps across the middle card during shrink -> exit
      .to(
        ditherState,
        {
          p: 0.92,
          duration: 0.65,
          ease: 'power2.inOut',
          onUpdate: () => drawBayer16Pass(ditherCv, ditherState.p)
        },
        0.2
      )

      // t = 0.90s (exitAt): Exit phase! Outgoing drops to 130vh, Middle drops to 120vh
      .to(outgoingEl, { y: '130vh', duration: 1.2, ease: 'expo.inOut' }, 0.9)
      .to(midCard, { y: '120vh', duration: 1.2, ease: 'expo.inOut' }, 0.9)
      .to(
        ditherState,
        {
          p: 0,
          duration: 0.6,
          ease: 'power2.out',
          onUpdate: () => drawBayer16Pass(ditherCv, ditherState.p)
        },
        1.0
      )

      // Incoming back card expands 0.8 -> 1.0 & fills full viewport (clipDuration 0.8s + smooth settle)
      .to(
        incomingEl,
        {
          scale: 1,
          y: '0vh',
          borderRadius: '0rem',
          duration: 0.95,
          ease: 'expo.inOut'
        },
        0.95
      )

      // Topbar slides back down cleanly (showDuration 0.7s, expo.inOut)
      .to(topbar, { y: '0%', duration: 0.7, ease: 'expo.inOut' }, 1.25);
  };

  document.addEventListener('click', (e) => {
    const trigger = e.target.closest('[data-route]');
    if (!trigger) return;
    e.preventDefault();
    navigate(trigger.dataset.route);
  });

  window.addEventListener('popstate', () => {
    const path = window.location.pathname;
    navigate(ROUTE_META[path] ? path : '/', { push: false });
  });

  const initialPath = window.location.pathname;
  if (initialPath === '/gallery' || initialPath === '/about') {
    activeRoute = initialPath;
    renderRouteContent(initialPath);
  }

  return { navigate };
}
