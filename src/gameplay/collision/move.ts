import type { Vector3, Box3 } from 'three'
import { PLAYER, type Landmark } from '../../shared'
export function overlaps(p: Vector3, b: Box3) {
  const dx = Math.max(b.min.x - p.x, 0, p.x - b.max.x),
    dz = Math.max(b.min.z - p.z, 0, p.z - b.max.z)
  return p.y < b.max.y && p.y + PLAYER.height > b.min.y && dx * dx + dz * dz < PLAYER.radius ** 2
}
export function move(
  p: Vector3,
  x: number,
  z: number,
  boxes: Box3[],
  blocked?: (x: number, z: number, y: number) => boolean,
) {
  if (x === 0 && z === 0) return
  const steps = Math.max(1, Math.ceil(Math.hypot(x, z) / (PLAYER.radius * 0.4)))
  for (let i = 0; i < steps; i++) {
    for (const axis of ['x', 'z'] as const) {
      const old = p[axis]
      p[axis] += (axis === 'x' ? x : z) / steps
      if (blocked?.(p.x, p.z, p.y)) p[axis] = old
      for (const box of boxes)
        if (overlaps(p, box)) {
          p[axis] = old
          break
        }
    }
  }
}
export function nearby(p: Vector3, landmarks: Landmark[]) {
  return landmarks.find((l) => l.position.distanceToSquared(p) <= l.radius ** 2)
}
