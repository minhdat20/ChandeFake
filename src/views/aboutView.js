import * as THREE from 'three';
import { ROSTER } from '../data/bootcamp.js';

const MEMORABLE_EVENTS = [
  { year: '2025', title: 'CHANDE', tag: 'DSG', img: '/assets/story-walk.jpg' },
  { year: '2024', title: 'MINGG AT TDC', tag: 'TALK', img: '/assets/agenda-2.jpg' },
  { year: '2023', title: 'CHANDE MEETUP', tag: 'JAM', img: '/assets/agenda-3.jpg' }
];

const ACHIEVEMENTS = [
  { name: 'UI VISUAL PATREON', year: '2019' },
  { name: 'AMAZING RACE', year: '2020' },
  { name: 'MINGG DESIGN CHALLENGE', year: '2022' },
  { name: '30DAYS LAYOUT PRACTICE', year: '2023' },
  { name: 'OHVL - DESIGN BATTLE', year: '2024' },
  { name: 'CHANDE SS1: DESIGN CHALLENGE', year: '2025' },
  { name: 'CHANDE SS2: BOOTCAMP', year: '2026' }
];

const KEY_MEMBERS = [
  { name: '[ HUU PHAP ]', tag: '[ 1993 - HANOI ]', img: '/assets/portrait-3.jpg' },
  { name: '[ DUONGG VU ]', tag: '[ 2003 - LAOCAI ]', img: '/assets/portrait-2.jpg' },
  { name: '[ KAIXA ]', tag: '[ CREATIVE DIRECTOR ]', img: '/assets/portrait-1.jpg' },
  { name: '[ HANLION ]', tag: '[ 3D ILLUSTRATOR ]', img: '/assets/portrait-4.jpg' }
];

function createDigit2Shape() {
  const s = new THREE.Shape();
  s.moveTo(-0.85, 0.48);
  s.bezierCurveTo(-0.85, 1.15, 0.85, 1.15, 0.85, 0.42);
  s.bezierCurveTo(0.85, -0.05, 0.35, -0.32, -0.22, -0.62);
  s.lineTo(0.85, -0.62);
  s.lineTo(0.85, -1.02);
  s.lineTo(-0.88, -1.02);
  s.lineTo(-0.88, -0.58);
  s.bezierCurveTo(-0.35, -0.18, 0.38, 0.08, 0.38, 0.42);
  s.bezierCurveTo(0.38, 0.68, -0.38, 0.68, -0.38, 0.36);
  s.lineTo(-0.85, 0.48);
  return s;
}

function createDigit6Shape() {
  const s = new THREE.Shape();
  s.moveTo(0.68, 0.68);
  s.bezierCurveTo(0.25, 1.14, -0.82, 0.98, -0.85, 0.02);
  s.bezierCurveTo(-0.88, -0.88, -0.22, -1.08, 0.12, -1.06);
  s.bezierCurveTo(0.74, -1.02, 0.88, -0.52, 0.86, -0.16);
  s.bezierCurveTo(0.84, 0.25, 0.42, 0.46, -0.28, 0.32);
  s.bezierCurveTo(-0.32, 0.62, 0.12, 0.72, 0.44, 0.46);
  s.lineTo(0.68, 0.68);

  const hole = new THREE.Path();
  hole.absellipse(0.02, -0.34, 0.36, 0.34, 0, Math.PI * 2, true, 0);
  s.holes.push(hole);
  return s;
}

