import { Box3, BoxGeometry, InstancedMesh, Matrix4, MeshStandardMaterial } from 'three'
import { box } from '../../shared/geometry'
import type { WorldData } from '../../shared'
import type { buildings } from '../data/layout'
export function block(world: WorldData, { x, z, w, d, h, color }: (typeof buildings)[number]) {
  const { root } = world
  const wall = box(root, color, w, h, d, x, h / 2, z)
  world.colliders.push(new Box3().setFromObject(wall))
  const trim = 0xffe4bd
  box(root, trim, w + 0.6, 0.42, d + 0.6, x, h, z)
  const glass = new MeshStandardMaterial({ color: 0x375e70, roughness: 0.28 })
  world.windowMaterials.push(glass)
  const floors = Math.floor(h / 3),
    cols = Math.floor(w / 2.4),
    side = Math.floor(d / 2.4)
  const panes = new InstancedMesh(
    new BoxGeometry(1.45, 1.85, 0.09),
    glass,
    2 * (cols + side) * floors,
  )
  const matrix = new Matrix4()
  let i = 0
  for (let j = 0; j < floors; j++) {
    const y = 2 + j * 3
    for (const sign of [-1, 1]) {
      for (let c = 0; c < cols; c++)
        panes.setMatrixAt(
          i++,
          matrix.identity().setPosition(x + (c - (cols - 1) / 2) * 2.4, y, z + (sign * d) / 2),
        )
      for (let c = 0; c < side; c++)
        panes.setMatrixAt(
          i++,
          matrix
            .makeRotationY(Math.PI / 2)
            .setPosition(x + (sign * w) / 2, y, z + (c - (side - 1) / 2) * 2.4),
        )
    }
    box(root, trim, w + 0.2, 0.13, d + 0.2, x, y + 1.12, z)
  }
  root.add(panes)
  if (x === 0) {
    box(root, glass, 8, h - 0.4, 0.24, x, h / 2, z + d / 2)
    for (const offset of [-4, -2, 0, 2, 4]) box(root, trim, 0.18, h, 0.4, offset, h / 2, z + d / 2)
    box(root, trim, 11, 0.45, 3.6, x, 3.6, z + d / 2 + 1.6)
    for (const sign of [-1, 1]) {
      const post = box(root, trim, 0.45, 3.6, 0.45, sign * 4.8, 1.8, z + d / 2 + 3)
      world.colliders.push(new Box3().setFromObject(post))
    }
  }
}
