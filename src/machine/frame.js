import { M, group, box, cyl, plate, bar, bolt, rail, label, pin, torus } from '../geometry/parts.js'
import { V, axleX, sides, ball, articulationPins, Y } from '../mechanics/dimensions.js'
import { Cylinder } from './hydraulics.js'

function lamp(g, x, y, z, direction = -1) {
  const base = group(g, [x, y, z])
  base.rotation.y = direction === 1 ? Math.PI : 0
  box(base, M.black, 0.121, 0.144, 0.198, 0, 0, 0, 0.022)
  box(base, M.silver, 0.02, 0.107, 0.164, -0.064, 0, 0, 0.012)
  box(base, M.white, 0.022, 0.087, 0.146, -0.072, 0, 0, 0.008)
  for (const s of sides) cyl(base, M.bright, 0.036, 0.016, -0.084, 0, 0.036 * s, 'x', 16)
}
export function buildFront(front) {
  const g = group(front, [0, 0, 0], 'frame')
  const shape = [
    [-6.694, 1.014],
    [-6.631, 1.573],
    [-6.408, 1.726],
    [-5.32, 2.184],
    [-4.246, 2.49],
    [-3.765, 2.527],
    [-2.29, 2.531],
    [-1.691, 2.373],
    [-0.659, 1.795],
    [-0.145, 1.622],
    [0.027, 1.606],
    [0.06, 1.164],
    [-0.49, 1.128],
    [-1.796, 1.895],
    [-2.293, 2.062],
    [-3.789, 2.076],
    [-4.223, 2.05],
    [-5.304, 1.755],
    [-5.823, 1.457],
    [-5.945, 1.021],
  ]
  plate(g, M.gold, shape, 0.38, 0, 0.026)
  box(g, M.amber, 0.747, 0.218, 0.541, -6.293, 1.024, 0, 0.027)
  box(g, M.gold, 0.523, 0.254, 0.659, -6.243, 1.069, 0, 0.038)
  cyl(g, M.gold, 0.205, 0.493, axleX, 0.797, 0, 'x')
  const nose = group(g, [-6.683, 1.322, 0])
  nose.rotation.z = -0.111
  box(nose, M.iron, 0.104, 0.623, 0.603, 0, 0, 0, 0.025)
  box(nose, M.gold, 0.094, 0.55, 0.521, -0.058, 0, 0, 0.022)
  box(nose, M.black, 0.02, 0.31, 0.43, -0.108, 0.032, 0, 0.009)
  for (let i = 0; i < 6; i++) box(nose, M.steel, 0.024, 0.015, 0.365, -0.119, -0.094 + i * 0.049, 0)
  for (const s of sides) {
    for (const t of sides) bolt(nose, -0.105, 0.224 * t, 0.203 * s, 0.023, 'x')
    box(g, M.gold, 0.243, 0.285, 0.063, -6.547, 0.86, s * 0.22, 0.032)
    cyl(g, M.iron, 0.061, 0.546, -6.565, 0.796, 0, 'z')
  }
  bar(g, M.darkGold, [-5.481, 1.75, 0], ball, 0.238, 0.242)
  bar(g, M.gold, [-5.979, 1.452, 0], ball, 0.177, 0.219)
  box(g, M.yellow, 0.264, 0.346, 0.345, -5.516, 1.401, 0, 0.033)
  for (const s of sides) {
    const z = 0.204 * s
    plate(
      g,
      M.amber,
      [
        [-6.54, 1.565],
        [-5.34, 2.091],
        [-4.26, 2.398],
        [-3.795, 2.428],
        [-2.381, 2.428],
        [-2.39, 2.38],
        [-3.84, 2.378],
        [-4.226, 2.347],
        [-5.308, 2.038],
        [-6.553, 1.497],
      ],
      0.017,
      z,
    )
    plate(
      g,
      M.darkGold,
      [
        [-2.238, 2.427],
        [-1.713, 2.29],
        [-0.642, 1.658],
        [-0.658, 1.513],
        [-1.836, 2.195],
        [-2.274, 2.294],
      ],
      0.022,
      z,
    )
    plate(
      g,
      M.gold,
      [
        [-6.461, 1.396],
        [-5.268, 1.976],
        [-4.213, 2.261],
        [-4.198, 2.174],
        [-5.291, 1.874],
        [-6.157, 1.407],
      ],
      0.036,
      z,
    )
    const decal = group(g, [-4.811, 2.077, s * 0.24])
    decal.rotation.z = 0.277
    label(decal, 'GRADER X', [0, 0, 0], 0.834, 0.142, s > 0 ? 0 : Math.PI)
    for (const [x, y] of [
      [-6.48, 1.21],
      [-6.481, 1.451],
      [-5.567, 1.532],
      [-3.599, 2.263],
      [-2.43, 2.321],
      [-0.611, 1.429],
    ])
      bolt(g, x, y, z + s * 0.023, 0.026)
    // Fitted lines, anchored to the upper beam.
    for (let k = 0; k < 3; k++) {
      const y = k * 0.042
      rail(
        g,
        k === 1 ? M.steel : M.hose,
        [
          [-6.02, 1.196, 0.277 * s],
          [-5.963, 1.789 + y, 0.269 * s],
          [-5.267, 2.073 + y, 0.266 * s],
          [-4.151, 2.374 + y, 0.268 * s],
          [-3.183, 2.404 + y, 0.268 * s],
          [-2.858, 2.255 + y, 0.372 * s],
          [-2.23, 2.383 + y, 0.268 * s],
          [-1.729, 2.232 + y, 0.265 * s],
          [-0.599, 1.548 + y, 0.288 * s],
          [-0.132, 1.465 + y, 0.331 * s],
        ],
        0.015,
        true,
      )
    }
    for (const [x, y, rot] of [
      [-5.55, 1.99, 0.39],
      [-4.048, 2.409, 0],
      [-3.366, 2.434, 0],
      [-1.346, 2.064, -0.54],
    ])
      box(g, M.steel, 0.052, 0.147, 0.081, x, y, s * 0.246, 0.009).rotation.z = rot
    rail(
      g,
      M.hose,
      [
        [-3.155, 2.475, 0.232 * s],
        [-3.06, 2.794, 0.436 * s],
        [-2.725, 2.81, 0.854 * s],
        [-2.724, 2.535, 0.82 * s],
      ],
      0.022,
      true,
    )
    // Marker and work lamps at the nose and at the head of the lift bridge.
    bar(g, M.black, [-6.228, 1.549, 0], [-6.228, 1.655, 0.73 * s], 0.043)
    box(g, M.iron, 0.178, 0.116, 0.284, -6.227, 1.725, 0.721 * s, 0.011)
    lamp(g, -6.269, 1.793, 0.717 * s)
    box(g, M.signal, 0.144, 0.061, 0.064, -6.269, 1.794, 0.858 * s, 0.01)
    bar(g, M.iron, [-2.76, 2.577, 0.676 * s], [-2.76, 2.742, 0.853 * s], 0.034)
    lamp(g, -2.765, 2.789, 0.851 * s)
  }
  box(g, M.gold, 0.465, 0.158, 0.659, -2.76, 2.48, 0, 0.029)
  box(g, M.darkGold, 0.338, 0.174, 0.731, -2.171, 2.177, 0, 0.018)
}
export function buildJoint(front, rear, rams, registry) {
  const g = group(rear, [0, 0, 0], 'articulation'),
    b = group(front, [0, 0, 0], 'articulation')
  for (const y of [0.962, 1.515]) {
    box(g, M.amber, 0.826, 0.117, 0.535, 0.242, y, 0, 0.025)
    cyl(g, M.darkGold, 0.262, 0.132, 0, y)
    cyl(b, M.gold, 0.238, 0.208, 0, y + 0.167)
  }
  cyl(g, M.steel, 0.144, 0.892, 0, 1.327)
  cyl(g, M.iron, 0.229, 0.108, 0, 1.305)
  // The forked nose and rear transverse beam stay with the exposed hinge.
  plate(
    b,
    M.amber,
    [
      [-1.048, 1.584],
      [-0.968, 1.854],
      [-0.499, 1.664],
      [-0.061, 1.659],
      [-0.06, 1.541],
      [-0.49, 1.405],
      [-0.497, 1.17],
      [-0.04, 1.17],
      [-0.04, 1.057],
      [-0.538, 1.047],
      [-0.672, 1.317],
    ],
    0.339,
    0,
    0.014,
  )
  box(g, M.amber, 0.259, 0.193, 0.995, 0.633, 1.245, 0, 0.018)
  box(g, M.darkGold, 0.192, 0.49, 0.378, 0.491, 1.231, 0, 0.02)
  const pair = sides.map((s) => {
    const [a, c] = articulationPins(s),
      id = s === 1 ? 'artL' : 'artR'
    box(g, M.gold, 0.246, 0.191, 0.614, a.x, a.y, 0.442 * s, 0.026)
    bar(b, M.gold, [-0.927, 1.722, 0.102 * s], c, 0.149, 0.179)
    bar(b, M.amber, [-0.61, 1.463, 0.181 * s], c, 0.087)
    const ram = (registry[id] = new Cylinder(rear, id, rams[id], 0.081, Y))
    return (p) => ram.set(a, c.clone().applyAxisAngle(Y, p.articulation), V(0.557, 1.38, 0.521 * s))
  })
  return (p) => {
    front.rotation.y = p.articulation
    pair.forEach((update) => update(p))
  }
}
export function buildEngine(rear) {
  const core = group(rear, [0, 0, 0], 'engine')
  const g = group(core, [0, 0, 0], null, { cover: true })
  box(core, M.iron, 3.92, 0.523, 1.143, 1.992, 1.147, 0, 0.091)
  box(core, M.darkGold, 3.735, 0.427, 1.34, 2.026, 1.365, 0, 0.065)
  // Inspection shows the structural rails and compact power pack.
  box(core, M.steel, 1.335, 0.192, 1.183, 0.691, 1.621, 0, 0.037)
  box(core, M.iron, 2.463, 0.31, 1.092, 2.749, 1.628, 0, 0.047)
  box(core, M.steel, 1.512, 0.617, 0.798, 2.674, 1.956, 0, 0.05)
  box(core, M.iron, 1.59, 0.113, 0.894, 2.675, 2.196, 0, 0.024)
  for (let j = 0; j < 6; j++) box(core, M.black, 0.212, 0.154, 0.656, 2.048 + 0.25 * j, 2.296, 0, 0.025)
  for (const sd of sides) {
    for (let j = 0; j < 6; j++)
      rail(
        core,
        M.silver,
        [
          [2.04 + j * 0.25, 2.269, sd * 0.27],
          [2.04 + j * 0.25, 2.302, sd * 0.508],
          [2.085 + j * 0.25, 2.111, sd * 0.56],
          [2.085 + j * 0.25, 2.015, sd * 0.377],
        ],
        0.028,
        true,
      )
    box(core, M.amber, 0.255, 0.41, 0.211, 1.725, 1.937, sd * 0.42, 0.021)
    cyl(core, M.iron, 0.134, 0.458, 3.683, 1.961, sd * 0.28)
  }
  box(g, M.gold, 2.628, 0.286, 1.649, 2.764, 1.689, 0, 0.04)
  box(g, M.black, 2.581, 0.146, 1.573, 2.765, 1.895, 0, 0.025)
  plate(
    g,
    M.gold,
    [
      [1.528, 1.92],
      [1.568, 2.575],
      [1.694, 2.665],
      [2.98, 2.637],
      [3.841, 2.495],
      [4.025, 2.327],
      [4.041, 1.926],
    ],
    1.428,
    0,
    0.032,
  )
  box(g, M.black, 0.31, 0.443, 1.812, 3.976, 1.476, 0, 0.061)
  box(g, M.gold, 0.216, 0.29, 1.926, 4.062, 1.453, 0, 0.033)
  box(g, M.iron, 0.083, 0.697, 1.369, 4.039, 2.128, 0, 0.016)
  for (let i = 0; i < 12; i++) box(g, M.steel, 0.056, 0.021, 1.29, 4.092, 1.835 + i * 0.051, 0, 0.005)
  // Rear cooling grilles, latches, access doors and guard rails.
  for (const s of sides) {
    plate(
      g,
      M.black,
      [
        [1.585, 1.881],
        [1.585, 2.411],
        [2.79, 2.411],
        [2.96, 2.26],
        [3.86, 2.26],
        [3.976, 2.122],
        [3.976, 1.881],
      ],
      0.026,
      0.752 * s,
      0.006,
    )
    box(g, M.amber, 1.461, 0.114, 0.08, 2.31, 2.531, s * 0.718, 0.018)
    for (let j = 0; j < 2; j++) {
      const x = 1.912 + j * 0.537
      box(g, M.iron, 0.479, 0.425, 0.052, x, 2.152, 0.764 * s, 0.008)
      for (let i = 0; i < 10; i++) {
        const item = box(g, M.steel, 0.421, 0.017, 0.052, x, 1.986 + i * 0.0365, 0.794 * s)
        item.rotation.x = s * 0.25
      }
    }
    for (let j = 0; j < 6; j++)
      box(g, M.iron, 0.021, 0.195, 0.026, 3.256 + j * 0.087, 2.353, 0.754 * s, 0.007).rotation.z = -0.29
    box(g, M.iron, 1.063, 0.335, 0.058, 3.304, 2.083, s * 0.764, 0.022)
    label(g, 'GRADER X', [3.315, 2.073, s * 0.797], 0.998, 0.219, s > 0 ? 0 : Math.PI)
    box(g, M.signal, 0.173, 0.076, 0.04, 3.878, 1.722, 0.839 * s, 0.013)
    box(g, M.red, 0.044, 0.132, 0.254, 4.178, 1.472, 0.735 * s, 0.014)
    for (const x of [1.683, 2.53, 3.281, 3.927]) {
      box(g, M.iron, 0.095, 0.07, 0.036, x, 1.796, 0.83 * s, 0.009)
      bolt(g, x, 1.806, s * 0.856, 0.014)
    }
    // Thin splash guards run just above the tandem tires.
    plate(
      g,
      M.gold,
      [
        [1.485, 1.759],
        [3.737, 1.759],
        [3.978, 1.626],
        [4.012, 1.661],
        [3.767, 1.827],
        [1.48, 1.827],
      ],
      0.495,
      1.04 * s,
      0.012,
    )
    box(g, M.iron, 1.147, 0.027, 0.292, 2.348, 1.852, s * 1.053, 0.006)
    for (let i = 0; i < 8; i++) box(g, M.steel, 0.013, 0.015, 0.27, 1.904 + i * 0.124, 1.875, s * 1.053)
    rail(
      g,
      M.black,
      [
        [1.547, 1.855, s * 1.14],
        [1.547, 2.371, s * 1.14],
        [1.724, 2.557, s * 1.14],
        [2.458, 2.557, s * 1.14],
        [2.651, 2.397, s * 1.14],
        [2.651, 1.845, s * 1.14],
      ],
      0.021,
      true,
    )
    bar(g, M.iron, [1.55, 2.157, s * 1.14], [2.658, 2.157, s * 1.14], 0.016)
  }
  // Exhaust muffler, heat shield, air cleaner, filler caps.
  cyl(g, M.iron, 0.123, 0.657, 1.951, 2.806, -0.388)
  for (let i = 0; i < 5; i++) torus(g, M.steel, 0.122, 0.009, 1.951, 2.694 + i * 0.096, -0.388, 'y')
  cyl(g, M.black, 0.066, 0.412, 1.951, 3.268, -0.388)
  bar(g, M.black, [1.951, 3.433, -0.388], [2.064, 3.546, -0.388], 0.065)
  cyl(g, M.iron, 0.112, 0.332, 2.493, 2.737, 0.335)
  cyl(g, M.black, 0.186, 0.143, 2.493, 2.934, 0.335, 'y', 32, 0.151)
  cyl(g, M.steel, 0.163, 0.036, 2.493, 2.99, 0.335)
  cyl(g, M.iron, 0.081, 0.055, 3.237, 2.608, 0.354)
}
