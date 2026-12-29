import { it, expect } from 'vitest'
import { Vector3 } from 'three'
import { createBlockout as createCampus } from '../../src/world'
import { SPACE } from '../../src/shared'
it('原点位于图书馆，出生点在室外地面', async () => {
  const w = await createCampus(),
    p = w.spawnPoint
  expect(w.colliders[0].containsPoint(new Vector3())).toBe(true)
  expect(w.colliders.some((b) => b.containsPoint(p))).toBe(false)
  expect(w.getGroundHeight(p.x, p.z)).toBe(p.y)
  expect(p.y).toBe(SPACE.ground)
  expect(w.landmarks.length).toBeGreaterThanOrEqual(2)
  expect(w.streetLights.length).toBeGreaterThan(0)
  expect(w.vegetationZones.every((v) => !v.bounds.isEmpty())).toBe(true)
  expect(w.windowMaterials.length).toBeGreaterThan(0)
  w.dispose()
})
