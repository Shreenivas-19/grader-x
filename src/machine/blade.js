import { M, box, group, bar, cyl, pin, plate, bolt, sphere, rail, torus } from '../geometry/parts.js'
import { gear, ring } from '../geometry/gears.js'
import {
  V,
  X,
  Y,
  Z,
  drawPins,
  ball,
  circleCenter,
  ringR,
  driveR,
  pitchPivot,
  pitchBase,
  pitchEye,
  shiftBase,
  shiftEye,
  sides,
  circleTeeth,
  pinionTeeth,
} from '../mechanics/dimensions.js'
import { Cylinder } from './hydraulics.js'

function makeMoldboard(g) {
  const curve = []
  for (let i = 0; i <= 20; i++) {
    const u = i / 20
    curve.push([-0.372 + 0.157 * Math.sin(u * Math.PI) + 0.038 * u, -0.193 + u * 0.631])
  }
  const profile = [
    ...curve,
    ...curve
      .slice()
      .reverse()
      .map(([x, y]) => [x + 0.042, y]),
  ]
  plate(g, M.gold, profile, 3.94, 0, 0.004)
  box(g, M.amber, 0.09, 0.054, 3.957, -0.313, 0.434, 0, 0.011)
  // Segmented, bolted wear edge and replaceable end bits.
  for (let i = -1; i <= 1; i++) {
    const edge = box(g, M.silver, 0.049, 0.133, 1.319, -0.381, -0.165, i * 1.326, 0.004)
    edge.rotation.z = -0.65
    for (let j = 0; j < 6; j++) bolt(g, -0.393, -0.14, i * 1.326 + (j - 2.5) * 0.216, 0.015, 'x', M.iron)
  }
  for (const s of sides) {
    plate(
      g,
      M.amber,
      [
        [-0.342, 0.43],
        [-0.22, 0.41],
        [-0.13, 0.235],
        [-0.133, -0.035],
        [-0.315, -0.176],
        [-0.354, -0.16],
        [-0.23, 0.09],
      ],
      0.038,
      1.96 * s,
      0.004,
    )
    plate(
      g,
      M.steel,
      [
        [-0.397, -0.216],
        [-0.334, -0.06],
        [-0.255, -0.056],
        [-0.345, -0.222],
      ],
      0.038,
      1.985 * s,
    )
    for (let i = 0; i < 4; i++) bolt(g, -0.185, 0.042 + i * 0.084, s * 1.983, 0.014)
  }
  for (let j = -4; j <= 4; j++) {
    const z = j * 0.437
    plate(
      g,
      M.amber,
      [
        [-0.289, 0.396],
        [-0.124, 0.35],
        [-0.123, -0.071],
        [-0.286, -0.124],
        [-0.193, 0.066],
        [-0.182, 0.186],
      ],
      0.031,
      z,
      0.003,
    )
  }
  for (const h of [-0.062, 0.351]) {
    box(g, M.darkGold, 0.124, 0.094, 3.852, -0.186, h, 0, 0.008)
    box(g, M.silver, 0.061, 0.068, 3.882, -0.123, h, 0, 0.005)
  }
  bar(g, M.gold, [-0.185, 0.145, shiftEye.z], shiftEye.clone().add(V(0.185, 0, 0)), 0.082, 0.075)
}
export function buildBlade(front, rams, registry) {
  const draw = group(front, ball, 'center')
  sphere(draw, M.steel, 0.145, V())
  torus(draw, M.darkGold, 0.159, 0.023, 0, 0, 0, 'x')
  for (const s of sides) {
    bar(draw, M.gold, [0, 0, 0], [2.85, 0, 0.825 * s], 0.157, 0.135, 0.016)
    bar(draw, M.amber, [1.06, 0.003, 0.309 * s], [2.37, 0.011, 0.78 * s], 0.093, 0.137)
    bar(draw, M.gold, [2.75, 0, 0.842 * s], [3.32, 0.01, 0.702 * s], 0.136)
    pin(draw, 2.73, 0, 0.84 * s, 0.081, 0.251, 'z', M.amber)
  }
  box(draw, M.amber, 0.155, 0.142, 1.72, 2.73, 0, 0, 0.023)
  box(draw, M.gold, 0.175, 0.129, 1.58, 3.32, 0, 0, 0.016)
  box(draw, M.gold, 0.145, 0.182, 0.155, 3.32, 0.087, 0.63, 0.015)
  box(draw, M.gold, 0.16, 0.137, 1.234, 1.62, 0, 0, 0.015)
  box(draw, M.amber, 0.223, 0.154, 0.34, 0.22, 0, 0, 0.024)
  const bridge = group(front, [0, 0, 0], 'center')
  plate(
    bridge,
    M.amber,
    [
      [-2.909, 2.148],
      [-2.91, 2.48],
      [-2.443, 2.48],
      [-2.095, 2.307],
      [-2.109, 2.084],
      [-2.391, 2.139],
    ],
    0.351,
    0,
    0.012,
  )
  box(bridge, M.gold, 0.235, 0.167, 0.559, -2.76, 2.372, 0, 0.024)
  const drawRams = drawPins.map((p, i) => {
    const tag = p.id
    const anchor = group(front, [0, 0, 0], tag)
    if (i < 2) {
      const s = i === 0 ? 1 : -1
      bar(anchor, M.gold, [-2.76, 2.393, s * 0.122], p.base, 0.192, 0.192)
      bar(anchor, M.amber, [-2.76, 2.194, s * 0.151], [-2.76, 2.511, 0.7 * s], 0.15, 0.139)
      pin(anchor, ...p.base.toArray(), 0.102, 0.23, 'x')
      for (const sign of sides)
        box(anchor, M.gold, 0.048, 0.204, 0.243, -2.76 + sign * 0.112, 2.563, p.base.z, 0.024)
    } else {
      bar(anchor, M.gold, [-2.17, 2.156, -0.108], p.base, 0.141, 0.15)
      bar(anchor, M.amber, [-2.4, 2.238, -0.18], [-2.17, 1.953, -0.73], 0.113)
    }
    return (registry[tag] = new Cylinder(front, tag, rams[tag], i < 2 ? 0.089 : 0.072, X))
  })
  const table = group(draw, circleCenter, 'circle')
  ring(table, M.gold, 0.61, 0.85, 0.09, 0.112)
  ring(table, M.iron, 0.691, 0.815, 0.027, 0.056)
  const circle = group(table, [0, 0, 0], 'circle')
  gear(circle, M.steel, circleTeeth, 0.74, 0.09)
  ring(circle, M.darkGold, 0.635, 0.748, 0.109, -0.028)
  ring(circle, M.gold, 0.622, 0.793, 0.067, -0.096)
  for (let i = 0; i < 32; i++) {
    const a = (i * Math.PI) / 16,
      x = Math.cos(a),
      z = Math.sin(a)
    bolt(circle, 0.703 * x, -0.136, 0.703 * z, 0.019, 'y', M.steel)
    bolt(table, 0.812 * x, 0.163, 0.812 * z, 0.017, 'y')
  }
  for (let i = 0; i < 6; i++) {
    const a = ((i + 0.5) * Math.PI) / 3
    const shoe = group(table, [0.865 * Math.cos(a), 0, 0.865 * Math.sin(a)])
    shoe.rotation.y = -a
    box(shoe, M.iron, 0.079, 0.282, 0.116, 0.066, 0.014, 0, 0.011)
    box(shoe, M.amber, 0.19, 0.064, 0.129, 0.012, -0.153, 0, 0.01)
    box(shoe, M.amber, 0.21, 0.052, 0.14, 0.003, 0.164, 0, 0.007)
    bolt(shoe, 0.031, 0.19, 0, 0.019, 'y')
  }
  const drive = group(table, [-(ringR + driveR), 0, 0], 'circle', { hydraulic: true })
  const pinion = group(drive, [0, 0, 0], 'circle', { part: 'Drive pinion' })
  gear(pinion, M.silver, pinionTeeth, 0.052, 0.102, 0.5)
  cyl(pinion, M.steel, 0.058, 0.27, 0, 0.041)
  bolt(pinion, 0.068, -0.055, 0, 0.022, 'y', M.gold)
  box(drive, M.amber, 0.531, 0.073, 0.289, 0.136, 0.16, 0, 0.013)
  cyl(drive, M.iron, 0.136, 0.202, 0, 0.262)
  cyl(drive, M.amber, 0.152, 0.054, 0, 0.217)
  cyl(drive, M.silver, 0.119, 0.062, 0, 0.373)
  cyl(drive, M.steel, 0.094, 0.086, 0, 0.431)
  for (const s of sides)
    rail(
      drive,
      M.hose,
      [
        [0, 0.426, 0.083 * s],
        [0.195, 0.459, 0.16 * s],
        [0.39, 0.301, 0.26 * s],
        [0.49, 0.202, 0.28 * s],
      ],
      0.014,
      true,
    )
  const carriage = group(circle, [0, 0, 0], 'pitch')
  for (const s of sides) {
    const z = s * 0.574
    plate(
      carriage,
      M.amber,
      [
        [-0.396, -0.121],
        [0.393, -0.121],
        [0.192, -0.274],
        [-0.023, -0.76],
        [-0.177, -0.769],
        [-0.208, -0.477],
      ],
      0.113,
      z,
      0.013,
    )
    plate(
      carriage,
      M.gold,
      [
        [-0.294, -0.157],
        [0.247, -0.157],
        [0.085, -0.285],
        [-0.085, -0.597],
        [-0.149, -0.606],
        [-0.151, -0.349],
      ],
      0.027,
      z + 0.067 * s,
      0.008,
    )
    pin(carriage, pitchPivot.x, pitchPivot.y, z, 0.068, 0.222)
    bar(carriage, M.gold, [0.495, -0.131, s * 0.492], pitchBase, 0.091)
  }
  cyl(carriage, M.iron, 0.058, 1.57, pitchPivot.x, pitchPivot.y, 0, 'z')
  const pitch = group(carriage, pitchPivot, 'pitch')
  for (const s of sides) {
    const z = 0.729 * s
    box(pitch, M.gold, 0.109, 0.48, 0.105, -0.042, 0.138, z, 0.012)
    if (s < 0) bar(pitch, M.amber, [-0.042, 0.145, z], shiftBase, 0.074, 0.082)
    for (const y of [-0.062, 0.351]) {
      box(pitch, M.amber, 0.258, 0.117, 0.149, -0.166, y, z, 0.01)
      for (const off of [-0.046, 0.046]) bolt(pitch, -0.036, y, z + off, 0.018, 'x')
    }
  }
  box(pitch, M.darkGold, 0.086, 0.091, 1.61, -0.026, 0.33, 0, 0.007)
  box(pitch, M.gold, 0.091, 0.08, 1.608, -0.041, -0.045, 0, 0.009)
  const board = group(pitch, [0, 0, 0], 'side')
  makeMoldboard(group(board, [-0.185, 0, 0]))
  const tilt = (registry.pitch = new Cylinder(circle, 'pitch', rams.pitch, 0.061))
  const slide = (registry.side = new Cylinder(pitch, 'side', rams.side, 0.05, Y))
  return {
    draw,
    board,
    circle,
    table,
    pitch,
    pinion,
    update(p) {
      draw.quaternion.copy(p.draw)
      drawRams.forEach((r, i) => {
        const { base, eye } = drawPins[i]
        const feed = base.clone().add(V(0, 0.012, base.z > 0 ? -0.22 : 0.22))
        r.set(base, eye.clone().applyQuaternion(p.draw).add(ball), feed)
      })
      circle.rotation.y = p.circle
      pinion.rotation.y = p.pinion
      pitch.rotation.z = p.pitch
      board.position.z = p.side
      tilt.set(
        pitchBase,
        pitchEye.clone().applyAxisAngle(Z, p.pitch).add(pitchPivot),
        pitchBase.clone().add(V(-0.084, 0.027, 0.088)),
      )
      slide.set(shiftBase, shiftEye.clone().add(V(0, 0, p.side)), V(-0.044, 0.31, -0.745))
    },
  }
}
