import * as THREE from 'three';
import { POSTER_SPECS } from '../data/bootcamp.js';

const OUTRO_COLORS = ['#0B0B0B', '#C8F08A', '#FFFFFF', '#1D4A2B', '#C8F08A', '#5BE83B', '#FDFBF4'];
const MAX_RINGS = 16;

function createPosterTexture(spec, imgEl) {
  const cv = document.createElement('canvas');
  const isStamp = spec.kind === 'stamp';
  cv.width = isStamp ? 540 : 580;
  cv.height = isStamp ? 430 : 760;
  const ctx = cv.getContext('2d');

  ctx.fillStyle = spec.bg;
  ctx.fillRect(0, 0, cv.width, cv.height);

  ctx.strokeStyle = spec.accent;
  ctx.lineWidth = isStamp ? 10 : 8;
  ctx.strokeRect(16, 16, cv.width - 32, cv.height - 32);

  if (isStamp) {
    ctx.fillStyle = spec.fg;
    ctx.font = '700 22px "Geist Mono", monospace';
    ctx.fillText(spec.sub, 36, 62);

    if (imgEl && imgEl.complete && imgEl.naturalWidth > 0) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(36, 84, cv.width - 72, 206);
      ctx.clip();
      const ir = imgEl.naturalWidth / imgEl.naturalHeight;
      const br = (cv.width - 72) / 206;
      const dw = ir > br ? 206 * ir : cv.width - 72;
      const dh = ir > br ? 206 : (cv.width - 72) / ir;
      ctx.drawImage(imgEl, 36 + (cv.width - 72 - dw) * 0.5, 84 + (206 - dh) * 0.5, dw, dh);
      ctx.restore();
    }

    ctx.fillStyle = spec.fg;
    ctx.font = '700 66px "Phudu", sans-serif';
    ctx.fillText(spec.title, 36, cv.height - 44, cv.width - 72);
  } else {
    ctx.fillStyle = spec.fg;
    ctx.font = '700 20px "Geist Mono", monospace';
    ctx.fillText(`[ ARCHIVE ${spec.badge} / 13 ]`, 38, 58);

    if (imgEl && imgEl.complete && imgEl.naturalWidth > 0) {
      const px = 38;
      const py = 82;
      const pw = cv.width - 76;
      const ph = 408;
      ctx.save();
      ctx.beginPath();
      ctx.rect(px, py, pw, ph);
      ctx.clip();
      const imgRatio = imgEl.naturalWidth / imgEl.naturalHeight;
      const boxRatio = pw / ph;
      let dw = pw;
      let dh = ph;
      let dx = px;
      let dy = py;
      if (imgRatio > boxRatio) {
        dw = ph * imgRatio;
        dx = px - (dw - pw) * 0.5;
      } else {
        dh = pw / imgRatio;
        dy = py - (dh - ph) * 0.5;
      }
      ctx.drawImage(imgEl, dx, dy, dw, dh);
      ctx.restore();
      ctx.strokeStyle = spec.fg;
      ctx.lineWidth = 3;
      ctx.strokeRect(px, py, pw, ph);
    }

    ctx.fillStyle = spec.accent;
    ctx.beginPath();
    ctx.roundRect(38, 518, 224, 42, 21);
    ctx.fill();
    ctx.fillStyle = spec.accent === '#0f1513' ? '#68f12b' : '#0f1513';
    ctx.font = '700 18px "Geist Mono", monospace';
    ctx.fillText(spec.sub, 56, 545);

    ctx.fillStyle = spec.fg;
    ctx.font = '700 56px "Phudu", sans-serif';
    const words = spec.title.split(' ');
    let line = '';
    let y = 626;
    for (const w of words) {
      const test = line ? `${line} ${w}` : w;
      if (ctx.measureText(test).width > cv.width - 76) {
        ctx.fillText(line, 38, y);
        line = w;
        y += 56;
      } else {
        line = test;
      }
    }
    if (line) ctx.fillText(line, 38, y);
  }

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function bendGeometry(basePositions, outPositions, curl, halfW, halfH, side) {
  for (let i = 0; i < basePositions.length; i += 3) {
    const x = basePositions[i];
    const y = basePositions[i + 1];
    const nx = x / Math.max(0.5, halfW);
    const ny = y / Math.max(0.5, halfH);
    const innerCorner = Math.max(0, (1 - nx * side) * 0.55) * Math.max(0, (0.75 - ny) * 0.65);
    const outerCorner = Math.max(0, (nx * side + 0.55) * 0.55) * Math.max(0, (ny + 0.55) * 0.55);
    const zBend =
      curl *
      (Math.sin(nx * Math.PI * 0.75) * 0.36 +
        Math.cos(ny * Math.PI * 0.5) * 0.18 +
        innerCorner * 2.0 +
        outerCorner * 0.85);
    outPositions[i] = x;
    outPositions[i + 1] = y;
    outPositions[i + 2] = zBend;
  }
}

