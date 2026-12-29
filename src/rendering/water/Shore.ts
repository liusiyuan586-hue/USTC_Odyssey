import { DataTexture, RedFormat, LinearFilter } from 'three'
import lake from './lake.json?raw'
// Interior distance approximation in half-metre cells, clamped to 4 m.
export function shore() {
  const w = 672,
    data = new Uint8Array(w * w),
    points: number[][] = []
  for (const [z, x, end] of JSON.parse(lake) as number[][])
    for (let i = x; i < end; i++) data[(z + 350) * w + i + 250] = 255
  for (let i = w; i < data.length - w; i++)
    if (data[i]) {
      data[i] = Math.min(data[i], data[i - 1] + 32, data[i - w] + 32)
    }
  for (let i = data.length - w - 1; i >= w; i--)
    if (data[i]) {
      data[i] = Math.min(data[i], data[i + 1] + 32, data[i + w] + 32)
    }
  // Move shoots one cell towards deeper water to leave the paved lip clear.
  for (let i = data.length - w - 1; i >= w; i--) {
    if (data[i] !== 32) continue
    let j = i
    for (const d of [-1, 1, w, -w, w + 1, w - 1, 1 - w, -1 - w])
      if (data[i + d] > data[j]) j = i + d
    points.push([((j % w) - 250) * 0.5 + 0.25, (Math.floor(j / w) - 350) * 0.5 + 0.25])
  }
  const texture = new DataTexture(data, w, w, RedFormat)
  texture.minFilter = texture.magFilter = LinearFilter
  texture.needsUpdate = true
  return { texture, points }
}
