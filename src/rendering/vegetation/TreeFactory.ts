import { BufferGeometry, Float32BufferAttribute, CanvasTexture, Vector3 as V, Color } from 'three'
import { random } from '../quality'
// Atlas left half contains a leafy spray. The white strip is for bark.
export function leafMap() {
  const c = document.createElement('canvas')
  c.width = 512
  c.height = 512
  const g = c.getContext('2d')!,
    r = random(71)
  g.fillStyle = 'white'
  g.fillRect(490, 0, 22, 512)
  for (let i = 0; i < 84; i++) {
    const angle = i * 2.4,
      rad = 190 * Math.sqrt(r()),
      x = 240 + Math.cos(angle) * rad,
      y = 254 + Math.sin(angle) * rad * 1.08
    g.strokeStyle = '#888'
    g.lineWidth = 2
    g.beginPath()
    g.moveTo(240, 300)
    g.lineTo(x, y)
    g.stroke()
    for (let k = 0; k < 15; k++) {
      const v = 125 + r() * 130
      g.fillStyle = 'rgb(' + v + ',' + v + ',' + v + ')'
      g.beginPath()
      g.ellipse(
        x + 70 * (r() - 0.5),
        y + 69 * (r() - 0.5),
        7 + 9 * r(),
        4 + 4 * r(),
        angle + r() * 2,
        0,
        Math.PI * 2,
      )
      g.fill()
    }
  }
  return new CanvasTexture(c)
}
export function plant(variant: number, level: number, grass = false) {
  const r = random(33 + variant * 341),
    detail = random(81 + variant),
    positions: number[] = [],
    colors: number[] = [],
    uv: number[] = [],
    indices: number[] = [],
    normals: number[] = []
  function vertex(v: V, n: V, color: Color, u = 0.98, t = 0.5) {
    positions.push(...v)
    normals.push(...n)
    colors.push(...color)
    uv.push(u, t)
  }
  const up = new V(0, 1, 0),
    bark = new Color(0x795441)
  function limb(a: V, b: V, w: number, end: number, N: number) {
    const axis = b.clone().sub(a).normalize(),
      base = new V(1, 0, 0).cross(axis).normalize(),
      start = positions.length / 3
    for (let i = 0; i < N; i++) {
      const n = base.clone().applyAxisAngle(axis, (6.283185 * i) / N)
      vertex(a.clone().addScaledVector(n, w), n, bark)
      vertex(b.clone().addScaledVector(n, end), n, bark)
      const s = start + i * 2,
        j = start + ((i + 1) % N) * 2
      indices.push(s, j, s + 1, j, j + 1, s + 1)
    }
  }
  function spray(p: V, angle: number, size: number, slope: number) {
    const x = new V(Math.cos(angle), 0, Math.sin(angle)).multiplyScalar(size)
    const y = new V(-Math.sin(angle) * slope, 1, Math.cos(angle) * slope)
      .normalize()
      .multiplyScalar(size * 0.85)
    const s = positions.length / 3
    for (const h of [-1, 1])
      for (const k of [-1, 0, 1]) {
        const v = p
          .clone()
          .addScaledVector(x, k)
          .addScaledVector(y, h)
          .addScaledVector(
            new V(-Math.sin(angle), 0.24, Math.cos(angle)),
            k === 0 ? size * 0.38 : 0,
          )
        const n = v
          .clone()
          .sub(new V(0, 3, 0))
          .normalize()
        const col = new Color(0x386448)
          .lerp(new Color(0xb9ce62), Math.max(0, Math.min(1, (v.y - 2) / 6)))
          .multiplyScalar(0.84 + detail() * 0.36)
        vertex(v, n, col, (k + 1) * 0.468, h < 0 ? 0 : 1)
      }
    indices.push(s, s + 1, s + 3, s + 3, s + 1, s + 4, s + 1, s + 2, s + 4, s + 4, s + 2, s + 5)
  }
  if (grass) {
    for (let i = 0; i < 12; i++) {
      const a = r() * 6.28,
        x = r() * 0.32 - 0.16,
        z = r() * 0.32 - 0.16,
        h = 0.08 + r() * 0.17,
        w = 0.014 + r() * 0.012
      const s = positions.length / 3
      for (const t of [0, 0.6, 1])
        for (const k of [-1, 1]) {
          const d = w * k * (1 - t)
          vertex(
            new V(
              x + d * Math.cos(a) + 0.07 * t * t * Math.sin(a),
              h * t,
              z + d * Math.sin(a) - 0.07 * t * t * Math.cos(a),
            ),
            up,
            new Color(0x49652f).lerp(new Color(0xc4d978), t),
          )
        }
      indices.push(s, s + 1, s + 2, s + 2, s + 1, s + 3, s + 2, s + 3, s + 4)
    }
  } else if (level === 3) {
    for (let i = 0; i < 6; i++)
      spray(
        new V(1.35 * Math.cos(i * 2.4), 2.4 + r() * 1.7, 1.35 * Math.sin(i * 2.4)),
        i * 2.4,
        2.15,
        r() * 2 - 1,
      )
  } else {
    const bend = new V(0.22 * r() - 0.11, 2.3, 0.13 * r()),
      tip = new V(0.45 * r() - 0.25, 5.7, 0.25 * r())
    limb(new V(), bend, 0.215, 0.147, level === 0 ? 8 : 4)
    limb(bend, tip, 0.15, 0.037, 5)
    for (let i = 0; i < 12; i++) {
      const a = i * 2.4 + r() * 0.54,
        y = i / 12,
        d = (1 - y * 0.69) * (0.99 + r() * 0.56) * 1.68
      const start = bend.clone().lerp(tip, y * 0.93),
        end = start.clone().add(new V(Math.cos(a) * d, 1.36 + r() * 0.64, Math.sin(a) * d))
      if (level !== 2) limb(start, end, 0.086 - y * 0.05, 0.016, level === 0 ? 5 : 3)
      spray(end, a + 1.57, 1.35 - y * 0.49, 0.53)
      if (level !== 2) spray(end, a, 1.34 - y * 0.49, -1.4)
      if (level === 0)
        for (let j = 0; j < 3; j++) {
          const h = a + j * 2.1,
            branch = end.clone().add(new V(0.89 * Math.cos(h), detail() - 0.35, 0.89 * Math.sin(h)))
          limb(start.clone().lerp(end, 0.65), branch, 0.027, 0.008, 3)
          spray(branch, h, 0.71, detail() * 3 - 1.5)
        }
    }
  }
  const geo = new BufferGeometry()
  for (const [name, data, size] of [
    ['position', positions, 3],
    ['normal', normals, 3],
    ['color', colors, 3],
    ['uv', uv, 2],
  ] as const)
    geo.setAttribute(name, new Float32BufferAttribute(data, size))
  geo.setIndex(indices)
  return geo
}
