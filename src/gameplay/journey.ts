import { Vector3 } from 'three'
import type { DisplayOptions, WorldData } from '../shared'
export type Mode =
  | 'loading'
  | 'menu'
  | 'enter'
  | 'explore'
  | 'overview'
  | 'map'
  | 'photo'
  | 'pause'
  | 'settings'
  | 'lab'
  | 'about'
  | 'help'
  | 'debug'
export class Navigation {
  mode: Mode = 'loading'
  history: Mode[] = []
  go(mode: Mode) {
    this.history.length = 0
    this.mode = mode
  }
  open(mode: Mode) {
    this.history.push(this.mode)
    this.mode = mode
  }
  back() {
    this.mode = this.history.pop() ?? 'menu'
  }
  get base() {
    return this.history[0] ?? this.mode
  }
}
export const keys = {
  map: 'KeyM',
  photo: 'KeyV',
  lab: 'F2',
  debug: 'F1',
  hide: 'KeyH',
  reset: 'KeyR',
  view: 'KeyF',
  clock: 'KeyP',
  bounds: 'KeyB',
  collision: 'KeyC',
  back: 'Escape',
  help: 'Slash',
  forward: 'KeyW',
  backward: 'KeyS',
  left: 'KeyA',
  right: 'KeyD',
  up: 'KeyE',
  down: 'KeyQ',
  fast: 'ShiftLeft',
  fast2: 'ShiftRight',
  times: ['Digit1', 'Digit2', 'Digit3'],
  sites: ['Digit4', 'Digit5', 'Digit6', 'Digit7'],
}
export const defaults = () => ({
  quality: 'medium' as DisplayOptions['quality'],
  scale: 1,
  aa: true,
  bloom: true,
  shadows: true,
  reflection: true,
  grassDensity: 0.62,
  sensitivity: 1,
  fov: 65,
  invert: false,
  crosshair: true,
  hour: 16.5,
  paused: false,
  speed: 1,
})
export type Preferences = ReturnType<typeof defaults>
export function read<T>(key: string, fallback: T): T {
  try {
    return JSON.parse(localStorage.getItem('odyssey5.' + key) ?? 'null') ?? fallback
  } catch {
    return fallback
  }
}
export function save(key: string, value: unknown) {
  try {
    localStorage.setItem('odyssey5.' + key, JSON.stringify(value))
    return true
  } catch {
    return false
  }
}
export function preferences() {
  const base = defaults(),
    data = read('settings', base)
  for (const key of Object.keys(base) as (keyof Preferences)[]) {
    const v = data[key]
    if (typeof v === typeof base[key] && (typeof v !== 'number' || Number.isFinite(v)))
      Object.assign(base, { [key]: v })
  }
  if (
    !['low', 'medium', 'high'].includes(base.quality) ||
    base.fov < 30 ||
    base.fov > 100 ||
    base.scale < 0.5 ||
    base.scale > 1 ||
    base.hour < 0 ||
    base.hour >= 24
  )
    return defaults()
  return base
}
export const mapPoint = (x: number, z: number) => [(x + 430) / 925, (z + 262) / 565]
export function site(
  id: string,
  name: string,
  spawn: number[],
  target: number[],
  description: string,
  triggerRadius = 14,
) {
  return {
    id,
    name,
    position: new Vector3(...spawn),
    safeSpawnPoint: new Vector3(...spawn),
    cameraTarget: new Vector3(...target),
    triggerRadius,
    description,
    visited: false,
  }
}
export const places = () => [
  site(
    'library',
    '图书教育中心',
    [0, -0.08, -94],
    [0, 26, 0],
    '沿广场中轴向南望去，银白幕墙与砖红色入口层层相叠。',
    22,
  ),
  site(
    'lake',
    '永怀湖',
    [-57.4, -0.08, 42],
    [-104, 7, 10],
    '站在东岸，细看云影、树影与夕阳在水波中交织。',
  ),
  site(
    'bridge',
    '思佩桥',
    [-76.5, 1.85, 64],
    [-86, 5, 16],
    '沿桥面横跨湖区，向北可以看见两岸的步道和树列。',
    10,
  ),
  site(
    'xin',
    '信智大楼',
    [225, -0.08, -18],
    [278, 18, -18],
    '从校园东侧走近银色楼群，观察连廊与中庭之间的空间。',
  ),
  site(
    'gym',
    '体育馆',
    [-167, 0.004, -60],
    [-165, 10, -116],
    '从南侧入口抬头，观察屋盖和红陶色竖向构件。',
  ),
  site(
    'canteen',
    '学生食堂',
    [-146, 0.114, 81],
    [-170, 6, 66],
    '沿着旋梯登上二层平台，从栏杆旁远望湖畔。',
    10,
  ),
  site(
    'field',
    '田径场',
    [-274, 0.0975, -104],
    [-320, 5, -104],
    '跑道环绕着绿茵场，西侧是看台与轻钢雨棚。',
    40,
  ),
  site(
    'center',
    '师生活动中心',
    [-27, 0.125, 152],
    [-27, 8, 186],
    '沿南侧湖岸向楼群走去，寻找不同高度的步行空间。',
  ),
]
export type Site = ReturnType<typeof site>
export function safe(world: WorldData, v: Vector3) {
  const h = world.getGroundHeight(v.x, v.z, v.y)
  return Number.isFinite(h) && Math.abs(h - v.y) < 0.12 && !world.blocked?.(v.x, v.z, h)
}
export function discover(sites: Site[], foot: Vector3) {
  const found = sites.find((s) => !s.visited && s.position.distanceTo(foot) <= s.triggerRadius)
  if (found) {
    found.visited = true
    save(
      'places',
      sites.filter((s) => s.visited).map((s) => s.id),
    )
  }
  return found
}
export function clock(hour: number) {
  const mins = Math.floor(hour * 60)
  return String(Math.floor(mins / 60)).padStart(2, '0') + ':' + String(mins % 60).padStart(2, '0')
}
