import { Mesh, MeshStandardMaterial, Vector2 } from 'three'
import type { Context } from '../shared'
import type { DayNightCycle } from './DayNightCycle'
import type { SunMoonSystem } from './SunMoonSystem'
import water from './shaders/lake.glsl?raw'
import { shore } from './water/Shore'
import { reflection } from './water/Reflection'
import { windAxis } from './quality'
export function surfaceLight(
  { engine, world }: Context,
  cycle: DayNightCycle,
  orbit: SunMoonSystem,
  sky: Mesh,
  grass?: Mesh,
) {
  const { light, params: p } = cycle
  const meshes: Mesh[] = []
  world.root.traverse((o) => {
    if (o instanceof Mesh && o.name.startsWith('Water')) meshes.push(o)
  })
  const mirror = reflection(engine, meshes, sky, grass)
  const bank = shore()
  const uniforms = {
    shoreMap: { value: bank.texture },
    ...mirror.uniforms,
    skyTint: { value: light.top },
    edgeTint: { value: light.edge },
    beam: { value: orbit.direction },
    beamTint: { value: light.sun },
    beamPower: { value: 1 },
    elapsed: { value: 0 },
    flow: { value: new Vector2() },
    ripples: { value: 1 },
    fresnel: { value: 1 },
    customLake: { value: true },
  }
  const changed = new Map<Mesh, MeshStandardMaterial>()
  let material: MeshStandardMaterial | undefined
  for (const o of meshes) {
    if (!(o.material instanceof MeshStandardMaterial)) continue
    changed.set(o, o.material)
    if (!material) {
      material = o.material.clone()
      material.roughness = 0.48
      material.metalness = 0
      material.onBeforeCompile = (s) => {
        Object.assign(s.uniforms, uniforms)
        s.fragmentShader =
          'uniform vec3 skyTint,edgeTint,beam,beamTint; uniform float elapsed,beamPower,ripples,fresnel;uniform vec2 flow;uniform sampler2D shoreMap,mirrorMap;uniform mat4 mirrorVP;uniform bool mirrored,customLake;\n' +
          s.fragmentShader.replace(
            '#include <opaque_fragment>',
            water + '\n#include <opaque_fragment>',
          )
      }
    }
    o.material = material
  }
  return {
    draw: () => mirror.draw(p, light.hour),
    update(dt: number) {
      if (!p.paused) uniforms.elapsed.value += dt * p.waves
      uniforms.beamPower.value = light.power * p.sun * orbit.intensity
      uniforms.flow.value.set(...windAxis(p.angle))
      uniforms.ripples.value = p.ripples
      uniforms.fresnel.value = p.fresnel
      uniforms.customLake.value = p.water
    },
    dispose() {
      for (const [o, m] of changed) o.material = m
      material?.dispose()
      bank.texture.dispose()
      mirror.dispose()
    },
  }
}
