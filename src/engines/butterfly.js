import * as THREE from 'three';

function createWingTexture() {
  const cv = document.createElement('canvas');
  cv.width = 512;
  cv.height = 512;
  const ctx = cv.getContext('2d');

  ctx.clearRect(0, 0, 512, 512);

  // Botanical pale-sage / cream-olive gradient matching natural wing in video
  const grad = ctx.createRadialGradient(45, 255, 10, 260, 245, 360);
  grad.addColorStop(0, '#5a6e44');
  grad.addColorStop(0.28, '#95a87a');
  grad.addColorStop(0.58, '#c5cfa3');
  grad.addColorStop(0.84, '#d9dec0');
  grad.addColorStop(0.94, '#566447');
  grad.addColorStop(1, '#262d20');

  ctx.fillStyle = grad;
  ctx.beginPath();
  // Forewing + scalloped hindwing silhouette
  ctx.moveTo(32, 232);
  ctx.bezierCurveTo(95, 45, 355, 16, 466, 105);
  ctx.bezierCurveTo(506, 148, 488, 252, 398, 286);
  ctx.bezierCurveTo(458, 326, 424, 422, 326, 462);
  ctx.bezierCurveTo(232, 496, 134, 458, 72, 368);
  ctx.bezierCurveTo(46, 330, 34, 290, 32, 232);
  ctx.closePath();
  ctx.fill();

  // Organic dark wingtip shading on upper corner
  const tipGrad = ctx.createRadialGradient(450, 110, 10, 445, 115, 130);
  tipGrad.addColorStop(0, 'rgba(32, 38, 26, 0.85)');
  tipGrad.addColorStop(0.55, 'rgba(54, 66, 44, 0.45)');
  tipGrad.addColorStop(1, 'rgba(54, 66, 44, 0)');
  ctx.save();
  ctx.clip();
  ctx.fillStyle = tipGrad;
  ctx.fillRect(0, 0, 512, 512);

  // Delicate branching botanical wing veins
  ctx.strokeStyle = 'rgba(38, 46, 30, 0.42)';
  ctx.lineWidth = 3;
  const veins = [
    [40, 238, 240, 110, 448, 108],
    [40, 244, 255, 165, 462, 162],
    [40, 250, 245, 222, 438, 226],
    [40, 258, 220, 272, 378, 278],
    [40, 268, 225, 336, 385, 366],
    [40, 276, 188, 376, 315, 445],
    [40, 284, 132, 380, 210, 456]
  ];
  for (const [x1, y1, cx, cy, x2, y2] of veins) {
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.quadraticCurveTo(cx, cy, x2, y2);
    ctx.stroke();
  }

  // Soft natural wing mottling & subtle rim
  const spots = [
    [340, 155, 9, 0.25],
    [372, 198, 7, 0.22],
    [295, 295, 11, 0.18],
    [325, 375, 8, 0.22],
    [440, 132, 5, 0.45]
  ];
  for (const [sx, sy, sr, alpha] of spots) {
    ctx.fillStyle = `rgba(38, 46, 30, ${alpha})`;
    ctx.beginPath();
    ctx.ellipse(sx, sy, sr * 1.2, sr * 0.85, 0.4, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.strokeStyle = 'rgba(28, 34, 24, 0.72)';
  ctx.lineWidth = 10;
  ctx.stroke();
  ctx.restore();

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createWingGeometry() {
  const shape = new THREE.Shape();
  shape.moveTo(0, 0.08);
  shape.bezierCurveTo(0.35, 1.38, 1.82, 1.52, 2.28, 0.88);
  shape.bezierCurveTo(2.48, 0.46, 2.22, -0.08, 1.72, -0.26);
  shape.bezierCurveTo(2.05, -0.62, 1.82, -1.35, 1.08, -1.48);
  shape.bezierCurveTo(0.45, -1.58, 0.12, -0.92, 0, -0.28);
  shape.closePath();

  const geo = new THREE.ShapeGeometry(shape, 24);
  const pos = geo.attributes.position;
  const uvs = new Float32Array(pos.count * 2);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    uvs[i * 2] = THREE.MathUtils.clamp(x / 2.45, 0, 1);
    uvs[i * 2 + 1] = THREE.MathUtils.clamp((y + 1.6) / 3.15, 0, 1);
  }
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  return geo;
}

const WAYPOINTS = [
  { selector: '#section-intro', x: 0.74, y: 0.28 },
  { selector: '#section-story', x: 0.22, y: 0.34 },
  { selector: '#section-scheme', x: 0.82, y: 0.28 },
  { selector: '.hs-strip', x: 0.22, y: 0.65 },
  { selector: '#section-land', x: 0.78, y: 0.36 },
  { selector: '#section-about', x: 0.53, y: 0.26 },
  { selector: '#section-poster', x: 0.38, y: 0.26 },
  { selector: '#section-agenda', x: 0.22, y: 0.24 },
  { selector: '#section-wall', x: 0.76, y: 0.35 },
  { selector: '#section-quote', x: 0.52, y: 0.55 },
  { selector: '.hs-colors', x: 0.45, y: 0.32 },
  { selector: '#section-foot', x: 0.72, y: 0.34 }
];

let currentRoute = '/';

export function setButterflyRoute(route) {
  currentRoute = route || '/';
}

export function initButterfly() {
  const canvas = document.getElementById('flyer-canvas');
  if (!canvas) return;

  const renderer = new THREE.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: true,
    powerPreference: 'high-performance'
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(512, 512, false);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 30);
  camera.position.set(0, 3.8, 12.8);
  camera.lookAt(0, 0, 0);

  scene.add(new THREE.AmbientLight(0xfffef8, 1.55));
  const dir = new THREE.DirectionalLight(0xffffff, 1.25);
  dir.position.set(3, 6, 4);
  scene.add(dir);

  const root = new THREE.Group();
  scene.add(root);

  // Segmented slender body + head + curved antennae
  const bodyMat = new THREE.MeshStandardMaterial({ color: 0x161b14, roughness: 0.58 });
  const thorax = new THREE.Mesh(new THREE.CapsuleGeometry(0.065, 0.44, 6, 12), bodyMat);
  thorax.rotation.x = Math.PI * 0.5;
  thorax.position.z = -0.14;
  const abdomen = new THREE.Mesh(new THREE.CapsuleGeometry(0.048, 0.58, 6, 12), bodyMat);
  abdomen.rotation.x = Math.PI * 0.52;
  abdomen.position.set(0, -0.04, 0.34);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.085, 10, 10), bodyMat);
  head.position.set(0, 0.03, -0.45);
  root.add(thorax, abdomen, head);

  const antGeo = new THREE.CylinderGeometry(0.008, 0.011, 0.62, 6);
  const antL = new THREE.Mesh(antGeo, bodyMat);
  antL.position.set(-0.12, 0.22, -0.68);
  antL.rotation.set(-0.92, 0, 0.34);
  const antR = new THREE.Mesh(antGeo, bodyMat);
  antR.position.set(0.12, 0.22, -0.68);
  antR.rotation.set(-0.92, 0, -0.34);
  root.add(antL, antR);

  // Wings
  const wingTex = createWingTexture();
  const wingGeo = createWingGeometry();
  const wingMat = new THREE.MeshStandardMaterial({
    map: wingTex,
    transparent: true,
    alphaTest: 0.08,
    roughness: 0.48,
    side: THREE.DoubleSide
  });

  const rightPivot = new THREE.Group();
  const rightWing = new THREE.Mesh(wingGeo, wingMat);
  rightWing.rotation.x = -Math.PI * 0.5;
  rightPivot.add(rightWing);

  const leftPivot = new THREE.Group();
  const leftWing = new THREE.Mesh(wingGeo, wingMat);
  leftWing.rotation.x = -Math.PI * 0.5;
  leftWing.scale.x = -1;
  leftPivot.add(leftWing);

  root.add(rightPivot, leftPivot);

  // Soft cast shadow underneath
  const shCv = document.createElement('canvas');
  shCv.width = 128;
  shCv.height = 128;
  const sctx = shCv.getContext('2d');
  const sg = sctx.createRadialGradient(64, 64, 6, 64, 64, 58);
  sg.addColorStop(0, 'rgba(15, 21, 19, 0.22)');
  sg.addColorStop(1, 'rgba(15, 21, 19, 0)');
  sctx.fillStyle = sg;
  sctx.fillRect(0, 0, 128, 128);
  const shadowMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(3.0, 2.4),
    new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(shCv), transparent: true, depthWrite: false })
  );
  shadowMesh.rotation.x = -Math.PI * 0.5;
  shadowMesh.position.set(0.35, -1.25, 0.45);
  scene.add(shadowMesh);

  let pointerX = -9999;
  let pointerY = -9999;
  window.addEventListener(
    'pointermove',
    (e) => {
      pointerX = e.clientX;
      pointerY = e.clientY;
    },
    { passive: true }
  );

  const shouldShow = () => {
    if (currentRoute === '/gallery') return true;
    if (currentRoute === '/about') return window.scrollY > window.innerHeight * 0.42;
    const aboutEl = document.getElementById('section-about');
    if (aboutEl) {
      return aboutEl.getBoundingClientRect().top < window.innerHeight * 0.72;
    }
    const heroEl = document.getElementById('section-hero');
    const heroH = heroEl ? heroEl.offsetHeight : 760;
    return window.scrollY > heroH * 2.2;
  };

  const resolveAnchor = () => {
    if (currentRoute === '/gallery') {
      return { x: 0.72, y: 0.44 };
    }
    if (currentRoute === '/about') {
      return { x: 0.78, y: 0.34 };
    }
    const midY = window.scrollY + window.innerHeight * 0.45;
    let active = WAYPOINTS[0];
    for (const wp of WAYPOINTS) {
      const el = document.querySelector(wp.selector);
      if (!el) continue;
      const top = el.getBoundingClientRect().top + window.scrollY;
      if (midY >= top) active = wp;
    }
    return active;
  };

  const halfW = () => (canvas.offsetWidth || 512) * 0.5;
  const halfH = () => (canvas.offsetHeight || 512) * 0.5;

  let curX = window.innerWidth * 0.14;
  let curY = window.innerHeight * 0.46;
  let pokeVx = 0;
  let pokeVy = 0;
  let wasVisible = false;
  let spawnStart = 0;
  let spawnedFromCircle = false;
  const start = performance.now();

  const getLeftCirclePos = (hw, hh) => {
    const portal =
      document.querySelector('.hs-about .circle[data-creature="butterfly"]') ||
      document.querySelector('.hs-about .circle') ||
      document.querySelector('.ab-circles .circle');
    if (portal && portal.getClientRects().length) {
      const r = portal.getBoundingClientRect();
      return { x: r.left + r.width * 0.5 - hw, y: r.top + r.height * 0.5 - hh };
    }
    return { x: window.innerWidth * 0.14 - hw, y: window.innerHeight * 0.46 - hh };
  };

  function tick(now) {
    const visible = shouldShow();
    const hw = halfW();
    const hh = halfH();

    if (visible && !wasVisible) {
      if (currentRoute === '/' && !spawnedFromCircle) {
        const org = getLeftCirclePos(hw, hh);
        curX = org.x;
        curY = org.y;
        spawnStart = now;
        spawnedFromCircle = true;
      } else {
        curX = window.innerWidth + 120;
        curY = window.innerHeight * 0.16;
      }
    }
    wasVisible = visible;
    canvas.classList.toggle('is-visible', visible);

    if (visible) {
      const t = Math.max(0, (now - start) * 0.001);
      const wp = resolveAnchor();

      const spawnElapsed = spawnStart ? Math.min(1, (now - spawnStart) / 950) : 1;
      const spawnEase = 1 - Math.pow(1 - spawnElapsed, 3);
      root.scale.setScalar(spawnStart ? 0.16 + 0.84 * spawnEase : 1);

      const wanderScale = window.innerWidth <= 900 ? 0.45 : 1;
      const wanderX = (Math.sin(t * 0.95) * 64 + Math.cos(t * 0.55) * 32) * wanderScale;
      const wanderY = (Math.cos(t * 1.25) * 40 + Math.sin(t * 0.72) * 22) * wanderScale;

      const flyCenterX = curX + hw;
      const flyCenterY = curY + hh;
      const pdx = flyCenterX - pointerX;
      const pdy = flyCenterY - pointerY;
      const pdist = Math.hypot(pdx, pdy);
      if (pdist < 105 && pdist > 1) {
        const push = (1 - pdist / 105) * 8.5;
        pokeVx += (pdx / pdist) * push;
        pokeVy += (pdy / pdist) * push;
      }
      pokeVx *= 0.92;
      pokeVy *= 0.92;

      const arcLift = spawnStart && spawnElapsed < 1 ? Math.sin(spawnElapsed * Math.PI) * -90 : 0;
      const destX = window.innerWidth * wp.x - hw + wanderX + pokeVx;
      const destY = window.innerHeight * wp.y - hh + wanderY + pokeVy + arcLift;

      const lerpRate = spawnStart && spawnElapsed < 1 ? 0.068 : 0.05;
      const dx = destX - curX;
      const dy = destY - curY;
      curX += dx * lerpRate;
      curY += dy * lerpRate;

      const speedBoost = 1 + Math.min(1.6, Math.hypot(pokeVx, pokeVy) * 0.045) + (spawnStart && spawnElapsed < 1 ? 0.45 : 0);
      const flap = Math.sin(t * 11.2 * speedBoost) * 0.78 + 0.16;
      rightPivot.rotation.z = flap;
      leftPivot.rotation.z = -flap;
      shadowMesh.scale.setScalar(0.84 + Math.cos(t * 11.2 * speedBoost) * 0.12);

      root.rotation.y = THREE.MathUtils.clamp(-dx * 0.018, -0.85, 0.85) + Math.sin(t * 0.85) * 0.22;
      root.rotation.x = THREE.MathUtils.clamp(dy * 0.01, -0.45, 0.45) + 0.28;
      root.rotation.z = THREE.MathUtils.clamp(-dx * 0.01, -0.4, 0.4);
      root.position.y = Math.sin(t * 5.2) * 0.11;

      canvas.style.transform = `translate3d(${curX.toFixed(1)}px, ${curY.toFixed(1)}px, 0)`;
      renderer.render(scene, camera);
    }

    requestAnimationFrame(tick);
  }

  requestAnimationFrame(tick);
}
