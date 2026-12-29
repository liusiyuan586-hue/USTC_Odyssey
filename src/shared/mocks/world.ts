import { Box3, MeshStandardMaterial, Vector3 } from 'three'
import { box, emptyWorld, lamp, zone } from '../geometry'
import { normalizeHour, type TimeControl } from '../index'
export function mockWorld(rendering = false) {
  const w = emptyWorld(12),
    r = w.root
  box(r, rendering ? 0x799d5a : 0xa9bac0, 90, 0.2, 90, 0, -0.1, 0)
  const wall = box(r, 0xbc7456, 14, 7, 5, 0, 3.5, -3)
  w.colliders.push(new Box3().setFromObject(wall))
  if (rendering) {
    const glass = new MeshStandardMaterial({ color: 0x36566c })
    w.windowMaterials.push(glass)
    for (const y of [2, 5])
      for (let x = -5; x <= 5; x += 2) box(r, glass, 1.35, 1.8, 0.1, x, y, -0.5)
    lamp(w, 5, 5)
    w.vegetationZones.push(zone(-5, 6, 6, 8, 42))
  } else {
    for (const x of [-4, 4])
      w.colliders.push(new Box3().setFromObject(box(r, 0x487282, 2, 2, 2, x, 1, 6)))
    for (let i = 0; i < 5; i++) box(r, 0xd8bb85, 3, (i + 1) * 0.18, 1, 8, (i + 1) * 0.09, 8 - i)
    w.getGroundHeight = (x, z) =>
      Math.abs(x - 8) <= 1.5 && z > 3.5 && z <= 8.5 ? (1 + Math.floor(8.5 - z)) * 0.18 : 0
    box(r, 0xfab74a, 1, 0.04, 1, 0, 0.02, 4)
    w.landmarks.push({ id: 'test', name: '测试地标', position: new Vector3(0, 0, 4), radius: 1.8 })
  }
  return w
}
export function mockTime(): TimeControl {
  let hour = 14
  return {
    getHour: () => hour,
    setHour(h) {
      hour = normalizeHour(h)
    },
  }
}
