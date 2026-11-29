import * as THREE from 'three';

const C_BLACK = new THREE.Color('#070b09');
const C_DARK = new THREE.Color('#132d1c');
const C_FOREST = new THREE.Color('#216c3a');
const C_LIME = new THREE.Color('#5ee626');
const C_WHITE = new THREE.Color('#f4f6ee');

function createBevelGeometry() {
  const s = 0.445;
  const r = 0.065;
  const shape = new THREE.Shape();
  shape.moveTo(-s + r, -s);
  shape.lineTo(s - r, -s);
  shape.quadraticCurveTo(s, -s, s, -s + r);
  shape.lineTo(s, s - r);
  shape.quadraticCurveTo(s, s, s - r, s);
  shape.lineTo(-s + r, s);
  shape.quadraticCurveTo(-s, s, -s, s - r);
  shape.lineTo(-s, -s + r);
  shape.quadraticCurveTo(-s, -s, -s + r, -s);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.78,
    bevelEnabled: true,
    bevelSegments: 3,
    steps: 1,
    bevelSize: 0.085,
    bevelThickness: 0.14
  });
  geo.center();
  return geo;
}

const SHARED_GEO = createBevelGeometry();

function createCubeScene(cols, rows) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#070b09');

  const halfW = cols * 0.5;
  const halfH = rows * 0.5;
  const camera = new THREE.OrthographicCamera(-halfW, halfW, halfH, -halfH, 0.1, 40);
  camera.position.set(0, 0, 15);

  const ambient = new THREE.AmbientLight(0xffffff, 1.0);
  scene.add(ambient);

  const key = new THREE.DirectionalLight(0xffffff, 1.65);
  key.position.set(3.5, 7.5, 13);
  scene.add(key);

  const rim = new THREE.DirectionalLight(0x68f12b, 0.65);
  rim.position.set(-6, -5, 8);
  scene.add(rim);

  const mat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.28,
    metalness: 0.08
  });

  const count = cols * rows;
  const mesh = new THREE.InstancedMesh(SHARED_GEO, mat, count);
  scene.add(mesh);

  const dummy = new THREE.Object3D();
  const color = new THREE.Color();

  return {
    scene,
    camera,
    mesh,
    cols,
    rows,
    resizeFrustum(width, height) {
      const aspect = Math.max(0.1, width / Math.max(1, height));
      const gridAspect = cols / rows;
      let viewW = cols;
      let viewH = rows;
      if (aspect > gridAspect) {
        viewH = cols / aspect;
      } else {
        viewW = rows * aspect;
      }
      camera.left = -viewW * 0.5;
      camera.right = viewW * 0.5;
      camera.top = viewH * 0.5;
      camera.bottom = -viewH * 0.5;
      camera.updateProjectionMatrix();
    },
    update(time, localMouseX, localMouseY, hasHover) {
      let idx = 0;
      const aspect = cols / Math.max(1, rows);

      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const nx = c / Math.max(1, cols - 1);
          const ny = r / Math.max(1, rows - 1);
          const x = c - (cols - 1) * 0.5;
          const y = (rows - 1) * 0.5 - r;

          // Smooth broad diagonal & organic cushion waves matching reference video
          const waveA = Math.sin(ny * 7.2 - time * 1.1 + Math.sin(nx * 3.8 + time * 0.4) * 1.15);
          const waveB = Math.cos(nx * 4.6 - ny * 3.4 + time * 0.72);
          let v = THREE.MathUtils.clamp((waveA * 0.56 + waveB * 0.44 + 1) * 0.5, 0, 1);

          // Crisp 4-pointed cross / starburst pointer effect aligned to grid axes
          const mx = hasHover ? localMouseX : 0.35 + Math.sin(time * 0.45) * 0.18;
          const my = hasHover ? localMouseY : 0.48 + Math.cos(time * 0.38) * 0.16;
          const dx = Math.abs(nx - mx) * aspect;
          const dy = Math.abs(ny - my);
          const rad = Math.hypot(dx, dy);
          const arm = Math.min(dx, dy);
          const diamond = dx + dy;

          if (rad < 0.75) {
            const falloff = Math.max(0, 1 - rad / 0.75);
            const inCross = arm < 0.13 && rad < 0.48;
            const inCore = diamond < 0.18;
            if (inCore || inCross) {
              // Deep black/dark recessed cross arms
              const crossMask = Math.max(
                inCore ? 1 - diamond / 0.18 : 0,
                inCross ? (1 - arm / 0.13) * (1 - rad / 0.48) : 0
              );
              v = THREE.MathUtils.lerp(v, 0.02, Math.min(1, crossMask * 1.35));
            } else {
              // Bright raised white/lime starburst halo framing the cross (Video 00:37-00:42)
              const rimRing = Math.exp(-Math.pow((rad - 0.28) * 5.0, 2)) * falloff;
              v = Math.min(1, v + rimRing * 0.92);
            }
          }

          dummy.position.set(x, y, v * 1.55);
          dummy.rotation.set((v - 0.5) * 0.34, (v - 0.5) * 0.38, 0);
          const s = 0.91 + v * 0.08;
          dummy.scale.set(s, s, 0.85 + v * 0.75);
          dummy.updateMatrix();
          mesh.setMatrixAt(idx, dummy.matrix);

          if (v < 0.18) {
            color.copy(C_BLACK);
          } else if (v < 0.38) {
            color.lerpColors(C_DARK, C_FOREST, (v - 0.18) / 0.2);
          } else if (v < 0.66) {
            color.lerpColors(C_FOREST, C_LIME, (v - 0.38) / 0.28);
          } else if (v < 0.84) {
            color.copy(C_LIME);
          } else {
            color.lerpColors(C_LIME, C_WHITE, (v - 0.84) / 0.16);
          }

          mesh.setColorAt(idx, color);
          idx++;
        }
      }

      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    }
  };
}

