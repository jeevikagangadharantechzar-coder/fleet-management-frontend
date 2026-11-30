/*
 * One shared Three.js engine for the whole app session.
 *
 * A single WebGL canvas, scene, material and environment map are created once
 * and reused: the intro and the background spinner render through it, and the
 * canvas simply moves between hosts (intro overlay → login → dashboard), so
 * page changes never rebuild the scene or recompile shaders and the spinner
 * never stops.
 *
 * Modes
 *  - "intro":   square brackets: closed nest → open chain → pull/push cross →
 *               cross back → close → spin away. Calls onDone at the end.
 *  - "spinner": nested square rings appear and rotate on different axes, forever.
 *
 * Performance: shaders are compiled before the first frame; resolution steps
 * down on slow devices (it never freezes); rendering pauses in hidden tabs.
 * Reduced motion: no intro, and the spinner turns slowly without pointer tilt.
 */

// Brackets: size, orientation (⊔ = 0, ⊓ = π), closed nest position, open chain position
const BRACKETS = [
  { size: 3.0, rotZ: Math.PI, closed: [-0.35, 0.35, -0.5], open: [-1.9, 1.35, -1.0] },
  { size: 2.1, rotZ: Math.PI, closed: [-0.15, 0.2, -0.15], open: [-0.95, 0.68, -0.4] },
  { size: 1.2, rotZ: Math.PI / 2, closed: [0, 0, 0.1], open: [0, 0, 0.1] },
  { size: 2.1, rotZ: 0, closed: [0.15, -0.2, 0.35], open: [0.95, -0.68, 0.6] },
  { size: 3.0, rotZ: 0, closed: [0.35, -0.35, 0.6], open: [1.9, -1.35, 1.1] },
];

// Spinner rings: size, rotation speeds about x / y / z (rad/s)
const RINGS = [
  { size: 3.2, speed: [0, 0.55, 0.12] },
  { size: 2.45, speed: [0.75, 0, -0.1] },
  { size: 1.75, speed: [0, -0.95, 0.2] },
  { size: 1.05, speed: [1.2, 0.4, 0] },
];

// Intro timeline (seconds)
const T = { fly: 1.3, open: 1.7, cross: 3.0, back: 4.1, close: 5.2, vanish: 6.0 };
export const INTRO_LENGTH = 6.8;

// Resolution ladder for slow devices (device pixel ratio caps)
const DPR_STEPS = [1.75, 1.25, 1, 0.8, 0.65];

const clamp01 = (x) => Math.min(Math.max(x, 0), 1);
// Smootherstep: zero velocity and acceleration at both ends – silky starts/stops
const ease = (x) => {
  const c = clamp01(x);
  return c * c * c * (c * (c * 6 - 15) + 10);
};
const easeOutBack = (x) => {
  const c = clamp01(x);
  const k = 1.5;
  return 1 + (k + 1) * Math.pow(c - 1, 3) + k * Math.pow(c - 1, 2);
};
const lerp = (a, b, k) => a + (b - a) * k;

function bracketShape(THREE, s, t, r) {
  const h = s / 2;
  const ri = Math.max(r - t * 0.6, 0.02);
  const sh = new THREE.Shape();
  sh.moveTo(-h, h);
  sh.lineTo(-h, -h + r);
  sh.quadraticCurveTo(-h, -h, -h + r, -h);
  sh.lineTo(h - r, -h);
  sh.quadraticCurveTo(h, -h, h, -h + r);
  sh.lineTo(h, h);
  sh.lineTo(h - t, h);
  sh.lineTo(h - t, -h + t + ri);
  sh.quadraticCurveTo(h - t, -h + t, h - t - ri, -h + t);
  sh.lineTo(-h + t + ri, -h + t);
  sh.quadraticCurveTo(-h + t, -h + t, -h + t, -h + t + ri);
  sh.lineTo(-h + t, h);
  sh.lineTo(-h, h);
  return sh;
}

