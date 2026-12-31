import { M, group, box, cyl, bar, pin, plate, bolt } from '../geometry/parts.js'
import { armHeight, armBase, armOrigin, V, armLength, sides, Z } from '../mechanics/dimensions.js'
import { ripPoint } from '../mechanics/kinematics.js'
import { Cylinder } from './hydraulics.js'
export function buildRipper(rear, rams, registry) {
  const g = group(rear, [0, 0, 0], 'ripper')
  const tool = group(g)
  const links = []
  box(g, M.iron, 0.263, 0.63, 1.211, 4.002, 1.173, 0, 0.025)
  box(g, M.gold, 0.195, 0.45, 0.324, 4.037, 1.682, 0, 0.028)
  for (const s of sides) {
    const z = 0.472 * s
    box(g, M.darkGold, 0.173, 0.714, 0.165, 4.141, 1.156, z, 0.021)
    box(tool, M.amber, 0.165, 0.665, 0.138, 0, 0.193, z, 0.023)
    for (const h of [0, armHeight]) {
      const a = armOrigin.clone().add(V(0, h, z)),
        link = group(g, a)
      links.push(link)
      box(link, M.gold, armLength, 0.155, 0.153, armLength / 2, 0, 0, 0.021)
      box(link, M.amber, 0.63, 0.071, 0.019, 0.471, 0, 0.078 * s, 0.006)
      pin(link, 0, 0, 0, 0.078, 0.249)
      pin(link, armLength, 0, 0, 0.078, 0.249)
    }
  }
  box(tool, M.gold, 0.273, 0.262, 2.33, 0.081, 0.069, 0, 0.022)
  cyl(tool, M.steel, 0.072, 1.034, 0, 0, 0, 'z')
  for (let i = -2; i <= 2; i++) {
    const z = 0.504 * i
    box(tool, M.amber, 0.278, 0.209, 0.211, 0.175, 0.107, z, 0.028)
    plate(
      tool,
      M.iron,
      [
        [0.095, 0.346],
        [0.248, 0.333],
        [0.238, -0.161],
        [0.154, -0.392],
        [0.014, -0.572],
        [-0.157, -0.65],
        [-0.197, -0.543],
        [-0.061, -0.438],
        [0.075, -0.18],
      ],
      0.092,
      z,
      0.008,
    )
    plate(
      tool,
      M.silver,
      [
        [-0.223, -0.679],
        [-0.153, -0.542],
        [0.006, -0.496],
        [-0.048, -0.622],
      ],
      0.107,
      z,
      0.005,
    )
    bolt(tool, 0.289, 0.145, z, 0.044, 'x')
    for (const h of [0.26, -0.076]) bolt(tool, 0.179, h, z + 0.043, 0.028)
  }
  const ram = (registry.ripper = new Cylinder(g, 'ripper', rams.ripper, 0.086))
  return {
    tool,
    links,
    update(p) {
      for (const link of links) link.rotation.z = p.ripper
      tool.position.copy(ripPoint(p.ripper))
      ram.set(armBase, tool.position, V(3.959, 1.798, -0.098))
    },
  }
}
