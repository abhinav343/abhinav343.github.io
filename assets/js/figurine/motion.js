/* How the builder moves. Plain numbers only: no three.js, no DOM, so node can test all of it.
   Angles are radians. Positive yaw looks to the viewer's right, positive pitch looks up. */

export const LIMITS = Object.freeze({
  headYaw: 0.62, headPitch: 0.34, headRoll: 0.13,
  bodyYaw: 0.16, bodyPitch: 0.05, bodyRoll: 0.045,
  eyeYaw: 0.42, eyePitch: 0.27,
  antenna: 0.2
});

/* Where the builder looks when nobody is pointing: ahead, then down at the star in its hand. */
const REST = { yaw: 0, pitch: 0 };
const STAR = { yaw: 0.62, pitch: -0.1 };
const IDLE_LOOP = 12;                 // seconds
const BLINK = 0.17;
const HOLD = { mouse: 0.4, touch: 1.8, focus: 4 };   // how long it keeps looking after the pointer has gone

export const clamp = (v, lo, hi) => v < lo ? lo : v > hi ? hi : v;
const finite = (v) => Number.isFinite(v) ? v : 0;

/* Bends smoothly towards the limit instead of hitting it: slope 1 at zero, never past `max`. */
export const soften = (v, max) => max * Math.tanh(v / max);

/* The pointer is treated as a point on a sheet of glass `depth` pixels in front of the face.
   atan keeps the answer sane at the edges of the screen and right on top of the nose. */
export function gazeFrom(pointer, face, depth) {
  const d = Math.max(1, finite(depth));
  return {
    yaw: Math.atan2(finite(pointer.x - face.x), d),
    pitch: Math.atan2(finite(face.y - pointer.y), d)
  };
}

/* The head and body share the turn; the eyes make up whatever is left. */
export function shareGaze(gaze) {
  const L = LIMITS;
  return {
    headYaw: soften(gaze.yaw * 0.62, L.headYaw),
    headPitch: soften(gaze.pitch * 0.55, L.headPitch),
    headRoll: soften(-gaze.yaw * 0.12, L.headRoll),
    bodyYaw: soften(gaze.yaw * 0.16, L.bodyYaw),
    bodyPitch: soften(gaze.pitch * 0.06, L.bodyPitch),
    bodyRoll: soften(-gaze.yaw * 0.045, L.bodyRoll)
  };
}

/* A critically damped spring, solved exactly, so 30, 60 and 144 fps all land in the same place. */
export class Spring {
  constructor(speed, value = 0) { this.speed = speed; this.value = value; this.velocity = 0; }
  step(target, dt) {
    const w = this.speed, gap = this.value - target, pull = this.velocity + w * gap, decay = Math.exp(-w * dt);
    this.value = target + (gap + pull * dt) * decay;
    this.velocity = (this.velocity - w * pull * dt) * decay;
    return this.value;
  }
  settled(target, eps = 5e-4) { return Math.abs(this.value - target) < eps && Math.abs(this.velocity) < eps * 4; }
}

