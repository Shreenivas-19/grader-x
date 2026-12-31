import { Quaternion } from 'three'
import {
  V,
  X,
  Y,
  Z,
  limits as L,
  defaults,
  drawPins,
  ball,
  king,
  armLength,
  armOrigin,
  armBase,
  leanBase,
  leanEnd,
  tieEnd,
  steerAnchor,
  articulationPins,
  pitchBase,
  pitchPivot,
  pitchEye,
  shiftBase,
  shiftEye,
  circleTeeth,
  pinionTeeth,
} from './dimensions.js'

const lerp = (a, b, v) => a + ((b - a) * v) / 10
const angle = (v, max) => (v * 0.2 - 1) * max
const ends = (min, max, value) => ({ min, max, value, stroke: value - min, capacity: max - min })
export const pinLength = (a, b) => a.distanceTo(b)
// Solve R in SO(3) with a ball joint at the origin. Differential of the
// i-th pin distance is (R eye_i × n_i) · dRotation, in the parent frame.
export function solveDraw(values, previous) {
  const q = previous?.clone() ?? new Quaternion(),
    targets = drawPins.map((p) => p.mid + (values[p.id] / 10 - 0.5) * p.travel)
  const joint = V(),
    dir = V(),
    step = V(),
    rows = [V(), V(), V()],
    F = [0, 0, 0],
    u = V(),
    w = V(),
    t = V(),
    change = new Quaternion()
  for (let i = 0; i < 16; i++) {
    let error = 0
    for (let k = 0; k < 3; k++) {
      const pin = drawPins[k]
      joint.copy(pin.eye).applyQuaternion(q)
      dir.copy(joint).add(ball).sub(pin.base)
      F[k] = targets[k] - dir.length()
      error = Math.max(error, Math.abs(F[k]))
      rows[k].crossVectors(joint, dir.normalize())
    }
    if (error < 1e-9 && Math.abs(q.w) > 0.94) return q
    const [a, b, c] = rows
    u.crossVectors(b, c)
    w.crossVectors(c, a)
    t.crossVectors(a, b)
    const det = a.dot(u)
    if (!Number.isFinite(det) || Math.abs(det) < 1e-7) break
    step.copy(u).multiplyScalar(F[0]).addScaledVector(w, F[1]).addScaledVector(t, F[2]).divideScalar(det)
    const magnitude = step.length()
    if (magnitude < 1e-13) break
    q.premultiply(change.setFromAxisAngle(step.normalize(), Math.min(0.2, magnitude))).normalize()
  }
  if (previous) return solveDraw(values)
  throw new RangeError('Drawbar outside its calibrated workspace')
}
// The useful intervals of these revolute linkages are monotone in cylinder length.
function drive(lo, hi, length, v) {
  let a = lo,
    b = hi
  const l = length(a),
    h = length(b),
    min = Math.min(l, h),
    max = Math.max(l, h),
    target = lerp(min, max, v)
  for (let i = 0; i < 38; i++) {
    const m = (a + b) * 0.5
    if (length(m) < target === l < h) a = m
    else b = m
  }
  return { theta: (a + b) * 0.5, ram: ends(min, max, target) }
}
export const pitchLength = (a) => pitchBase.distanceTo(pitchEye.clone().applyAxisAngle(Z, a).add(pitchPivot))
export const ripPoint = (a) => V(armLength * Math.cos(a), armLength * Math.sin(a), 0).add(armOrigin)
export const leanPoint = (side, lean) =>
  leanEnd
    .clone()
    .applyAxisAngle(X, lean)
    .add(V(0, 0, side * king))
export const steeringPoint = (side, yaw, lean) =>
  tieEnd(side)
    .applyAxisAngle(Y, yaw)
    .applyAxisAngle(X, lean)
    .add(V(0, 0, side * king))
export const steerPin = (yaw, lean) =>
  V(0.36, -0.222, -0.055)
    .applyAxisAngle(Y, yaw)
    .applyAxisAngle(X, lean)
    .add(V(0, 0, king))
export const rodGap = 2 * (king - 0.055)
export function solveSteering(mean, lean) {
  // Find the difference in knuckle angles that preserves the rigid transverse tie rod.
  const diff = (d) => steeringPoint(1, mean + d, lean).distanceTo(steeringPoint(-1, mean - d, lean)) - rodGap
  let a = -0.19,
    b = 0.19
  if (diff(a) * diff(b) > 0) throw new RangeError('Steering beyond stop')
  for (let i = 0; i < 36; i++) {
    const m = (a + b) / 2
    if (diff(m) > 0) a = m
    else b = m
  }
  return [mean + (a + b) / 2, mean - (a + b) / 2]
}
export function pose(input = {}, previous) {
  const values = { ...defaults, ...input }
  for (const id in defaults) {
    if (!Number.isFinite(values[id])) throw new RangeError('Non-finite slider position')
    values[id] = Math.min(10, Math.max(0, values[id]))
  }
  const draw = solveDraw(values, previous?.draw)
  const rams = {}
  for (const p of drawPins) {
    const len = p.eye.clone().applyQuaternion(draw).add(ball).distanceTo(p.base)
    rams[p.id] = ends(p.mid - p.travel / 2, p.mid + p.travel / 2, len)
  }
  const pitch = drive(-L.pitch, L.pitch, pitchLength, values.pitch)
  const rip = drive(L.ripLow, L.ripHigh, (a) => ripPoint(a).distanceTo(armBase), values.ripper)
  rams.pitch = pitch.ram
  rams.ripper = rip.ram
  const side = angle(values.side, L.side),
    mid = shiftEye.z - shiftBase.z
  rams.side = ends(mid - L.side, mid + L.side, mid + side)
  const lean = angle(values.lean, L.lean),
    steering = angle(values.steering, L.steering),
    articulation = angle(values.articulation, L.articulation)
  const knuckles = solveSteering(steering, lean)
  rams.steering = ends(1.12, 1.645, steerPin(knuckles[0], lean).distanceTo(steerAnchor))
  const leanLen = (a) => leanPoint(1, a).distanceTo(leanBase)
  rams.lean = ends(leanLen(-L.lean), leanLen(L.lean), leanLen(lean))
  for (const s of [1, -1]) {
    const [a, b] = articulationPins(s),
      dist = (theta) => a.distanceTo(b.clone().applyAxisAngle(Y, theta))
    rams[s === 1 ? 'artL' : 'artR'] = ends(
      dist(s * L.articulation),
      dist(-s * L.articulation),
      dist(articulation),
    )
  }
  const circle = angle(values.circle, L.circle)
  const bladeUp = Y.clone().applyQuaternion(draw)
  const roll = Math.atan2(bladeUp.z, bladeUp.y)
  const center = Z.clone().applyQuaternion(draw)
  return {
    values,
    draw,
    rams,
    roll,
    center: Math.atan2(center.x, center.z),
    pitch: pitch.theta,
    ripper: rip.theta,
    side,
    circle,
    pinion: (-circle * circleTeeth) / pinionTeeth,
    articulation,
    lean,
    steering,
    knuckles,
  }
}
