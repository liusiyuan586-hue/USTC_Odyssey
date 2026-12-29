import { it, expect, vi } from 'vitest'
import { safeDelta } from '../../src/core/Engine'
import { EventBus } from '../../src/core/EventBus'
import { config } from '../../src/shared'
it('限制切回页面后的时间增量', () => {
  expect([0.016, 60, -1, NaN, Infinity].map(safeDelta)).toEqual([0.016, config.maxDelta, 0, 0, 0])
})
it('相机、身体、速度与画质合法', () => {
  const { camera: c, player: p } = config
  expect(c.far).toBeGreaterThan(c.near)
  expect(c.near).toBeGreaterThan(0)
  expect(p.eye).toBeLessThan(p.height)
  expect(p.run).toBeGreaterThan(p.walk)
  expect(config.profiles[config.quality].dpr).toBeGreaterThanOrEqual(1)
})
it('事件可取消订阅', () => {
  const bus = new EventBus(),
    fn = vi.fn()
  const off = bus.on('pause', fn)
  bus.emit('pause', true)
  off()
  bus.emit('pause', false)
  expect(fn).toHaveBeenCalledExactlyOnceWith(true)
})