function initGlassMark3D(canvas) {
  if (!canvas) return () => {};

  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(34, 1.5, 0.1, 30);
  camera.position.set(0, 0, 6.2);

  // Load meadow backdrop inside the WebGL scene so MeshPhysicalMaterial refracts real grass & flowers
  const loader = new THREE.TextureLoader();
  let bgTex = null;
  const updateBgAspect = () => {
    if (!bgTex || !bgTex.image) return;
    const imgAspect = bgTex.image.width / Math.max(1, bgTex.image.height);
    const viewAspect = camera.aspect || 1.5;
    if (viewAspect > imgAspect) {
      bgTex.repeat.set(1, imgAspect / viewAspect);
      bgTex.offset.set(0, (1 - bgTex.repeat.y) * 0.5);
    } else {
      bgTex.repeat.set(viewAspect / imgAspect, 1);
      bgTex.offset.set((1 - bgTex.repeat.x) * 0.5, 0);
    }
  };
  loader.load('/assets/quote-meadow.jpg', (tex) => {
    tex.colorSpace = THREE.SRGBColorSpace;
    bgTex = tex;
    scene.background = tex;
    updateBgAspect();
  });

  const resize = () => {
    const r = canvas.getBoundingClientRect();
    if (!r.width || !r.height) return;
    renderer.setSize(r.width, r.height, false);
    camera.aspect = r.width / r.height;
    camera.updateProjectionMatrix();
    updateBgAspect();
  };

  scene.add(new THREE.AmbientLight(0xffffff, 1.45));
  const key = new THREE.DirectionalLight(0xffffff, 2.8);
  key.position.set(4, 6, 7);
  const rim = new THREE.DirectionalLight(0xd4ffbc, 1.8);
  rim.position.set(-5, -3, 4);
  scene.add(key, rim);

  const extrudeOpts = {
    depth: 0.58,
    bevelEnabled: true,
    bevelThickness: 0.16,
    bevelSize: 0.11,
    bevelSegments: 5,
    curveSegments: 24
  };
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    transmission: 0.96,
    opacity: 1,
    transparent: true,
    roughness: 0.05,
    metalness: 0,
    ior: 1.48,
    thickness: 1.9,
    specularIntensity: 1,
    clearcoat: 1,
    clearcoatRoughness: 0.04,
    attenuationColor: new THREE.Color(0xeaf8ee),
    attenuationDistance: 4.5
  });

  const group = new THREE.Group();
  const geo2 = new THREE.ExtrudeGeometry(createDigit2Shape(), extrudeOpts);
  geo2.center();
  const mesh2 = new THREE.Mesh(geo2, glassMat);
  mesh2.position.set(-1.12, 0, 0);

  const geo6 = new THREE.ExtrudeGeometry(createDigit6Shape(), extrudeOpts);
  geo6.center();
  const mesh6 = new THREE.Mesh(geo6, glassMat);
  mesh6.position.set(1.12, 0, 0);

  group.add(mesh2, mesh6);
  group.scale.setScalar(1.08);
  scene.add(group);

  let mx = 0;
  let my = 0;
  const onMove = (e) => {
    mx = (e.clientX / Math.max(1, window.innerWidth) - 0.5) * 0.42;
    my = (e.clientY / Math.max(1, window.innerHeight) - 0.5) * 0.32;
  };
  window.addEventListener('pointermove', onMove, { passive: true });
  resize();
  window.addEventListener('resize', resize);

  let raf = 0;
  const start = performance.now();
  const tick = (now) => {
    const t = Math.max(0, (now - start) * 0.001);
    group.rotation.y += (mx + Math.sin(t * 0.85) * 0.16 - group.rotation.y) * 0.06;
    group.rotation.x += (-my + Math.cos(t * 0.7) * 0.08 - group.rotation.x) * 0.06;
    renderer.render(scene, camera);
    raf = requestAnimationFrame(tick);
  };
  raf = requestAnimationFrame(tick);

  return () => {
    cancelAnimationFrame(raf);
    window.removeEventListener('pointermove', onMove);
    window.removeEventListener('resize', resize);
    renderer.dispose();
  };
}

