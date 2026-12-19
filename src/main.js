import { person, projects, experience } from './content.js';
import '@fontsource/baloo-thambi-2/latin-800.css';
import '@fontsource/baloo-thambi-2/tamil-800.css';
import '@fontsource/mukta-malar/latin-400.css';
import '@fontsource/mukta-malar/latin-700.css';
import './style.css';
import * as THREE from 'three';
import { createPhysics, STEP } from './core/physics.js';
import { Vehicle } from './core/vehicle.js';
import { createInput } from './core/input.js';
import { createAudio } from './core/audio.js';
import { createRace, formatTime } from './core/race.js';
import { G, day } from './render/env.js';
import { ground, water, kolamFloor, props, setReveal } from './render/materials.js';
import { Builder } from './render/builder.js';
import { createParticles, createTracks, createPost } from './render/effects.js';
import { createFoliage, createGrass } from './world/foliage.js';
import { createKit } from './world/kit.js';
import { BUILD } from './world/worlds.js';
import { createCar, PAINTS } from './world/car.js';
import { SIZE, SEG, WATER, ZONES, CAM_YAW, WORLD, MAPS } from './world/layout.js';
import { heights, height, clamp, lerp, smooth, roadDistance } from './world/terrain.js';
import { createUI } from './ui/ui.js';

const $ = (s) => document.querySelector(s);
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const breathe = () => new Promise((r) => setTimeout(r, 0)); // keep the loader animating between heavy steps

const audio = createAudio(), ui = createUI({ audio });
boot().catch((err) => { // no WebGL or WASM: the resume still works as a page
  console.error(err); document.body.classList.remove('loading'); document.body.classList.add('playing');
  ui.h.state = () => ({ sound: false, high: false, x: 0, z: 0, yaw: 0, style: 'rally', paint: 'blue' }); ui.show('resume'); ui.toast('3D is not available here', 'Here is everything as text instead.');
});

