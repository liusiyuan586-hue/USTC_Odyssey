import { Color, FogExp2, MathUtils } from 'three'
import type { EngineContext } from '../shared'
import type { DayNightCycle } from './DayNightCycle'
export function atmosphere({ scene, camera, config }: EngineContext) {
  const old = scene.fog,
    fog = (scene.fog = new FogExp2(0xffffff))
  const tint = new Color()
  return {
    fog,
    update({ params: p, light: f }: DayNightCycle) {
      const h = camera.position.y
      const aerial = MathUtils.smoothstep(h, 15, 180)
      const near = Math.max(config.camera.near, (h - 30) / 90)
      const far = MathUtils.lerp(
        p.fog ? Math.max(385, 1.72 / f.density) : config.camera.far,
        config.camera.far,
        aerial,
      )
      if (camera.near !== near || camera.far !== far) {
        camera.near = near
        camera.far = far
        camera.updateProjectionMatrix()
      }
      fog.color.copy(f.fog).multiply(tint.set(p.tint))
      fog.density = p.fog ? p.density * MathUtils.lerp(f.density, 0.00036, aerial) : 0
    },
    dispose() {
      scene.fog = old
      camera.near = config.camera.near
      camera.far = config.camera.far
      camera.updateProjectionMatrix()
    },
  }
}
