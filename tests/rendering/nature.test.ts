import { expect, it, vi } from 'vitest'
import { Scene, PerspectiveCamera, DataTexture } from 'three'
import { levels, windAxis, random, treeLevel } from '../../src/rendering/quality'
import { settings } from '../../src/rendering/DayNightCycle'
import { plant } from '../../src/rendering/vegetation/TreeFactory'
import { reflection, shouldReflect } from '../../src/rendering/water/Reflection'
import { shore } from '../../src/rendering/water/Shore'
import type { EngineContext } from '../../src/shared'
import { Mesh } from 'three'
import { readFileSync } from 'node:fs'
it('风向为单位向量，90 度转向南', () => {
  expect(windAxis(90)[0]).toBeCloseTo(0)
  expect(windAxis(90)[1]).toBeCloseTo(1)
  expect(Math.hypot(...windAxis(126))).toBeCloseTo(1)
})
it('同树位种子生成相同变体，三个造型有区别', () => {
  const trees = JSON.parse(
    readFileSync('public/assets/campus/vegetation.json', 'utf8'),
  ) as number[][]
  const bounds = JSON.parse(readFileSync('public/assets/campus/metadata.json', 'utf8')).bounds
  expect(trees.length).toBe(1618)
  expect(trees.every((t) => t.every((n, i) => n >= bounds[0][i] && n <= bounds[1][i]))).toBe(true)
  const a = random(318),
    b = random(318)
  for (let i = 0; i < 32; i++) expect(a()).toBe(b())
  for (const level of [0, 1, 2, 3]) {
    const forms = [0, 1, 2].map((i) => plant(i, level))
    expect(forms[0].attributes.position.array).not.toEqual(forms[1].attributes.position.array)
    expect(forms[1].attributes.position.array).not.toEqual(forms[2].attributes.position.array)
    forms.forEach((g) => g.dispose())
  }
})
it('LOD 在交界处具有滞回区', () => {
  expect([10, 60, 120].map((d) => treeLevel(d, 1))).toEqual([0, 1, 2])
  expect(treeLevel(30, 1, 0)).toBe(0)
  expect(treeLevel(30, 1, 1)).toBe(1)
  expect(treeLevel(90, 1, 2)).toBe(2)
  expect(treeLevel(90, 1.42, 2)).toBe(1)
})
it('默认中档，低档禁用反射，所有档位远离水面停止反射', () => {
  const p = settings()
  expect(p.quality).toBe('medium')
  expect(shouldReflect(p, 1, true)).toBe(true)
  for (const q of [levels.high, levels.low, levels.medium]) {
    Object.assign(p, q)
    expect(shouldReflect(p, 2, true)).toBe(q.reflection)
    expect(shouldReflect(p, 70, true)).toBe(false)
    expect(shouldReflect(p, 2, false)).toBe(false)
  }
  p.water = false
  expect(shouldReflect(p, 2, true)).toBe(false)
})
it('岸线数据在湖区，释放镜像目标与岸线纹理', () => {
  const bank = shore()
  expect(bank.texture).toBeInstanceOf(DataTexture)
  expect(bank.points.length).toBeGreaterThan(100)
  const dispose = vi.fn()
  bank.texture.addEventListener('dispose', dispose)
  bank.texture.dispose()
  const sky = new Mesh()
  const pass = reflection(
    { scene: new Scene(), camera: new PerspectiveCamera() } as EngineContext,
    [],
    sky,
  )
  pass.uniforms.mirrorMap.value.renderTarget!.addEventListener('dispose', dispose)
  pass.dispose()
  expect(dispose).toHaveBeenCalledTimes(2)
  sky.geometry.dispose()
  if (!Array.isArray(sky.material)) sky.material.dispose()
})
