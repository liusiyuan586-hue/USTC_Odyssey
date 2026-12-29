export const SPACE = {
  handedness: 'right',
  metersPerUnit: 1,
  x: 'east',
  y: 'up',
  z: 'south',
  origin: '图书教育中心地面中心',
  ground: 0,
  day: 24,
} as const
export const PLAYER = {
  eye: 1.65,
  height: 1.8,
  radius: 0.35,
  walk: 4,
  run: 7,
  gravity: 9.81,
} as const
export const CAMERA = { fov: 65, near: 0.1, far: 2000 } as const
