import { it, expect } from 'vitest'
import { Box3, Vector3 } from 'three'
import { move, nearby } from '../../src/gameplay/collision/move'
import { PLAYER } from '../../src/shared'
it('大步移动也不会穿过薄墙，并可贴墙滑动', () => {
  const wall = new Box3(new Vector3(-10, 0, -0.01), new Vector3(10, 2, 0)),
    p = new Vector3(0, 0, 2)
  move(p, 1, -6, [wall])
  expect(p.z).toBeGreaterThanOrEqual(PLAYER.radius)
  expect(p.z).toBeLessThan(0.5)
  expect(p.x).toBeCloseTo(1)
})
it('等时位移与帧数无关', () => {
  for (const fps of [30, 60, 120]) {
    const p = new Vector3()
    for (let i = 0; i < fps; i++) move(p, PLAYER.walk / fps, 0, [])
    expect(p.x).toBeCloseTo(PLAYER.walk)
  }
})
it('地标包含边界且离开后取消', () => {
  const l = { id: 'a', name: 'A', position: new Vector3(), radius: 2 }
  expect(nearby(new Vector3(2, 0, 0), [l])).toBe(l)
  expect(nearby(new Vector3(2.01, 0, 0), [l])).toBeUndefined()
})
