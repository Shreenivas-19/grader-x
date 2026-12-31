import * as T from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import {
  V,
  X,
  Y,
  Z,
  axleX,
  hubY,
  king,
  rearAxles,
  sides,
  leanEnd,
  leanBase,
  tieEnd,
  steerAnchor,
} from '../mechanics/dimensions.js'
import { rodGap, leanPoint, steeringPoint, steerPin } from '../mechanics/kinematics.js'
import { M, group, box, cyl, bar, torus, bolt, pin, mesh, link, batch } from '../geometry/parts.js'
import { Cylinder } from './hydraulics.js'

let tire
function wheel() {
  if (tire) return tire.clone()
  const g = (tire = group(null))
  const profile = [
    [0.371, -0.172],
    [0.409, -0.219],
    [0.484, -0.242],
    [0.56, -0.249],
    [0.642, -0.235],
    [0.711, -0.208],
    [0.748, -0.165],
    [0.754, -0.112],
    [0.756, 0],
    [0.754, 0.112],
    [0.748, 0.165],
    [0.711, 0.208],
    [0.642, 0.235],
    [0.56, 0.249],
    [0.484, 0.242],
    [0.409, 0.219],
    [0.371, 0.172],
    [0.371, -0.172],
  ]
  mesh(
    g,
    new T.LatheGeometry(
      profile.map((p) => new T.Vector2(...p)),
      64,
    ),
    M.tire,
  ).rotation.x = Math.PI / 2
  // Blocks are staggered across the centre seam and turn down over each shoulder.
  const blocks = new T.InstancedMesh(new RoundedBoxGeometry(0.126, 0.077, 0.291, 1, 0.014), M.lug, 64)
  const stamps = new T.InstancedMesh(new RoundedBoxGeometry(0.135, 0.059, 0.077, 1, 0.012), M.lug, 64)
  const matrix = new T.Matrix4(),
    e = new T.Euler(),
    q = new T.Quaternion(),
    pos = V(),
    size = V(1, 1, 1)
  for (let j = 0; j < 64; j++) {
    const s = j % 2 ? 1 : -1,
      theta = (Math.PI * 2 * j) / 64
    e.set(-s * 0.137, s * 0.48, theta, 'ZXY')
    matrix.compose(pos.set(0, 0.748, s * 0.116).applyAxisAngle(Z, theta), q.setFromEuler(e), size)
    blocks.setMatrixAt(j, matrix)
    e.set(-s * 0.93, s * 0.245, theta - 0.069, 'ZXY')
    matrix.compose(pos.set(0, 0.702, s * 0.211).applyAxisAngle(Z, theta - 0.069), q.setFromEuler(e), size)
    stamps.setMatrixAt(j, matrix)
  }
  for (const o of [blocks, stamps]) {
    o.castShadow = true
    o.receiveShadow = true
    g.add(o)
  }
  for (const s of sides) {
    torus(g, M.rubber, 0.615, 0.008, 0, 0, s * 0.241)
    torus(g, M.lug, 0.59, 0.005, 0, 0, s * 0.248)
    torus(g, M.rubber, 0.464, 0.011, 0, 0, s * 0.237)
    torus(g, M.lug, 0.422, 0.008, 0, 0, s * 0.226)
    torus(g, M.gold, 0.389, 0.025, 0, 0, s * 0.204)
    torus(g, M.darkGold, 0.34, 0.024, 0, 0, s * 0.162)
    cyl(g, M.darkGold, 0.364, 0.062, 0, 0, s * 0.129, 'z', 48)
    cyl(g, M.gold, 0.307, 0.041, 0, 0, s * 0.16, 'z', 48)
    cyl(g, M.amber, 0.239, 0.038, 0, 0, s * 0.185, 'z', 36)
    cyl(g, M.darkGold, 0.17, 0.086, 0, 0, s * 0.205, 'z', 40)
    cyl(g, M.yellow, 0.15, 0.081, 0, 0, s * 0.218, 'z', 36)
    cyl(g, M.gold, 0.123, 0.026, 0, 0, s * 0.262, 'z', 32)
    cyl(g, M.darkGold, 0.041, 0.01, 0, 0, s * 0.278, 'z', 12)
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI) / 6,
        x = Math.sin(a),
        y = Math.cos(a)
      bolt(g, 0.205 * x, 0.205 * y, 0.206 * s, 0.0165, 'z', M.steel)
      if (i % 2 === 0) cyl(g, M.darkGold, 0.026, 0.008, 0.275 * x, 0.275 * y, 0.183 * s, 'z', 16)
    }
  }
  cyl(g, M.amber, 0.392, 0.33, 0, 0, 0, 'z', 48)
  batch(g)
  return g
}
export function buildTandem(rear) {
  const g = group(rear, [0, 0, 0], 'tandem')
  cyl(g, M.iron, 0.255, 1.85, 2.2, 0.82, 0, 'z')
  for (const s of sides) {
    box(g, M.darkGold, 2.13, 0.51, 0.31, 2.2, 0.787, s * 0.767, 0.09)
    box(g, M.amber, 2.07, 0.43, 0.31, 2.2, 0.82, s * 0.78, 0.072)
    for (const x of rearAxles) {
      cyl(g, M.iron, 0.26, 0.57, x, hubY, s * 0.8, 'z')
      const w = wheel()
      w.position.set(x, hubY, s * 1.131)
      g.add(w)
    }
  }
}
export function buildAxle(front, ram, registry) {
  const g = group(front, [axleX, hubY, 0], 'lean')
  box(g, M.amber, 0.28, 0.265, king * 2, 0, 0, 0, 0.045)
  box(g, M.yellow, 0.34, 0.154, 1.33, 0, 0.066, 0, 0.031)
  pin(g, 0, 0, 0, 0.18, 0.735, 'x', M.amber)
  const leans = [],
    turns = []
  for (const s of sides) {
    const z = king * s
    const tilt = group(g, [0, 0, z], 'lean'),
      turn = group(tilt, [0, 0, 0], 'steering')
    leans.push(tilt)
    turns.push(turn)
    pin(g, 0, 0, z, 0.098, 0.47, 'x', M.darkGold)
    // The upper bar connects two forks that rotate about parallel longitudinal pins.
    bar(tilt, M.gold, [0, 0, 0], leanEnd, 0.145, 0.126)
    pin(tilt, ...leanEnd.toArray(), 0.06, 0.23, 'x')
    cyl(tilt, M.steel, 0.102, 0.442, 0, 0, 0, 'y')
    cyl(turn, M.amber, 0.12, 0.24)
    cyl(turn, M.iron, 0.129, 0.35, 0, 0, s * 0.15, 'z')
    cyl(turn, M.gold, 0.135, 0.062, 0, 0, s * 0.142, 'z')
    const w = wheel()
    w.position.z = 0.33 * s
    turn.add(w)
    bar(turn, M.iron, [0, -0.024, 0], tieEnd(s), 0.051)
    pin(turn, ...tieEnd(s).toArray(), 0.044, 0.155, 'y', M.steel)
    if (s > 0) {
      bar(turn, M.steel, tieEnd(1), [0.36, -0.222, -0.055], 0.038)
      bar(turn, M.iron, [0.02, -0.134, 0], [0.36, -0.222, -0.055], 0.041)
    }
    box(g, M.darkGold, 0.165, 0.234, 0.21, 0, 0, z - s * 0.08, 0.02)
  }
  bar(g, M.gold, [-0.05, 0.038, -0.535], leanBase, 0.073)
  bar(g, M.iron, [0.056, 0, -0.595], steerAnchor, 0.071)
  const tie = link(group(g, [0, 0, 0], 'steering'), M.silver, rodGap, 0.029)
  // The lean bar sits above the cylinder, with a fixed offset on both forks.
  const offset = V(0.134, 0.102, 0)
  for (const fork of leans) bar(fork, M.gold, leanEnd, leanEnd.clone().add(offset), 0.043)
  const connector = link(g, M.steel, 2 * king, 0.039)
  const steer = (registry.steering = new Cylinder(g, 'steering', ram.steering, 0.061, Y))
  const lean = (registry.lean = new Cylinder(g, 'lean', ram.lean, 0.059, X))
  return (p) => {
    for (let i = 0; i < 2; i++) {
      leans[i].rotation.x = p.lean
      turns[i].rotation.y = p.knuckles[i]
    }
    tie(...sides.map((s, i) => steeringPoint(s, p.knuckles[i], p.lean)))
    connector(...sides.map((s) => leanPoint(s, p.lean).add(offset.clone().applyAxisAngle(X, p.lean))))
    steer.set(steerAnchor, steerPin(p.knuckles[0], p.lean), V(0.15, 0.03, -0.58))
    lean.set(leanBase, leanPoint(1, p.lean), V(-0.15, 0.08, -0.535))
  }
}
