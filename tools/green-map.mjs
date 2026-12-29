// Rasterize the campus top surfaces once. Only exposed ground-level sage lawn is plantable.
import fs from 'node:fs'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { Matrix4, Vector3 } from 'three'
const root = (
  await new GLTFLoader().parseAsync(fs.readFileSync('public/assets/campus/campus.glb').buffer, '')
).scene
root.updateMatrixWorld()
const w = 1920,
  h = 1200,
  mask = new Uint8Array(w * h),
  top = new Float32Array(w * h).fill(-100)
const a = new Vector3(),
  b = new Vector3(),
  c = new Vector3(),
  m = new Matrix4()
root.traverse((o) => {
  if (!o.isMesh || /^Trees/.test(o.name)) return
  const p = o.geometry.attributes.position,
    j = o.geometry.index.array
  const kind = /^Grass_草坪/.test(o.name) ? 1 : /^Water/.test(o.name) ? 2 : 0
  for (let k = 0; k < o.count; k++) {
    if (o.isInstancedMesh) {
      o.getMatrixAt(k, m)
      m.premultiply(o.matrixWorld)
    } else m.copy(o.matrixWorld)
    for (let i = 0; i < j.length; i += 3) {
      a.fromBufferAttribute(p, j[i]).applyMatrix4(m)
      b.fromBufferAttribute(p, j[i + 1]).applyMatrix4(m)
      c.fromBufferAttribute(p, j[i + 2]).applyMatrix4(m)
      const u = b.x - a.x,
        v = b.z - a.z,
        l = c.x - a.x,
        r = c.z - a.z,
        D = u * r - v * l
      if (Math.abs(D) < 1e-6) continue
      const X = Math.max(a.x, b.x, c.x) * 2,
        Z = Math.max(a.z, b.z, c.z) * 2
      for (let z = Math.floor(Math.min(a.z, b.z, c.z) * 2); z <= Z; z++)
        for (let x = Math.floor(Math.min(a.x, b.x, c.x) * 2); x <= X; x++) {
          const dx = x * 0.5 + 0.25 - a.x,
            dz = z * 0.5 + 0.25 - a.z,
            s = (r * dx - l * dz) / D,
            t = (u * dz - v * dx) / D
          if (s < 0 || t < 0 || s + t > 1) continue
          const y = a.y + s * (b.y - a.y) + t * (c.y - a.y),
            id = (z + 560) * w + x + 880
          if (y >= top[id]) {
            top[id] = y
            mask[id] = kind === 1 && Math.abs(y + 0.08) > 0.01 ? 0 : kind
          }
        }
    }
  }
})
// Compact horizontal runs. Exclude a half metre at boundaries.
const runs = []
for (let z = 1; z < h - 1; z++)
  for (let x = 1; x < w - 1; x++) {
    const id = z * w + x
    if (
      mask[id] !== 1 ||
      [-1, 1, w, -w, w + 1, w - 1, 1 - w, -1 - w].some((d) => mask[id + d] !== 1)
    )
      continue
    const last = runs.at(-1)
    if (last && last[0] === z - 560 && last[2] === x - 880) last[2]++
    else runs.push([z - 560, x - 880, x - 879])
  }
fs.writeFileSync('src/rendering/vegetation/lawns.json', JSON.stringify(runs))
console.log(
  runs.length,
  runs.filter(([z, x, l]) => z === -188 || z === 84),
)
console.log('water', mask.filter((v) => v === 2).length)
const coast = []
for (let z = 1; z < h - 1; z++)
  for (let x = 1; x < w - 1; x++) {
    const id = z * w + x
    if (mask[id] !== 2 || top[id] < 0.04) continue
    const last = coast.at(-1)
    if (last && last[0] === z - 560 && last[2] === x - 880) last[2]++
    else coast.push([z - 560, x - 880, x - 879])
  }
fs.writeFileSync('src/rendering/water/lake.json', JSON.stringify(coast))
console.log(
  coast.length,
  coast.filter((a) => a[0] === 84),
)
