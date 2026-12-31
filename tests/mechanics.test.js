import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  V,
  Z,
  X,
  Y,
  axleX,
  hubY,
  king,
  circleCenter,
  pitchPivot,
  defaults,
  sides,
  drawPins,
  ball,
  armLength,
  shiftEye,
  shiftBase,
  armHeight,
  armOrigin,
  limits,
  articulationPins,
  circleTeeth,
  pinionTeeth,
} from '../src/mechanics/dimensions.js'
import { pose, pitchLength, steeringPoint, rodGap } from '../src/mechanics/kinematics.js'
import { createGrader } from '../src/machine/grader.js'
const keys = Object.keys(defaults)
const near = (a, b, eps = 1e-7) => assert.ok(Number.isFinite(a) && Math.abs(a - b) < eps, a + ' vs ' + b)
function check(p) {
  near(p.draw.length(), 1)
  for (const [id, ram] of Object.entries(p.rams)) {
    assert.ok(Number.isFinite(ram.value))
    assert(ram.stroke >= -1e-8 && ram.stroke <= ram.capacity + 1e-8, id + ' exceeds stroke')
  }
  for (const { eye, base, mid, travel, id } of drawPins) {
    const pin = eye.clone().applyQuaternion(p.draw).add(ball)
    near(pin.distanceTo(base), mid + travel * (p.values[id] / 10 - 0.5))
  }
  for (const id of ['left', 'right', 'center', 'side', 'pitch', 'ripper']) {
    const r = p.rams[id]
    near(r.stroke / r.capacity, p.values[id] / 10)
  }
  near(pitchLength(p.pitch), p.rams.pitch.value)
  near(steeringPoint(1, p.knuckles[0], p.lean).distanceTo(steeringPoint(-1, p.knuckles[1], p.lean)), rodGap)
  near(p.pinion * pinionTeeth + p.circle * circleTeeth, 0)
  assert(Math.abs(p.circle) <= limits.circle + 1e-9)
  assert(Math.abs(p.articulation) <= limits.articulation + 1e-9)
  assert(p.ripper >= limits.ripLow && p.ripper <= limits.ripHigh)
}
function corners(n) {
  return Object.fromEntries(keys.map((id, i) => [id, ((n >> i) & 1) * 10]))
}
test('Ten independent ranges with fractional and endpoint targets', () => {
  for (const k of keys)
    for (const value of [0, 1.37, 2.5, 3.82, 5, 6.19, 7.5, 9.46, 10]) {
      const p = pose({ [k]: value })
      check(p)
      for (const other of keys) near(p.values[other], k === other ? value : defaults[other])
    }
  assert.throws(() => pose({ center: NaN }), RangeError)
  near(pose({ pitch: 12 }).values.pitch, 10)
  near(pose({ lean: -2 }).values.lean, 0)
})
test('All 1,024 corner cases and 5,000 seeded configurations', () => {
  let p,
    seed = 141019
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  for (let i = 0; i < 6024; i++) {
    const input = i < 1024 ? corners(i) : Object.fromEntries(keys.map((k) => [k, random() * 10]))
    p = pose(input, p)
    check(p)
  }
})
test('No drawbar solution jumps or drift on repeated reversals', () => {
  let p = pose()
  for (let i = 0; i < 10; i++)
    for (let j = 0; j <= 200; j++) {
      const x = j <= 100 ? j / 10 : 20 - j / 10
      const q = pose({ left: x, right: 10 - x, center: x }, p)
      if (j) assert(q.draw.angleTo(p.draw) < 0.02)
      p = q
    }
  near(pose(defaults, p).draw.angleTo(pose().draw), 0)
})
test('Lift, steering, articulation and circle sign conventions', () => {
  assert(pose({ left: 0, right: 10 }).roll * pose({ left: 10, right: 0 }).roll < 0)
  near(pose({ left: 5, right: 5 }).roll, 0)
  const p = pose({ steering: 10, articulation: 10 })
  assert(p.knuckles[0] > p.knuckles[1])
  assert(p.rams.artL.value < p.rams.artR.value)
  assert(pose({ circle: 3 }).pinion > 0)
  assert(pose({ ripper: 0 }).ripper > pose({ ripper: 10 }).ripper)
})
test('Scene graph preserves ten physical pin spans, overlap and four-bar closure', () => {
  const g = createGrader()
  assert.equal(Object.keys(g.registry).length, 10)
  for (let i = 0; i < 1024; i++) {
    const p = pose(corners(i))
    g.update(p)
    for (const [key, c] of Object.entries(g.registry)) {
      const a = c.g.getWorldPosition(V()),
        b = c.rod.getWorldPosition(V())
      const delta = b.distanceTo(a)
      near(delta, p.rams[key].value)
      assert(delta - c.rodLength > 0 && delta - c.rodLength < c.cap)
      near(a.distanceTo(c.g.parent.localToWorld(c.origin.clone())), 0)
      near(b.distanceTo(c.g.parent.localToWorld(c.end.clone())), 0)
      assert(c.g.quaternion.toArray().every(Number.isFinite))
      near(c.g.scale.lengthSq(), 3)
      near(c.rod.scale.lengthSq(), 3)
    }
    const r = g.ripper
    for (const [k, link] of r.links.entries()) {
      const tip = link.localToWorld(V(armLength, 0, 0))
      const mount = r.tool.localToWorld(V(0, (k % 2) * armHeight, link.position.z))
      near(tip.distanceTo(mount), 0)
    }
    const side = g.blade.board.localToWorld(shiftEye.clone())
    near(side.distanceTo(g.registry.side.rod.getWorldPosition(V())), 0)
    const axis = g.blade.board.localToWorld(V(0, 0, 1)).sub(g.blade.board.getWorldPosition(V()))
    near(axis.length(), 1)
    near(axis.dot(side.clone().sub(g.blade.pitch.localToWorld(shiftBase.clone()))), p.rams.side.value)
    near(g.blade.draw.getWorldPosition(V()).distanceTo(g.front.localToWorld(ball.clone())), 0)
    for (const s of sides) {
      const [base, end] = articulationPins(s)
      const c = g.registry[s === 1 ? 'artL' : 'artR']
      near(base.distanceTo(c.g.getWorldPosition(V())), 0)
      near(g.front.localToWorld(end).distanceTo(c.rod.getWorldPosition(V())), 0)
    }
    near(g.rear.position.length(), 0)
    near(g.front.position.length(), 0)
    near(g.ripper.tool.position.distanceTo(armOrigin), armLength)
  }
})
test('All 10,201 steering / wheel lean combinations close the tie rod', () => {
  for (let i = 0; i <= 100; i++)
    for (let j = 0; j <= 100; j++) check(pose({ lean: i / 10, steering: j / 10 }))
})
test('Moldboard envelope clears both steered tire envelopes at 729 blade settings', () => {
  // Conservative bounds in local coordinates. A separating plane suffices for each pair.
  const tires = []
  for (let i = 0; i <= 10; i++)
    for (let j = 0; j <= 10; j++) {
      const p = pose({ steering: i, lean: j })
      for (const [k, s] of sides.entries()) {
        const axis = Z.clone().applyAxisAngle(Y, p.knuckles[k]).applyAxisAngle(X, p.lean)
        const center = V(axleX, hubY, s * king).addScaledVector(axis, 0.33 * s)
        tires.push({ axis, center })
      }
    }
  for (let n = 0; n < 729; n++) {
    const p = pose(
      Object.fromEntries(
        ['left', 'right', 'center', 'circle', 'side', 'pitch'].map((id, i) => [
          id,
          (Math.floor(n / 3 ** i) % 3) * 5,
        ]),
      ),
    )
    const corners = []
    for (const x of [-0.64, -0.155])
      for (const y of [-0.255, 0.478])
        for (const z of [-2.02, 2.02]) {
          corners.push(
            V(x, y, z + p.side)
              .applyAxisAngle(Z, p.pitch)
              .add(pitchPivot)
              .applyAxisAngle(Y, p.circle)
              .add(circleCenter)
              .applyQuaternion(p.draw)
              .add(ball),
          )
        }
    for (const { axis, center } of tires) {
      const separates = (normal) => {
        const axial = Math.min(1, Math.abs(normal.dot(axis)))
        const extent = 0.81 * Math.sqrt(1 - axial * axial) + 0.265 * axial
        const boundary = normal.dot(center) + extent
        return corners.every((v) => v.dot(normal) > boundary)
      }
      if (separates(X)) continue
      const tip = corners.reduce((v, q) => (q.x < v.x ? q : v))
      const delta = tip.clone().sub(center)
      const radial = delta.clone().addScaledVector(axis, -delta.dot(axis)).normalize()
      const outward = axis.clone().multiplyScalar(Math.sign(delta.dot(axis)))
      let found = false
      for (let i = 0; i <= 40 && !found; i++)
        found = separates(
          radial
            .clone()
            .lerp(outward, i / 40)
            .normalize(),
        )
      assert(found, JSON.stringify({ n, tip, axis, center }))
    }
  }
})
