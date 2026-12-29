import { DirectionalLight, HemisphereLight, Vector3 } from 'three'
import type { EngineContext } from '../shared'
import type { DayNightCycle } from './DayNightCycle'
import type { SunMoonSystem } from './SunMoonSystem'
export function lighting({ renderer, scene, camera, config }: EngineContext) {
  const key = new DirectionalLight(),
    fill = new HemisphereLight()
  const original = renderer.shadowMap.enabled
  renderer.shadowMap.enabled = true
  scene.add(key, key.target, fill)
  const shadow = key.shadow
  shadow.autoUpdate = false
  shadow.bias = -0.00016
  shadow.normalBias = 0.046
  shadow.radius = 2
  const last = new Vector3()
  let previousSize = 0,
    previousTrees = true
  const target = key.target.position
  return {
    update(cycle: DayNightCycle, orbit: SunMoonSystem) {
      const { light: f, params: p } = cycle
      fill.color.copy(f.sky)
      fill.groundColor.copy(f.ground)
      fill.intensity = f.ambient * p.ambient
      key.color.copy(f.sun)
      key.intensity = f.power * p.sun * orbit.intensity
      const size = config.profiles[p.quality].shadow
      const enabled = p.shadows && camera.position.y < 95
      if (size !== previousSize) {
        shadow.map?.dispose()
        shadow.map = null
        shadow.mapSize.setScalar(size)
        const r = size === 512 ? 36 : size === 1024 ? 49 : 65
        Object.assign(shadow.camera, { left: -r, right: r, bottom: -r, top: r, near: 1, far: 370 })
        shadow.camera.updateProjectionMatrix()
        shadow.needsUpdate = true
        previousSize = size
      }
      if (
        enabled &&
        (previousTrees !== p.trees ||
          !key.castShadow ||
          target.distanceToSquared(camera.position) > 64 ||
          last.distanceToSquared(orbit.direction) > 0.000001)
      ) {
        target.copy(camera.position).round()
        last.copy(orbit.direction)
        shadow.needsUpdate = true
      }
      previousTrees = p.trees
      key.castShadow = enabled
      key.position.copy(orbit.direction).multiplyScalar(175).add(target)
    },
    dispose() {
      scene.remove(key, key.target, fill)
      shadow.dispose()
      renderer.shadowMap.enabled = original
    },
  }
}
