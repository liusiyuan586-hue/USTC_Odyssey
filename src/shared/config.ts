import { SPACE, PLAYER, CAMERA } from './constants'
export const config = {
  space: SPACE,
  player: PLAYER,
  camera: CAMERA,
  maxDelta: 0.1,
  quality: 'medium' as 'low' | 'medium' | 'high',
  profiles: {
    low: { dpr: 1, shadow: 512 },
    medium: { dpr: 1.5, shadow: 1024 },
    high: { dpr: 2, shadow: 2048 },
  },
  dev: import.meta.env.DEV,
} as const
export function normalizeHour(h: number) {
  if (!Number.isFinite(h)) throw new RangeError('无效时间')
  return ((h % SPACE.day) + SPACE.day) % SPACE.day
}
