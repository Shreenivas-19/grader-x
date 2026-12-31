import { buildEngine, buildFront, buildJoint } from './frame.js'
import { buildTandem, buildAxle } from './wheels.js'
import { buildCabin } from './cabin.js'
import { buildRipper } from './ripper.js'
import { buildBlade } from './blade.js'
import { group, batch } from '../geometry/parts.js'
import { pose } from '../mechanics/kinematics.js'
export function createGrader() {
  const root = group(null),
    rear = group(root),
    front = group(root),
    registry = {}
  root.name = 'GRADER X'
  rear.name = 'Fixed chassis'
  front.name = 'Articulated chassis'
  const neutral = pose(),
    { rams } = neutral
  const axle = buildAxle(front, rams, registry)
  const blade = buildBlade(front, rams, registry)
  const ripper = buildRipper(rear, rams, registry)
  const joint = buildJoint(front, rear, rams, registry)
  buildFront(front)
  buildEngine(rear)
  buildCabin(rear)
  buildTandem(rear)
  batch(root)
  function update(p) {
    joint(p)
    axle(p)
    blade.update(p)
    ripper.update(p)
    root.updateMatrixWorld(true)
  }
  update(neutral)
  return { root, front, rear, blade, ripper, registry, update }
}
