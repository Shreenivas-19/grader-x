import { rad, circleTeeth, pinionTeeth } from '../mechanics/dimensions.js'
export const groups = [
  ['Blade assembly', 'Layers3', ['left', 'right', 'center', 'circle', 'side', 'pitch']],
  ['Front axle', 'Waypoints', ['steering', 'lean']],
  ['Chassis', 'BetweenHorizontalEnd', ['articulation']],
  ['Rear attachment', 'Pickaxe', ['ripper']],
]
export const modes = [
  ['standard', 'Standard', 'Box'],
  ['hydro', 'Hydraulics', 'Cylinder'],
  ['inspect', 'Inspect', 'ScanEye'],
  ['wire', 'Wireframe', 'Boxes'],
  ['isolate', 'Isolate', 'Focus'],
]
export const labels = {
  left: [
    'Left lift cylinder',
    'Retract',
    'Extend',
    'Extending the left rod lowers its drawbar pin. The right lift holds its selected length.',
  ],
  right: [
    'Right lift cylinder',
    'Retract',
    'Extend',
    'Extending the right rod lowers the right drawbar pin. Unequal lift lengths tilt the blade.',
  ],
  center: [
    'Drawbar center shift',
    'Right',
    'Left',
    'The transverse cylinder swings the drawbar about its forward ball joint. The circle and moldboard follow.',
  ],
  circle: [
    'Circle drive',
    'Right',
    'Left',
    'The small drive pinion turns the toothed circle. The blade carrier turns with the large gear.',
  ],
  side: [
    'Blade side shift',
    'Right',
    'Left',
    'A horizontal rod slides the moldboard along two rails fixed to the pitch carrier.',
  ],
  pitch: [
    'Blade pitch',
    'Back',
    'Forward',
    'The pitch cylinder tips the moldboard around a transverse pin, changing the angle of the cutting edge.',
  ],
  steering: [
    'Front steering',
    'Right',
    'Left',
    'A fixed-length tie rod links the knuckles. The inside wheel turns more sharply than the outside wheel.',
  ],
  lean: [
    'Wheel lean',
    'Right',
    'Left',
    'The upper link keeps both front forks parallel as they lean around the axle pivots.',
  ],
  articulation: [
    'Frame articulation',
    'Right',
    'Left',
    'Opposed cylinders swing the front beam, blade and front axle around the chassis hinge. The rear frame stays fixed.',
  ],
  ripper: [
    'Ripper lift',
    'Raise',
    'Lower',
    'The ram moves two equal parallel links. The transverse beam keeps the teeth at a constant rake.',
  ],
  engine: [
    'Engine housing',
    '',
    '',
    'The fixed rear section supports the cab, tandem axles and ripper pivots. Inspect mode removes the exterior casing.',
  ],
  tandem: [
    'Rear tandem',
    '',
    '',
    'Two wheels on each side share a tandem housing. The rear axles remain stationary during articulation.',
  ],
  frame: [
    'Front frame',
    '',
    '',
    'The arched beam carries the lift towers, front axle and drawbar ball joint. It pivots with the front chassis.',
  ],
  cab: [
    'Operator cabin',
    '',
    '',
    'The cabin is attached to the fixed rear frame. Switch to Inspect to remove the shell.',
  ],
}
export const angleText = (a) => {
  const n = a / rad
  return (Math.abs(n) < 0.05 ? 0 : n).toFixed(1) + '°'
}
const mm = (x) => (x * 1000).toFixed(1) + ' mm'
export const measure = (p, id) =>
  ['left', 'right', 'center', 'side'].includes(id) ? mm(p.rams[id].stroke) : angleText(p[id])
export function details(p, id, ramId) {
  const info = []
  const ram = p.rams[ramId || id]
  if (ram)
    info.push(
      ['Stroke', mm(ram.stroke) + ' / ' + mm(ram.capacity)],
      ['Extension', ((Math.max(0, ram.stroke) / ram.capacity) * 100).toFixed(1) + '%'],
      ['Pin distance', mm(ram.value)],
    )
  if (id === 'left' || id === 'right') info.push(['Drawbar roll', angleText(p.roll)])
  if (id === 'center') info.push(['Drawbar yaw', angleText(p.center)])
  if (id === 'circle')
    info.push(
      ['Circle angle', angleText(p.circle)],
      ['Pinion angle', angleText(p.pinion)],
      ['Teeth', circleTeeth + ' / ' + pinionTeeth],
    )
  if (id === 'side') info.push(['Offset', mm(p.side)])
  if (id === 'steering') info.push(['Left / right', p.knuckles.map(angleText).join(' / ')])
  if (id === 'pitch' || id === 'lean' || id === 'ripper') info.push(['Joint angle', angleText(p[id])])
  if (id === 'articulation')
    info.push(
      ['Hinge angle', angleText(p.articulation)],
      ['Left stroke', mm(p.rams.artL.stroke)],
      ['Right stroke', mm(p.rams.artR.stroke)],
    )
  return info
}
