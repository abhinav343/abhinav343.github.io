import test from 'node:test';
import assert from 'node:assert/strict';
import { Performer, Spring, LIMITS, gazeFrom, shareGaze, soften, idleGaze } from '../assets/js/figurine/motion.js';

const face = { x: 700, y: 400 }, depth = 520;
const LIMITED = ['headYaw', 'headPitch', 'headRoll', 'bodyYaw', 'bodyPitch', 'bodyRoll', 'eyeYaw', 'eyePitch', 'antenna'];
const inLimits = (pose) => LIMITED.forEach((k) => assert.ok(Math.abs(pose[k]) <= LIMITS[k] + 1e-9, `${k} = ${pose[k]}`));
const run = (p, seconds, fps = 60, each) => { for (let i = 0; i < Math.round(seconds * fps); i++) { p.step(1 / fps); each?.(p.pose, i); } return p.pose; };
const at = (x, y) => gazeFrom({ x, y }, face, depth);

test('gaze points at the pointer: right is +yaw, up is +pitch, on the nose is zero', () => {
  assert.deepEqual(at(700, 400), { yaw: 0, pitch: 0 });
  assert.ok(at(900, 400).yaw > 0 && at(500, 400).yaw < 0);
  assert.ok(at(700, 100).pitch > 0 && at(700, 700).pitch < 0);
  assert.ok(Math.abs(at(900, 400).yaw + at(500, 400).yaw) < 1e-12, 'left and right mirror each other');
});

test('gaze survives far-off pointers, a zero-sized scene and bad numbers', () => {
  for (const g of [at(1e9, -1e9), gazeFrom({ x: 5, y: 5 }, face, 0), gazeFrom({ x: NaN, y: undefined }, face, NaN)]) {
    assert.ok(Number.isFinite(g.yaw) && Number.isFinite(g.pitch));
    assert.ok(Math.abs(g.yaw) <= Math.PI / 2 && Math.abs(g.pitch) <= Math.PI / 2);
  }
});

test('soften is gentle near zero, monotonic, and never passes its limit', () => {
  assert.ok(Math.abs(soften(0.01, 0.6) - 0.01) < 1e-5);
  let last = -Infinity;
  for (let v = -5; v <= 5; v += 0.05) { const s = soften(v, 0.6); assert.ok(s > last || Math.abs(s) > 0.5999); assert.ok(Math.abs(s) <= 0.6); last = s; }
});

test('the head does most of the turning, the body only a little', () => {
  const s = shareGaze({ yaw: 0.8, pitch: 0.4 });
  assert.ok(s.headYaw > 3 * s.bodyYaw && s.bodyYaw > 0);
  assert.ok(s.headPitch > 3 * s.bodyPitch && s.bodyPitch > 0);
});

test('spring reaches the target without overshooting', () => {
  const s = new Spring(6.5);
  for (let i = 0; i < 240; i++) assert.ok(s.step(1, 1 / 60) <= 1 + 1e-9);
  assert.ok(s.settled(1));
});

test('spring gives the same answer at 30, 60 and 144 fps', () => {
  const after = (fps) => { const s = new Spring(6.5); for (let i = 0; i < fps / 2; i++) s.step(1, 1 / fps); return s.value; };
  assert.ok(Math.abs(after(30) - after(60)) < 1e-9 && Math.abs(after(60) - after(144)) < 1e-9);
});

test('head, eyes and body turn towards the pointer on every side', () => {
  for (const [x, y] of [[0, 400], [1400, 400], [700, 0], [700, 900], [0, 0], [1400, 900]]) {
    const p = new Performer(); p.lookAt(at(x, y));
    const pose = run(p, 2.5), sx = Math.sign(x - 700), sy = Math.sign(400 - y);
    if (sx) assert.ok(pose.headYaw * sx > 0.15 && pose.bodyYaw * sx > 0.02 && pose.eyeYaw * sx > 0, `yaw at ${x},${y}`);
    if (sy) assert.ok(pose.headPitch * sy > 0.1 && pose.eyePitch * sy > 0, `pitch at ${x},${y}`);
    inLimits(pose);
  }
});

test('the eyes get there before the head, then relax as the neck catches up', () => {
  const p = new Performer(); run(p, 1); p.lookAt(at(1300, 400));
  const track = []; run(p, 3, 60, (pose) => track.push({ eye: pose.eyeYaw, head: pose.headYaw }));
  const end = track.at(-1), first = track.find((f) => f.eye >= end.eye * 0.9);
  assert.ok(first.head < 0.5 * end.head, `head already at ${first.head} of ${end.head}`);
  assert.ok(Math.max(...track.map((f) => f.eye)) > end.eye * 1.1);
});

