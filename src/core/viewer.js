import * as T from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { createGrader } from '../machine/grader.js'
import { V } from '../mechanics/dimensions.js'
import { studio, mapParts, setView, family } from './finish.js'
export const views = {
  perspective: 'Perspective',
  front: 'Front',
  rear: 'Rear',
  left: 'Left side',
  right: 'Right side',
  top: 'Top',
  under: 'Underbody',
  blade: 'Blade assembly',
  axle: 'Front axle',
  articulation: 'Articulation joint',
  ripper: 'Rear ripper',
}
const vectors = {
  perspective: [-0.652, 0.356, 1],
  front: [-1, 0.032, 0],
  rear: [1, 0.039, 0],
  left: [0, 0.01, 1],
  right: [0, 0.01, -1],
  top: [0, 1, 0.0004],
  under: [0, -1, 0.0004],
  blade: [-0.34, 0.16, 1],
  axle: [-1, 0.32, 0.405],
  articulation: [-0.335, -1, 0.6],
  ripper: [0.873, 0.36, 1],
}
const detailViews = {
  left: ['Left lift', [-0.4, 0.11, 1], 3.52],
  right: ['Right lift', [-0.4, 0.11, -1], 3.52],
  center: ['Center shift', [1, 0.2, 0.15], 3.56],
  circle: ['Circle gearing', [-0.51, -1, -0.04], 1.78],
  side: ['Slide rails', [1, -0.19, 0.12], 4.7],
  pitch: ['Pitch linkage', [0.37, -0.47, 1], 2.8],
  steering: ['Steering linkage', [1, -0.54, 0.1], 4.2],
  lean: ['Lean linkage', [-1, 0.38, 0.09], 4.22],
  articulation: ['Chassis hinge', [0.1, -1, 0.24], 4.1],
  ripper: ['Ripper linkage', [0.67, 0.21, 1], 4.5],
}
const closeups = ['axle', 'articulation', 'blade', 'ripper']
export function viewer(canvas, events, initial) {
  const renderer = new T.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: true,
    powerPreference: 'high-performance',
  })
  renderer.toneMapping = T.ACESFilmicToneMapping
  renderer.toneMappingExposure = 0.92
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(30, 1, 0.045, 180)
  const lab = studio(renderer, scene),
    model = createGrader()
  scene.add(model.root)
  const parts = mapParts(model.root),
    pickables = parts.map((p) => p.o),
    meta = new Map(parts.map((p) => [p.o, p]))
  const controls = new OrbitControls(camera, canvas)
  controls.minDistance = 0.65
  controls.maxDistance = 63
  controls.zoomSpeed = 1.1
  controls.screenSpacePanning = true
  controls.mouseButtons.MIDDLE = T.MOUSE.PAN
  controls.maxPolarAngle = Math.PI - 0.0002
  controls.minPolarAngle = 0.0002
  let mode = 'standard',
    selection = null,
    current = initial,
    currentView = 'perspective',
    queued = 0,
    transition = null,
    quality = 'high',
    grid = true,
    dirty = null
  const triad = document.getElementById('axes'),
    axes = triad?.getContext('2d')
  function drawAxes() {
    if (!axes) return
    axes.clearRect(0, 0, 160, 160)
    const inv = camera.quaternion.clone().invert()
    axes.textAlign = 'center'
    axes.textBaseline = 'middle'
    axes.font = 'bold 19px monospace'
    axes.lineWidth = 3
    ;[
      [1, 0, 0, '#f3726f', 'X'],
      [0, 1, 0, '#7cda9d', 'Y'],
      [0, 0, 1, '#70adff', 'Z'],
    ]
      .map(([x, y, z, color, label]) => ({ v: V(x, y, z).applyQuaternion(inv), color, label }))
      .sort((a, b) => a.v.z - b.v.z)
      .forEach(({ v, color, label }) => {
        const x = 80 + v.x * 47,
          y = 80 - v.y * 47
        axes.strokeStyle = color
        axes.fillStyle = color
        axes.beginPath()
        axes.moveTo(80, 80)
        axes.lineTo(x, y)
        axes.stroke()
        axes.beginPath()
        axes.arc(x, y, 4.8, 0, Math.PI * 2)
        axes.fill()
        axes.fillText(label, 80 + v.x * 65, 80 - v.y * 65)
      })
    axes.beginPath()
    axes.arc(80, 80, 6, 0, Math.PI * 2)
    axes.fillStyle = '#ced7e3'
    axes.fill()
  }
  function request() {
    if (!queued && !document.hidden) queued = requestAnimationFrame(render)
  }
  function moved() {
    transition = null
    currentView = 'custom'
    events.camera('Custom view')
    request()
  }
  let interacting = false
  controls.addEventListener('start', () => {
    interacting = true
    transition = null
  })
  controls.addEventListener('end', () => {
    interacting = false
  })
  controls.addEventListener('change', () => {
    if (interacting) moved()
    else request()
  })
  function render(now) {
    queued = 0
    if (dirty) {
      model.update(current)
      lab.contact.rotation.y = current.articulation
      renderer.shadowMap.needsUpdate = true
      dirty = false
    }
    if (transition) {
      const { start, from, to, rot, dist, endDist, origin, goal } = transition
      const t = Math.min(1, Math.max(0, (now - start) / 390)),
        r = t * t * (3 - 2 * t)
      controls.target.copy(origin).lerp(goal, r)
      const dir = from.clone().applyQuaternion(new T.Quaternion().slerp(rot, r))
      camera.position.copy(controls.target).addScaledVector(dir, dist + (endDist - dist) * r)
      if (t === 1) {
        camera.position.copy(to)
        transition = null
      }
      controls.update()
      request()
    }
    lab.ground.visible = camera.position.y > 0.02
    lab.grid.visible = grid
    lab.groundPlane.visible = quality !== 'low' && mode !== 'wire'
    lab.contact.visible = mode !== 'isolate' || family(selection) === 'axle'
    lab.rearContact.visible = mode !== 'isolate' || family(selection) === 'tandem'
    renderer.render(scene, camera)
    drawAxes()
    events.rendered?.(renderer.info.render)
  }
  // Project a conservative hull into the intended view. Solve for the minimum
  // distance that fits the model, including the perspective of the near wheels.
  function frame(key, smooth = true) {
    if (dirty) model.update(current)
    const focused = key.startsWith('detail-') ? key.slice(7) : null
    const detail = detailViews[focused]
    const dir = V(...(detail?.[1] ?? vectors[key])).normalize()
    if (detail) {
      const parent =
        focused === 'side' || focused === 'pitch'
          ? model.blade.circle
          : focused === 'circle'
            ? model.blade.table
            : focused === 'articulation' || focused === 'ripper'
              ? model.rear
              : model.front
      dir.applyQuaternion(parent.getWorldQuaternion(new T.Quaternion()))
    }
    const look = new T.Matrix4().lookAt(dir, V(), camera.up)
    const horizontal = V().setFromMatrixColumn(look, 0),
      vertical = V().setFromMatrixColumn(look, 1)
    const pts = [],
      close = closeups.includes(key)
    const region = close ? key : mode === 'isolate' ? family(selection ?? 'side') : null
    for (const part of parts) {
      if (detail || !part.o.visible || (region && family(part.tag) !== region)) continue
      const o = part.o
      if (o.isInstancedMesh) continue
      if (!o.geometry.boundingBox) o.geometry.computeBoundingBox()
      const bounds = o.geometry.boundingBox
      for (const x of [bounds.min.x, bounds.max.x])
        for (const y of [bounds.min.y, bounds.max.y])
          for (const z of [bounds.min.z, bounds.max.z]) {
            const v = V(x, y, z).applyMatrix4(o.matrixWorld)
            pts.push(V(v.dot(horizontal), v.dot(vertical), v.dot(dir)))
          }
    }
    if (detail) {
      const ram = model.registry[focused]
      const position =
        focused === 'articulation'
          ? V(0, 1.3, 0)
          : focused === 'circle'
            ? model.blade.table.localToWorld(V(-0.87, -0.04, 0))
            : ram.g.getWorldPosition(V()).lerp(ram.rod.getWorldPosition(V()), 0.5)
      const w = detail[2],
        h = focused === 'left' || focused === 'right' ? 2.6 : w * 0.64
      for (const s of [-1, 1])
        pts.push(
          V(position.dot(horizontal) + s * w * 0.5, position.dot(vertical) + s * h * 0.5, position.dot(dir)),
        )
    }
    if (!pts.length) {
      if (key !== 'perspective') frame('perspective', smooth)
      return
    }
    const hull = new T.Box3().setFromPoints(pts),
      center = hull.getCenter(V())
    const pad = camera.aspect < 0.83 ? 0.936 : 0.916,
      high = canvas.clientHeight < 455 ? 0.6 : 0.705
    const a = Math.tan((camera.fov * Math.PI) / 360) * camera.aspect * pad,
      b = Math.tan((camera.fov * Math.PI) / 360) * high
    let l = -Infinity,
      r = -Infinity,
      u = -Infinity,
      d = -Infinity
    for (const v of pts) {
      l = Math.max(l, -v.x + a * v.z)
      r = Math.max(r, v.x + a * v.z)
      u = Math.max(u, v.y + b * v.z)
      d = Math.max(d, -v.y + b * v.z)
    }
    const depth = Math.max((r + l) / (2 * a), (u + d) / (2 * b))
    const target = V()
      .addScaledVector(horizontal, (r - l) / 2)
      .addScaledVector(vertical, (u - d) / 2 + 0.025)
      .addScaledVector(dir, center.z)
    const distance = depth - center.z,
      to = target.clone().addScaledVector(dir, distance)
    currentView = key
    events.camera(detail?.[0] ?? views[key])
    if (smooth && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const from = camera.position.clone().sub(controls.target).normalize(),
        rot = new T.Quaternion().setFromUnitVectors(from, dir)
      transition = {
        start: performance.now(),
        from,
        to,
        rot,
        dist: controls.getDistance(),
        endDist: distance,
        origin: controls.target.clone(),
        goal: target,
      }
    } else {
      transition = null
      controls.target.copy(target)
      camera.position.copy(to)
      controls.update()
    }
    request()
  }
  function resize() {
    const w = canvas.clientWidth,
      h = canvas.clientHeight
    if (!w || !h) return
    camera.aspect = w / h
    camera.updateProjectionMatrix()
    renderer.setPixelRatio(
      quality === 'low' ? Math.min(1, devicePixelRatio) : Math.min(1.75, devicePixelRatio),
    )
    renderer.setSize(w, h, false)
    if (currentView !== 'custom') frame(currentView, false)
    request()
  }
  const obs = new ResizeObserver(resize)
  obs.observe(canvas)
  resize()
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) request()
  })
  const ray = new T.Raycaster(),
    start = new T.Vector2()
  let valid = false,
    dragged = false
  canvas.addEventListener('pointerdown', (e) => {
    valid = e.button === 0 && e.isPrimary
    dragged = false
    start.set(e.clientX, e.clientY)
  })
  canvas.addEventListener('pointermove', (e) => {
    if (Math.hypot(e.clientX - start.x, e.clientY - start.y) > 6) dragged = true
  })
  canvas.addEventListener('pointerup', (e) => {
    if (!valid || dragged || !e.isPrimary) return
    valid = false
    const bounds = canvas.getBoundingClientRect()
    ray.setFromCamera(
      new T.Vector2(
        ((e.clientX - bounds.left) / bounds.width) * 2 - 1,
        1 - (2 * (e.clientY - bounds.top)) / bounds.height,
      ),
      camera,
    )
    const hit = ray.intersectObjects(pickables, false).find((c) => c.object.visible)
    const part = hit ? meta.get(hit.object) : null
    events.pick(part?.tag ?? null, part?.part, part?.id)
  })
  function apply() {
    setView(parts, mode, selection)
    renderer.shadowMap.needsUpdate = true
    request()
  }
  return {
    update(p) {
      current = p
      dirty = true
      request()
    },
    frame,
    zoom(factor) {
      moved()
      const d = controls.getDistance()
      camera.position
        .sub(controls.target)
        .setLength(T.MathUtils.clamp(d * factor, 0.65, 63))
        .add(controls.target)
      controls.update()
      request()
    },
    highlight(id) {
      if (id === selection) return
      const prev = family(selection)
      selection = id
      apply()
      if (mode === 'isolate' && prev !== family(id))
        frame(closeups.includes(family(id)) ? family(id) : 'perspective')
    },
    mode(name) {
      const before = mode
      mode = name
      apply()
      if (name === 'isolate') frame(closeups.includes(family(selection)) ? family(selection) : 'perspective')
      else if (before === 'isolate') frame('perspective')
    },
    grid(enabled) {
      grid = enabled
      request()
    },
    quality(value) {
      quality = value
      renderer.shadowMap.enabled = quality !== 'low'
      renderer.shadowMap.needsUpdate = true
      resize()
    },
    snapshot() {
      request()
    },
  }
}
