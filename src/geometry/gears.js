import * as T from 'three'
import { mesh } from './parts.js'
import { gearModule as mod, rad } from '../mechanics/dimensions.js'

// External spur gears. An involute above the base circle, a short root relief
// and a small allowance for backlash at the two pitch circles.
export function gear(g, m, count, bore, height, phase = 0) {
  const R = (mod * count) / 2,
    base = R * Math.cos(20 * rad),
    tip = R + 0.93 * mod,
    root = R - 1.24 * mod
  const inv = (a) => Math.tan(a) - a,
    delta = (Math.PI / (2 * count)) * 0.949 + inv(20 * rad)
  const half = (r) => delta - inv(Math.acos(Math.min(1, base / r)))
  const pts = []
  const add = (r, t) => pts.push(new T.Vector2(Math.cos(t) * r, Math.sin(t) * r))
  for (let i = 0; i < count; i++) {
    const center = ((i + phase) * 2 * Math.PI) / count
    add(root, center - Math.PI / count)
    add(root, center - half(root))
    for (let k = 0; k <= 5; k++) {
      const r = Math.max(root, base) + ((tip - Math.max(root, base)) * k) / 5
      add(r, center - half(r))
    }
    for (let k = 5; k >= 0; k--) {
      const r = Math.max(root, base) + ((tip - Math.max(root, base)) * k) / 5
      add(r, center + half(r))
    }
    add(root, center + half(root))
  }
  const s = new T.Shape(pts),
    h = new T.Path()
  h.absarc(0, 0, bore, 0, Math.PI * 2, true)
  s.holes.push(h)
  const geo = new T.ExtrudeGeometry(s, { depth: height, bevelEnabled: false, curveSegments: 60 })
  geo.translate(0, 0, -height / 2)
  const o = mesh(g, geo, m)
  o.rotation.x = -Math.PI / 2
  return o
}
export function ring(g, m, inner, outer, height, y) {
  const s = new T.Shape(),
    hole = new T.Path()
  s.absarc(0, 0, outer, 0, Math.PI * 2, false)
  hole.absarc(0, 0, inner, 0, Math.PI * 2, true)
  s.holes.push(hole)
  const geometry = new T.ExtrudeGeometry(s, {
    depth: height,
    bevelThickness: 0.005,
    bevelSize: 0.006,
    bevelSegments: 2,
    curveSegments: 52,
  })
  geometry.translate(0, 0, -height / 2)
  const o = mesh(g, geometry, m, [0, y, 0])
  o.rotation.x = -Math.PI / 2
  return o
}
