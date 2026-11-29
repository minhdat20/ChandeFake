import Lenis from 'lenis';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

export function refreshDynamicScrollEffects() {
  // 9-Step Scheme 3D Venetian-Blind bar flip on scroll (works on both Home and /about)
  document.querySelectorAll('.scheme').forEach((scheme) => {
    if (scheme.dataset.fxInit === '1') return;
    scheme.dataset.fxInit = '1';
    const bars = scheme.querySelectorAll('.scheme__bar');
    gsap.fromTo(
      bars,
      { rotateX: 76, opacity: 0.78 },
      {
        rotateX: -72,
        opacity: 1,
        stagger: 0.05,
        ease: 'none',
        scrollTrigger: {
          trigger: scheme,
          start: 'top 94%',
          end: 'bottom 10%',
          scrub: true
        }
      }
    );
  });

  // Animated pulsing diamond/dot bar in yellow pill (matching Video 00:16-00:18)
  document.querySelectorAll('.pill__dots').forEach((pillDots) => {
    if (pillDots.dataset.dotsInit === '1') return;
    pillDots.dataset.dotsInit = '1';
    const items = Array.from(pillDots.querySelectorAll('span'));
    const animateDots = (now) => {
      if (!document.body.contains(pillDots)) return;
      const t = now * 0.0042;
      items.forEach((dot, i) => {
        const wave = (Math.sin(t - i * 0.75) + 1) * 0.5;
        dot.style.transform = `scale(${(0.55 + wave * 0.65).toFixed(2)})`;
        dot.style.opacity = (0.35 + wave * 0.65).toFixed(2);
      });
      requestAnimationFrame(animateDots);
    };
    requestAnimationFrame(animateDots);
  });

  // Smooth lime -> forest -> ink halftone word-by-word reveal on .tfx-on (Video 00:26)
  document.querySelectorAll('.tfx-on').forEach((headline) => {
    if (headline.dataset.tfxInit === '1') return;
    headline.dataset.tfxInit = '1';
    const words = headline.textContent.trim().split(/\s+/);
    headline.innerHTML = words.map((w) => `<span class="tfx-word">${w}</span>`).join(' ');
    const wordEls = Array.from(headline.querySelectorAll('.tfx-word'));

    ScrollTrigger.create({
      trigger: headline,
      start: 'top 86%',
      end: 'bottom 34%',
      scrub: true,
      onUpdate: (self) => {
        const p = self.progress;
        const total = wordEls.length;
        wordEls.forEach((el, i) => {
          const threshold = i / total;
          el.classList.remove('is-lime', 'is-forest', 'is-solid');
          if (p > threshold + 0.11) {
            el.classList.add('is-solid');
          } else if (p > threshold + 0.04) {
            el.classList.add('is-forest');
          } else if (p > threshold - 0.05) {
            el.classList.add('is-lime');
          }
        });
      }
    });
  });

  ScrollTrigger.refresh();
}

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

  // Scroll progress bar in fixed top bar
  const fillEl = document.getElementById('scroll-fill');
  const pctEl = document.getElementById('scroll-pct');
  const updateProgress = () => {
    const scrollable = document.documentElement.scrollHeight - window.innerHeight;
    const p = scrollable > 4 ? Math.min(1, Math.max(0, window.scrollY / scrollable)) : 0;
    if (fillEl) fillEl.style.width = `${(p * 100).toFixed(2)}%`;
    if (pctEl) pctEl.textContent = `${String(Math.round(p * 100)).padStart(2, '0')}%`;
  };
  window.addEventListener('scroll', updateProgress, { passive: true });
  updateProgress();

  // Live Hanoi GMT+7 clock
  const clockEl = document.getElementById('hanoi-clock');
  const updateClock = () => {
    if (!clockEl) return;
    const now = new Date();
    const utc = now.getTime() + now.getTimezoneOffset() * 60000;
    const hanoi = new Date(utc + 7 * 3600000);
    const hh = String(hanoi.getHours()).padStart(2, '0');
    const mm = String(hanoi.getMinutes()).padStart(2, '0');
    clockEl.innerHTML = `HANOI<br />${hh}:${mm} GMT+7`;
  };
  updateClock();
  setInterval(updateClock, 15000);

  // Pointer-tracking eyes (top bar & inline orange pills)
  const topIris = document.querySelector('.cl__eye-iris');
  const topPupil = document.querySelector('.cl__eye-pupil');
  window.addEventListener(
    'pointermove',
    (e) => {
      const nx = (e.clientX / Math.max(1, window.innerWidth) - 0.5) * 10;
      const ny = (e.clientY / Math.max(1, window.innerHeight) - 0.5) * 6;
      if (topIris) topIris.setAttribute('transform', `translate(${nx}, ${ny})`);
      if (topPupil) topPupil.setAttribute('transform', `translate(${nx * 1.2}, ${ny * 1.2})`);
      document.querySelectorAll('.eye-pupil').forEach((pupil) => {
        pupil.setAttribute('transform', `translate(${nx * 1.4}, ${ny * 1.3})`);
      });
    },
    { passive: true }
  );

  // Section 1: Hero 4 Staircase Cards align horizontally into 1 row on scroll (Video 00:13-00:15)
  const heroSection = document.getElementById('section-hero');
  const heroCards = gsap.utils.toArray('.hero-card');
  if (heroSection && heroCards.length === 4 && window.innerWidth > 900) {
    // Card tops at rest: 0rem, 12.6rem, 25.2rem, 38.4rem -> align all onto 38.4rem row
    const deltas = ['38.4rem', '25.8rem', '13.2rem', '0rem'];
    gsap.to(heroCards, {
      y: (i) => deltas[i] || '0rem',
      ease: 'none',
      scrollTrigger: {
        trigger: heroSection,
        start: 'top top',
        end: 'bottom top',
        scrub: 0.2
      }
    });
  }

  // Section 3: hs-story zoom + Concentric nested tunnel frame reveal (Video 00:21-00:22)
  const storySection = document.getElementById('section-story');
  const storyImg1 = document.querySelector('.hs-story__img--1');
  const storyImg2 = document.querySelector('.hs-story__img--2');
  const storyFrames = gsap.utils.toArray('.hs-story__tframe');

  if (storySection && storyImg1 && storyImg2) {
    const tl = gsap.timeline({
      scrollTrigger: {
        trigger: storySection,
        start: 'top top',
        end: 'bottom bottom',
        scrub: 0.4
      }
    });

    tl.to(storyImg1, { scale: 1.12, duration: 0.35 }, 0)
      .fromTo(
        storyFrames,
        { scale: 1.45, opacity: 0 },
        {
          scale: (i) => 1 - i * 0.14,
          opacity: 1,
          stagger: 0.06,
          duration: 0.28,
          ease: 'power2.inOut'
        },
        0.22
      )
      .fromTo(
        storyImg2,
        { opacity: 0, clipPath: 'inset(48% 48% 48% 48%)', scale: 1.12 },
        {
          opacity: 1,
          clipPath: 'inset(0% 0% 0% 0%)',
          scale: 1,
          duration: 0.35,
          ease: 'power2.out'
        },
        0.48
      )
      .to(
        storyFrames,
        {
          scale: 0,
          opacity: 0,
          stagger: 0.04,
          duration: 0.25,
          ease: 'power2.in'
        },
        0.66
      );
  }

  // Section 5: hs-land Craft Table Parallax + 3 Layered Cutouts Pop-in
  const landSection = document.getElementById('section-land');
  const landBg = document.querySelector('.hs-land__bg');
  const landPieces = gsap.utils.toArray('.hs-land__piece');
  if (landSection && landPieces.length) {
    const tl = gsap.timeline({
      scrollTrigger: {
        trigger: landSection,
        start: 'top top',
        end: 'bottom bottom',
        scrub: 0.45
      }
    });
    if (landBg) {
      tl.to(landBg, { scale: 1, y: -30, duration: 1 }, 0);
    }
    const isNarrow = window.innerWidth <= 900;
    const poses = isNarrow
      ? [
          { x: '0rem', y: '-8rem', rot: -4 },
          { x: '1.5rem', y: '-1rem', rot: 4 },
          { x: '-1.5rem', y: '5rem', rot: -3 },
          { x: '1.5rem', y: '10rem', rot: 4 }
        ]
      : [
          { x: '-20rem', y: '3rem', rot: -4 },
          { x: '-2rem', y: '9rem', rot: 4 },
          { x: '16rem', y: '-8rem', rot: -3 },
          { x: '17rem', y: '7rem', rot: 3 }
        ];
    landPieces.forEach((piece, idx) => {
      const p = poses[idx] || { x: '0', y: '0', rot: 0 };
      tl.fromTo(
        piece,
        { opacity: 0, scale: 0.55, rotation: p.rot * 2, x: p.x, y: '18rem' },
        { opacity: 1, scale: 1, rotation: p.rot, x: p.x, y: p.y, duration: 0.28, ease: 'back.out(1.4)' },
        idx * 0.21
      );
    });
  }

  // Section 8: hs-agenda Concentric Circular Tunnel Expansion
  const tunnel = document.getElementById('agenda-tunnel');
  const rings = gsap.utils.toArray('.tunnel__ring');
  if (tunnel && rings.length) {
    gsap.fromTo(
      rings,
      { scale: 0.45 },
      {
        scale: 1.45,
        stagger: 0.06,
        ease: 'none',
        scrollTrigger: {
          trigger: tunnel,
          start: 'top bottom',
          end: 'bottom top',
          scrub: true
        }
      }
    );
  }

  refreshDynamicScrollEffects();

  return lenis;
}
