// SI units. The articulation axis is the world Y axis. -X is forward, +Z is driver's left.
import { Vector3 } from 'three'
export const V = (...a) => new Vector3(...a)
export const rad = Math.PI / 180
export const X = V(1, 0, 0),
  Y = V(0, 1, 0),
  Z = V(0, 0, 1)
export const sides = [1, -1]
export const axleX = -6.21,
  hubY = 0.793,
  king = 0.85,
  rearAxles = [1.31, 3.095]
export const ball = V(-5.49, 1.23, 0),
  circleCenter = V(2.61, -0.19, 0)
export const circleTeeth = 96,
  pinionTeeth = 16,
  gearModule = 0.018
export const ringR = (gearModule * circleTeeth) / 2,
  driveR = (gearModule * pinionTeeth) / 2
export const pitchPivot = V(-0.115, -0.724, 0),
  pitchBase = V(0.69, -0.213, 0),
  pitchEye = V(0, 0.303, 0)
export const shiftBase = V(-0.212, 0.145, -0.729),
  shiftEye = V(-0.212, 0.145, 1.32)
export const armLength = 0.92,
  armOrigin = V(4.095, 0.94, 0),
  armBase = V(4.01, 1.865, 0),
  armHeight = 0.46
export const leftLift = 'left',
  rightLift = 'right'
export const steerAnchor = V(0.345, -0.222, -0.595),
  leanBase = V(-0.293, 0.29, -0.535)
export const tieEnd = (s) => V(0.36, -0.06, -s * 0.055)
export const leanEnd = V(-0.293, 0.36, 0)
export const articulationPins = (s) => [V(0.71, 1.249, s * 0.7), V(-0.89, 1.249, s * 0.645)]
export const drawPins = [
  ...sides.map((s) => ({
    id: s > 0 ? leftLift : rightLift,
    base: V(-2.76, 2.54, 0.84 * s),
    eye: V(2.73, 0, 0.84 * s),
    travel: 0.435,
  })),
  { id: 'center', base: V(-2.17, 1.93, -0.89), eye: V(3.32, 0.09, 0.63), travel: 0.505 },
]
for (const p of drawPins) p.mid = p.base.distanceTo(ball.clone().add(p.eye))
export const limits = {
  pitch: 16 * rad,
  steering: 28 * rad,
  lean: 15 * rad,
  articulation: 22 * rad,
  circle: 40 * rad,
  side: 0.425,
  ripLow: -13 * rad,
  ripHigh: 33 * rad,
}
export const defaults = Object.freeze({
  left: 5,
  right: 5,
  center: 5,
  circle: 8,
  side: 5,
  pitch: 5,
  steering: 5,
  lean: 5,
  articulation: 5,
  ripper: 5,
})
