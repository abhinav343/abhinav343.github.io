/* Puts the builder on the page. The still picture in the HTML is the default; the 3D version is an upgrade that only
   loads when the section is close to the screen, WebGL is available and the visitor has not asked for less motion. */
import { Performer, gazeFrom } from './motion.js';

const NEAR = '600px 0px';
const whenIdle = globalThis.requestIdleCallback ? (f) => requestIdleCallback(f, { timeout: 1200 }) : (f) => setTimeout(f, 50);
const breathe = () => globalThis.scheduler?.yield ? scheduler.yield() : new Promise((ok) => setTimeout(ok));
const IDLE_GAP = 30;                   // ms; breathing and blinking look the same at 30 frames a second
const BORED = 6;                       // seconds without pointer movement before it goes back to its star

export function mount(root) {
  const frame = root.querySelector('[data-frame]'), canvas = frame.querySelector('canvas');
  const button = root.querySelector('[data-hold]'), hint = root.querySelector('[data-hint]');
  const calm = matchMedia('(prefers-reduced-motion: reduce)'), touchy = matchMedia('(hover: none)');
  const stillText = hint.textContent, off = new AbortController(), on = { signal: off.signal, passive: true };
  const performer = new Performer();

  let held = calm.matches || !!navigator.connection?.saveData, chosen = false;
  let gl = null, stage = null, loading = null, visible = false, dead = false, raf = 0, last = 0;
  let pointer = null, quiet = 0;       // where the pointer is on the screen, and for how long it has not moved
  let quality = 2, slow = 0, counted = 0;

  /* ---- drawing ---- */
  const running = () => stage && visible && !dead && !document.hidden;
  function wake() { if (!raf && running()) { last = performance.now(); raf = requestAnimationFrame(tick); } }
  function tick(now) {
    raf = 0;
    if (!running()) return;
    const alert = performer.alert || (pointer && quiet === 0);
    if (!alert && now - last < IDLE_GAP) { raf = requestAnimationFrame(tick); return; }
    const dt = Math.max(0, now - last) / 1000; last = now;
    follow(dt); stage.render(performer.step(dt)); if (alert) watchSpeed(dt);
    if (!performer.still) raf = requestAnimationFrame(tick);
  }
  function follow(dt) {
    if (!pointer || held) return;
    if (pointer.kind === 'mouse' && (quiet += dt) > BORED) { performer.release(); return; }
    // measured every frame, so the gaze stays right while the page scrolls under a resting cursor
    const box = canvas.getBoundingClientRect(), face = stage.face();
    performer.lookAt(gazeFrom(pointer, { x: box.left + face.x * box.width, y: box.top + face.y * box.height }, box.height * 0.8), pointer.kind);
    if (pointer.gone) { performer.release(); pointer = null; }
  }
  /* A slow machine gets fewer pixels rather than fewer frames. */
  function watchSpeed(dt) {
    if (quality <= 1 || dt > 0.25 || ++counted < 20) return;      // a very long gap is a throttled tab, not a slow machine
    slow = slow * 0.95 + (dt > 0.026 ? 0.05 : 0);
    if (slow > 0.6) { quality = Math.max(1, quality - 0.5); slow = 0; counted = 0; fit(); }
  }
  function fit() {
    if (!stage || dead) return;
    const w = frame.clientWidth, h = frame.clientHeight;
    if (stage.size(w, h, Math.min(devicePixelRatio || 1, quality))) stage.render(performer.pose);
  }

  /* ---- loading ---- */
  function context() {
    return gl ||= canvas.getContext('webgl2', { alpha: false, antialias: true, failIfMajorPerformanceCaveat: true });
  }
  function load() {
    if (dead || stage || loading || held) return loading;
    return (loading = import('./stage.js').then(async ({ makeStage }) => {
      if (dead) return;
      const next = await makeStage(canvas, context(), breathe);
      await next.ready();
      if (dead || gl.isContextLost()) { next.dispose(); return; }
      stage = next; fit(); root.classList.add('is-live'); label(); wake();
    }).catch((e) => { console.warn('Figurine: showing the still picture instead.', e); giveUp(); }).finally(() => { loading = null; }));
  }
  function giveUp() { root.classList.remove('is-live'); button.hidden = true; hint.textContent = stillText; }

  /* ---- hold still ---- */
  function label() {
    button.setAttribute('aria-pressed', String(held));
    hint.textContent = !stage || held ? stillText : touchy.matches ? hint.dataset.touch : hint.dataset.mouse;
  }
  function hold(value) {
    held = value; performer.hold(held); label();
    if (!held && nearby) load();
    wake();
  }
  button.addEventListener('click', () => { chosen = true; hold(!held); }, on);
  calm.addEventListener('change', () => { if (!chosen) hold(calm.matches); }, on);
  touchy.addEventListener('change', label, on);

  /* ---- pointer, touch and keyboard focus. Nothing is captured and nothing is prevented. ---- */
  const see = (x, y, kind) => { pointer = { x, y, kind }; quiet = 0; wake(); };
  const leave = () => { if (pointer) pointer.gone = true; };
  const kindOf = (e) => e.pointerType === 'touch' ? 'touch' : 'mouse';
  addEventListener('pointermove', (e) => see(e.clientX, e.clientY, kindOf(e)), on);
  addEventListener('pointerdown', (e) => see(e.clientX, e.clientY, kindOf(e)), on);
  for (const type of ['pointerup', 'pointercancel']) addEventListener(type, (e) => { if (kindOf(e) === 'touch') leave(); }, on);
  document.documentElement.addEventListener('pointerleave', leave, on);
  addEventListener('blur', leave, on);
  root.addEventListener('focusin', (e) => {
    if (!e.target.matches(':focus-visible')) return;
    const b = e.target.getBoundingClientRect(); see(b.left + b.width / 2, b.top + b.height / 2, 'focus');
  }, on);
  root.addEventListener('focusout', () => { if (pointer?.kind === 'focus') leave(); }, on);

  /* ---- size, visibility, and losing the graphics card ---- */
  let nearby = false;
  const sizes = new ResizeObserver(fit); sizes.observe(frame);
  addEventListener('resize', fit, on);
  document.addEventListener('visibilitychange', wake, on);
  const seen = new IntersectionObserver(([e]) => { visible = e.isIntersecting; wake(); }); seen.observe(frame);
  const near = new IntersectionObserver((es) => {
    if (!es.some((e) => e.isIntersecting)) return;
    near.disconnect();
    whenIdle(() => {
      if (dead) return;
      nearby = true;
      if (!context()) return giveUp();   // no WebGL: the still picture stays, and three.js is never downloaded
      button.hidden = false; label(); load();
    });
  }, { rootMargin: NEAR });
  near.observe(frame);
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); root.classList.remove('is-live'); stage?.dispose(); stage = null; label(); }, { signal: off.signal });
  canvas.addEventListener('webglcontextrestored', () => load(), on);

  performer.hold(held);

  function destroy() {
    if (dead) return;
    dead = true; off.abort(); cancelAnimationFrame(raf); raf = 0;
    [sizes, seen, near].forEach((o) => o.disconnect());
    root.classList.remove('is-live'); stage?.dispose(); stage = null;
    gl?.getExtension('WEBGL_lose_context')?.loseContext(); gl = null;
  }
  addEventListener('pagehide', (e) => { if (!e.persisted) destroy(); }, on);

  return {
    destroy, performer,
    get state() { return { live: !!stage, held, visible, drawing: raf !== 0, quality, stats: stage?.builder.stats }; },
    /* Draws one frame at rest and returns it as a PNG; tools/render-still.js uses it to make the fallback picture. */
    snapshot(w, h, pose) {
      stage.size(w, h, 1); stage.render({ ...new Performer().pose, ...pose });
      const png = canvas.toDataURL('image/png'); fit(); return png;
    }
  };
}

const root = document.querySelector('[data-figurine]');
export const figurine = root && 'IntersectionObserver' in window && 'ResizeObserver' in window ? mount(root) : null;
