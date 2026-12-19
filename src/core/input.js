// Keyboard, touch and gamepad, merged into one state object.
const KEYS = {
  KeyW: 'up', ArrowUp: 'up', KeyS: 'down', ArrowDown: 'down', KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right',
  ShiftLeft: 'boost', ShiftRight: 'boost', ControlLeft: 'brake', KeyB: 'brake',
};
const ACTIONS = { Space: 'jump', Enter: 'interact', KeyE: 'interact', KeyM: 'map', KeyR: 'respawn', KeyL: 'mute', KeyH: 'honk', KeyG: 'garage', Escape: 'escape' };

export function createInput({ stick, buttons }) {
  const held = new Set(), touch = { x: 0, y: 0, boost: false, brake: false, active: false }, listeners = {};
  const emit = (name) => listeners[name]?.forEach((f) => f());
  const input = {
    throttle: 0, steer: 0, brake: false, boost: false, enabled: false, usedDrive: false,
    on(name, f) { (listeners[name] ||= []).push(f); return input; },
    update() {
      let t = (held.has('up') ? 1 : 0) - (held.has('down') ? 1 : 0), s = (held.has('left') ? 1 : 0) - (held.has('right') ? 1 : 0);
      let brake = held.has('brake') || touch.brake, boost = held.has('boost') || touch.boost;
      const pad = navigator.getGamepads?.().find?.(Boolean);
      if (pad) {
        const ax = pad.axes[0] || 0, rt = pad.buttons[7]?.value || 0, lt = pad.buttons[6]?.value || 0;
        if (Math.abs(ax) > 0.15) s = -ax; if (rt > 0.05 || lt > 0.05) t = rt - lt;
        brake ||= pad.buttons[2]?.pressed; boost ||= pad.buttons[1]?.pressed;
        [['jump', 0], ['interact', 3], ['honk', 10], ['map', 8], ['escape', 9]].forEach(([n, i]) => { const d = !!pad.buttons[i]?.pressed; if (d && !input['_p' + i]) emit(n); input['_p' + i] = d; });
      }
      if (touch.active) { t = touch.y; s = touch.x; }
      if (!input.enabled) t = s = 0, brake = boost = false;
      Object.assign(input, { throttle: t, steer: s, brake, boost });
      if (t) input.usedDrive = true;
      return input;
    },
  };

  const typing = (e) => /^(INPUT|TEXTAREA|SELECT|VIDEO)$/.test(e.target.tagName);
  addEventListener('keydown', (e) => {
    if (typing(e) || e.metaKey || e.altKey) return;
    const k = KEYS[e.code], a = ACTIONS[e.code];
    if (k) { held.add(k); if (input.enabled && e.code.startsWith('Arrow')) e.preventDefault(); }
    if (a && !e.repeat) {
      if ((a === 'interact' || a === 'jump') && e.target.closest?.('button, a')) return; // let focused controls work normally
      if (a === 'jump' && input.enabled) e.preventDefault();
      emit(a);
    }
  });
  addEventListener('keyup', (e) => { const k = KEYS[e.code]; if (k) held.delete(k); });
  const clear = () => { held.clear(); touch.active = touch.boost = touch.brake = false; };
  addEventListener('blur', clear); document.addEventListener('visibilitychange', clear);

  // Thumb stick: steer with x, accelerate with y.
  const knob = stick.firstElementChild; let id = null;
  const move = (e) => {
    const r = stick.getBoundingClientRect(), R = r.width / 2; let x = (e.clientX - r.left - R) / R, y = (e.clientY - r.top - R) / R;
    const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; }
    knob.style.transform = `translate(${x * R * 0.6}px, ${y * R * 0.6}px)`;
    const dead = (v) => (Math.abs(v) < 0.16 ? 0 : v); touch.x = -dead(x); touch.y = l < 0.2 ? 0 : y > 0.45 ? -Math.min(1, l) : Math.min(1, l);
  };
  stick.addEventListener('pointerdown', (e) => { id = e.pointerId; stick.setPointerCapture(id); touch.active = true; move(e); e.preventDefault(); });
  stick.addEventListener('pointermove', (e) => { if (e.pointerId === id) move(e); });
  const end = (e) => { if (e.pointerId !== id) return; id = null; touch.active = false; knob.style.transform = ''; };
  stick.addEventListener('pointerup', end); stick.addEventListener('pointercancel', end);
  for (const b of buttons) {
    const n = b.dataset.touch;
    b.addEventListener('pointerdown', (e) => { e.preventDefault(); b.setPointerCapture(e.pointerId); if (n === 'boost' || n === 'brake') touch[n] = true; else emit(n); });
    const up = () => { if (n in touch) touch[n] = false; }; b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up);
  }
  return input;
}
