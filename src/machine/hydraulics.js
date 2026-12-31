import * as T from 'three'
import { V, X, Y, Z } from '../mechanics/dimensions.js'
import { group, mesh, M, cyl, pin, box, bar, torus } from '../geometry/parts.js'

// Sweep a hose around a cubic curve. Reuse one indexed mesh and update its
// moving frame and vertices in place, even during a long drag.
function hose(parent, r, n = 20, k = 7) {
  const geo = new T.BufferGeometry(),
    positions = new T.BufferAttribute(new Float32Array((n + 1) * k * 3), 3),
    normals = new T.BufferAttribute(new Float32Array((n + 1) * k * 3), 3)
  const indices = []
  for (let i = 0; i < n; i++)
    for (let j = 0; j < k; j++) {
      const a = i * k + j,
        b = i * k + ((j + 1) % k)
      indices.push(a, b, a + k, b, b + k, a + k)
    }
  geo.setIndex(indices)
  geo.setAttribute('position', positions)
  geo.setAttribute('normal', normals)
  const o = mesh(parent, geo, M.hose)
  o.userData.dynamic = true
  o.castShadow = false
  const tangent = V(),
    prev = V(),
    side = V(),
    up = V(),
    pos = V(),
    nor = V()
  return (a, b, c, d) => {
    const path = new T.CubicBezierCurve3(a, b, c, d)
    for (let i = 0; i <= n; i++) {
      path.getPoint(i / n, pos)
      path.getTangent(i / n, tangent)
      if (!i) prev.copy(Math.abs(tangent.x) < 0.85 ? X : Z)
      side.crossVectors(tangent, prev).normalize()
      up.crossVectors(side, tangent).normalize()
      prev.copy(up)
      for (let j = 0; j < k; j++) {
        const t = (j * 2 * Math.PI) / k
        nor.copy(up).multiplyScalar(Math.cos(t)).addScaledVector(side, Math.sin(t))
        normals.setXYZ(i * k + j, nor.x, nor.y, nor.z)
        positions.setXYZ(i * k + j, pos.x + r * nor.x, pos.y + r * nor.y, pos.z + r * nor.z)
      }
    }
    positions.needsUpdate = normals.needsUpdate = true
    geo.computeBoundingSphere()
  }
}
export class Cylinder {
  constructor(parent, id, range, r = 0.083, axis = Z) {
    this.id = id
    this.range = range
    this.axis = axis
    const tag = id.startsWith('art') ? 'articulation' : id
    const g = (this.g = group(parent, [0, 0, 0], tag, { hydraulic: true, id }))
    const rod = (this.rod = group(g))
    // Dimensions refer to pin centres. The rod slides inside a fixed outer tube.
    const cap = (this.cap = range.min - 1.96 * r)
    const rodLength = (this.rodLength = range.max - cap + 1.38 * r)
    if (range.min - rodLength < r * 0.82) throw Error('Insufficient room for piston ' + id)
    pin(g, 0, 0, 0, r * 0.94, r * 3.3)
    cyl(g, M.darkGold, 0.74 * r, 1.45 * r, 0, r * 0.88)
    const sleeve = group(g, [0, 0, 0], tag, { shell: true })
    cyl(sleeve, M.gold, r, cap - 1.32 * r, 0, (cap + 1.32 * r) / 2)
    for (const y of [r * 1.41, cap - r * 0.55]) {
      cyl(g, M.iron, r * 1.065, r * 0.68, 0, y)
      cyl(g, M.amber, r * 1.1, r * 0.42, 0, y)
      cyl(g, M.darkGold, r * 1.12, r * 0.095, 0, y + 0.185 * r)
    }
    cyl(g, M.steel, r * 0.95, r * 0.44, 0, cap - 0.12 * r)
    cyl(g, M.silver, r * 0.79, r * 0.19, 0, cap + 0.1 * r)
    cyl(g, M.rubber, r * 0.59, r * 0.21, 0, cap + 0.17 * r)
    cyl(rod, M.chrome, 0.525 * r, rodLength, 0, -rodLength / 2)
    // A piston head is visible behind the translucent sleeve in Inspect mode.
    cyl(rod, M.steel, 0.88 * r, 0.53 * r, 0, -rodLength + 0.265 * r)
    cyl(rod, M.rubber, 0.9 * r, 0.15 * r, 0, -rodLength + 0.24 * r)
    cyl(rod, M.steel, 0.68 * r, 0.72 * r, 0, -r * 0.92)
    pin(rod, 0, 0, 0, 0.89 * r, 3 * r, 'z', M.steel)
    const a = 1.92 * r,
      b = cap - 1.1 * r
    for (const y of [a, b]) {
      cyl(g, M.steel, 0.28 * r, r * 0.6, r * 1.1, y, 0, 'x', 8)
      cyl(g, M.silver, 0.205 * r, r * 0.36, r * 1.37, y, 0, 'x', 6)
    }
    bar(g, M.hose, [1.45 * r, a, 0], [1.45 * r, b, 0], r * 0.127)
    for (let y = a + r * 1.1; y < b - 0.04; y += 0.36) box(g, M.iron, r * 0.64, 0.024, 0.035, 1.22 * r, y, 0)
    this.tail = V(1.5 * r, a, 0)
    this.bend = V(3 * r, a + 0.13, 0)
    this.hose = hose(parent, Math.min(0.013, r * 0.163))
    this.origin = V()
    this.end = V()
  }
  set(a, b, feed, preferred = this.axis) {
    this.origin.copy(a)
    this.end.copy(b)
    const y = b.clone().sub(a),
      len = y.length()
    y.normalize()
    const x = V().crossVectors(y, preferred)
    if (x.lengthSq() < 1e-5) x.crossVectors(y, Math.abs(y.x) < 0.9 ? X : Z)
    x.normalize()
    const z = V().crossVectors(x, y)
    this.g.position.copy(a)
    this.g.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(x, y, z))
    this.rod.position.y = len
    const inlet = feed || a.clone().addScaledVector(x, 0.1)
    const path = (p) => p.clone().applyQuaternion(this.g.quaternion).add(a)
    this.hose(
      path(this.tail),
      path(this.bend),
      inlet.clone().addScaledVector(x, 0.21).addScaledVector(y, -0.08),
      inlet,
    )
  }
}
