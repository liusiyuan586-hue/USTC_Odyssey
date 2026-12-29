import { Vector3 } from 'three'
import { emptyWorld, box, lamp, zone } from '../shared/geometry'
import { buildings, spawnZ } from './data/layout'
import { block } from './buildings/block'
// 临时校园，不代表真实高新校区布局。
export async function createCampus() {
  const world = emptyWorld(spawnZ),
    { root } = world
  box(root, 0x86a567, 200, 0.2, 200, 0, -0.1, 0)
  box(root, 0xb8b6ae, 10, 0.02, 92, 0, 0, 54)
  box(root, 0xd8c9b5, 44, 0.04, 16, 0, 0, 16)
  for (let i = 0; i < 37; i++) box(root, 0x968f87, 9.98, 0.004, 0.035, 0, 0.012, 25 + i * 2)
  for (const sign of [-1, 1]) {
    box(root, 0xeee0c9, 0.35, 0.15, 76, sign * 5, 0.04, 62)
    for (const z of [12, 21, 27, 34, 41, 48]) lamp(world, sign * (z < 24 ? 13 : 6), z)
    world.vegetationZones.push(zone(sign * 14, 42, 12, 32, 60 + sign))
  }
  buildings.forEach((b) => block(world, b))
  world.landmarks.push(
    { id: 'library', name: '图书教育中心', position: new Vector3(0, 0, 10), radius: 3 },
    { id: 'square', name: '中央广场', position: new Vector3(0, 0, 18), radius: 4 },
  )
  return world
}
