import { expect, it } from 'vitest'
import { normalizeHour } from '../../src/shared'
import { frames, sample } from '../../src/rendering/lighting/presets'
import { DayNightCycle } from '../../src/rendering/DayNightCycle'
import { SunMoonSystem } from '../../src/rendering/SunMoonSystem'
it('跨午夜双向归一化', () => {
  expect([-1, 24, 49.5, 0].map(normalizeHour)).toEqual([23, 0, 1.5, 0])
  expect(() => normalizeHour(NaN)).toThrow()
})
it('八个关键帧两侧连续', () => {
  expect(frames).toHaveLength(8)
  for (const f of frames) {
    const a = sample(f.hour - 0.00001),
      b = sample(f.hour + 0.00001)
    expect(a.top.r).toBeCloseTo(b.top.r, 6)
    expect(a.lit).toBeCloseTo(b.lit, 6)
    expect(a.power).toBeCloseTo(b.power, 6)
    expect(a.density).toBeCloseTo(b.density, 6)
  }
  expect(sample(22).lit).toBeGreaterThan(sample(14).lit)
})
it('720 秒昼夜、暂停和调速', () => {
  const c = new DayNightCycle()
  expect(c.getHour()).toBe(16.5)
  c.update(720)
  expect(c.getHour()).toBe(16.5)
  c.params.paused = true
  c.update(60)
  expect(c.getHour()).toBe(16.5)
  c.params.paused = false
  c.params.speed = 2
  c.update(120)
  expect(c.getHour()).toBeCloseTo(0.5)
})
it('太阳东升西落且日间光源与天空同向', () => {
  const orbit = new SunMoonSystem()
  orbit.update(7)
  expect(orbit.sun.x).toBeGreaterThan(0)
  orbit.update(18)
  expect(orbit.sun.x).toBeLessThan(0)
  expect(orbit.direction.equals(orbit.sun)).toBe(true)
  orbit.update(22)
  expect(orbit.direction.equals(orbit.moon)).toBe(true)
})
