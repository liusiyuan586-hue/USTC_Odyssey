import { it, expect, afterEach, vi } from 'vitest'
import { Vector3 } from 'three'
import { readFileSync } from 'node:fs'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { surface } from '../../src/world/surface'
import {
  Navigation,
  places,
  safe,
  discover,
  mapPoint,
  save,
  read,
  preferences,
  defaults,
} from '../../src/gameplay/journey'
import type { WorldData } from '../../src/shared'

function storage() {
  const values = new Map()
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => values.get(key),
    setItem: (key: string, v: string) => values.set(key, v),
  })
}
afterEach(() => vi.unstubAllGlobals())
it('地图与摄影按层返回，主菜单清除旧返回路径', () => {
  const n = new Navigation()
  n.go('explore')
  n.open('pause')
  n.open('map')
  expect(n.base).toBe('explore')
  n.back()
  expect(n.mode).toBe('pause')
  n.open('photo')
  n.back()
  n.back()
  expect(n.mode).toBe('explore')
  n.go('overview')
  n.open('lab')
  n.back()
  expect(n.mode).toBe('overview')
  n.go('menu')
  expect(n.history).toEqual([])
})
it('北向上正交投影与米制边界一致', () => {
  expect(mapPoint(-430, -262)).toEqual([0, 0])
  expect(mapPoint(495, 303)).toEqual([1, 1])
  expect(mapPoint(32.5, 20.5)).toEqual([0.5, 0.5])
  expect(mapPoint(0, 0)[0] * 2775).toBeCloseTo(1290)
})
it('只在首次进入范围时发现且独立存档', () => {
  storage()
  const sites = places()
  expect(discover(sites, new Vector3(1000, 0, 0))).toBeUndefined()
  expect(discover(sites, sites[2].position)?.id).toBe('bridge')
  expect(discover(sites, sites[2].position)).toBeUndefined()
  expect(read('places', [])).toEqual(['bridge'])
})
it('设置写入、读取和损坏降级', () => {
  storage()
  const p = { ...defaults(), quality: 'high', fov: 80, invert: true, paused: true }
  save('settings', p)
  expect(preferences()).toEqual(p)
  save('settings', { ...p, scale: -2 })
  expect(preferences()).toEqual(defaults())
  localStorage.setItem('odyssey5.settings', 'not json')
  expect(preferences()).toEqual(defaults())
})
it('八处落点回读真实碰撞表面，1.65 米视点下无墙体阻挡', async () => {
  const data = readFileSync('public/assets/campus/collision.glb')
  const world = surface((await new GLTFLoader().parseAsync(new Uint8Array(data).buffer, '')).scene)
  const sites = places()
  expect(new Set(sites.map((s) => s.id)).size).toBe(8)
  for (const s of sites) {
    expect(safe(world as WorldData, s.safeSpawnPoint), s.name).toBe(true)
  }
  expect(safe(world as WorldData, new Vector3(-76.5, 0, 70))).toBe(false)
  expect(world.blocked(-211, -14, 0.24)).toBe(true)
})
