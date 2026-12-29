import {
  BackSide,
  DataTexture,
  LinearFilter,
  LinearMipmapLinearFilter,
  Mesh,
  RedFormat,
  RepeatWrapping,
  ShaderMaterial,
  SphereGeometry,
  Vector3,
  type Color,
} from 'three'
import type { EngineContext } from '../shared'
import type { DayNightCycle } from './DayNightCycle'
import type { SunMoonSystem } from './SunMoonSystem'
import vertexShader from './shaders/sky.vert.glsl?raw'
import fragmentShader from './shaders/sky.frag.glsl?raw'
function noiseTexture() {
  const bytes = new Uint8Array(256 * 256)
  let seed = 6729
  for (let i = 0; i < bytes.length; i++) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    bytes[i] = seed >>> 24
  }
  const t = new DataTexture(bytes, 256, 256, RedFormat)
  t.wrapS = t.wrapT = RepeatWrapping
  t.magFilter = LinearFilter
  t.minFilter = LinearMipmapLinearFilter
  t.generateMipmaps = true
  t.needsUpdate = true
  return t
}
export function skySystem(
  { camera, scene }: EngineContext,
  cycle: DayNightCycle,
  orbit: SunMoonSystem,
  fogColor: Color,
) {
  const f = cycle.light
  const u = {
    zenith: { value: f.top },
    horizon: { value: f.edge },
    mist: { value: fogColor },
    sun: { value: orbit.sun },
    moon: { value: orbit.moon },
    cloud: { value: f.cloud },
    noiseMap: { value: noiseTexture() },
    cloudTime: { value: 0 },
    seconds: { value: 0 },
    coverage: { value: 0 },
    halo: { value: 1 },
    night: { value: 0 },
    starScale: { value: 1 },
    galaxyScale: { value: 1 },
    eye: { value: new Vector3() },
  }
  const sky = new Mesh(
    new SphereGeometry(1, 48, 24),
    new ShaderMaterial({
      uniforms: u,
      vertexShader,
      fragmentShader,
      side: BackSide,
      depthWrite: false,
      toneMapped: false,
    }),
  )
  sky.frustumCulled = false
  // Depth test the sky last so buildings reject the costly cloud fragments.
  sky.renderOrder = 1000
  scene.add(sky)
  return {
    sky,
    update(dt: number) {
      const p = cycle.params
      sky.position.copy(camera.position)
      u.eye.value.copy(camera.position)
      if (!p.paused) {
        u.seconds.value += dt
        u.cloudTime.value += dt * p.wind
      }
      u.coverage.value = p.clouds
      u.halo.value = p.halo
      u.night.value = f.stars
      u.starScale.value = p.stars
      u.galaxyScale.value = p.galaxy
    },
    dispose() {
      sky.removeFromParent()
      u.noiseMap.value.dispose()
      sky.geometry.dispose()
      sky.material.dispose()
    },
  }
}
