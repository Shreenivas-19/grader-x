import * as T from 'three'
import { M } from '../geometry/parts.js'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { V, axleX, rearAxles, sides } from '../mechanics/dimensions.js'
export function studio(renderer, scene) {
  const pmrem = new T.PMREMGenerator(renderer),
    room = new RoomEnvironment()
  scene.environment = pmrem.fromScene(room, 0.028).texture
  room.dispose()
  pmrem.dispose()
  scene.environmentIntensity = 0.47
  scene.add(new T.HemisphereLight(0xcbe0ff, 0x787878, 0.96))
  const sun = new T.DirectionalLight(0xfff2dd, 2.36)
  sun.position.set(-5, 10, 6)
  sun.target.position.set(-0.7, 1, 0)
  const rim = new T.DirectionalLight(0xe2eeff, 2.25)
  rim.position.set(3, 5, -5)
  scene.add(sun, sun.target, rim)
  sun.castShadow = true
  sun.shadow.mapSize.set(2048, 2048)
  Object.assign(sun.shadow.camera, { left: -8, right: 8, bottom: -7, top: 7, near: 2, far: 28 })
  sun.shadow.camera.updateProjectionMatrix()
  sun.shadow.normalBias = 0.012
  sun.shadow.bias = -0.00016
  sun.shadow.radius = 2.5
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFSoftShadowMap
  renderer.shadowMap.autoUpdate = false
  renderer.shadowMap.needsUpdate = true
  const ground = new T.Group()
  scene.add(ground)
  const grid = new T.Mesh(
    new T.PlaneGeometry(85, 85),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { fade: { value: 1 } },
      vertexShader:
        'varying vec2 at;void main(){at=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `
   varying vec2 at;uniform float fade;
   float line(vec2 pos){vec2 w=fwidth(pos);vec2 cell=abs(fract(pos-.5)-.5)/max(w,vec2(.00001));return (1.-min(1.,min(cell.x,cell.y)))*(1.-smoothstep(.15,.6,max(w.x,w.y)));}
   void main(){float dist=length(at*vec2(.72,1.0));float weight=1.-smoothstep(3.,15.,dist);
   float l=line(at/.65)*.118+line(at/3.25)*.058;
   gl_FragColor=vec4(.59,.68,.77,l*weight*fade);}
  `,
    }),
  )
  grid.rotation.x = -Math.PI / 2
  grid.position.y = -0.028
  grid.renderOrder = -9
  ground.add(grid)
  const groundPlane = new T.Mesh(
    new T.PlaneGeometry(40, 40),
    new T.ShadowMaterial({ opacity: 0.34, depthWrite: false }),
  )
  groundPlane.rotation.x = -Math.PI / 2
  groundPlane.position.y = -0.026
  groundPlane.receiveShadow = true
  groundPlane.renderOrder = -7
  ground.add(groundPlane)
  const contact = new T.Group(),
    rearContact = new T.Group()
  ground.add(contact, rearContact)
  function shade(g, x, z, w, h, a) {
    const o = new T.Mesh(
      new T.PlaneGeometry(w, h),
      new T.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        uniforms: { alpha: { value: a } },
        vertexShader:
          'varying vec2 v;void main(){v=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
        fragmentShader:
          'varying vec2 v;uniform float alpha;void main(){gl_FragColor=vec4(.012,.018,.024,alpha*pow(max(0.,1.-dot(v,v)),3.));}',
      }),
    )
    o.rotation.x = -Math.PI / 2
    o.position.set(x, -0.02, z)
    o.renderOrder = -8
    g.add(o)
  }
  shade(rearContact, 2.127, 0, 8.59, 5.45, 0.81)
  shade(contact, -3.485, 0, 11.436, 4.45, 0.52)
  shade(contact, axleX, 0, 3.352, 5.231, 0.53)
  for (const s of sides)
    for (const x of [...rearAxles, axleX]) {
      const a = x === axleX,
        srf = a ? contact : rearContact,
        z = (a ? 1.185 : 1.131) * s
      shade(srf, x, z, 2.24, 1.413, 0.78)
      shade(srf, x, z, 1.267, 0.834, 0.92)
    }
  return { ground, contact, rearContact, grid, groundPlane }
}
export function mapParts(root) {
  const list = []
  root.traverse((o) => {
    if (!o.isMesh) return
    const meta = {}
    let up = o
    while (up) {
      for (const [k, v] of Object.entries(up.userData)) meta[k] ??= v
      up = up.parent
    }
    list.push({ o, ...meta, base: o.material, shadow: o.castShadow })
  })
  return list
}
export const family = (tag) =>
  ['side', 'left', 'right', 'center', 'circle', 'pitch'].includes(tag)
    ? 'blade'
    : ['lean', 'steering'].includes(tag)
      ? 'axle'
      : tag
const variants = new Map()
function shade(base, kind) {
  const key = base.uuid + kind
  if (variants.has(key)) return variants.get(key)
  const mat = base.clone()
  if (kind === 'active') {
    mat.color.lerp(new T.Color(0xffbf27), 0.16)
    mat.emissive.setHex(0xfda312)
    mat.emissiveIntensity = 0.115
  } else if (kind === 'hydro') {
    mat.color.lerp(new T.Color(0xffac07), 0.4)
    mat.emissive.setHex(0xcc7609)
    mat.emissiveIntensity = 0.18
  } else if (kind === 'sleeve') {
    mat.transparent = true
    mat.opacity = 0.22
    mat.depthWrite = false
    mat.side = T.DoubleSide
    mat.color.setHex(0xa1c7d6)
  } else if (kind === 'subtle') {
    mat.emissive.setHex(0xf89a19)
    mat.emissiveIntensity = 0.07
  } else if (kind === 'muted') {
    mat.map = null
    mat.color.setHex(base === M.tire || base === M.rubber ? 0x1e2228 : 0x3b434e)
    mat.metalness = 0.2
    mat.roughness = 0.74
    mat.emissive.setHex(0)
  } else if (kind === 'wire') {
    mat.map = null
    mat.color.setHex(0x171e26)
    mat.emissive.setHex(0)
    mat.transparent = false
    mat.depthWrite = true
    mat.polygonOffset = true
    mat.polygonOffsetFactor = 1
    mat.polygonOffsetUnits = 1
  }
  variants.set(key, mat)
  return mat
}
const lines = new Map()
export function setView(parts, mode, active) {
  const isolated = family(active ?? 'side')
  for (const p of parts) {
    const { o, tag, base } = p
    const lit = tag === active
    o.visible = (mode !== 'isolate' || family(tag) === isolated) && (mode !== 'inspect' || !p.cover)
    if (!o.visible) continue
    let state = ''
    if (mode === 'wire') state = 'wire'
    else if (mode === 'inspect' && p.shell) state = 'sleeve'
    else if (lit && p.hydraulic && base !== M.chrome) state = 'active'
    else if (mode === 'hydro') state = p.hydraulic ? (base === M.chrome ? '' : 'hydro') : 'muted'
    else if (lit && !p.hydraulic && ![M.rubber, M.lug, M.tire, M.black, M.hose].includes(base))
      state = 'subtle'
    o.material = state ? shade(base, state) : base
    o.castShadow = p.shadow && mode !== 'wire' && state !== 'sleeve'
    if (mode === 'wire' && !o.isInstancedMesh && !p.dynamic) {
      if (!p.lines) {
        const id = o.geometry.uuid
        if (!lines.has(id)) lines.set(id, new T.EdgesGeometry(o.geometry, 29))
        p.lines = new T.LineSegments(
          lines.get(id),
          new T.LineBasicMaterial({ transparent: true, opacity: 0.8 }),
        )
        o.add(p.lines)
        p.lines.raycast = () => {}
      }
      p.lines.material.color.setHex(lit ? 0xffc134 : p.hydraulic ? 0xd8ae53 : 0x98abbc)
    }
    if (p.lines) p.lines.visible = mode === 'wire'
  }
}