function roundedSquare(path, h, r) {
  path.moveTo(-h + r, -h);
  path.lineTo(h - r, -h);
  path.quadraticCurveTo(h, -h, h, -h + r);
  path.lineTo(h, h - r);
  path.quadraticCurveTo(h, h, h - r, h);
  path.lineTo(-h + r, h);
  path.quadraticCurveTo(-h, h, -h, h - r);
  path.lineTo(-h, -h + r);
  path.quadraticCurveTo(-h, -h, -h + r, -h);
  return path;
}

function ringShape(THREE, s, t) {
  const h = s / 2;
  const sh = roundedSquare(new THREE.Shape(), h, t * 0.9);
  sh.holes.push(roundedSquare(new THREE.Path(), h - t, Math.max(t * 0.3, 0.02)));
  return sh;
}

async function createEngine() {
  const [THREE, { RoomEnvironment }] = await Promise.all([
    import('three'),
    import('three/addons/environments/RoomEnvironment.js'),
  ]);

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  } catch {
    return null; // no WebGL – the CSS background layers still render
  }
  let dprStep = DPR_STEPS.findIndex((cap) => cap <= (window.devicePixelRatio || 1));
  if (dprStep < 0) dprStep = DPR_STEPS.length - 1;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, DPR_STEPS[dprStep]));
  renderer.setClearColor(0x000000, 0);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  const canvas = renderer.domElement;
  canvas.style.width = '100%';
  canvas.style.height = '100%';
  canvas.style.display = 'block';

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 100);
  camera.position.set(0, 0, 13);

  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  pmrem.dispose();

  scene.add(new THREE.AmbientLight(0x3040ff, 0.12));
  const key = new THREE.DirectionalLight(0x9fb4ff, 1.2);
  key.position.set(-4, 6, 6);
  const violet = new THREE.PointLight(0xa855f7, 90, 30);
  violet.position.set(5, 2, 4);
  const cyan = new THREE.PointLight(0x22d3ee, 70, 30);
  cyan.position.set(-5, -4, 3);
  scene.add(key, violet, cyan);

  const material = new THREE.MeshPhysicalMaterial({
    color: 0x3346f2,
    metalness: 0.7,
    roughness: 0.2,
    clearcoat: 1,
    clearcoatRoughness: 0.1,
    iridescence: 1,
    iridescenceIOR: 1.7,
    iridescenceThicknessRange: [250, 950],
    envMapIntensity: 1.1,
  });

  const build = (list, shapeOf) => {
    const group = new THREE.Group();
    const meshes = list.map((p, i) => {
      const t = Math.max(p.size * 0.19, 0.24); // chunky, square cross-section
      const geo = new THREE.ExtrudeGeometry(shapeOf(p.size, t), {
        depth: t * 1.2,
        bevelEnabled: true,
        bevelThickness: 0.05,
        bevelSize: 0.05,
        bevelSegments: 3,
        curveSegments: 8,
      });
      geo.center();
      const mesh = new THREE.Mesh(geo, material);
      mesh.userData = { ...p, index: i };
      group.add(mesh);
      return mesh;
    });
    return { group, meshes };
  };
  const brackets = build(BRACKETS, (s, t) => bracketShape(THREE, s, t, t * 0.9));
  const rings = build(RINGS, (s, t) => ringShape(THREE, s, t));

  // Product-shot angle like the reference: top and left faces visible
  const rig = new THREE.Group();
  rig.rotation.set(0.38, 0.5, 0.04);
  rig.add(brackets.group, rings.group);
  scene.add(rig);

  // ---------------------------------------------------------------- state
  let host = null;
  let mode = 'spinner';
  let reduce = false;
  let onDone = null;
  let modeTime = 0; // time since the current mode started
  let spinTime = 0; // spinner clock – keeps running across page changes
  let frame = 0;
  let last = 0;
  let baseScale = 1;
  const pointer = { x: 0, y: 0 };
  const tilt = { x: 0, y: 0 };

  const layout = () => {
    if (!host) return;
    const w = host.clientWidth || window.innerWidth;
    const h = host.clientHeight || window.innerHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    const wide = w > 1024;
    if (mode === 'intro') {
      rig.position.set(0, 0.35, 0);
      baseScale = wide ? 0.82 : 0.55;
    } else {
      // Spinner: right of centre on wide screens (frames the login card), centred on narrow ones
      rig.position.set(wide ? 2.7 : 0, wide ? -0.1 : 0.4, 0);
      baseScale = wide ? 1.35 : 0.75;
    }
  };
  const resizeObserver = new ResizeObserver(layout);
  window.addEventListener(
    'pointermove',
    (e) => {
      if (e.pointerType !== 'mouse') return;
      pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
      pointer.y = (e.clientY / window.innerHeight) * 2 - 1;
    },
    { passive: true },
  );

  const lights = (time) => {
    const k = reduce ? 0 : 1;
    tilt.x += (pointer.y * 0.25 * k - tilt.x) * 0.04;
    tilt.y += (pointer.x * 0.35 * k - tilt.y) * 0.04;
    violet.position.x = Math.cos(time * 0.4) * 6;
    violet.position.y = Math.sin(time * 0.3) * 3;
    cyan.position.x = Math.cos(time * 0.4 + Math.PI) * 6;
  };

  // ---- Intro: closed → open → pull/push cross → back → close → spin away
  const poseIntro = (time) => {
    const fly = time / T.fly;
    const open = ease((time - T.open) / 0.9) * (1 - ease((time - T.close) / 0.8));
    const cross = ease((time - T.cross) / 1.0) * (1 - ease((time - T.back) / 1.0));
    const vanish = ease((time - T.vanish) / 0.8);

    brackets.meshes.forEach((mesh) => {
      const d = mesh.userData;
      const i = d.index;
      const o = ease(open * 1.3 - Math.abs(i - 2) * 0.08); // outer pieces lead
      // Cross: each piece slides to the mirrored side of the chain;
      // ⊓ pieces are pushed back, ⊔ pieces pulled forward, so they pass.
      const side = i < 2 ? -1 : i > 2 ? 1 : 0;
      const c = ease(cross * 1.25 - Math.abs(i - 2) * 0.06);
      const ox = lerp(d.closed[0], d.open[0], o);
      const oy = lerp(d.closed[1], d.open[1], o);
      const oz = lerp(d.closed[2], d.open[2], o);
      const x = lerp(ox, -ox, c);
      const y = lerp(oy, -oy, c);
      const z = oz + side * Math.sin(c * Math.PI) * 1.3;

      const k = easeOutBack(fly * 1.5 - i * 0.15);
      const ki = ease(fly * 1.5 - i * 0.15);
      mesh.position.set(x * k, y * k + (1 - ki) * 2.5, z + (1 - ki) * -14);
      const twist = Math.sin(o * Math.PI) * 0.25 * (i % 2 ? -1 : 1);
      mesh.rotation.x = (1 - ki) * 2.4 + twist * 0.5 + side * Math.sin(c * Math.PI) * 0.35;
      mesh.rotation.y = (1 - ki) * -1.8 + twist + (i === 2 ? 0 : c * Math.PI * (i % 2 ? 1 : -1));
      mesh.rotation.z = d.rotZ + (1 - ki) * 1.2;
      mesh.scale.setScalar(Math.max((0.2 + 0.8 * ki) * (1 - vanish), 0.001));
    });

    lights(time);
    const g = brackets.group;
    g.rotation.set(tilt.x * 0.5, tilt.y * 0.5 + Math.sin(time * 0.6) * 0.06 + vanish * vanish * Math.PI * 2, 0);
    g.position.y = Math.sin(time * 0.8) * 0.08;
    rig.scale.setScalar(baseScale * (0.94 + 0.06 * ease(time / T.vanish)));
  };

  // ---- Spinner: rings pop in one by one, then rotate on different axes forever
  const poseSpinner = (appearTime, time) => {
    rings.meshes.forEach((mesh) => {
      const d = mesh.userData;
      mesh.scale.setScalar(Math.max(easeOutBack(appearTime / 1.1 - d.index * 0.18), 0.001));
      mesh.rotation.set(time * d.speed[0], time * d.speed[1], time * d.speed[2] + d.index * 0.4);
    });
    lights(time);
    const g = rings.group;
    g.rotation.set(tilt.x, tilt.y, time * 0.15);
    g.position.y = Math.sin(time * 0.8) * 0.12;
    rig.scale.setScalar(baseScale);
  };

  // ---- Adaptive resolution (never freezes)
  let winTime = 0;
  let winFrames = 0;
  let winSlow = 0;
  const adapt = (dt) => {
    winTime += dt;
    winFrames += 1;
    if (dt > 0.03) winSlow += 1;
    if (winTime < 2) return;
    if (winSlow / winFrames > 0.4 && dprStep < DPR_STEPS.length - 1) {
      dprStep += 1;
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, DPR_STEPS[dprStep]));
      layout();
    }
    winTime = 0;
    winFrames = 0;
    winSlow = 0;
  };

  let spinnerShownAt = null; // spinTime when the rings first appeared
  const render = (dt) => {
    if (mode === 'intro') {
      modeTime += dt;
      poseIntro(modeTime);
      if (modeTime >= INTRO_LENGTH && onDone) {
        const cb = onDone;
        onDone = null;
        cb();
      }
    } else {
      spinTime += dt * (reduce ? 0.35 : 1); // reduced motion: slow, gentle rotation
      if (spinnerShownAt === null) spinnerShownAt = spinTime;
      poseSpinner(reduce ? 99 : spinTime - spinnerShownAt, spinTime);
    }
    renderer.render(scene, camera);
  };

  // While the page is scrolling, draw the spinner at half rate so the browser
  // has the GPU for the scroll itself (motion continues, nothing jumps).
  let scrollingUntil = 0;
  let skip = false;
  window.addEventListener('scroll', () => { scrollingUntil = performance.now() + 160; }, { passive: true, capture: true });

  const loop = (now) => {
    frame = requestAnimationFrame(loop);
    const scrolling = mode !== 'intro' && now < scrollingUntil;
    if (scrolling) {
      skip = !skip;
      if (skip) return; // `last` is kept, so the next frame's dt covers this one
    }
    const dt = Math.min((now - last) / 1000 || 0, 0.1); // cap long gaps (tab switches, hitches)
    last = now;
    render(dt);
    if (!scrolling) adapt(dt); // half-rate frames are not "slow" frames
  };
  const start = () => {
    cancelAnimationFrame(frame);
    if (!host || document.hidden) return;
    last = performance.now();
    frame = requestAnimationFrame(loop);
  };
  document.addEventListener('visibilitychange', start);

  // Compile every shader up front so the first animated frames don't hitch
  brackets.group.visible = true;
  rings.group.visible = true;
  try {
    await renderer.compileAsync(scene, camera);
  } catch {
    /* older drivers – compiles on first render instead */
  }

  return {
    attach(nextHost, options) {
      if (options.mode !== mode && options.mode === 'intro') modeTime = 0;
      mode = options.mode;
      reduce = !!options.reduce;
      onDone = options.onDone || null;
      brackets.group.visible = mode === 'intro';
      rings.group.visible = mode === 'spinner';
      if (host) resizeObserver.unobserve(host);
      host = nextHost;
      host.appendChild(canvas);
      resizeObserver.observe(host);
      layout();
      render(0);
      start();
    },
    detach(prevHost) {
      if (host !== prevHost) return; // already moved to another host
      resizeObserver.unobserve(host);
      canvas.remove();
      host = null;
      cancelAnimationFrame(frame);
    },
  };
}

let enginePromise = null;
export function getSculptureEngine() {
  if (!enginePromise) enginePromise = createEngine().catch(() => null);
  return enginePromise;
}