let cleanup = null;

function mountDesktop(section, pin) {
  const stackOver = section.closest('.stack-over') || section.parentElement;
  const perSheetVh = 56;
  const totalVh = (POSTER_SPECS.length + 1) * perSheetVh;
  section.style.setProperty('--poster-scroll', `${totalVh}vh`);
  if (stackOver) stackOver.style.setProperty('--agenda-overlap', '70svh');
  section.classList.add('is-sized');

  const canvas = document.createElement('canvas');
  canvas.className = 'hs-poster__gl';
  canvas.setAttribute('aria-hidden', 'true');
  pin.appendChild(canvas);

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      alpha: true,
      antialias: true,
      powerPreference: 'high-performance'
    });
  } catch {
    canvas.remove();
    section.classList.add('is-fallback');
    return () => {};
  }

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.autoClear = false;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 16 / 9, 0.05, 60);
  camera.position.set(0, -4.1, 10.4);
  camera.lookAt(0, 0, 0);

  scene.add(new THREE.AmbientLight(0xfffef8, 1.5));
  const keyLight = new THREE.DirectionalLight(0xfffef8, 1.3);
  keyLight.position.set(5, 7, 11);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(1024, 1024);
  keyLight.shadow.camera.near = 1;
  keyLight.shadow.camera.far = 25;
  keyLight.shadow.camera.left = -9;
  keyLight.shadow.camera.right = 9;
  keyLight.shadow.camera.top = 7;
  keyLight.shadow.camera.bottom = -7;
  keyLight.shadow.radius = 4;
  scene.add(keyLight);

  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(36, 24),
    new THREE.ShadowMaterial({ opacity: 0.18 })
  );
  floor.position.z = -0.3;
  floor.receiveShadow = true;
  scene.add(floor);

  const posters = POSTER_SPECS.map((spec) => {
    const w = (spec.w || 2.8) * 1.02;
    const h = (spec.h || 3.7) * 1.02;
    const geo = new THREE.PlaneGeometry(w, h, 18, 22);
    const basePos = Float32Array.from(geo.attributes.position.array);
    const img = new Image();
    img.src = spec.img;
    const mat = new THREE.MeshStandardMaterial({
      map: createPosterTexture(spec, img),
      roughness: 0.72,
      metalness: 0.02,
      side: THREE.DoubleSide
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    scene.add(mesh);

    img.addEventListener('load', () => {
      mat.map.dispose();
      mat.map = createPosterTexture(spec, img);
      mat.needsUpdate = true;
    });

    return {
      mesh,
      geo,
      basePos,
      halfW: w * 0.5,
      halfH: h * 0.5,
      targetAngle: spec.rot ?? 0,
      targetX: spec.tx ?? 0,
      targetY: spec.ty ?? 0,
      startSide: (spec.tx ?? 0) >= 0 ? 1 : -1
    };
  });

  // Concentric 7-color outro ring shader overlay
  const overlayScene = new THREE.Scene();
  const overlayCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const overlayUniforms = {
    uColors: { value: Array.from({ length: MAX_RINGS }, () => new THREE.Color(0x000000)) },
    uRadii: { value: new Float32Array(MAX_RINGS) },
    uCount: { value: OUTRO_COLORS.length },
    uOrigin: { value: new THREE.Vector2(0.5, 0) },
    uAspect: { value: 16 / 9 },
    uAA: { value: 0.0018 }
  };
  OUTRO_COLORS.forEach((hex, idx) => overlayUniforms.uColors.value[idx].set(hex));

  const overlayQuad = new THREE.Mesh(
    new THREE.PlaneGeometry(2, 2),
    new THREE.ShaderMaterial({
      transparent: true,
      depthTest: false,
      depthWrite: false,
      uniforms: overlayUniforms,
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = vec4(position.xy, 0.0, 1.0);
        }
      `,
      fragmentShader: `
        #define MAX_RINGS ${MAX_RINGS}
        uniform vec3 uColors[MAX_RINGS];
        uniform float uRadii[MAX_RINGS];
        uniform int uCount;
        uniform vec2 uOrigin;
        uniform float uAspect;
        uniform float uAA;
        varying vec2 vUv;
        void main() {
          vec2 p = vec2((vUv.x - uOrigin.x) * uAspect, vUv.y - uOrigin.y);
          float d = length(p);
          vec3 rgb = vec3(0.0);
          float alpha = 0.0;
          for (int i = 0; i < MAX_RINGS; i++) {
            if (i >= uCount) break;
            float r = uRadii[i];
            if (r <= 0.0) continue;
            float a = 1.0 - smoothstep(r - uAA, r + uAA, d);
            rgb = mix(rgb, uColors[i], a);
            alpha = max(alpha, a);
          }
          if (alpha <= 0.002) discard;
          gl_FragColor = vec4(rgb, alpha);
          #include <colorspace_fragment>
        }
      `
    })
  );
  overlayQuad.frustumCulled = false;
  overlayScene.add(overlayQuad);

  section.classList.add('is-live');

  let aspect = 16 / 9;
  const resize = () => {
    const r = pin.getBoundingClientRect();
    if (!r.width || !r.height) return;
    aspect = r.width / r.height;
    renderer.setSize(r.width, r.height, false);
    camera.aspect = aspect;
    camera.updateProjectionMatrix();
    overlayUniforms.uAspect.value = aspect;
    overlayUniforms.uAA.value = 1.4 / Math.max(1, r.height);
  };
  resize();
  const ro = new ResizeObserver(resize);
  ro.observe(pin);

  let pointerX = 0;
  let pointerY = 0;
  const onMove = (e) => {
    pointerX = (e.clientX / Math.max(1, window.innerWidth) - 0.5) * 0.28;
    pointerY = (e.clientY / Math.max(1, window.innerHeight) - 0.5) * 0.2;
  };
  window.addEventListener('pointermove', onMove, { passive: true });

  const pillsEl = document.querySelector('#section-agenda .agenda .pills');
  const datesEl = document.querySelector('#section-agenda .agenda__dates > div');
  const setUnderClip = (el, clipVal) => {
    if (!el) return;
    if (el.dataset.lastClip === clipVal) return;
    el.dataset.lastClip = clipVal;
    el.style.clipPath = clipVal;
  };

  let active = false;
  let rafId = 0;

  const renderFrame = () => {
    rafId = 0;
    if (!section.isConnected) return;

    const headerBar = document.getElementById('topbar')?.offsetHeight || 72;
    const posterScrollPx = Math.max(1, section.offsetHeight - (window.innerHeight - headerBar));
    const stackTop = (stackOver || section).getBoundingClientRect().top;
    const traveled = Math.max(0, headerBar - stackTop + window.innerHeight * 0.35);
    const totalProgress = THREE.MathUtils.clamp(traveled / posterScrollPx, 0, 1.05);

    // 1. Posters drop across 0..0.84 of posterScrollPx
    const sheetPhase = THREE.MathUtils.clamp(totalProgress / 0.84, 0, 1);
    const count = posters.length;
    posters.forEach((p, i) => {
      const start = (i / count) * 0.84;
      const end = start + 0.16;
      const t = THREE.MathUtils.clamp((sheetPhase - start) / (end - start), 0, 1);
      const eased = 1 - Math.pow(1 - t, 3);
      if (t <= 0.001) {
        p.mesh.visible = false;
        return;
      }
      p.mesh.visible = true;
      const flyX = THREE.MathUtils.lerp(p.targetX + p.startSide * 5.2, p.targetX, eased);
      const flyY = THREE.MathUtils.lerp(p.targetY + 4.4, p.targetY, eased);
      const flyZ = THREE.MathUtils.lerp(4.4, i * 0.045, eased);
      p.mesh.position.set(flyX + pointerX * 0.18, flyY - pointerY * 0.14, flyZ);
      p.mesh.rotation.set(
        THREE.MathUtils.lerp(0.62, 0.02, eased) + pointerY * 0.08,
        THREE.MathUtils.lerp(-0.75 * p.startSide, 0, eased) + pointerX * 0.1,
        THREE.MathUtils.lerp(0.4 * p.startSide, p.targetAngle, eased)
      );
      const curl = Math.sin(eased * Math.PI) * 1.65;
      const posAttr = p.geo.attributes.position;
      bendGeometry(p.basePos, posAttr.array, curl, p.halfW, p.halfH, p.startSide);
      posAttr.needsUpdate = true;
      p.geo.computeVertexNormals();
    });

    // 2. Concentric rings outro across 0.78..1.00
    const op = THREE.MathUtils.clamp((totalProgress - 0.78) / 0.22, 0, 1);
    const ox = 0.5;
    const oy = 0;
    const rMax = Math.hypot(0.5 * aspect, 1.0) * 1.06;
    const stag = 0.05;
    const span = Math.max(0.05, 1 - 0.14 - (OUTRO_COLORS.length - 1) * stag);
    for (let i = 0; i < OUTRO_COLORS.length; i++) {
      const local = op <= 0 ? 0 : THREE.MathUtils.clamp((op - i * stag) / span, 0, 1);
      overlayUniforms.uRadii.value[i] = local * rMax;
    }

    // Clip Agenda top tags & dates to the innermost #FDFBF4 cream ring while expanding
    if (op <= 0) {
      setUnderClip(pillsEl, 'circle(0px at 50% 100%)');
      setUnderClip(datesEl, 'circle(0px at 50% 100%)');
    } else {
      const innerLocal = THREE.MathUtils.clamp((op - (OUTRO_COLORS.length - 1) * stag) / span, 0, 1);
      if (innerLocal >= 1) {
        setUnderClip(pillsEl, '');
        setUnderClip(datesEl, '');
      } else {
        const pinRect = pin.getBoundingClientRect();
        const rPx = innerLocal * rMax * pinRect.height;
        const rx = pinRect.left + ox * pinRect.width;
        const ry = pinRect.top + (1 - oy) * pinRect.height;
        [pillsEl, datesEl].forEach((el) => {
          if (!el) return;
          const b = el.getBoundingClientRect();
          setUnderClip(el, `circle(${rPx.toFixed(1)}px at ${(rx - b.left).toFixed(1)}px ${(ry - b.top).toFixed(1)}px)`);
        });
      }
    }

    renderer.clear();
    renderer.render(scene, camera);
    if (op > 0.001) {
      renderer.render(overlayScene, overlayCam);
    }

    if (active) rafId = requestAnimationFrame(renderFrame);
  };

  const io = new IntersectionObserver(
    (entries) => {
      active = Boolean(entries[0]?.isIntersecting);
      if (active && !rafId) rafId = requestAnimationFrame(renderFrame);
    },
    { rootMargin: '250px' }
  );
  io.observe(stackOver || section);
  rafId = requestAnimationFrame(renderFrame);

  return () => {
    io.disconnect();
    ro.disconnect();
    cancelAnimationFrame(rafId);
    window.removeEventListener('pointermove', onMove);
    canvas.remove();
    section.classList.remove('is-live', 'is-sized');
    section.style.removeProperty('--poster-scroll');
    setUnderClip(pillsEl, '');
    setUnderClip(datesEl, '');
    posters.forEach((p) => {
      p.geo.dispose();
      p.mesh.material.map?.dispose();
      p.mesh.material.dispose();
    });
    renderer.dispose();
  };
}

function mountMobile(section) {
  if (section.querySelector('.hs-poster__m')) return () => {};
  const box = document.createElement('div');
  box.className = 'hs-poster__m';
  const mobPositions = [
    { mx: 16, my: 34, mw: 196, mr: -5 },
    { mx: 164, my: 82, mw: 194, mr: 4 },
    { mx: 24, my: 304, mw: 184, mr: -6 },
    { mx: 188, my: 346, mw: 168, mr: 7 },
    { mx: 42, my: 564, mw: 224, mr: -3 },
    { mx: 152, my: 760, mw: 196, mr: 5 },
    { mx: 18, my: 980, mw: 190, mr: -4 },
    { mx: 176, my: 1086, mw: 182, mr: 6 }
  ];
  POSTER_SPECS.slice(0, mobPositions.length).forEach((spec, i) => {
    const pos = mobPositions[i];
    const im = document.createElement('img');
    im.className = 'poster__m';
    im.src = spec.img;
    im.alt = spec.title;
    im.loading = 'lazy';
    im.style.setProperty('--mx', String(pos.mx));
    im.style.setProperty('--my', String(pos.my));
    im.style.setProperty('--mw', String(pos.mw));
    im.style.setProperty('--mr', String(pos.mr));
    box.appendChild(im);
  });
  section.appendChild(box);
  section.classList.add('is-m');
  return () => {
    box.remove();
    section.classList.remove('is-m');
  };
}

const mobMQ = window.matchMedia('(max-width: 899px)');

export function refreshPosterStack() {
  cleanup?.();
  cleanup = null;
  const section = document.querySelector('[data-poster-stack]');
  const pin = section?.querySelector('[data-poster-pin]');
  if (!section || !pin) return;
  cleanup = mobMQ.matches ? mountMobile(section) : mountDesktop(section, pin);
}

export function initPosterStack() {
  refreshPosterStack();
  mobMQ.addEventListener?.('change', refreshPosterStack);
}