let refreshTargetsFn = () => {};

export function refreshCubeFields() {
  refreshTargetsFn();
}

export function initCubeFields() {
  let canvases = Array.from(document.querySelectorAll('.field__gl'));
  if (!canvases.length) return;

  const heroCanvas = canvases.find((c) => c.dataset.field === 'hero');
  let sharedTargets = canvases.filter((c) => c !== heroCanvas);

  let clientX = window.innerWidth * 0.35;
  let clientY = window.innerHeight * 0.45;
  let hasMoved = false;
  window.addEventListener(
    'pointermove',
    (e) => {
      clientX = e.clientX;
      clientY = e.clientY;
      hasMoved = true;
    },
    { passive: true }
  );

  let heroCtrl = null;
  if (heroCanvas) {
    const renderer = new THREE.WebGLRenderer({
      canvas: heroCanvas,
      antialias: true,
      powerPreference: 'high-performance'
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
    // Larger bold 3D beveled cubes (~3.8 cubes across 1 portrait card)
    const core = createCubeScene(32, 18);

    const resizeHero = () => {
      const rect = heroCanvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      renderer.setSize(rect.width, rect.height, false);
      core.resizeFrustum(rect.width, rect.height);
    };
    resizeHero();
    window.addEventListener('resize', resizeHero);
    heroCtrl = { renderer, core, canvas: heroCanvas };
  }

  const offscreen = document.createElement('canvas');
  const sharedRenderer = new THREE.WebGLRenderer({
    canvas: offscreen,
    antialias: true,
    powerPreference: 'high-performance'
  });

  const sceneCache = new Map();
  const getSceneFor = (cols, rows) => {
    const key = `${cols}x${rows}`;
    let core = sceneCache.get(key);
    if (!core) {
      core = createCubeScene(cols, rows);
      sceneCache.set(key, core);
    }
    return core;
  };

  const visibleSet = new Set();
  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) visibleSet.add(entry.target);
        else visibleSet.delete(entry.target);
      });
    },
    { rootMargin: '250px' }
  );

  refreshTargetsFn = () => {
    io.disconnect();
    visibleSet.clear();
    canvases = Array.from(document.querySelectorAll('.field__gl'));
    sharedTargets = canvases.filter((c) => c !== heroCanvas);
    canvases.forEach((c) => io.observe(c));
  };
  canvases.forEach((c) => io.observe(c));

  const start = performance.now();
  function tick(now) {
    const t = Math.max(0, (now - start) * 0.001);

    if (heroCtrl && visibleSet.has(heroCtrl.canvas)) {
      const rect = heroCtrl.canvas.getBoundingClientRect();
      const inside =
        hasMoved &&
        clientX >= rect.left &&
        clientX <= rect.right &&
        clientY >= rect.top &&
        clientY <= rect.bottom;
      const lx = rect.width ? THREE.MathUtils.clamp((clientX - rect.left) / rect.width, 0, 1) : 0.35;
      const ly = rect.height ? THREE.MathUtils.clamp((clientY - rect.top) / rect.height, 0, 1) : 0.45;
      heroCtrl.core.update(t, lx, ly, inside);
      heroCtrl.renderer.render(heroCtrl.core.scene, heroCtrl.core.camera);
    }

    let renderedCount = 0;
    for (const target of sharedTargets) {
      if (!visibleSet.has(target)) continue;
      const rect = target.getBoundingClientRect();
      if (rect.width < 2 || rect.height < 2) continue;

      const w = Math.round(rect.width);
      const h = Math.round(rect.height);
      const isStrip = rect.height < 160;
      const cubePx = isStrip ? 46 : 74;
      const cols = Math.min(24, Math.max(5, Math.round(w / cubePx)));
      const rows = Math.min(16, Math.max(2, Math.round(h / cubePx)));

      const core = getSceneFor(cols, rows);
      const rw = Math.min(960, Math.max(120, w));
      const rh = Math.min(720, Math.max(60, h));
      if (offscreen.width !== rw || offscreen.height !== rh) {
        sharedRenderer.setSize(rw, rh, false);
      }
      core.resizeFrustum(rw, rh);

      const inside =
        hasMoved &&
        clientX >= rect.left &&
        clientX <= rect.right &&
        clientY >= rect.top &&
        clientY <= rect.bottom;
      const lx = THREE.MathUtils.clamp((clientX - rect.left) / rect.width, 0, 1);
      const ly = THREE.MathUtils.clamp((clientY - rect.top) / rect.height, 0, 1);

      core.update(t + renderedCount * 0.7, lx, ly, inside);
      sharedRenderer.render(core.scene, core.camera);

      if (target.width !== w || target.height !== h) {
        target.width = w;
        target.height = h;
      }
      const ctx = target.getContext('2d');
      if (ctx) {
        ctx.drawImage(offscreen, 0, 0, rw, rh, 0, 0, w, h);
      }
      renderedCount++;
    }

    requestAnimationFrame(tick);
  }

  requestAnimationFrame(tick);
}