async function boot() {
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(26, 1, 1, WORLD.space ? 800 : 400);
  const renderer = new THREE.WebGLRenderer({ canvas: $('#scene'), antialias: true, powerPreference: 'high-performance' });
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.setClearColor('#0b1c22');
  await Promise.all(['800 40px "Baloo Thambi 2"', '400 20px "Mukta Malar"', '700 20px "Mukta Malar"'].map((f) => document.fonts.load(f, 'Aடீ')));
  const physics = await createPhysics(); await breathe();

  // ---- world
  const terrain = new THREE.PlaneGeometry(SIZE, SIZE, SEG, SEG).rotateX(-Math.PI / 2), tp = terrain.attributes.position;
  for (let i = 0; i < tp.count; i++) tp.setY(i, heights[i]);
  terrain.computeVertexNormals();
  const land = new THREE.Mesh(terrain, ground); land.receiveShadow = land.castShadow = true; scene.add(land);
  if (!WORLD.space) { const sea = new THREE.Mesh(new THREE.PlaneGeometry(700, 700).rotateX(-Math.PI / 2), water); sea.position.y = WATER; sea.receiveShadow = true; sea.renderOrder = 3; scene.add(sea);
  const bed = new THREE.Mesh(new THREE.PlaneGeometry(700, 700).rotateX(-Math.PI / 2), ground); bed.position.y = -5.2; scene.add(bed); }
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(220, 220).rotateX(-Math.PI / 2), kolamFloor); floor.position.set(0, 0.015, 12); floor.renderOrder = 5; scene.add(floor);
  await breathe();

  const spots = [], foliage = createFoliage(scene, physics);
  const kit = createKit({ scene, physics, foliage, hotspot: (h) => spots.push(h) });
  const particles = kit.particles = createParticles(scene); for (const z of BUILD[WORLD.id]) { z(kit); await breathe(); }
  for (const p of WORLD.portals) kit.portal(p.x, p.z, p.to); foliage.build(); await breathe();

  const home = ZONES[0].spawn, vehicle = new Vehicle(physics.world, home), car = createCar(scene), grass = createGrass(scene, WORLD.grass || 1), tracks = createTracks(scene);
  const race = createRace({ scene, physics, vehicle, ui, audio, particles, onFinish(time, record, best) {
    ui.toast(record ? `New best: ${formatTime(time)}` : `Lap time: ${formatTime(time)}`, record ? 'Saved on this device.' : `Your best is ${formatTime(best)}.`, 'win'); audio.chime(); ui.unlock('lap'); if (time < WORLD.race.fast) ui.unlock('fast');
  } });
  spots.push(race.hotspot); kit.finish(); if (!WORLD.grass) grass.mesh.visible = false;

  const sun = new THREE.DirectionalLight('#fff', 1), SUN = new THREE.Vector3(-0.4, 0.82, 0.72).normalize(), R = 36;
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0008; sun.shadow.normalBias = 0.05; sun.shadow.radius = 2.2;
  Object.assign(sun.shadow.camera, { left: -R, right: R, top: R, bottom: -R, near: 1, far: 150 }); scene.add(sun, sun.target);
  const post = createPost(renderer, scene, camera);

  // ---- hotspots: a ring on the ground, a floating marker and a label
  const hotLayer = $('#hotspots');
  for (const h of spots) {
    h.y = height(h.x, h.z); const b = new Builder();
    b.add(new THREE.RingGeometry(1.5, 1.72, 40).rotateX(-Math.PI / 2), '#fff6e6', 0, 0.05, 0, { glow: 1 }); h.ring = b.mesh(); h.ring.castShadow = false; h.ring.position.set(h.x, h.y, h.z);
    b.add(new THREE.OctahedronGeometry(0.34), ['#f59a12', '#ffd24a'], 0, 0, 0, { glow: 1.4, s: [1, 1.5, 1] }); h.gem = b.mesh(); h.gem.position.set(h.x, h.y + 2, h.z); scene.add(h.ring, h.gem);
    h.el = document.createElement('div'); h.el.className = 'hotspot'; h.el.innerHTML = `<button tabindex="-1">${h.title}<span>${h.action}</span></button>`; h.el.firstChild.onclick = () => use(h); hotLayer.append(h.el);
  }
  let active = null;
  function use(h) {
    if (!h || ui.open || race.state !== 'idle') return;
    if (h.id === 'race') { race.start(); return; }
    if (h.id.startsWith('go-')) { switchWorld(h.id.slice(3)); return; }
    if (h.run) { h.run(); return; }
    if (h.id === 'tea') { vehicle.turbo = 25; ui.unlock('tea'); audio.chime(); ui.toast('Strong tea', 'Extra speed for 25 seconds.'); particles.confetti(vehicle.p0.x, vehicle.p0.y, vehicle.p0.z); return; }
    ui.show(h.id);
  }

  // ---- input
  const input = createInput({ stick: $('#stick'), buttons: document.querySelectorAll('[data-touch]') });
  let playing = false, high = true, dpr = 1, sound = localStorage.getItem('yogeshwaran-sound') !== 'off';
  const toggleSound = () => { sound = !sound; localStorage.setItem('yogeshwaran-sound', sound ? 'on' : 'off'); audio.start(sound); ui.sound(sound); };
  function travel(id) {
    const z = ZONES.find((q) => q.id === id), [x, zz, yaw] = z.spawn; race.stop(); playing || start();
    vehicle.place(x, height(x, zz) + 3.4, zz, yaw); focus.set(x, height(x, zz), zz); snap = true; drop = true;
  }
  function respawn() { const p = vehicle.body.translation(); let best = ZONES[0], d = 1e9; for (const z of ZONES) { const q = Math.hypot(z.spawn[0] - p.x, z.spawn[1] - p.z); if (q < d) { d = q; best = z; } } if (race.state === 'run') { const g = race.gates[(race.gates.indexOf(race.next) + race.gates.length - 1) % race.gates.length]; vehicle.place(g.x, height(g.x, g.z) + 1.2, g.z, g.yaw); return; } travel(best.id); }
  const visited = new Set(JSON.parse(localStorage.getItem('yogeshwaran-worlds') || '[]'));
  /** Close the circle around the car, then load the other map, which opens it again. */
  const leave = () => { if (!next) return; const q = next === 'island' ? location.pathname : `?map=${next}`; next = ''; location.href = q; };
  addEventListener('pageshow', (e) => { if (e.persisted) location.reload(); }); // Back button: do not show the closed circle
  function switchWorld(id) {
    if (closing >= 0 || !MAPS[id]) return; if (id === WORLD.id) { ui.close(); return; } race.stop(); ui.close(true); input.enabled = false; playing || audio.start(sound); audio.leave(); ui.place(MAPS[id].name);
    closing = 0; next = id; setTimeout(leave, 2600); try { sessionStorage.setItem('yogeshwaran-quality', JSON.stringify({ high, adapt })); } catch { /* private mode */ } const p = car.group.position; G.uRevealC.value.set(p.x, p.z); floor.position.set(p.x, p.y - 0.8, p.z); scene.add(floor); G.uReveal.value = 90; setReveal(true); try { sessionStorage.setItem('yogeshwaran-go', id); } catch { /* private mode */ }
  }
  let closing = -1, next = '', drop = false, portalWait = 2;
  const honk = () => { if (!playing) return; audio.honk(); const p = vehicle.body.translation(); if (kit.movers?.some((m) => m.body && Math.hypot(m.x - p.x, m.z - p.z) < 16)) { audio.honk(1.22, 0.35); ui.unlock('traffic'); } if (kit.cheer(p.x, p.z)) { audio.cheer(); ui.unlock('cheer'); } };
  input.on('jump', () => { if (playing && !ui.open && !race.locked && vehicle.jump()) { audio.jump(); const p = vehicle.p0; for (let i = 0; i < 8; i++) particles.dust(p.x, p.y - 0.6, p.z, 1.4); } })
    .on('interact', () => (playing ? use(active) : !ui.open && document.body.classList.contains('ready') && start())).on('honk', honk).on('mute', toggleSound)
    .on('respawn', () => playing && !ui.open && respawn()).on('map', () => playing && (ui.open === 'map' ? ui.close() : ui.show('map')))
    .on('garage', () => playing && race.state === 'idle' && (ui.open === 'garage' ? ui.close() : ui.show('garage')))
    .on('escape', () => { if (ui.open) ui.close(); else if (race.state !== 'idle') race.stop(); else if (playing) ui.show('menu'); });
  const read = new Set();
  Object.assign(ui.h, {
    state: () => { const p = vehicle.body.translation(), f = vehicle.axis(0, 0, 1); return { sound, high, x: p.x, z: p.z, yaw: Math.atan2(f.x, f.z), style: car.style, paint: car.paint }; },
    travel, world: switchWorld, car(style, paint) { car.set(style || car.style, paint || car.paint); audio.swap(); ui.unlock('garage'); const p = vehicle.p0; particles.ring(p.x, p.y - 0.8, p.z, PAINTS[car.paint][2]); }, mute: toggleSound, respawn: () => { ui.close(); respawn(); }, reset: () => { physics.reset(); ui.close(); ui.toast('Good as new', 'Everything is back in its place.'); },
    quality: () => setQuality(!high), time: () => { day.t = (day.t + 0.17) % 1; },
    onOpen(id) { input.enabled = false; read.add(id); if (experience.every((job) => read.has(job.id))) ui.unlock('career'); if (projects.every((project) => read.has(project.id))) ui.unlock('projects'); if (id === 'contact') ui.unlock('contact'); if (id === 'garage') { orbit = cam.yawT; cam.zoomT = Math.min(1, cam.zoomT); } },
    onClose(id) { if (id === 'garage') cam.yawT = cam.yaw = CAM_YAW + Math.atan2(Math.sin(cam.yaw - CAM_YAW), Math.cos(cam.yaw - CAM_YAW)); input.enabled = playing; }, onUnlock() { if (playing) particles.confetti(vehicle.p0.x, vehicle.p0.y + 0.5, vehicle.p0.z); },
  });
  kit.hooks.levelup = () => ui.unlock('levelup'); kit.hooks.unlock = (id) => ui.unlock(id); kit.hooks.audio = audio; kit.hooks.ui = ui; kit.hooks.blast = (x, z, dt) => { const p = vehicle.body.translation(), dx = p.x - x, dz = p.z - z, d = Math.hypot(dx, dz); if (d < 11) vehicle.body.applyImpulse({ x: (dx / d) * 160 * dt, y: 60 * dt, z: (dz / d) * 160 * dt }, true); }; kit.hooks.shake = (v) => { if (!calm) cam.shake = Math.max(cam.shake, v); }; kit.hooks.wide = (v) => { wide = v; };
  ui.sound(sound);

  // ---- camera: follows with look-ahead, drag to orbit, scroll or pinch to zoom
  const focus = new THREE.Vector3(home[0], 0, home[1]), target = focus.clone(), cam = { yaw: CAM_YAW, pitch: 0.82, yawT: CAM_YAW, pitchT: 0.82, zoom: 1, zoomT: 1, dist: 20, shake: 0, side: 0, idle: 0 }; let snap = false, orbit = 0, wide = 1;
  const cv = renderer.domElement, ptr = new Map(); let pinch = 0;
  cv.addEventListener('pointerdown', (e) => { if (!playing && document.body.classList.contains('ready') && !ui.open) return start(); if (ui.open && ui.open !== 'garage') return ui.close(); ptr.set(e.pointerId, [e.clientX, e.clientY]); cv.setPointerCapture(e.pointerId); document.activeElement?.blur?.(); });
  cv.addEventListener('pointermove', (e) => {
    const p = ptr.get(e.pointerId); if (!p) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; ptr.set(e.pointerId, [e.clientX, e.clientY]);
    if (ptr.size === 1) { cam.yawT -= dx * 0.006; cam.pitchT = clamp(cam.pitchT + dy * 0.004, 0.42, 1.25); cam.idle = 0; } else { const [a, b] = [...ptr.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) cam.zoomT = clamp(cam.zoomT * (pinch / d), 0.55, 1.6); pinch = d; }
  });
  const lift = (e) => { ptr.delete(e.pointerId); pinch = 0; }; cv.addEventListener('pointerup', lift); cv.addEventListener('pointercancel', lift);
  cv.addEventListener('wheel', (e) => { e.preventDefault(); if (playing) cam.zoomT = clamp(cam.zoomT * Math.exp(e.deltaY * 0.0011), 0.55, 1.6); }, { passive: false });

  let W = 1, H = 1;
  function resize() {
    W = innerWidth; H = innerHeight; dpr = Math.min(devicePixelRatio || 1, high ? 1.5 : 1) * adapt; renderer.setPixelRatio(dpr); renderer.setSize(W, H, false); if (high) post.resize(W, H, dpr);
    camera.aspect = W / H; camera.updateProjectionMatrix(); G.uAspect.value = W / H; renderer.getDrawingBufferSize(G.uRes.value);
  }
  function setQuality(v) { high = v; post.enabled = v; grass.setQuality(v); sun.shadow.mapSize.setScalar(v ? 2048 : 1024); sun.shadow.map?.dispose(); sun.shadow.map = null; resize(); }
  let adapt = 1, kept = null; try { kept = JSON.parse(sessionStorage.getItem('yogeshwaran-quality')); } catch { /* private mode */ } // what this device coped with on the last map
  if (kept?.adapt) adapt = kept.adapt; addEventListener('resize', resize); setQuality(kept ? !!kept.high : !(matchMedia('(pointer: coarse)').matches && (navigator.hardwareConcurrency || 4) < 6));

  function start() {
    if (playing || closing >= 0) return; playing = true; document.body.classList.add('playing'); document.activeElement?.blur?.(); input.enabled = !ui.open; audio.start(sound); audio.reveal(); revealT = calm ? 9 : 0; setTimeout(() => ui.place(WORLD.name, WORLD.tagline), 1300); visited.add(WORLD.id); localStorage.setItem('yogeshwaran-worlds', JSON.stringify([...visited])); if (visited.size === 3) setTimeout(() => ui.unlock('worlds'), 4200);
    cam.yaw = CAM_YAW + (calm ? 0 : 0.55); if (!calm) vehicle.jump();
  }
  $('#start-btn').onclick = start;

  // ---- loop
  let last = performance.now(), acc = 0, revealT = -1, revealIn = 0, zone = 'home', wet = 0, frames = 0, slow = 0, frameT = 0, knocked = 0, airT = 0, honkT = 0, gemT = 0;
  const v3 = new THREE.Vector3(), fwd = new THREE.Vector3(), lightQ = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().lookAt(SUN, new THREE.Vector3(), new THREE.Vector3(0, 1, 0))), lightI = lightQ.clone().invert(), carVel = { x: 0, y: 0, z: 0 };
  const carState = { x: 0, y: 0, z: 0, speed: 0, air: false }, texel = (2 * R) / 2048;

  function fixed() {
    input.update(); kit.steps.forEach((s) => s(carState)); const drive = race.locked ? { throttle: 0, steer: input.steer, brake: true, boost: false } : input;
    for (const d of physics.dynamics) if (d.live && !d.body.isSleeping()) { d.p0 = d.body.translation(); d.q0 = d.body.rotation(); d.v0 = d.body.linvel(); }
    const v0 = vehicle.body.linvel(); vehicle.step(drive); physics.world.step();
    const v1 = vehicle.body.linvel(), dv = Math.hypot(v1.x - v0.x, v1.z - v0.z); if (dv > 2.4) { audio.hit('car', dv * 1.5); if (!calm) cam.shake = Math.min(0.5, dv * 0.05); } if (v1.y - v0.y > 5) audio.hit('stone', 5); Object.assign(carVel, v1);
    for (const d of physics.dynamics) {
      if (!d.live || d.body.isSleeping()) continue; const p = d.body.translation(), q = d.body.linvel(); d.awake = true;
      if (d.v0) { const k = Math.hypot(q.x - d.v0.x, q.y - d.v0.y, q.z - d.v0.z); if (k > 2 && performance.now() - honkT > 45) { honkT = performance.now(); audio.hit(d.kind, k * 1.6); } }
      if (!d.moved && Math.hypot(p.x - d.home.pos[0], p.y - d.home.pos[1], p.z - d.home.pos[2]) > 0.6) { d.moved = true; if (d.skill && ++knocked === 12) ui.unlock('crash'); if (d.kind === 'stone') ui.unlock('letters'); }
      if (p.y < -40) { d.live = false; d.body.sleep(); d.mesh.visible = false; d.onReset = () => { d.mesh.visible = true; }; } else if (p.y < WATER) d.body.setLinvel({ x: q.x * 0.96, y: lerp(q.y, (WATER - p.y) * 2.5, 0.12), z: q.z * 0.96 }, true); // float
    }
  }

  function tick(dt, render = true) {
    acc += dt; let n = 0; while (acc >= STEP && n++ < 5) { acc -= STEP; fixed(); } if (n >= 5) acc = 0; const a = clamp(acc / STEP);
    G.uTime.value += dt; if (playing) day.update(dt); if (day.night > 0.8) ui.unlock('night');
    for (const d of physics.dynamics) { // interpolate only what moves
      const s = d.body.isSleeping(); if (s && !d.awake && !d.stale) continue; const p = d.body.translation(), q = d.body.rotation();
      if (s) { d.mesh.position.copy(p); d.mesh.quaternion.copy(q); d.awake = d.stale = false; } else { d.mesh.position.set(lerp(d.p0.x, p.x, a), lerp(d.p0.y, p.y, a), lerp(d.p0.z, p.z, a)); d.mesh.quaternion.set(d.q0.x, d.q0.y, d.q0.z, d.q0.w).slerp(q1.set(q.x, q.y, q.z, q.w), a); d.awake = true; }
    }
    car.update(vehicle, a, dt, { braking: input.brake || (input.throttle < 0 && vehicle.speed > 1), boosting: (input.boost && input.throttle > 0) || vehicle.turbo > 24, steer: input.steer, time: G.uTime.value }); const P = car.group.position, sp = Math.abs(vehicle.speed); fwd.set(0, 0, 1).applyQuaternion(car.group.quaternion);
    G.uCar.value.copy(P); G.uCarDir.value.set(fwd.x, fwd.z).normalize();
    Object.assign(carState, { x: P.x, y: P.y, z: P.z, speed: vehicle.speed, air: !vehicle.grounded });

    // dust and tyre marks
    for (const [i, s] of [[2, 1], [3, -1]]) {
      const rx = P.x - fwd.x * 1.12 + fwd.z * 0.86 * s, rz = P.z - fwd.z * 1.12 - fwd.x * 0.86 * s, gy = height(rx, rz), on = vehicle.ctrl.wheelIsInContact(i) && Math.abs(P.y - 0.8 - gy) < 0.35; tracks.add(i - 2, rx, rz, fwd.x, fwd.z, on && sp > 1);
      if (on && sp > 3 && Math.random() < dt * (sp * 0.9 + vehicle.slip * 14 + (input.boost ? 12 : 0))) particles.dust(rx, gy, rz, 0.7 + vehicle.slip * 0.12 + (input.boost ? 0.35 : 0), WORLD.dust[roadDistance(rx, rz) > 1 ? 1 : 0]);
    }
    particles.update(dt); race.update(dt, P); kit.ups.forEach((u) => u(dt, G.uTime.value, carState, a));
    if (drop && vehicle.grounded > 2) { drop = false; particles.ring(P.x, P.y - 0.8, P.z, WORLD.dust[0]); audio.hit('stone', 7); }
    airT = vehicle.grounded ? 0 : airT + dt; if (airT > 2.2 && WORLD.space && P.y > -3) ui.unlock('moonjump');
    portalWait -= dt; if (playing && !ui.open && portalWait < 0 && race.state === 'idle') for (const q of kit.portals) if (Math.hypot(q.x - P.x, q.z - P.z) < 1.7) { portalWait = 5; switchWorld(q.to); }

    // water
    if (P.y < WATER + 0.1 && height(P.x, P.z) < WATER - 0.6) { if (!wet) { particles.splash(P.x, P.z); audio.splash(); ui.unlock('swim'); } wet += dt; const v = vehicle.body.linvel(); vehicle.body.setLinvel({ x: v.x * 0.96, y: Math.max(v.y, -1.6), z: v.z * 0.96 }, true); if (wet > 1.1) { wet = 0; respawn(); } } else wet = 0;
    if (P.y < -12 && WORLD.space) ui.unlock('space'); if (P.y < -12 || Math.abs(P.x) > 118 || Math.abs(P.z) > 118) respawn(); if (vehicle.flipped > 3.5) { vehicle.flipped = 0; vehicle.place(P.x, P.y + 1.2, P.z, Math.atan2(fwd.x, fwd.z)); }

    // places
    const z = ZONES.find((q) => Math.hypot(q.x - P.x, q.z - P.z) < q.r); if (playing && z && z.id !== zone && (!z.minY || P.y > z.minY)) { zone = z.id; ui.place(z.label); if (z.id === 'fort') ui.unlock('fort'); if (z.id === 'contact') ui.unlock('contact'); } if (!z) zone = null;
    if (playing && Math.hypot(P.x, P.z - 10) > 14) ui.unlock('drive'); if (input.usedDrive) $('#hint').classList.add('gone');

    // intro reveal, a circle that opens out from the car
    if (document.body.classList.contains('ready') && revealIn < 1) revealIn = Math.min(1, revealIn + dt / (calm ? 0.01 : 1.5));
    const pop = 1 - Math.pow(1 - revealIn, 3); if (revealT === -1) G.uReveal.value = pop * 4.9;
    if (revealT >= 0) { revealT += dt; const k = clamp(revealT / 3.4); G.uReveal.value = 4.9 + Math.pow(k, 3.2) * 260 + smooth(0, 0.25, k) * 3; G.uRevealK.value = 1 - smooth(0.6, 1, k); if (k >= 1) { G.uReveal.value = 1e4; G.uRevealK.value = 0; scene.remove(floor); setReveal(false); revealT = -2; } }
    if (closing >= 0) { closing += dt / (calm ? 0.2 : 1.15); const k = clamp(closing); G.uRevealK.value = 1; G.uReveal.value = 72 * Math.pow(1 - k, 2.6); if (k >= 1) leave(); }

    // camera
    const e = (r) => 1 - Math.exp(-r * dt), narrow = clamp(1.25 / camera.aspect, 1, 1.75); cam.idle += dt; if (sp > 5 && cam.idle > 2.5) { cam.yawT = lerp(cam.yawT, CAM_YAW + Math.round((cam.yawT - CAM_YAW) / 6.2832) * 6.2832, e(0.7)); cam.pitchT = lerp(cam.pitchT, 0.82, e(0.7)); }
    target.set(P.x + carVel.x * 0.32, lerp(height(P.x, P.z), P.y, 0.6), P.z + carVel.z * 0.32); const look = kit.hooks.look; if (look && Math.hypot(look.x - P.x, look.z - P.z) < 45) { target.x = lerp(target.x, look.x, 0.5); target.z = lerp(target.z, look.z, 0.5); target.y += Math.min(9, look.y * 0.5); } if (!playing) target.set(home[0], 0.9, home[1]); if (snap) { focus.copy(target); snap = false; } focus.x += (target.x - focus.x) * e(5); focus.z += (target.z - focus.z) * e(5); focus.y += (target.y - focus.y) * e(3);
    cam.yaw += (cam.yawT - cam.yaw) * e(9); cam.pitch += (cam.pitchT - cam.pitch) * e(9); cam.zoom += (cam.zoomT - cam.zoom) * e(8); const garage = ui.open === 'garage'; if (garage) { orbit += dt * 0.45; cam.yawT = orbit; cam.pitchT = 0.5; cam.idle = 0; } const want = garage ? 17 * Math.min(narrow, 1.35) : playing ? (47 * wide + Math.min(1, sp / 26) * 11) * cam.zoom * narrow * (ui.open && ui.open !== 'map' ? 0.82 : 1) : 31 * narrow; cam.dist += (want - cam.dist) * e(playing ? 1.9 : 3); cam.shake *= Math.exp(-9 * dt);
    const cp = Math.cos(cam.pitch) * cam.dist, sh = cam.shake; camera.position.set(focus.x + Math.sin(cam.yaw) * cp + Math.sin(G.uTime.value * 71) * sh, focus.y + Math.sin(cam.pitch) * cam.dist + Math.sin(G.uTime.value * 83) * sh, focus.z + Math.cos(cam.yaw) * cp); camera.lookAt(focus);
    if (garage) target.y = P.y; const sideT = ui.open && ui.open !== 'map' && W > 640 ? (-0.4 * Math.min(470, W)) / W : !playing && W > 900 ? -0.1 : 0; cam.side += (sideT - cam.side) * e(4); const downT = !playing && W <= 900 ? 0.24 : W <= 640 && ui.open ? (garage ? 0.25 : 0.2) : 0; cam.down = (cam.down || 0) + (downT - (cam.down || 0)) * e(4); if (Math.abs(cam.side) > 0.001 || cam.down > 0.001) camera.setViewOffset(W, H, cam.side * W, cam.down * H, W, H); else if (camera.view?.enabled) camera.clearViewOffset();
    camera.updateMatrixWorld(); G.uFocus.value.copy(focus); G.uFogRange.value.set(40 * cam.dist / 47, 78 * cam.dist / 47); v3.copy(P).setY(P.y + 0.5).project(camera); G.uCarNdc.value.set(v3.x, v3.y, v3.copy(P).applyMatrix4(camera.matrixWorldInverse).z * -1);

    // shadow frustum snapped to texels so edges do not crawl
    v3.copy(focus).applyQuaternion(lightI); v3.x = Math.round(v3.x / texel) * texel; v3.y = Math.round(v3.y / texel) * texel; v3.applyQuaternion(lightQ); sun.target.position.copy(v3); sun.position.copy(v3).addScaledVector(SUN, 75); sun.target.updateMatrixWorld();

    // hotspots
    active = null; gemT += dt;
    for (const h of spots) {
      const d = Math.hypot(h.x - P.x, h.z - P.z), vis = playing && Math.abs(h.y - P.y) < 5; const near = vis && d < h.r + 0.6 && !ui.open && race.state === 'idle'; if (near) active = h;
      h.k = lerp(h.k || 0, near ? 1 : 0, e(9)); h.gem.visible = h.ring.visible = d < 70; h.gem.position.y = h.y + 2.1 + Math.sin(gemT * 2.2 + h.x) * 0.16 + h.k * 0.9; h.gem.rotation.y = gemT * 1.6; h.gem.scale.setScalar(1 - h.k * 0.35); h.ring.scale.setScalar(1 + h.k * 0.45 + Math.sin(gemT * 3 + h.z) * 0.03);
      if (near !== h.near) { h.near = near; h.el.classList.toggle('near', near); h.el.firstChild.tabIndex = near ? 0 : -1; } if (h.k > 0.01) { v3.set(h.x, h.y + 4.1, h.z).project(camera); h.el.style.transform = `translate(${((v3.x + 1) / 2) * W}px, ${((1 - v3.y) / 2) * H}px)`; }
    }
    audio.update(vehicle, input, dt); if (render) post.render();
  }
  const q1 = new THREE.Quaternion();

  // If frames are slow, lower resolution, then effects. A step that brings no gain is undone, since pixels were not the problem.
  let settled = false, before = 0;
  function judge(fps) {
    if (before) { const helped = fps > before * 1.1; before = 0; if (!helped) { adapt = Math.min(1, adapt + 0.15); resize(); settled = true; return; } }
    slow = fps < 45 ? slow + 1 : 0; if (slow < 2) return; slow = 0;
    if (adapt > 0.6) { before = fps; adapt -= 0.15; resize(); } else if (high) { adapt = 0.9; setQuality(false); } else settled = true;
  }

  function frame(now) {
    requestAnimationFrame(frame); const raw = (now - last) / 1000; last = now; if (revealT >= 0) revealT += clamp(raw - 0.06, 0, 0.5); // the reveal keeps real time on slow devices
    tick(Math.min(raw, 0.06));
    if (playing && !document.hidden && raw < 0.25 && !settled) { frames++; frameT += raw; if (frameT > 2) { judge(frames / frameT); frames = frameT = 0; } }
  }

  // compile everything before the curtain goes up
  tick(STEP, false); renderer.render(scene, camera); await breathe(); setReveal(true); G.uReveal.value = 0; post.render(); await breathe();
  for (const d of physics.dynamics) d.stale = false;
  vehicle.place(home[0], 7, home[1], home[2]); drop = true; // drops in as the circle opens
  document.body.classList.remove('loading'); document.body.classList.add('ready'); last = performance.now(); let go; try { go = sessionStorage.getItem('yogeshwaran-go'); sessionStorage.removeItem('yogeshwaran-go'); } catch { /* private mode */ }
  if (go === WORLD.id) { for (const e of ['pointerdown', 'keydown', 'touchend']) addEventListener(e, () => audio.start(sound), { once: true }); setTimeout(start, calm ? 0 : 900); } requestAnimationFrame(frame);
  if (import.meta.env.DEV) window.__game = { THREE, post, sun, scene, camera, renderer, vehicle, physics, input, ui, day, cam, G, race, spots, kit, tick, travel, start, fixed, props, focus, car, switchWorld, WORLD, height, roadDistance };

  // a tiny car drives through the tab title
  let tt = 0; setInterval(() => { if (document.hidden) { document.title = `${person.name}, ${person.role}`; return; } const n = 9, p = tt++ % n; document.title = `${'_'.repeat(p)}🚙${'_'.repeat(n - 1 - p)} ${person.name}`; }, 700);
}
