import { person, experience, projects, education, skills, hackathons, leadership, expos, certifications } from '../content.js';
import { ZONES, ROADS, BRIDGES, PADDIES, FORT, riverX, CLEARINGS, WORLD, MAPS } from '../world/layout.js';
import { coast, sampleRoad } from '../world/terrain.js';
import { STYLES, PAINTS } from '../world/car.js';

const $ = (s) => document.querySelector(s);
const stats = (l) => `<dl class="stats">${l.map(([a, b]) => `<div><dt>${b}</dt><dd>${a}</dd></div>`).join('')}</dl>`;
const points = (l) => l.map((p) => `<p>${p}</p>`).join('');
const tags = (l) => `<ul class="tags">${l.map((t) => `<li>${t}</li>`).join('')}</ul>`;
const ext = 'target="_blank" rel="noopener"';

const photo = (src, alt) => `<a href="${src}" ${ext}><img loading="lazy" decoding="async" src="${src}" alt="${alt}"></a>`;
const jobHtml = (j, h = 'h2') => `<${h}>${j.company}</${h}><p class="sub">${j.role}<br>${j.dates}</p>
  ${points(j.points)}${j.tags ? tags(j.tags) : ''}
  ${j.certificate ? `<p><a href="${j.certificate}" ${ext}>View Google Student Ambassador certificate</a></p>` : ''}`;
const projectHtml = (p, h = 'h2') => `<${h}>${p.title}</${h}>
  <p class="sub">Deployed on ${p.deployment}</p>
  <div class="banner">${photo(p.image, p.title + ' project banner')}</div>
  <p>${p.description}</p>${p.stats ? stats(p.stats) : ''}${tags(p.skills)}
  <p class="project-links"><a href="${person.github}" ${ext}>GitHub profile</a>
  <a href="${p.hostLink}" ${ext}>${new URL(p.hostLink).hostname}</a></p>`;
const eduHtml = () => education.map((e) => `<section class="row"><h3>${e.title}</h3><p class="sub">${e.place}<br>${e.dates}</p><p>${e.note}</p></section>`).join('');
const skillHtml = () => `<h3>Core tools</h3>${tags(person.tools)}` + skills.map((s) => `<section class="skill" style="--c:${s.color}"><h3>${s.name}</h3>${tags(s.items)}</section>`).join('')
  + `<h3>Professional skills</h3>${tags(person.strengths)}<h3>Languages</h3>${tags(person.languages)}`;
const eventsHtml = (items) => items.map((e) => `
  <section class="row">
    <h3>${e.title}</h3>
    ${e.subtitle || e.project ? `<p class="sub">${[e.subtitle, e.project].filter(Boolean).join(' · ')}</p>` : ''}
    <strong class="result">${e.role || e.award}</strong>
    <p>${e.text || e.achievement}</p>
    ${e.skills ? tags(e.skills) : ''}
    ${e.images ? `<div class="gallery">${e.images.map((src, i) => photo(src, `${e.title} photo ${i + 1}`)).join('')}</div>` : ''}
  </section>`).join('');
const certHtml = () => certifications.map((c) => `<section class="row">
  <h3>${c.title}</h3><p class="sub">${c.issuer} · ${c.year} · ${c.code}</p>
  <strong class="result">${c.status}</strong></section>`).join('');
const contactHtml = () => `<ul class="links">
  <li><a href="mailto:${person.email}"><b>Email</b><span>${person.email}</span></a></li>
  <li><a href="tel:${person.phone.replaceAll(' ', '')}"><b>Phone</b><span>${person.phone}</span></a></li>
  <li><a href="${person.linkedin}" ${ext}><b>LinkedIn</b><span>${new URL(person.linkedin).pathname.slice(1)}</span></a></li>
  <li><a href="${person.github}" ${ext}><b>GitHub</b><span>${new URL(person.github).pathname.slice(1)}</span></a></li>
  <li><a href="${person.resume}" download="Yogeshwaran_M_Resume.pdf"><b>Resume</b><span>Download the PDF</span></a></li></ul>
  <p><a href="${person.resume}" ${ext}>Open resume in a new tab</a></p>`;

