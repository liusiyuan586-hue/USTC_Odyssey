import { Mesh, Triangle, Vector3, type Group } from 'three'
import { PLAYER } from '../shared'

const cellSize = 6
const cell = (v: number) => Math.floor(v / cellSize)
const key = (x: number, z: number) => x * 10000 + z
const step = 0.34
// Index once. Each bucket contains offsets into the original GLB index buffers.
function index(root: Group, name: string) {
  const mesh = root.getObjectByName(name)
  if (!(mesh instanceof Mesh) || !mesh.geometry.index) throw Error('碰撞层缺失 ' + name)
  const { position } = mesh.geometry.attributes
  const ids = mesh.geometry.index.array
  const bins = new Map<number, number[]>()
  const a = new Vector3(),
    b = new Vector3(),
    c = new Vector3()
  function read(i: number) {
    a.fromBufferAttribute(position, ids[i])
    b.fromBufferAttribute(position, ids[i + 1])
    c.fromBufferAttribute(position, ids[i + 2])
  }
  const pad = name === 'Walls' ? PLAYER.radius : 0
  for (let i = 0; i < ids.length; i += 3) {
    read(i)
    const x1 = cell(Math.max(a.x, b.x, c.x) + pad),
      z1 = cell(Math.max(a.z, b.z, c.z) + pad)
    for (let x = cell(Math.min(a.x, b.x, c.x) - pad); x <= x1; x++)
      for (let z = cell(Math.min(a.z, b.z, c.z) - pad); z <= z1; z++) {
        const id = key(x, z)
        let list = bins.get(id)
        if (!list) {
          list = []
          bins.set(id, list)
        }
        list.push(i)
      }
  }
  const empty: number[] = []
  return { a, b, c, read, at: (x: number, z: number) => bins.get(key(cell(x), cell(z))) ?? empty }
}
function sample(layer: ReturnType<typeof index>, x: number, z: number, ceiling: number) {
  const { a, b, c } = layer
  let y = -Infinity
  for (const i of layer.at(x, z)) {
    layer.read(i)
    const ux = b.x - a.x,
      uz = b.z - a.z,
      vx = c.x - a.x,
      vz = c.z - a.z
    const d = ux * vz - uz * vx
    if (Math.abs(d) < 1e-10) continue
    const u = ((x - a.x) * vz - (z - a.z) * vx) / d,
      v = ((z - a.z) * ux - (x - a.x) * uz) / d
    if (u < -1e-6 || v < -1e-6 || u + v > 1.000001) continue
    const hit = a.y + u * (b.y - a.y) + v * (c.y - a.y)
    if (hit <= ceiling && hit > y) y = hit
  }
  return y
}
export function surface(root: Group) {
  const floor = index(root, 'Surfaces'),
    walls = index(root, 'Walls'),
    water = index(root, 'Water')
  const point = new Vector3(),
    hit = new Vector3(),
    triangle = new Triangle(walls.a, walls.b, walls.c)
  function getGroundHeight(x: number, z: number, y = 0) {
    return sample(floor, x, z, y + step)
  }
  function blocked(x: number, z: number, y: number) {
    const ground = getGroundHeight(x, z, y)
    if (!Number.isFinite(ground) || ground < sample(water, x, z, Infinity) - 0.005) return true
    const bottom = Math.max(ground, y) + step,
      top = Math.max(ground, y) + PLAYER.height
    const { a, b, c } = walls
    for (const i of walls.at(x, z)) {
      walls.read(i)
      const low = Math.max(bottom, Math.min(a.y, b.y, c.y)),
        high = Math.min(top, Math.max(a.y, b.y, c.y))
      if (low >= high) continue
      for (let h = low; h < high + 0.25; h += 0.25) {
        point.set(x, Math.min(high, h), z)
        triangle.closestPointToPoint(point, hit)
        if (
          hit.y >= bottom - 0.001 &&
          hit.y <= top + 0.001 &&
          hit.distanceToSquared(point) < PLAYER.radius ** 2
        )
          return true
      }
    }
    return false
  }
  return { getGroundHeight, blocked }
}
