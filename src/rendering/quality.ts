export const levels = {
  low: {
    lod: 0.65,
    detail: false,
    grassDensity: 0.25,
    reflection: false,
    rate: 3,
    resolution: 320,
    bloom: false,
    aa: false,
  },
  medium: {
    lod: 1,
    detail: true,
    grassDensity: 0.62,
    reflection: true,
    rate: 6,
    resolution: 480,
    bloom: true,
    aa: true,
  },
  high: {
    lod: 1.42,
    detail: true,
    grassDensity: 1,
    reflection: true,
    rate: 15,
    resolution: 960,
    bloom: true,
    aa: true,
  },
}
export function random(seed: number) {
  let state = seed | 0
  return () => {
    state = (Math.imul(1664525, state) + 1013904223) >>> 0
    return state / 4294967296
  }
}
export function treeLevel(distance: number, scale: number, last = -1) {
  const d = distance / scale
  if (last === 0 && d < 33) return 0
  if (last === 1 && d > 26 && d < 98) return 1
  if (last === 2 && d > 89) return 2
  return d < 29 ? 0 : d < 94 ? 1 : 2
}
export const windAxis = (deg: number) =>
  [Math.cos((deg * Math.PI) / 180), Math.sin((deg * Math.PI) / 180)] as const
