import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { refreshCubeFields } from '../engines/cubeField.js';
import { refreshHeroTileBurst, refreshRingCanvases } from '../engines/canvasArt.js';
import { refreshGlassBubble } from '../engines/glassBubble.js';
import { refreshPosterStack } from '../engines/posterStack.js';
import { setButterflyRoute } from '../engines/butterfly.js';
import { refreshDynamicScrollEffects } from './scrollFx.js';
import { mountGalleryView } from '../views/galleryView.js';
import { mountAboutView } from '../views/aboutView.js';

const ROUTES = {
  '/': { title: 'CHANDE BOOTCAMP', idx: '001', pageTitle: 'Chande Bootcamp 2026 by Mingg Patreon' },
  '/gallery': { title: 'GALLERY', idx: '002', pageTitle: 'Gallery — Chande Bootcamp' },
  '/about': { title: 'ABOUT', idx: '003', pageTitle: 'About — Chande Bootcamp' }
};

function drawDitherCurtain(canvas) {
  if (!canvas) return;
  const w = (canvas.width = Math.max(120, Math.round(window.innerWidth / 4)));
  const h = (canvas.height = Math.max(80, Math.round(window.innerHeight / 4)));
  const ctx = canvas.getContext('2d');
  const bayer = [
    [0, 8, 2, 10],
    [12, 4, 14, 6],
    [3, 11, 1, 9],
    [15, 7, 13, 5]
  ];
  const img = ctx.createImageData(w, h);
  const d = img.data;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      const t = bayer[y % 4][x % 4] / 16;
      const band = (y / h) * 0.72 + 0.14;
      const lit = t < band;
      d[i] = lit ? 104 : 15;
      d[i + 1] = lit ? 241 : 21;
      d[i + 2] = lit ? 43 : 19;
      d[i + 3] = lit ? 38 : 240;
    }
  }
  ctx.putImageData(img, 0, 0);
}

function normalizePath(path) {
  if (!path) return '/';
  const clean = path.split('#')[0].split('?')[0];
  return ROUTES[clean] ? clean : '/';
}

export function initRouter({ lenis, closeMenu, closeModal, openModal }) {
  const ctrans = document.getElementById('ctrans');
  const ctransBg = document.getElementById('ctrans-bg');
  const ctransMid = document.getElementById('ctrans-mid');
  const ctransDither = document.getElementById('ctrans-dither');
  const ctransTitle = document.getElementById('ctrans-title');
  const ctransIdx = document.getElementById('ctrans-idx');
  const scrollTrack = document.getElementById('scroll-track');

  let currentRoute = normalizePath(window.location.pathname);
  let activeUnmount = null;
  let animating = false;

  const updateActiveNav = (route) => {
    document.querySelectorAll('.cl__cell--nav').forEach((cell) => {
      cell.classList.toggle('is-active', cell.dataset.route === route);
    });
  };

  const activateRoute = (route) => {
    activeUnmount?.();
    activeUnmount = null;

    document.querySelectorAll('[data-route-view]').forEach((v) => {
      const isTarget = v.dataset.routeView === route;
      v.hidden = !isTarget;
      v.classList.toggle('is-active', isTarget);
    });

    if (route !== '/') {
      document.documentElement.classList.remove('hero-row-dark');
    }

    scrollTrack?.style.setProperty('--sp', '0');
    document.getElementById('scroll-fill')?.style.setProperty('width', '0%');

    const targetView = document.querySelector(`[data-route-view="${route}"]`);
    if (route === '/gallery' && targetView) {
      activeUnmount = mountGalleryView(targetView);
    } else if (route === '/about' && targetView) {
      activeUnmount = mountAboutView(targetView, openModal);
    }

    const meta = ROUTES[route] || ROUTES['/'];
    document.title = meta.pageTitle;
    document.body.dataset.page = route === '/' ? 'home' : route.slice(1);
    setButterflyRoute(route);
    updateActiveNav(route);

    if (lenis?.scrollTo) lenis.scrollTo(0, { immediate: true });
    else window.scrollTo(0, 0);

    requestAnimationFrame(() => {
      refreshDynamicScrollEffects();
      refreshCubeFields();
      refreshRingCanvases();
      refreshHeroTileBurst();
      refreshPosterStack();
      refreshGlassBubble();
      ScrollTrigger.refresh();
    });
  };

  const navigate = (toPath, { push = true } = {}) => {
    const target = normalizePath(toPath);
    if (animating) return;
    if (target === currentRoute) {
      closeMenu?.();
      return;
    }

    closeMenu?.();
    closeModal?.();

    const meta = ROUTES[target];
    if (push) window.history.pushState({ route: target }, '', target);

    if (!ctrans || !ctransBg || !ctransMid) {
      currentRoute = target;
      activateRoute(target);
      return;
    }

    animating = true;
    if (ctransTitle) ctransTitle.textContent = meta.title;
    if (ctransIdx) ctransIdx.textContent = meta.idx;
    drawDitherCurtain(ctransDither);

    ctrans.classList.add('is-active');
    ctrans.setAttribute('aria-hidden', 'false');
    gsap.set(ctransBg, { yPercent: 100 });
    gsap.set(ctransMid, { yPercent: 100, scaleY: 1.05 });

    const tl = gsap.timeline({
      onComplete: () => {
        ctrans.classList.remove('is-active');
        ctrans.setAttribute('aria-hidden', 'true');
        animating = false;
      }
    });

    tl.to(ctransBg, { yPercent: 0, duration: 0.42, ease: 'power3.inOut' }, 0)
      .to(ctransMid, { yPercent: 0, scaleY: 1, duration: 0.5, ease: 'power4.inOut' }, 0.06)
      .add(() => {
        currentRoute = target;
        activateRoute(target);
      })
      .to(ctransMid, { yPercent: -102, duration: 0.5, ease: 'power3.inOut' }, '+=0.14')
      .to(ctransBg, { yPercent: -102, duration: 0.44, ease: 'power3.inOut' }, '-=0.38');
  };

  document.addEventListener('click', (e) => {
    const link = e.target.closest('[data-route]');
    if (!link) return;
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    navigate(link.dataset.route || '/');
  });

  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    const btn = e.target.closest('[data-route][role="button"]');
    if (!btn) return;
    e.preventDefault();
    navigate(btn.dataset.route || '/');
  });

  window.addEventListener('popstate', () => {
    navigate(window.location.pathname, { push: false });
  });

  activateRoute(currentRoute);
}
