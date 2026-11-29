import * as THREE from 'three';
import { POSTER_SPECS } from '../data/bootcamp.js';

function createPosterTexture(spec, index, imgEl) {
  const cv = document.createElement('canvas');
  const isStamp = spec.kind === 'stamp';
  cv.width = isStamp ? 520 : 560;
  cv.height = isStamp ? 420 : 740;
  const ctx = cv.getContext('2d');

  ctx.fillStyle = spec.bg;
  ctx.fillRect(0, 0, cv.width, cv.height);

  ctx.strokeStyle = spec.accent;
  ctx.lineWidth = isStamp ? 10 : 8;
  ctx.strokeRect(16, 16, cv.width - 32, cv.height - 32);

  if (isStamp) {
    // Bold graphic sticker/stamp card layout
    ctx.fillStyle = spec.fg;
    ctx.font = '700 22px "Geist Mono", monospace';
    ctx.fillText(spec.sub, 36, 62);

    if (imgEl && imgEl.complete && imgEl.naturalWidth > 0) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(36, 84, cv.width - 72, 200);
      ctx.clip();
      const ir = imgEl.naturalWidth / imgEl.naturalHeight;
      const br = (cv.width - 72) / 200;
      const dw = ir > br ? 200 * ir : cv.width - 72;
      const dh = ir > br ? 200 : (cv.width - 72) / ir;
      ctx.drawImage(imgEl, 36 + (cv.width - 72 - dw) * 0.5, 84 + (200 - dh) * 0.5, dw, dh);
      ctx.restore();
    }

    ctx.fillStyle = spec.fg;
    ctx.font = '700 66px "Phudu", sans-serif';
    ctx.fillText(spec.title, 36, cv.height - 46, cv.width - 72);
  } else {
    // Archival poster layout
    ctx.fillStyle = spec.fg;
    ctx.font = '700 20px "Geist Mono", monospace';
    ctx.fillText(`[ ARCHIVE ${spec.badge} / 13 ]`, 38, 58);

    if (imgEl && imgEl.complete && imgEl.naturalWidth > 0) {
      const px = 38;
      const py = 82;
      const pw = cv.width - 76;
      const ph = 395;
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
    ctx.roundRect(38, 506, 210, 42, 21);
    ctx.fill();
    ctx.fillStyle = spec.accent === '#0f1513' ? '#68f12b' : '#0f1513';
    ctx.font = '700 18px "Geist Mono", monospace';
    ctx.fillText(spec.sub, 56, 533);

    ctx.fillStyle = spec.fg;
    ctx.font = '700 56px "Phudu", sans-serif';
    const words = spec.title.split(' ');
    let line = '';
    let y = 612;
    for (const w of words) {
      const test = line ? `${line} ${w}` : w;
      if (ctx.measureText(test).width > cv.width - 76) {
        ctx.fillText(line, 38, y);
        line = w;
        y += 54;
      } else {
        line = test;
      }
    }
    if (line) ctx.fillText(line, 38, y);
  }

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return { tex, cv };
}

function bendGeometry(basePositions, outPositions, curl, halfW, halfH, side) {
  for (let i = 0; i < basePositions.length; i += 3) {
    const x = basePositions[i];
    const y = basePositions[i + 1];
    const nx = x / Math.max(0.5, halfW);
    const ny = y / Math.max(0.5, halfH);
    // Dramatic bottom-left / incoming-edge paper curl like Video 00:45-00:47
    const innerCorner = Math.max(0, (1 - nx * side) * 0.55) * Math.max(0, (0.75 - ny) * 0.65);
    const outerCorner = Math.max(0, (nx * side + 0.55) * 0.55) * Math.max(0, (ny + 0.55) * 0.55);
    const zBend =
      curl *
      (Math.sin(nx * Math.PI * 0.75) * 0.38 +
        Math.cos(ny * Math.PI * 0.5) * 0.18 +
        innerCorner * 2.1 +
        outerCorner * 0.9);
    outPositions[i] = x;
    outPositions[i + 1] = y;
    outPositions[i + 2] = zBend;
  }
}