const recognition = [
  ['Hackathons', () => eventsHtml(hackathons)],
  ['Leadership', () => eventsHtml(leadership)],
  ['Project expos & competitions', () => eventsHtml(expos)],
  ['Certifications & training', certHtml],
];
const sections = [
  ['Contact', contactHtml],
  ['Experience', () => [...experience].reverse().map((j) => `<section class="row">${jobHtml(j, 'h3')}</section>`).join('')],
  ['Projects', () => projects.map((p) => `<section class="row">${projectHtml(p, 'h3')}</section>`).join('')],
  ['Skills', skillHtml],
  ['Education', eduHtml],
  ...recognition,
  ['Portfolio video', () => `<video controls playsinline preload="none" aria-label="Yogeshwaran’s portfolio video" src="${person.video}"></video><p><a href="${person.video}" ${ext}>Open video in a new tab</a></p>`],
];
const sectionHtml = (list) => `<nav class="section-nav" aria-label="Jump to section">
  ${list.map(([name], i) => `<button data-section="${i}">${name}</button>`).join('')}</nav>
  ${list.map(([name, render], i) => `<h2 class="part" id="part-${i}" tabindex="-1">${name}</h2>${render()}`).join('')}`;

const ICON = {
  island: '<path d="M4 20c4-2 12-2 16 0M12 19c0-5 .6-8 2-11M14 8c-3-2-6-1-7.500 1.500M14 8c0-3 2-5 5-5M14 8c3-1 6 1 6 4M14 8c-2 0-4 2-4 4.500"/>',
  city: '<path d="M3 21h18M5 21V9h5v12M10 21V4h5v17M15 21v-9h4v9M12.500 8v0M12.500 12v0M7.500 13v0M7.500 17v0"/>',
  moon: '<path d="M12 3c3 2.500 4 6 4 9v4H8v-4c0-3 1-6.500 4-9ZM8 13l-3 4v2l3-1.500M16 13l3 4v2l-3-1.500M10.500 19.500 12 22l1.500-2.500M12 9.500v0"/>',
};
const worldCards = () => Object.values(MAPS).map((m) => `<button class="world ${m.id}" data-world="${m.id}" ${m.id === WORLD.id ? 'aria-current="true"' : ''}><svg viewBox="0 0 24 24" aria-hidden="true">${ICON[m.id]}</svg><b>${m.name}</b><span>${m.id === WORLD.id ? 'You are here' : m.tagline}</span></button>`).join('');
const garageHtml = (s) => `<h2>Garage</h2><p>Pick a ride and a colour. It is saved on this device and comes with you to every map.</p>
  <div class="rides">${Object.entries(STYLES).map(([k, v]) => `<button data-style="${k}" aria-pressed="${k === s.style}"><b>${v.name}</b><span>${v.text}</span></button>`).join('')}</div>
  <h3>Paint</h3><div class="paints">${Object.entries(PAINTS).map(([k, [n, a, b]]) => `<button data-paint="${k}" aria-pressed="${k === s.paint}" aria-label="${n}" title="${n}" style="--a:${a};--b:${b}"></button>`).join('')}</div>
  <p class="sub" id="paint-name">${PAINTS[s.paint][0]}</p>`;

const PAGES = {
  ...Object.fromEntries(experience.map((j) => [j.id, () => jobHtml(j)])),
  ...Object.fromEntries(projects.map((p) => [p.id, () => projectHtml(p)])),
  education: () => `<h2>Education</h2>${eduHtml()}`,
  skills: () => `<h2>Skills</h2><p>Each crate represents a technical skill. Knock them over, then reset the world from the menu.</p>${skillHtml()}`,
  awards: () => `<h2>Awards & activities</h2>${sectionHtml(recognition)}`,
  contact: () => `<h2>Say hello</h2><p>${person.availability}</p><p class="sub">${person.place}</p>${contactHtml()}`,
  resume: () => `<header class="profile"><img src="${person.portrait}" alt="${person.name}">
    <div><h2>${person.name}</h2><p class="sub">${person.role}<br>${person.place}</p></div></header>
    <p>${person.summary}</p><p class="result">${person.availability}</p>
    ${sectionHtml(sections)}`,
};