export function mountAboutView(container, { onSubContentReady }) {
  if (!container) return () => {};

  const groups = [ROSTER.slice(0, 24), ROSTER.slice(24, 36), ROSTER.slice(36, 48)];

  container.innerHTML = `
    <div class="about-page">
      <!-- 1. Split 50/50 Hero with 3D Glass Mark -->
      <section class="ab-hero">
        <div class="ab-hero__left">
          <div class="ab-hero__media">
            <img src="/assets/quote-meadow.jpg" alt="Chande wildflower meadow" />
            <canvas class="ab-hero__glass-canvas" id="about-glass-mark" width="380" height="280"></canvas>
          </div>
          <div class="ab-hero__marquee">
            <div class="pillrun__track">
              <span class="pillrun__pill is-cream"></span>
              <span class="pillrun__pill is-lime"></span>
              <span class="pillrun__pill is-cream"></span>
              <span class="pillrun__pill is-lime"></span>
              <span class="pillrun__pill is-cream"></span>
              <span class="pillrun__pill is-lime"></span>
            </div>
          </div>
          <div class="ab-hero__cream">
            <h1 class="d106">A DESIGN COMMUNITY THAT STANDS APART</h1>
            <span class="hero__year">(©26)</span>
          </div>
        </div>

        <div class="ab-hero__right">
          <div class="ab-hero__dark">
            <div class="ab-hero__top-meta mono">
              <span>MINGG PATREON<br />ESTABLISHED IN 2020</span>
            </div>
            <div class="ab-hero__years">
              <span class="mono">A COMMUNITY CONNECTING EVENT<br />FOR VIETNAMESE DESIGNERS.<br />IN THE MOST PEACEFUL WAY.</span>
              <span class="mono">2020 — 2026</span>
            </div>
          </div>
          <div class="ab-hero__gl">
            <canvas class="field__gl" data-field="ab-hero" aria-hidden="true"></canvas>
          </div>
        </div>
      </section>

      <!-- 2. Giant Lime Dotrun + Cream Founder Story -> Dark Community Transition -->
      <section class="ab-story">
        <div class="dotrun dotrun--about" aria-hidden="true">
          <div class="dotrun__track">
            <i class="is-dark"></i><i class="is-light"></i>
            <i class="is-dark"></i><i class="is-light"></i>
            <i class="is-dark"></i><i class="is-light"></i>
            <i class="is-dark"></i><i class="is-light"></i>
          </div>
        </div>

        <!-- Cream Light Band (Video 01:14) -->
        <div class="ab-story__cream">
          <h2 class="d106 ab-story__statement">
            MINGG PATREON WAS FOUNDED BY KHAC MINH NGUYEN (MINGG).<br />
            <span class="pill pill--yellow" aria-hidden="true">
              <span class="pill__dots">
                <span class="is-dot"></span>
                <span class="is-dot"></span>
                <span class="is-diamond"></span>
                <span class="is-dot"></span>
                <span class="is-dot"></span>
              </span>
            </span>
            AS A PLACE TO SHARE WHAT HE KNOWS ABOUT UI/UX DESIGN WITH ANYONE EAGER TO LEARN.
          </h2>
        </div>

        <!-- Dark Band with Founder Portrait + 2 Clean Rings (Video 01:15) -->
        <div class="ab-story__dark">
          <div class="ab-story__top-row">
            <div class="ab-story__portrait">
              <img src="/assets/portrait-3.jpg" alt="Founder portrait" />
            </div>
            <h2 class="d106 ab-story__statement">
              THE GROUP GREW INTO A CLOSE-KNIT COMMUNITY, ONE THAT NOW REACHES WELL BEYOND DESIGN.
              <span class="pill pill--orange" aria-hidden="true">
                <svg viewBox="0 0 80 46" class="hs-intro__eye">
                  <path d="M6 23C16 8 28 5 40 5s24 3 34 18c-10 15-22 18-34 18S16 38 6 23Z" fill="#fffef8" stroke="#0f1513" stroke-width="3" />
                  <circle cx="40" cy="23" r="10" fill="#0f1513" class="eye-pupil" />
                </svg>
              </span>
            </h2>
          </div>

          <div class="ab-story__rings-row">
            <div class="ab-story__rings">
              <canvas class="peek-cv" width="928" height="928" data-outer="#68f12b" data-inner="#0f1513" data-label="CONNECT"></canvas>
              <canvas class="peek-cv" width="928" height="928" data-outer="#245535" data-inner="#0f1513" data-label="GROW"></canvas>
            </div>
            <div class="ab-story__aside mono">
              <span>A JOURNEY OF DESIGNERS,<br />FRIENDS, AND CREATORS</span>
              <span>[ TALENT ]</span>
            </div>
          </div>

          <div class="ab-stagger">
            <div class="ab-panel ab-panel--left">
              <span class="mono">[ FOCUS ON BUILDING THE VISUAL FOUNDATION ]</span>
              <p class="mono">WITH THE ADVICE ON PATREON, ALONG WITH THE HELP OF KEY MEMBERS AND GUIDES, WE FOCUS ON VISUAL CRAFT, TYPOGRAPHY &amp; REAL FRIENDSHIPS.</p>
            </div>
            <div class="ab-panel ab-panel--right">
              <h3 class="d48">SHARING &amp; LEARNING</h3>
              <span class="mono">[ A COMMUNITY OF LEARNING ]</span>
              <p class="mono">REGARDLESS OF AGE OR LEVEL, WE HOPE TO DISCOVER AND HELP OUT NEW MEMBERS WHO WANT TO DEVELOP TOGETHER IN DESIGN AND ALL ASPECTS OF LIFE.</p>
            </div>
          </div>
        </div>
      </section>

      <!-- 3. Wide Group Photo + 9-Band Scheme + X Mark / 3D Cube Transition (Video 01:16-01:17) -->
      <section class="ab-wide">
        <img src="/assets/agenda-3.jpg" alt="Community picnic gathering" />
      </section>

      <section class="ab-scheme-full">
        <div class="scheme is-3d" data-scheme="ab-mid">
          <div class="scheme__bar" style="--cb: #f5f0e3; --cf: #000000"></div>
          <div class="scheme__bar" style="--cb: #e9e2c8; --cf: #0d1712"></div>
          <div class="scheme__bar" style="--cb: #dad0a7; --cf: #1c2e22"></div>
          <div class="scheme__bar" style="--cb: #97a180; --cf: #2e4a39"></div>
          <div class="scheme__bar" style="--cb: #3f6b4c; --cf: #f5f0e3"></div>
          <div class="scheme__bar" style="--cb: #2e4a39; --cf: #e9e2c8"></div>
          <div class="scheme__bar" style="--cb: #1c2e22; --cf: #dad0a7"></div>
          <div class="scheme__bar" style="--cb: #0d1712; --cf: #97a180"></div>
          <div class="scheme__bar" style="--cb: #000000; --cf: #f5f0e3"></div>
        </div>
      </section>

      <section class="ab-mark-split">
        <div class="ab-mark-split__left">
          <svg class="chande-mark chande-mark--xl" viewBox="0 0 64 44" aria-hidden="true">
            <path fill="currentColor" d="M0 10h12v24H0V10zm12-10h14v10H12V0zm0 34h14v10H12V34zm14-24h10v8H26v-8zm0 16h10v8H26v-8zm12-16h12v24H38V10zm12-10h14v10H50V0zm0 34h14v10H50V34z"/>
          </svg>
        </div>
        <div class="ab-mark-split__gl">
          <canvas class="field__gl" data-field="ab-mark-gl" aria-hidden="true"></canvas>
        </div>
      </section>

      <!-- 4. Memorable Events + Achievements + Key Members Spinning Ring (Video 01:18-01:21) -->
      <section class="ab-events">
        <div class="ab-events__body">
          <div class="ab-events__left">
            <div class="ab-events__meta mono">
              <span id="ab-ev-year">[ ${MEMORABLE_EVENTS[0].year} ]</span>
              <span id="ab-ev-title">${MEMORABLE_EVENTS[0].title}</span>
              <span id="ab-ev-tag">[ ${MEMORABLE_EVENTS[0].tag} ]</span>
            </div>
            <div class="ab-events__photo-box">
              <img src="${MEMORABLE_EVENTS[0].img}" alt="${MEMORABLE_EVENTS[0].title}" id="ab-ev-img" />
            </div>
            <div class="ab-events__tabs">
              ${MEMORABLE_EVENTS.map(
                (ev, i) => `
                <button type="button" class="pill-cta ${i === 0 ? 'pill-cta--lime' : 'pill-cta--forest'}" data-ab-ev="${i}">
                  [${ev.year}] ${ev.title}
                </button>`
              ).join('')}
            </div>
          </div>

          <div class="ab-events__right">
            <h3 class="mono ab-ach__kicker">[ WHAT WE HAVE ACHIEVED ]</h3>
            <ul class="ab-ach__list">
              ${ACHIEVEMENTS.map((a) => `<li class="d48 ab-ach__row"><span>${a.name}</span><span class="mono">${a.year}</span></li>`).join('')}
            </ul>

            <!-- Giant Spinning Lime Ring Spotlight for Key Members (Horizontal < portrait >) -->
            <div class="ab-key-ring">
              <canvas class="peek-cv ab-key-cv" width="928" height="928" data-outer="#68f12b" data-inner="#182220"></canvas>
              <div class="ab-key-overlay">
                <span class="mono ab-key-tag ab-key-tag--top">[ KEY MEMBERS ]</span>
                <div class="ab-key-mid">
                  <button type="button" class="agenda__btn" id="ab-key-prev" aria-label="Previous member">&lt;</button>
                  <img src="${KEY_MEMBERS[0].img}" alt="${KEY_MEMBERS[0].name}" id="ab-key-img" />
                  <button type="button" class="agenda__btn" id="ab-key-next" aria-label="Next member">&gt;</button>
                </div>
                <div class="ab-key-foot mono">
                  <span id="ab-key-name">${KEY_MEMBERS[0].name}</span>
                  <span id="ab-key-sub">${KEY_MEMBERS[0].tag}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <!-- 5. Vision & Mission (Full Portrait Left + Large Display Copy Right, Video 01:19-01:20) -->
      <section class="ab-vision">
        <div class="ab-vision__photo">
          <img src="/assets/portrait-5.jpg" alt="Community member" />
        </div>
        <div class="ab-vision__copy">
          <div class="ab-vision__block">
            <div class="ab-vision__head">
              <p class="d48">THROUGH COUNTLESS EVENTS AND THE DEDICATION OF ITS CORE MEMBERS, THE MINGG PATREON DISCORD HAS BECOME A PLACE THAT BRINGS PEOPLE TOGETHER: TO TALK DESIGN, &amp; TO SHARE EVERY OTHER PART OF LIFE TOO.</p>
              <span class="mono">(VISION)</span>
            </div>
          </div>
          <div class="ab-vision__block">
            <div class="ab-vision__head">
              <p class="d48">WE'RE BUILDING A COMMUNITY WHERE EVERYONE CAN SHARE, CONNECT AND LEARN, WHATEVER THEIR LEVEL. ALL IT TAKES IS A POSITIVE SPIRIT AND A WILLINGNESS TO GROW, AND MEMBERS WILL ALWAYS BE THERE TO HELP YOU GET BETTER.</p>
              <span class="mono">(OUR MISSION)</span>
            </div>
          </div>
        </div>
      </section>

      <!-- 6. Journey Strip ABOVE Hard Road + Pride Statement (Video 01:22) -->
      <section class="ab-journey-band">
        <div class="ab-journey-meta mono">
          <span>[ 2020 — 2026 ]</span>
          <span>[ AN EXCITING JOURNEY ]</span>
        </div>
        <div class="ab-journey-strip">
          <div class="ab-journey-track">
            <img src="/assets/story-walk.jpg" alt="" />
            <img src="/assets/agenda-1.jpg" alt="" />
            <img src="/assets/agenda-2.jpg" alt="" />
            <img src="/assets/agenda-3.jpg" alt="" />
            <img src="/assets/story-invite.jpg" alt="" />
            <img src="/assets/land-bg.jpg" alt="" />
            <img src="/assets/story-walk.jpg" alt="" />
            <img src="/assets/agenda-1.jpg" alt="" />
            <img src="/assets/agenda-2.jpg" alt="" />
            <img src="/assets/agenda-3.jpg" alt="" />
          </div>
        </div>

        <div class="ab-hardroad">
          <h2 class="d106 tfx-on">
            WE AIM TO TAKE VIETNAMESE <span class="is-lime-txt">PRIDE</span> GLOBAL, PROVEN BY <span class="is-lime-txt">QUALITY</span>, PROFESSIONALISM, AND THE RESPECT OF <span class="is-lime-txt">LEADING</span> DESIGNERS.<br />
            A <span class="is-lime-txt">HARD</span> ROAD, BUT WORTH IT.
          </h2>
        </div>
      </section>

      <!-- 7. Scheme + Photo + Interactive Starburst 3D Cube + Dotrun + ALWAYS A COMMUNITY (Video 01:23-01:26) -->
      <section class="ab-comm-split">
        <div class="ab-comm-split__left">
          <div class="scheme is-3d" data-scheme="ab-comm">
            <div class="scheme__bar" style="--cb: #f5f0e3; --cf: #000000"></div>
            <div class="scheme__bar" style="--cb: #dad0a7; --cf: #1c2e22"></div>
            <div class="scheme__bar" style="--cb: #97a180; --cf: #2e4a39"></div>
            <div class="scheme__bar" style="--cb: #3f6b4c; --cf: #f5f0e3"></div>
            <div class="scheme__bar" style="--cb: #1c2e22; --cf: #dad0a7"></div>
            <div class="scheme__bar" style="--cb: #000000; --cf: #f5f0e3"></div>
          </div>
          <img src="/assets/portrait-6.jpg" alt="Community leaders" class="ab-comm-split__img" />
        </div>
        <div class="ab-comm-split__right">
          <canvas class="field__gl" data-field="ab-starburst" aria-hidden="true"></canvas>
        </div>
      </section>

      <section class="ab-always">
        <div class="dotrun dotrun--about" aria-hidden="true">
          <div class="dotrun__track">
            <i class="is-dark"></i><i class="is-light"></i>
            <i class="is-dark"></i><i class="is-light"></i>
            <i class="is-dark"></i><i class="is-light"></i>
            <i class="is-dark"></i><i class="is-light"></i>
          </div>
        </div>
        <div class="ab-always__head">
          <h2 class="d106">ALWAYS A<br />COMMUNITY.</h2>
        </div>
      </section>

      <section class="ab-duo">
        <img src="/assets/agenda-2.jpg" alt="Evening campfire circle" />
        <img src="/assets/agenda-1.jpg" alt="Daytime cabin gathering" />
      </section>

      <section class="ab-scheme-full">
        <div class="scheme is-3d" data-scheme="ab-foot">
          <div class="scheme__bar" style="--cb: #f5f0e3; --cf: #000000"></div>
          <div class="scheme__bar" style="--cb: #e9e2c8; --cf: #0d1712"></div>
          <div class="scheme__bar" style="--cb: #dad0a7; --cf: #1c2e22"></div>
          <div class="scheme__bar" style="--cb: #97a180; --cf: #2e4a39"></div>
          <div class="scheme__bar" style="--cb: #3f6b4c; --cf: #f5f0e3"></div>
          <div class="scheme__bar" style="--cb: #2e4a39; --cf: #e9e2c8"></div>
          <div class="scheme__bar" style="--cb: #1c2e22; --cf: #dad0a7"></div>
          <div class="scheme__bar" style="--cb: #0d1712; --cf: #97a180"></div>
          <div class="scheme__bar" style="--cb: #000000; --cf: #f5f0e3"></div>
        </div>
      </section>

      <!-- 8. Full Black Footer matching Video 01:27-01:28 -->
      <footer class="hs-foot">
        <div class="hs-foot__top">
          <div class="hs-foot__credits">
            ${groups.map((grp) => `<p class="hs-foot__names-group">${grp.map((r) => r.name).join(' · ')}</p>`).join('')}
          </div>
          <div class="hs-foot__logo">
            <svg class="chande-mark chande-mark--xl" viewBox="0 0 64 44" aria-hidden="true">
              <path fill="currentColor" d="M0 10h12v24H0V10zm12-10h14v10H12V0zm0 34h14v10H12V34zm14-24h10v8H26v-8zm0 16h10v8H26v-8zm12-16h12v24H38V10zm12-10h14v10H50V0zm0 34h14v10H50V34z"/>
            </svg>
          </div>
        </div>

        <div class="hs-foot__bottom">
          <div class="hs-foot__gl">
            <canvas class="field__gl" data-field="ab-footer" aria-hidden="true"></canvas>
          </div>

          <div class="hs-foot__right">
            <div class="hs-foot__ctas">
              <button type="button" class="hs-foot__cta hs-foot__cta--1" data-modal-open="partner">
                <span class="dots4 is-lime"><i></i><i></i><i></i><i></i></span>
                <span>BECOME A PARTNER</span>
                <span class="hs-foot__arrow" aria-hidden="true">↗</span>
              </button>
              <button type="button" class="hs-foot__cta hs-foot__cta--2" data-modal-open="register">
                <span class="dots4 is-lime"><i></i><i></i><i></i><i></i></span>
                <span>REGISTER FOR THE NEXT EVENT</span>
                <span class="hs-foot__arrow" aria-hidden="true">↗</span>
              </button>
            </div>

            <div class="hs-foot__links">
              <div class="hs-foot__col">
                <span class="mono hs-foot__col-h">[ SOCIAL ]</span>
                <a href="#top" data-scroll-to="top">FACEBOOK</a>
                <a href="#top" data-scroll-to="top">YOUTUBE</a>
                <a href="#top" data-scroll-to="top">INSTAGRAM</a>
                <a href="#top" data-scroll-to="top">LINKEDIN</a>
              </div>
              <div class="hs-foot__col">
                <span class="mono hs-foot__col-h">[ MINGG PATREON ]</span>
                <a href="#top" data-scroll-to="top">PATREON</a>
                <a href="#top" data-scroll-to="top">DISCORD</a>
                <a href="#top" data-scroll-to="top">BEHANCE</a>
              </div>
              <div class="hs-foot__col">
                <span class="mono hs-foot__col-h">[ SITE INDEX ]</span>
                <a href="/" data-route="/">HOME</a>
                <a href="/gallery" data-route="/gallery">GALLERY</a>
                <a href="/about" data-route="/about">ABOUT</a>
              </div>
              <div class="hs-foot__col">
                <span class="mono hs-foot__col-h">[ BACK TO TOP ]</span>
                <a href="#top" data-scroll-to="top">↑ TOP</a>
                <a href="#top" data-scroll-to="top">IG: @CHANDE.CAMP</a>
                <a href="#top" data-scroll-to="top">CONTACT BY EMAIL</a>
              </div>
            </div>

            <div class="hs-foot__bar mono">
              <span>[ CHANDE2026. ALL RIGHTS RESERVED ]</span>
              <span>[ ASK AI ABOUT CHANDE ]</span>
              <span>[ MADE BY LUMEN STU. · DESIGN BY KAIXA ]</span>
            </div>
          </div>
        </div>
      </footer>
    </div>
  `;

  const evImg = container.querySelector('#ab-ev-img');
  const evYear = container.querySelector('#ab-ev-year');
  const evTitle = container.querySelector('#ab-ev-title');
  const evTag = container.querySelector('#ab-ev-tag');
  container.querySelectorAll('[data-ab-ev]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const idx = Number(btn.dataset.abEv || 0);
      const ev = MEMORABLE_EVENTS[idx];
      if (ev && evImg) {
        evImg.src = ev.img;
        evImg.alt = ev.title;
        if (evYear) evYear.textContent = `[ ${ev.year} ]`;
        if (evTitle) evTitle.textContent = ev.title;
        if (evTag) evTag.textContent = `[ ${ev.tag} ]`;
      }
      container.querySelectorAll('[data-ab-ev]').forEach((b, i) => {
        b.classList.toggle('pill-cta--lime', i === idx);
        b.classList.toggle('pill-cta--forest', i !== idx);
      });
    });
  });

  // Key Members Ring Switcher
  let keyIdx = 0;
  const keyImg = container.querySelector('#ab-key-img');
  const keyName = container.querySelector('#ab-key-name');
  const keySub = container.querySelector('#ab-key-sub');
  const setKeyMember = (next) => {
    keyIdx = (next + KEY_MEMBERS.length) % KEY_MEMBERS.length;
    const m = KEY_MEMBERS[keyIdx];
    if (keyImg) keyImg.src = m.img;
    if (keyName) keyName.textContent = m.name;
    if (keySub) keySub.textContent = m.tag;
  };
  container.querySelector('#ab-key-prev')?.addEventListener('click', () => setKeyMember(keyIdx - 1));
  container.querySelector('#ab-key-next')?.addEventListener('click', () => setKeyMember(keyIdx + 1));

  // Re-bind dynamic scroll-to and modal buttons inside mounted /about view
  container.querySelectorAll('[data-modal-open]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const targetBtn = document.querySelector(`.hs-foot [data-modal-open="${btn.dataset.modalOpen}"]`);
      if (targetBtn && targetBtn !== btn) targetBtn.click();
    });
  });

  const stopGlass3D = initGlassMark3D(container.querySelector('#about-glass-mark'));
  onSubContentReady?.();

  return () => {
    stopGlass3D();
  };
}