export function initPosterStack() {
  const section = document.getElementById('section-poster');
  const canvas = document.getElementById('poster-canvas');
  if (!section || !canvas) return;

  const renderer = new THREE.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: true,
    powerPreference: 'high-performance'
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(36, 16 / 9, 0.1, 60);
  camera.position.set(0, 0, 12.2);

  scene.add(new THREE.AmbientLight(0xfffef8, 1.45));

  const keyLight = new THREE.DirectionalLight(0xfffef8, 1.35);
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
    new THREE.PlaneGeometry(34, 22),
    new THREE.ShadowMaterial({ opacity: 0.2 })
  );
  floor.position.z = -0.35;
  floor.receiveShadow = true;
  scene.add(floor);

  const posters = POSTER_SPECS.map((spec, i) => {
    const w = spec.w || 2.8;
    const h = spec.h || 3.7;
    const geo = new THREE.PlaneGeometry(w, h, 18, 22);
    const basePos = Float32Array.from(geo.attributes.position.array);

    const img = new Image();
    img.src = spec.img;
    const { tex } = createPosterTexture(spec, i, img);

    const mat = new THREE.MeshStandardMaterial({
      map: tex,
      roughness: 0.68,
      metalness: 0.02,
      side: THREE.DoubleSide
    });

    const mesh = new THREE.Mesh(geo, mat);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    scene.add(mesh);

    img.addEventListener('load', () => {
      const updated = createPosterTexture(spec, i, img);
      mat.map.dispose();
      mat.map = updated.tex;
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

  function resize() {
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    renderer.setSize(rect.width, rect.height, false);
    camera.aspect = rect.width / rect.height;
    camera.position.z = camera.aspect < 1 ? Math.min(25, 12.2 / Math.max(0.5, camera.aspect * 0.85)) : 12.2;
    camera.updateProjectionMatrix();
  }
  resize();
  window.addEventListener('resize', resize);

  let active = false;
  const io = new IntersectionObserver(
    (entries) => {
      active = entries[0]?.isIntersecting ?? false;
    },
    { rootMargin: '250px' }
  );
  io.observe(section);

  let pointerX = 0;
  let pointerY = 0;
  window.addEventListener(
    'pointermove',
    (e) => {
      pointerX = (e.clientX / Math.max(1, window.innerWidth) - 0.5) * 0.35;
      pointerY = (e.clientY / Math.max(1, window.innerHeight) - 0.5) * 0.25;
    },
    { passive: true }
  );

  function render() {
    if (active) {
      const rect = section.getBoundingClientRect();
      const scrollable = Math.max(1, section.offsetHeight - window.innerHeight);
      const progress = THREE.MathUtils.clamp(-rect.top / scrollable, 0, 1);
      const count = posters.length;

      posters.forEach((p, i) => {
        const start = (i / count) * 0.82;
        const end = start + 0.18;
        const t = THREE.MathUtils.clamp((progress - start) / (end - start), 0, 1);
        const eased = 1 - Math.pow(1 - t, 3);

        if (t <= 0.001) {
          p.mesh.visible = false;
          return;
        }
        p.mesh.visible = true;

        const spreadFactor = window.innerWidth <= 900 ? 0.45 : 1;
        const tx = p.targetX * spreadFactor;
        const ty = p.targetY * spreadFactor;

        const flyX = THREE.MathUtils.lerp(tx + p.startSide * 5.2, tx, eased);
        const flyY = THREE.MathUtils.lerp(ty + 4.4, ty, eased);
        const flyZ = THREE.MathUtils.lerp(4.6, i * 0.045, eased);

        p.mesh.position.set(flyX + pointerX * 0.22, flyY - pointerY * 0.16, flyZ);
        p.mesh.rotation.set(
          THREE.MathUtils.lerp(0.62, 0.02, eased) + pointerY * 0.1,
          THREE.MathUtils.lerp(-0.78 * p.startSide, 0, eased) + pointerX * 0.12,
          THREE.MathUtils.lerp(0.42 * p.startSide, p.targetAngle, eased)
        );

        const curl = Math.sin(eased * Math.PI) * 1.65;
        const posAttr = p.geo.attributes.position;
        bendGeometry(p.basePos, posAttr.array, curl, p.halfW, p.halfH, p.startSide);
        posAttr.needsUpdate = true;
        p.geo.computeVertexNormals();
      });

      renderer.render(scene, camera);
    }

    requestAnimationFrame(render);
  }

  requestAnimationFrame(render);
}