export const ACHIEVEMENTS = {
  drive: ['First gear', 'Leave the landing plaza.'], letters: ['Sorry about the sign', 'Knock over a letter of my name.'], tea: ['One chai, please', 'Find the tea stall on any map.'],
  worlds: ['World traveller', 'Visit all three maps.'], garage: ['Fresh paint', 'Change your ride in the garage.'],
  career: ['Career path', 'Read all three milestones.'], projects: ['Field trip', 'Open all three projects.'], fort: ['Top of the class', 'Reach the education landmark of a map.'],
  crash: ['Skill issue', 'Knock over 12 skill crates.'], cheer: ['Crowd pleaser', 'Honk for the students.'], levelup: ['Level up!', 'Earn over 80 XP at the task tracker.'],
  swim: ['Not a boat', 'Drive into the water.'], lap: ['Full circle', 'Finish a lap on any map.'], fast: ['Express delivery', 'Finish a lap in about 25 seconds.'], contact: ['Nice to meet you', 'Reach the contact spot.'], night: ['Night shift', 'Be out when the lamps are on.'],
  traffic: ['Horn OK please', 'Honk at the traffic in Chennai.'], launch: ['Lift-off', 'Launch the rocket on the Moon.'], moonjump: ['Big air', 'Stay off the ground for two seconds on the Moon.'], space: ['Lost in space', 'Drive off the edge of the Moon.'],
};

