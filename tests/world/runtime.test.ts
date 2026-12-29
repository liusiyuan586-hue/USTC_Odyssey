import { readFileSync } from 'node:fs'
import { it, expect, beforeAll } from 'vitest'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { Box3, Vector3, Mesh, InstancedMesh } from 'three'
import { surface } from '../../src/world/surface'
const base = 'public/assets/campus/'
async function parse(name: string) {
  const bytes = readFileSync(base + name + '.glb')
  return (await new GLTFLoader().parseAsync(new Uint8Array(bytes).buffer, '')).scene
}
let nav: ReturnType<typeof surface>
beforeAll(async () => {
  nav = surface(await parse('collision'))
})
it('GLB 回读后包围盒与实例数一致', async () => {
  const model = await parse('campus'),
    meta = JSON.parse(readFileSync(base + 'metadata.json', 'utf8'))
  let count = 0,
    tris = 0
  model.traverse((o) => {
    if (o instanceof Mesh) {
      const n = o instanceof InstancedMesh ? o.count : 1
      if (o instanceof InstancedMesh) count += n
      tris += (n * o.geometry.index.count) / 3
    }
  })
  expect(count).toBe(meta.visual.instances)
  expect(tris).toBe(meta.visual.triangles)
  const bounds = new Box3().setFromObject(model)
  for (const [i, v] of [bounds.min, bounds.max].entries())
    expect(v.distanceTo(new Vector3(...meta.bounds[i]))).toBeLessThan(0.01)
})
it('四个地标均可站立', () => {
  for (const {
    name,
    position: [x, y, z],
  } of JSON.parse(readFileSync(base + 'landmarks.json', 'utf8'))) {
    expect(nav.getGroundHeight(x, z, y), name).toBeCloseTo(y, 2)
    expect(nav.blocked(x, z, y), name).toBe(false)
  }
})
it('食堂同一水平位置上下层均可通行', () => {
  for (const h of [0.114, 4.57]) {
    expect(nav.getGroundHeight(-150.95, 81, h)).toBeCloseTo(h, 2)
    expect(nav.blocked(-150.95, 81, h)).toBe(false)
  }
})
it('双旋梯 56 个踏步连续可走', () => {
  for (const [z, d] of [
    [73.93, 1],
    [88.5, -1],
  ]) {
    let y = 0.114
    for (let i = 0; i < 28; i++) {
      const angle = 1.54 + ((i + 0.5) * (6.49 - 1.54)) / 28
      const x = -150.95 + 1.5 * Math.cos(angle),
        south = z + d * 1.5 * Math.sin(angle)
      const next = nav.getGroundHeight(x, south, y)
      expect(next, 'step ' + i).toBeCloseTo(0.114 + (4.456 * (i + 1)) / 28, 2)
      expect(nav.blocked(x, south, y), 'step ' + i).toBe(false)
      y = next
    }
  }
})
it('水面和校园边界不可直接进入', () => {
  expect(nav.blocked(-76.5, 70, 0)).toBe(true)
  expect(nav.blocked(800, 0, 0)).toBe(true)
})
it('从图书馆北侧靠近入口，在立面前停下', () => {
  let z = -94,
    y = -0.08
  for (; z < 0; z += 0.1) {
    if (nav.blocked(0, z + 0.1, y)) break
    y = nav.getGroundHeight(0, z + 0.1, y)
  }
  expect(z).toBeGreaterThan(-34)
  expect(z).toBeLessThan(-30)
})
it('思佩桥从桥中走向东岸，连续降至路面', () => {
  let y = 1.85
  for (let i = 0; i <= 420; i++) {
    const x = -76.5 + 0.1 * i,
      z = 64 - 0.02 * i
    expect(nav.blocked(x, z, y)).toBe(false)
    const next = nav.getGroundHeight(x, z, y)
    expect(Math.abs(next - y)).toBeLessThan(0.35)
    y = next
  }
  expect(Math.abs(y)).toBeLessThan(0.2)
})
