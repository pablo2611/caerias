import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { CSS3DObject, CSS3DRenderer } from 'three/addons/renderers/CSS3DRenderer.js';
const U = 100, FOV = 24, lerp = THREE.MathUtils.lerp;
const clamp01 = (x) => Math.min(1, Math.max(0, x)), ease = (t) => t * t * (3 - 2 * t);
const rounded = (w, h, r) => { const s = new THREE.Shape(), x = w / 2, y = h / 2, P = Math.PI; s.moveTo(x, y - r); s.absarc(x - r, y - r, r, 0, P / 2); s.absarc(-x + r, y - r, r, P / 2, P); s.absarc(-x + r, -y + r, r, P, 1.5 * P); s.absarc(x - r, -y + r, r, 1.5 * P, 2 * P); return new THREE.ShapeGeometry(s, 12); };
// [lure, x, y, z, size] around the phone
const LURES = [['envelope', 232, 150, -80, 1], ['heart', -300, -90, -120, .95], ['coin', 318, -60, -160, 1], ['gift', -235, 190, -200, .85], ['badge', 262, -250, -230, 1]];

export async function createScene(stage, canvas, cssRoot, screen, { reduced }) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true }); renderer.setClearAlpha(0); renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  const css = new CSS3DRenderer({ element: cssRoot }), scene = new THREE.Scene(), cssScene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(FOV, 1, 50, 9000);
  scene.add(new THREE.HemisphereLight('#ffffff', '#5a6fd8', 2.4)); const key = new THREE.DirectionalLight('#fff', 3); key.position.set(-400, 700, 900); scene.add(key); const rim = new THREE.DirectionalLight('#9db4ff', 2); rim.position.set(600, -200, 300); scene.add(rim);
  const { scene: lib } = await new GLTFLoader().loadAsync(new URL(document.documentElement.lang === 'en' ? '../bait.glb' : './bait.glb', document.baseURI).href);
  const get = (n) => lib.getObjectByName(n), line = new THREE.MeshBasicMaterial({ color: '#dfe6ff' }), cord = (h) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, h, 6), line); m.position.y = h / 2; return m; };
  const phone = new THREE.Group(), body = get('phone'); body.scale.setScalar(U); phone.add(body);
  const bezel = new THREE.Mesh(rounded(314, 638, 45), new THREE.MeshBasicMaterial({ color: '#0c1026' })); bezel.position.z = 16.6;
  // Transparent hole: the real HTML screen sits behind the canvas, so 3D objects can pass in front of it
  const hole = new THREE.Mesh(rounded(300, 624, 38), new THREE.MeshBasicMaterial({ color: 0, opacity: 0, blending: THREE.NoBlending })); hole.position.z = 17.4; phone.add(bezel, hole); scene.add(phone);
  const scr = new CSS3DObject(screen); scr.matrixAutoUpdate = false; cssScene.add(scr); const off = new THREE.Matrix4().makeTranslation(0, 0, 17);
  const hook = new THREE.Group(), hm = get('hook'); hm.scale.setScalar(U); hm.rotation.y = Math.PI; // barb points away from the text
  hook.add(hm); const c1 = cord(2600); c1.position.y += 175; hook.add(c1); const bob = get('bobber'); bob.scale.setScalar(62); bob.position.y = 300; hook.add(bob); scene.add(hook);
  const lures = LURES.map(([n, x, y, z, s], i) => { const g = new THREE.Group(), m = get(n); m.scale.setScalar(U * .8 * s); m.position.y = -40; const c = cord(2600); g.add(m, c); scene.add(g); return { g, m, n, x, y, z, i, pop: 0 }; });

  let w = 0, h = 0, mode = 'idle', risk = 0, t0 = 0, time = 0, px = 0, py = 0, active = null; const pos = { x: null, y: 0, s: 1 }, hk = { x: null, y: 0 };
  addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') { px = e.clientX / innerWidth - .5; py = e.clientY / innerHeight - .5; } });
  function place(top) { // where the phone rests, in world pixels
    const mobile = w < 900;
    if (!mobile) return { x: w * .215, y: -6, s: Math.min(1, (h - 70) / 650) };
    const s = Math.min(1, w / 350, Math.max(.72, (h - top - 14) / 650)); return { x: 0, y: h / 2 - top - 325 * s, s };
  }
  let top = 200;
  function render(dt) {
    const cw = stage.clientWidth, ch = stage.clientHeight;
    if (cw !== w || ch !== h) { w = cw; h = ch; renderer.setSize(w, h, false); css.setSize(w, h); cam.aspect = w / h; cam.position.z = h / 2 / Math.tan(FOV * Math.PI / 360); cam.updateProjectionMatrix(); }
    time += dt; const k = reduced ? 1 : Math.min(1, dt * 5), to = place(top), mob = w < 900; if (pos.x === null) Object.assign(pos, to);
    for (const p of ['x', 'y', 's']) pos[p] = lerp(pos[p], to[p], k);
    const s = pos.s, topY = pos.y + 325 * s, sway = reduced ? 0 : Math.sin(time * .8) * .012, t = reduced ? 9 : time - t0;
    let y = pos.y, rz = sway, hx = pos.x + (mob ? 92 : 84) * s, hy = topY + (mob ? 48 : 78) * s;
    if (mode === 'idle' && mob) hy = h / 2 + 260; // keep the intro text clear
    if (mode === 'risk') hy = topY - [-30, 25, 70][Math.min(2, risk)] * s;
    if (mode === 'safe') hy = h / 2 + 260;
    if (mode === 'fell') {
      const grab = ease(clamp01(t / .3)), up = ease(clamp01((t - .3) / .55)), back = ease(clamp01((t - .95) / .8)), lift = (h + 200) * (up - back);
      const swing = t > .95 ? Math.sin((t - .95) * 4.2) * Math.exp(-(t - .95) * 1.1) * .16 : up * .22;
      y = pos.y + lift; rz = swing * grab - .035 * back; hx = lerp(hx, pos.x, grab); hy = y + 325 * s + lerp(70, 22, grab) * s;
      hk.x = hx; hk.y = hy;
    } else { if (hk.x === null) { hk.x = hx; hk.y = h / 2 + 300; } const q = reduced ? 1 : Math.min(1, dt * (mode === 'safe' ? 7 : 3)); hk.x = lerp(hk.x, hx, q); hk.y = lerp(hk.y, hy, q); }
    phone.position.set(pos.x, y, 0); phone.scale.setScalar(s);
    const calm = mode === 'risk' ? .35 : 1; phone.rotation.set(mob || reduced ? 0 : py * .16 * calm, mob || reduced ? 0 : (px * .3 - .1) * calm, rz);
    hook.position.set(hk.x, hk.y, 55 * s); hook.scale.setScalar(s * .9); hook.rotation.z = reduced ? 0 : Math.sin(time * 1.3) * .05; hook.rotation.y = -.25 + (reduced ? 0 : Math.sin(time * .6) * .3);
    lures.forEach((l) => { l.g.visible = !mob; l.pop = lerp(l.pop, active === l.n ? 1 : 0, k); l.g.position.set(pos.x + l.x * Math.min(1.15, w / 1400), l.y * Math.min(1, h / 760) + (reduced ? 0 : Math.sin(time * .7 + l.i * 2) * 9), l.z); l.g.scale.setScalar(1 + l.pop * .45); l.g.rotation.z = reduced ? 0 : Math.sin(time * .9 + l.i) * .012; l.m.rotation.y = Math.sin(time * .5 * (reduced ? 0 : 1) + l.i * 1.4) * .6; });
    phone.updateMatrixWorld(); scr.matrix.multiplyMatrices(phone.matrixWorld, off); scr.matrixWorldNeedsUpdate = true;
    renderer.render(scene, cam); css.render(cssScene, cam);
  }
  return { render, set(m, o = {}) { mode = m; risk = o.risk ?? risk; active = o.bait ?? null; t0 = time; }, top(v) { top = v; } };
}
