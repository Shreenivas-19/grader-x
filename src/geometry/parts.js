import * as T from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { V, X, Y, Z } from '../mechanics/dimensions.js'

const paint = (color, metalness = 0.18, roughness = 0.5, o = {}) =>
  new T.MeshStandardMaterial({ color, metalness, roughness, ...o })
export const M = {
  gold: paint(0xfca30a, 0.21, 0.35),
  yellow: paint(0xffb314, 0.16, 0.33),
  darkGold: paint(0xce7707, 0.28, 0.49),
  amber: paint(0xe68d04, 0.21, 0.36),
  black: paint(0x151b21, 0.32, 0.48),
  steel: paint(0x3d4750, 0.59, 0.39),
  iron: paint(0x252c32, 0.45, 0.51),
  silver: paint(0x9da6af, 0.71, 0.33),
  bright: paint(0xdbe4ed, 0.6, 0.26),
  chrome: paint(0xefefef, 0.94, 0.16),
  tire: paint(0x1d2024, 0.03, 0.84),
  rubber: paint(0x12161b, 0.08, 0.74),
  lug: paint(0x222529, 0.02, 0.8),
  hose: paint(0x14171b, 0.09, 0.47),
  seat: paint(0x37414b, 0.09, 0.9),
  glass: paint(0x416076, 0.49, 0.19, {
    transparent: true,
    opacity: 0.7,
    depthWrite: false,
    side: T.DoubleSide,
  }),
  white: paint(0xe7f2fa, 0.17, 0.18, { emissive: 0x495560 }),
  red: paint(0xe43222, 0.1, 0.24, { emissive: 0x471208 }),
  signal: paint(0xff7f16, 0.1, 0.25, { emissive: 0xb23b00 }),
  stripe: paint(0xffe09a, 0.05, 0.5),
}
const cache = new Map()
const geo = (key, fn) => {
  if (!cache.has(key)) cache.set(key, fn())
  return cache.get(key)
}
export function group(p, at = [0, 0, 0], tag = null, options = {}) {
  const g = new T.Group()
  if (at.isVector3) g.position.copy(at)
  else g.position.set(...at)
  if (tag) g.userData.tag = tag
  Object.assign(g.userData, options)
  p?.add(g)
  return g
}
export function mesh(p, geometry, material, at = [0, 0, 0]) {
  const m = new T.Mesh(geometry, material)
  if (at.isVector3) m.position.copy(at)
  else m.position.set(...at)
  m.castShadow = !material.transparent
  m.receiveShadow = true
  p.add(m)
  return m
}
export function box(p, m, w, h, d, x = 0, y = 0, z = 0, r = 0) {
  const geometry = geo(['b', w, h, d, r].join(), () =>
    r
      ? new RoundedBoxGeometry(w, h, d, 1, Math.min(r, w * 0.49, h * 0.49, d * 0.49))
      : new T.BoxGeometry(w, h, d),
  )
  return mesh(p, geometry, m, [x, y, z])
}
export function cyl(p, m, r, len, x = 0, y = 0, z = 0, axis = 'y', n = 22, top = r) {
  const geometry = geo(['c', r, len, n, top].join(), () => new T.CylinderGeometry(top, r, len, n, 1))
  const o = mesh(p, geometry, m, [x, y, z])
  if (axis === 'x') o.rotation.z = -Math.PI / 2
  else if (axis === 'z') o.rotation.x = Math.PI / 2
  return o
}
export function sphere(p, m, r, at) {
  return mesh(
    p,
    geo('sp' + r, () => new T.SphereGeometry(r, 18, 12)),
    m,
    at,
  )
}
export function torus(p, m, r, t, x, y, z, axis = 'z', segments = 48) {
  const o = mesh(
    p,
    geo(['t', r, t, segments].join(), () => new T.TorusGeometry(r, t, 8, segments)),
    m,
    [x, y, z],
  )
  if (axis === 'x') o.rotation.y = Math.PI / 2
  if (axis === 'y') o.rotation.x = Math.PI / 2
  return o
}
export function bar(p, m, a, b, width, depth = 0, round = 0.008, n = 12) {
  const start = a.isVector3 ? a : V(...a),
    end = b.isVector3 ? b : V(...b),
    d = end.clone().sub(start)
  const o = depth
    ? box(p, m, width, d.length(), depth, 0, 0, 0, round)
    : cyl(p, m, width, d.length(), 0, 0, 0, 'y', n)
  o.position.copy(start).lerp(end, 0.5)
  o.quaternion.setFromUnitVectors(Y, d.normalize())
  return o
}
export function rail(p, m, points, r = 0.018, rounded = false) {
  const path = new T.CurvePath(),
    pts = points.map((v) => V(...v))
  for (let i = 0; i < pts.length - 1; i++) {
    let a = pts[i],
      b = pts[i + 1]
    if (rounded && i > 0) a = a.clone().lerp(pts[i + 1], Math.min(0.22, 0.07 / a.distanceTo(pts[i + 1])))
    if (rounded && i < pts.length - 2) b = b.clone().lerp(pts[i], Math.min(0.22, 0.07 / b.distanceTo(pts[i])))
    path.add(new T.LineCurve3(a, b))
    if (rounded && i < pts.length - 2) {
      const c = pts[i + 1],
        e = c.clone().lerp(pts[i + 2], Math.min(0.22, 0.07 / c.distanceTo(pts[i + 2])))
      path.add(new T.QuadraticBezierCurve3(b, c, e))
    }
  }
  if (!rounded) {
    for (let i = 1; i < pts.length; i++) {
      bar(p, m, pts[i - 1], pts[i], r)
      if (i < pts.length - 1) sphere(p, m, r, pts[i])
    }
    return
  }
  // Sample each bend independently to retain the prescribed corner radii.
  const poly = []
  for (const seg of path.curves) poly.push(...seg.getPoints(seg.isLineCurve3 ? 1 : 5).slice(0, -1))
  poly.push(pts.at(-1))
  return mesh(p, new T.TubeGeometry(new T.CatmullRomCurve3(poly), poly.length * 3, r, 8, false), m)
}
// XY profile extruded symmetrically along Z, used for plate steel and the curved blade.
export function plate(p, m, points, thick, z = 0, bevel = 0.006) {
  const shape = new T.Shape(points.map((a) => new T.Vector2(...a)))
  const geometry = new T.ExtrudeGeometry(shape, {
    depth: thick,
    bevelEnabled: bevel > 0,
    bevelSegments: 2,
    bevelSize: bevel,
    bevelThickness: bevel,
    curveSegments: 10,
  })
  geometry.translate(0, 0, -thick / 2)
  return mesh(p, geometry, m, [0, 0, z])
}
export function bolt(p, x, y, z, r = 0.022, axis = 'z', m = M.silver) {
  cyl(p, M.iron, r * 1.25, r * 0.56, x, y, z, axis, 12)
  cyl(p, m, r, r * 1.16, x, y, z, axis, 6)
}
export function pin(p, x, y, z, r = 0.078, len = 0.27, axis = 'z', m = M.gold) {
  cyl(p, m, r * 1.4, len * 0.7, x, y, z, axis)
  cyl(p, M.iron, r * 1.07, len * 0.96, x, y, z, axis)
  cyl(p, M.silver, r * 0.82, len, x, y, z, axis)
  cyl(p, M.steel, r * 0.53, len + 0.015, x, y, z, axis, 6)
}
export function label(p, text, at, w, h, yaw = 0, style = 'name') {
  if (typeof document === 'undefined') return
  const c = document.createElement('canvas')
  c.width = 768
  c.height = 156
  const ctx = c.getContext('2d')
  ctx.fillStyle = style === 'name' ? '#101419' : '#ffd037'
  ctx.fillRect(0, 0, c.width, c.height)
  ctx.font = 'italic 1000 133px Arial, sans-serif'
  ctx.textBaseline = 'middle'
  ctx.save()
  ctx.translate(32, 84)
  const width = ctx.measureText(text).width
  ctx.scale(700 / width, 1)
  ctx.fillStyle = style === 'name' ? 'white' : '#151719'
  if (text.endsWith(' X') && style === 'name') {
    ctx.fillText(text.slice(0, -1), 0, 0)
    ctx.fillStyle = '#ffbf16'
    ctx.fillText('X', ctx.measureText(text.slice(0, -1)).width, 0)
  } else ctx.fillText(text, 0, 0)
  ctx.restore()
  const map = new T.CanvasTexture(c)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  const o = mesh(p, new T.PlaneGeometry(w, h), paint(0xffffff, 0.03, 0.59, { map }), at)
  o.rotation.y = yaw
  return o
}
// Each rigid transform is kept independent. Only static siblings with identical
// materials are batched. This leaves pivot hierarchy and selection metadata intact.
export function batch(g) {
  const batches = new Map()
  for (const o of [...g.children]) {
    if (o.isGroup) {
      batch(o)
      continue
    }
    if (!o.isMesh || o.userData.dynamic || o.isInstancedMesh || o.material.transparent) continue
    const arr = batches.get(o.material) ?? []
    arr.push(o)
    batches.set(o.material, arr)
  }
  for (const [material, objects] of batches) {
    if (objects.length < 2) continue
    const parts = objects.map((o) => {
      o.updateMatrix()
      const a = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()
      a.applyMatrix4(o.matrix)
      for (const att of Object.keys(a.attributes))
        if (!['normal', 'uv', 'position'].includes(att)) a.deleteAttribute(att)
      return a
    })
    const result = mergeGeometries(parts)
    if (result) {
      g.remove(...objects)
      mesh(g, result, material)
    }
    for (const a of parts) a.dispose()
  }
}
export function link(p, m, length, r) {
  const o = cyl(p, m, r, length, 0, 0, 0, 'y', 16)
  o.userData.dynamic = true
  return (a, b) => {
    o.position.copy(a).lerp(b, 0.5)
    o.quaternion.setFromUnitVectors(Y, b.clone().sub(a).normalize())
  }
}