/* Small repeatable random numbers, so a test run blinks at the same moments every time. */
function dice(seed) {
  let s = seed % 2147483647 || 1;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

export function idleGaze(t) {
  const phase = t % IDLE_LOOP;
  const base = phase > 6.5 && phase < 9.2 ? STAR : REST;
  return {
    yaw: base.yaw + 0.09 * Math.sin(t * 0.53) + 0.04 * Math.sin(t * 1.27 + 1),
    pitch: base.pitch + 0.035 * Math.sin(t * 0.71 + 2)
  };
}

/* The performer owns the state. Feed it where the pointer is; read the pose back. */
export class Performer {
  constructor({ seed = 343 } = {}) {
    this.roll = dice(seed);
    this.time = 0;
    this.held = false;
    this.target = null; this.last = null;
    this.idle = new Spring(2.5, 1);       // 1 while breathing, 0 when asked to hold still
    this.notice = new Spring(4);          // 0 looks around, 1 follows the pointer
    this.gazeYaw = new Spring(10); this.gazePitch = new Spring(10);
    this.head = { yaw: new Spring(6.5), pitch: new Spring(6.5), roll: new Spring(5) };
    this.body = { yaw: new Spring(3.6), pitch: new Spring(3.6), roll: new Spring(3.6) };
    this.brow = new Spring(7);
    this.wobble = { angle: 0, speed: 0, headWas: 0 };
    this.blinkAt = 1.6; this.blinkFor = 0; this.lastBlink = -9;
    this.pose = this.read();
  }

  /* gaze: {yaw, pitch} from gazeFrom(). kind: 'mouse' | 'touch' | 'focus' */
  lookAt(gaze, kind = 'mouse') {
    const yaw = clamp(finite(gaze.yaw), -1.45, 1.45), pitch = clamp(finite(gaze.pitch), -1.45, 1.45);
    if (this.target && Math.abs(yaw - this.target.yaw) > 0.7) this.blinkSoon();
    this.target = { yaw, pitch, kind, left: Infinity };
  }
  /* The pointer has left or the finger has lifted: linger, then go back to work. */
  release() { if (this.target && this.target.left === Infinity) this.target.left = HOLD[this.target.kind] ?? HOLD.mouse; }
  hold(on) { this.held = !!on; if (on) this.target = null; }
  blinkSoon() { if (this.time - this.lastBlink > 1.4) this.blinkAt = Math.min(this.blinkAt, this.time + 0.05); }

  step(seconds) {
    const dt = clamp(finite(seconds), 0, 0.1);        // a tab coming back must not fling the head
    this.time += dt;
    if (this.target && (this.target.left -= dt) <= 0) this.target = null;

    this.idle.speed = this.held ? 6 : 2.5;             // settles promptly when asked to hold still
    const awake = this.idle.step(this.held ? 0 : 1, dt);
    this.notice.speed = this.target ? 14 : 3;         // quick to notice, slow to lose interest
    const seen = this.notice.step(this.target ? 1 : 0, dt);
    const wander = idleGaze(this.time);
    if (this.target) this.last = this.target;
    const to = this.last || REST;
    // a finger covers more ground than a cursor, so it gets a gentler answer
    const k = seen * (to.kind === 'touch' ? 0.8 : 1);
    const gaze = {
      yaw: awake * (wander.yaw * (1 - seen) + to.yaw * k),
      pitch: awake * (wander.pitch * (1 - seen) + to.pitch * k)
    };
    this.gazeYaw.step(gaze.yaw, dt); this.gazePitch.step(gaze.pitch, dt);

    const share = shareGaze(gaze);
    this.head.yaw.step(share.headYaw, dt); this.head.pitch.step(share.headPitch, dt); this.head.roll.step(share.headRoll, dt);
    this.body.yaw.step(share.bodyYaw, dt); this.body.pitch.step(share.bodyPitch, dt); this.body.roll.step(share.bodyRoll, dt);
    this.brow.step(awake * clamp(0.35 * seen + gaze.pitch * 0.5, -0.3, 1), dt);
    this.shake(dt);
    this.blink(dt);
    return (this.pose = this.read());
  }

  /* The error bar on the cap is springy, so it trails the head a little. */
  shake(dt) {
    const w = this.wobble, now = this.head.yaw.value * 0.5 + this.head.roll.value;
    if (dt > 0) {
      const push = -(now - w.headWas) / dt * 5.5;
      for (let i = 0; i < 4; i++) {
        const h = dt / 4;
        w.speed += (push - 190 * w.angle - 11 * w.speed) * h;
        w.angle += w.speed * h;
      }
      if (Math.abs(w.angle) > LIMITS.antenna) { w.angle = clamp(w.angle, -LIMITS.antenna, LIMITS.antenna); w.speed = 0; }
    }
    w.headWas = now;
  }

  blink(dt) {
    if (this.blinkFor > 0) this.blinkFor = Math.max(0, this.blinkFor - dt);
    else if (!this.held && this.time >= this.blinkAt) {
      this.blinkFor = BLINK; this.lastBlink = this.time;
      this.blinkAt = this.time + (this.roll() < 0.18 ? 0.32 : 2.4 + this.roll() * 3.4);
    }
  }

  read() {
    const L = LIMITS, h = this.head, b = this.body, awake = clamp(this.idle.value, 0, 1);
    const headYaw = clamp(h.yaw.value, -L.headYaw, L.headYaw), headPitch = clamp(h.pitch.value, -L.headPitch, L.headPitch);
    const bodyYaw = clamp(b.yaw.value, -L.bodyYaw, L.bodyYaw), bodyPitch = clamp(b.pitch.value, -L.bodyPitch, L.bodyPitch);
    const breath = Math.sin(this.time * Math.PI * 2 / 4.4);
    const shut = this.blinkFor > 0 ? Math.sin(Math.PI * (1 - this.blinkFor / BLINK)) : 0;
    return {
      headYaw, headPitch, headRoll: clamp(h.roll.value, -L.headRoll, L.headRoll),
      bodyYaw, bodyPitch, bodyRoll: clamp(b.roll.value, -L.bodyRoll, L.bodyRoll),
      // the eyes lead: they cover the part of the gaze the neck has not reached yet
      eyeYaw: soften(this.gazeYaw.value - headYaw - bodyYaw, L.eyeYaw),
      eyePitch: soften(this.gazePitch.value - headPitch - bodyPitch, L.eyePitch),
      brow: this.brow.value, lid: shut, antenna: this.wobble.angle,
      breath: awake * breath, sway: awake * Math.sin(this.time * 0.9) * 0.5
    };
  }

  /* True while it is following something, or still turning back from it. Idle breathing needs fewer frames than this. */
  get alert() { return !!this.target || this.held || this.notice.value > 0.02; }

  /* True once it has come to rest after hold(true); the page can stop drawing. */
  get still() {
    return this.held && this.blinkFor === 0 && this.idle.settled(0) && Math.abs(this.wobble.angle) < 1e-3 && Math.abs(this.wobble.speed) < 1e-2 &&
      [this.gazeYaw, this.gazePitch, ...Object.values(this.head), ...Object.values(this.body), this.brow].every((s) => s.settled(0));
  }
}