test('a pointer jumping between corners never breaks the limits or snaps', () => {
  const p = new Performer(), corners = [[-4000, -4000], [6000, 5000], [6000, -4000], [-4000, 5000]];
  let last = { ...p.pose };
  run(p, 20, 60, (pose, i) => {
    if (i % 9 === 0) { const [x, y] = corners[(i / 9) % 4]; p.lookAt(at(x, y)); }
    inLimits(pose);
    assert.ok(Math.abs(pose.headYaw - last.headYaw) < 0.06, `head moved ${Math.abs(pose.headYaw - last.headYaw)} rad in one frame`);
    assert.ok(Math.abs(pose.bodyYaw - last.bodyYaw) < 0.015);
    assert.ok(Math.abs(pose.eyeYaw - last.eyeYaw) * 60 < 9, `eyes at ${Math.abs(pose.eyeYaw - last.eyeYaw) * 60} rad/s`);
    last = { ...pose };
  });
});

test('one-pixel trackpad noise does not show', () => {
  const p = new Performer(); p.lookAt(at(1000, 300)); run(p, 3);
  let min = Infinity, max = -Infinity;
  run(p, 2, 60, (pose, i) => { p.lookAt(at(1000 + (i % 2), 300 - (i % 2))); min = Math.min(min, pose.headYaw); max = Math.max(max, pose.headYaw); });
  assert.ok(max - min < 0.002, `head wandered ${max - min} rad`);
});

test('after the pointer leaves it lingers, then goes back to idling', () => {
  const p = new Performer(); p.lookAt(at(1400, 100)); run(p, 2);
  const following = p.pose.headPitch; p.release(); run(p, 0.2);
  assert.ok(Math.abs(p.pose.headPitch - following) < 0.02, 'no snap on exit');
  run(p, 4);
  assert.equal(p.target, null);
  assert.ok(Math.abs(p.pose.headPitch) < 0.1);
});

test('a lifted finger is remembered for longer, and answered more gently', () => {
  const m = new Performer(), t = new Performer();
  m.lookAt(at(1300, 400), 'mouse'); t.lookAt(at(1300, 400), 'touch');
  run(m, 2.5); run(t, 2.5);
  assert.ok(t.pose.headYaw < m.pose.headYaw && t.pose.headYaw > 0.1);
  m.release(); t.release(); run(m, 1); run(t, 1);
  assert.equal(m.target, null); assert.notEqual(t.target, null);
  run(t, 1.2); assert.equal(t.target, null);
});

test('idle motion is alive but small', () => {
  const p = new Performer(); let moved = 0, blinks = 0, was = 0;
  run(p, 30, 60, (pose) => { moved = Math.max(moved, Math.abs(pose.headYaw)); if (pose.lid > 0 && was === 0) blinks++; was = pose.lid; inLimits(pose); });
  assert.ok(moved > 0.05 && moved < 0.45, `idle head turn ${moved}`);
  assert.ok(blinks >= 4 && blinks <= 16, `${blinks} blinks in 30 s`);
  for (let t = 0; t < 60; t += 0.1) assert.ok(Math.abs(idleGaze(t).yaw) < 0.8);
});

test('hold still really stops, faces forward, and can be undone', () => {
  const p = new Performer(); p.lookAt(at(0, 0)); run(p, 1); p.hold(true); run(p, 3.5);
  assert.ok(p.still);
  for (const k of LIMITED) assert.ok(Math.abs(p.pose[k]) < 5e-3, `${k} = ${p.pose[k]}`);
  assert.ok(Math.abs(p.pose.breath) < 1e-3);
  const before = { ...p.pose }; run(p, 1);
  for (const k of LIMITED) assert.ok(Math.abs(p.pose[k] - before[k]) < 1e-3);
  p.hold(false); p.lookAt(at(1400, 400)); run(p, 2);
  assert.ok(!p.still && p.pose.headYaw > 0.15);
});

test('it only asks for full speed while something is going on', () => {
  const p = new Performer(); run(p, 2); assert.equal(p.alert, false);
  p.lookAt(at(1400, 400)); assert.equal(p.alert, true);
  run(p, 1); p.release(); run(p, 0.2); assert.equal(p.alert, true, 'still turning back');
  run(p, 4); assert.equal(p.alert, false);
});

test('at ten frames a second it takes the same time to turn as at sixty', () => {
  const slow = new Performer(), quick = new Performer(); slow.lookAt(at(1400, 400)); quick.lookAt(at(1400, 400));
  run(slow, 1, 10); run(quick, 1, 60);
  assert.ok(Math.abs(slow.pose.headYaw - quick.pose.headYaw) < 0.06);
});

test('a long pause or a bad time step cannot fling it', () => {
  const p = new Performer(); p.lookAt(at(1400, 400)); run(p, 0.1);
  const before = p.pose.headYaw;
  for (const dt of [30, NaN, -1, Infinity]) { p.step(dt); inLimits(p.pose); }
  assert.ok(Math.abs(p.pose.headYaw - before) < 0.2);
});