export function createUI({ audio }) {
  const panel = $('#panel'), body = $('#panel-body'), map = $('#map'), menu = $('#menu'), toasts = $('#toasts'), raceEl = $('#race'), place = $('#place');
  const got = new Set(JSON.parse(localStorage.getItem('yogeshwaran-ach') || '[]')); let open = null, opener = null, placeTimer;
  const h = {}; // handlers set by main
  const ui = {
    h, got,
    get open() { return open; },
    show(id) {
      const el = id === 'map' ? map : id === 'menu' ? menu : panel; if (open) ui.close(true);
      opener = document.activeElement; if (el === panel) { body.innerHTML = id === 'garage' ? garageHtml(h.state()) : PAGES[id](); panel.classList.toggle('wide', id === 'resume'); panel.classList.toggle('garage', id === 'garage'); body.scrollTop = 0; }
      if (el === menu) renderMenu(); if (el === map) ui.drawMap();
      open = id; el.hidden = false; document.body.dataset.open = id === 'map' ? 'map' : 'side'; void el.offsetWidth; el.classList.add('in'); if (el === panel) countUp(); // reflow so the slide-in runs
      el.querySelector('.close').focus({ preventScroll: true }); audio.open(); h.onOpen?.(id);
    },
    close(silent) {
      if (!open) return; body.querySelector('video')?.pause(); const id = open; open = null; delete document.body.dataset.open;
      for (const el of [panel, map, menu]) if (!el.hidden) { el.classList.remove('in'); if (silent) el.hidden = true; else setTimeout(() => { if (!el.classList.contains('in')) el.hidden = true; }, 260); }
      opener?.focus?.({ preventScroll: true }); if (document.activeElement?.closest?.('.hotspot, #intro')) document.activeElement.blur(); if (!silent) audio.click(); h.onClose?.(id);
    },
    toast(title, text, kind = '') { const t = document.createElement('div'); t.className = `toast ${kind}`; t.innerHTML = `<b>${title}</b><span>${text}</span>`; toasts.append(t); while (toasts.children.length > 3) toasts.firstChild.remove(); setTimeout(() => t.classList.add('out'), 3800); setTimeout(() => t.remove(), 4200); },
    unlock(id) { if (got.has(id)) return false; got.add(id); localStorage.setItem('yogeshwaran-ach', JSON.stringify([...got])); ui.toast(ACHIEVEMENTS[id][0], ACHIEVEMENTS[id][1], 'win'); audio.chime(); h.onUnlock?.(id); return true; },
    place(name, sub = '') { place.innerHTML = `<span class="sr">${name}</span><b aria-hidden="true">${[...name].map((c, i) => `<i style="--i:${i}">${c === ' ' ? '&nbsp;' : c}</i>`).join('')}</b>${sub ? `<small>${sub}</small>` : ''}`; place.classList.add('in'); clearTimeout(placeTimer); placeTimer = setTimeout(() => place.classList.remove('in'), sub ? 3400 : 2400); },
    race(s) { raceEl.hidden = !s; if (!s) return; $('#race-time').textContent = s.time || ''; $('#race-gate').textContent = s.gate ? `Gate ${s.gate}` : ''; const b = $('#race-big'); if (b.textContent !== (s.big || '')) b.textContent = s.big || ''; },
    sound(on) { for (const b of document.querySelectorAll('[data-do=mute]')) { b.setAttribute('aria-pressed', String(on)); b.setAttribute('aria-label', on ? 'Turn sound off' : 'Turn sound on'); } const o = $('#opt-sound'); if (o) o.textContent = on ? 'On' : 'Off'; },
  };

  $('#start-worlds').innerHTML = $('#map-worlds').innerHTML = worldCards();
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  function countUp() { // big numbers roll up as the panel slides in
    if (calm) return; const list = [...body.querySelectorAll('.stats dd')].map((el) => { const all = [...el.textContent.matchAll(/[\d,.]+/g)], m = all[all.length - 1]; if (!m) return null; const v = parseFloat(m[0].replace(/,/g, '')); return { el, v, text: el.textContent, i: m.index, n: m[0].length, comma: m[0].includes(',') }; }).filter(Boolean), t0 = performance.now();
    const run = () => { const k = Math.min(1, (performance.now() - t0 - 180) / 900), e = 1 - Math.pow(1 - Math.max(0, k), 3); for (const s of list) { if (!s.el.isConnected) return; const v = Math.round(s.v * e); s.el.textContent = k >= 1 ? s.text : s.text.slice(0, s.i) + (s.comma ? v.toLocaleString('en-US') : v) + s.text.slice(s.i + s.n); } if (k < 1) setTimeout(run, 30); }; run();
  }

  function renderMenu() {
    const s = h.state();
    $('#menu-body').innerHTML = `<h2>${person.name}</h2><p>${person.role} from ${person.place}. ${WORLD.about}</p>
      <p><button class="btn" data-do="resume">Read the resume instead</button></p>
      <h3>Worlds</h3><div class="worlds">${worldCards()}</div>
      <h3>Options</h3><div class="opts">
        <span>Car</span><button class="btn small" data-do="garage">Open garage</button>
        <span>Sound</span><button class="btn small" data-do="mute" id="opt-sound">${s.sound ? 'On' : 'Off'}</button>
        <span>Graphics</span><button class="btn small" data-do="quality">${s.high ? 'High' : 'Fast'}</button>
        <span>Time of day</span><button class="btn small" data-do="time">Skip ahead</button>
        <span>Stuck?</span><button class="btn small" data-do="respawn">Respawn</button>
        <span>Knocked things over?</span><button class="btn small" data-do="reset">Reset the world</button></div>
      <h3>Controls</h3><dl class="keys">${[['W A S D', 'Drive'], ['Shift', 'Boost'], ['Space', 'Jump, or flip back over'], ['B', 'Brake'], ['Enter', 'Open or use'], ['H', 'Horn'], ['M', 'Map'], ['G', 'Garage'], ['R', 'Respawn'], ['Drag, scroll', 'Look around, zoom']].map(([a, b]) => `<div><dt><kbd>${a}</kbd></dt><dd>${b}</dd></div>`).join('')}</dl>
      <h3>Discoveries, ${got.size} of ${Object.keys(ACHIEVEMENTS).length}</h3><ul class="ach">${Object.entries(ACHIEVEMENTS).map(([k, [a, b]]) => `<li class="${got.has(k) ? 'got' : ''}"><b>${a}</b><span>${b}</span></li>`).join('')}</ul>
      <p class="sub">Built with Three.js and Rapier. The drive-around format is inspired by <a href="https://bruno-simon.com" ${ext}>Bruno Simon's portfolio</a>.</p>`;
  }

  // Map: the same layout data as the world, drawn as an illustration.
  const cv = $('#map-canvas'), pins = $('#map-pins'), car = $('#map-car'); let base;
  const VIEW = 206, pct = (v) => ((v + VIEW / 2) / VIEW) * 100;
  ui.drawMap = () => {
    if (!base) {
      base = true; const M = WORLD.mini, W = (cv.width = cv.height = 900), g = cv.getContext('2d'), s = W / VIEW, X = (v) => (v + VIEW / 2) * s, img = g.createImageData(W, W);
      for (let j = 0; j < W; j++) for (let i = 0; i < W; i++) { const x = i / s - VIEW / 2, z = j / s - VIEW / 2, c = coast(x, z), rv = WORLD.id === 'island' ? Math.abs(x - riverX(z)) : 99; let col = c < -7 ? M.sea : c < -3 ? M.shallow : c < 3 ? M.sand : M.land; if (c >= -3 && rv < 4.3) col = M.shallow; else if (c >= 3 && rv < 6) col = M.sand; const o = (j * W + i) * 4; img.data.set([...col, 255], o); }
      g.putImageData(img, 0, 0); g.lineCap = g.lineJoin = 'round';
      for (const c of WORLD.craters || []) { g.fillStyle = 'rgba(74, 52, 104, .34)'; g.beginPath(); g.arc(X(c.x), X(c.z), c.r * s, 0, 7); g.fill(); }
      for (const p of WORLD.parks || []) { g.fillStyle = '#4f8a5a'; g.fillRect(X(p.x - p.w / 2), X(p.z - p.d / 2), p.w * s, p.d * s); }
      for (const t of WORLD.blocks || []) { g.fillStyle = t.c; g.fillRect(X(t.x - t.w / 2), X(t.z - t.d / 2), t.w * s, t.d * s); }
      for (const c of CLEARINGS) { g.fillStyle = c.tile ? M.tile : M.clear; g.beginPath(); g.arc(X(c.x), X(c.z), c.r * s, 0, 7); g.fill(); }
      for (const p of PADDIES) { g.fillStyle = '#5f9d54'; g.fillRect(X(p.x - p.w / 2), X(p.z - p.d / 2), p.w * s, p.d * s); }
      if (WORLD.id === 'island') for (let i = 0; i < 4; i++) { g.fillStyle = ['#9d7580', '#b58c8f', '#cba59f', '#e2c0ae'][i]; g.beginPath(); g.arc(X(FORT.x), X(FORT.z), (25 - i * 5.5) * s, 0, 7); g.fill(); }
      for (const [w, col] of [[2.4, M.edge], [0, M.road]]) for (const r of ROADS) { g.strokeStyle = col; g.lineWidth = (r.w * 1.7 + w) * s; g.beginPath(); sampleRoad(r, 2).forEach(([x, z], i) => (i ? g.lineTo(X(x), X(z)) : g.moveTo(X(x), X(z)))); if (r.closed) g.closePath(); g.stroke(); }
      for (const b of BRIDGES) { g.fillStyle = '#8a4a3a'; g.fillRect(X(b.x - b.len / 2), X(b.z - b.w / 2), b.len * s, b.w * s); }
      for (const p of WORLD.portals) { g.lineWidth = 9; g.strokeStyle = { island: '#ffb52e', city: '#ff4fa8', moon: '#a98bff' }[p.to]; g.fillStyle = '#1f1a33'; g.beginPath(); g.arc(X(p.x), X(p.z), 15, 0, 7); g.fill(); g.stroke(); }
      pins.innerHTML = ZONES.map((z) => `<button data-go="${z.id}" style="left:${pct(z.x)}%;top:${pct(z.z)}%"><i></i><span>${z.label}</span></button>`).join('');
    }
    const p = h.state(); car.style.left = `${pct(p.x)}%`; car.style.top = `${pct(p.z)}%`; car.style.transform = `translate(-50%,-50%) rotate(${Math.PI - p.yaw}rad)`;
  };

  document.addEventListener('click', (e) => {
    const section = e.target.closest('[data-section]');
    if (section) {
      const heading = $('#part-' + section.dataset.section);
      heading.focus({ preventScroll: true });
      heading.scrollIntoView({ block: 'start' });
      return;
    }
    const go = e.target.closest('[data-go]'), d = e.target.closest('[data-do]'), w = e.target.closest('[data-world]'), ride = e.target.closest('[data-style], [data-paint]');
    if (w) { if (w.dataset.world !== WORLD.id) h.world(w.dataset.world); else if (open) ui.close(); return; }
    if (ride) { h.car(ride.dataset.style, ride.dataset.paint); const s = h.state(); for (const b of body.querySelectorAll('[data-style], [data-paint]')) b.setAttribute('aria-pressed', String(b.dataset.style === s.style || b.dataset.paint === s.paint)); $('#paint-name').textContent = PAINTS[s.paint][0]; return; }
    if (go) { ui.close(true); h.travel(go.dataset.go); return; }
    if (!d) return; const a = d.dataset.do;
    if (a === 'close') ui.close(); else if (a === 'menu' || a === 'map') open === a ? ui.close() : ui.show(a); else if (a === 'resume' || a === 'garage') open === a ? ui.close() : ui.show(a);
    else { h[a]?.(); if (open === 'menu' && a !== 'reset' && a !== 'respawn') renderMenu(); }
  });
  // keep focus inside an open sheet
  document.addEventListener('keydown', (e) => { if (e.key !== 'Tab' || !open) return; const el = open === 'map' ? map : open === 'menu' ? menu : panel, f = [...el.querySelectorAll('button, a, video')], i = f.indexOf(document.activeElement); if (e.shiftKey ? i <= 0 : i === f.length - 1) { e.preventDefault(); f[e.shiftKey ? f.length - 1 : 0].focus(); } });
  return ui;
}
