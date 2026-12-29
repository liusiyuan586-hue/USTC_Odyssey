import { Mesh, MeshStandardMaterial, PointLight, Vector3 } from 'three'
import type { Context } from '../shared'
import type { DayNightCycle } from './DayNightCycle'
import panes from './shaders/windows.glsl?raw'
export function nightLights({ engine: { camera, scene }, world }: Context) {
  const intensity = { value: 0 },
    glaze = { value: true },
    hue = { value: new Vector3() }
  const windows = new Set(world.windowMaterials)
  const owned = new Map<MeshStandardMaterial, MeshStandardMaterial>()
  const assignments = new Map<Mesh, MeshStandardMaterial>()
  const bulbs = new Set<MeshStandardMaterial>()
  // A housing can share its original white metal with buildings. Clone only the selected batches.
  world.root.traverse((o) => {
    if (!(o instanceof Mesh) || !(o.material instanceof MeshStandardMaterial)) return
    const original = o.material
    const glass = windows.has(original)
    const lamp =
      o.name.startsWith('Lights_白色') || (!world.collisionRoot && original.emissive.getHex() !== 0)
    if (!glass && !lamp) return
    let m = owned.get(original)
    if (!m) {
      m = original.clone()
      owned.set(original, m)
      if (glass) {
        m.roughness = Math.max(0.29, m.roughness)
        m.onBeforeCompile = (shader) => {
          shader.uniforms.nightIntensity = intensity
          shader.uniforms.glaze = glaze
          shader.uniforms.hue = hue
          shader.vertexShader =
            'varying vec3 campusPosition;\n' +
            shader.vertexShader.replace(
              '#include <project_vertex>',
              `
        #include <project_vertex>
        campusPosition=(vec4(mvPosition.xyz,1.0)*viewMatrix).xyz+cameraPosition;
      `,
            )
          shader.fragmentShader =
            'varying vec3 campusPosition;\nuniform float nightIntensity;uniform bool glaze;uniform vec3 hue;\n' +
            shader.fragmentShader.replace('#include <emissivemap_fragment>', panes)
        }
        m.customProgramCacheKey = () => 'odyssey-windows-v3'
      } else {
        m.emissive.set(0xffd087)
        bulbs.add(m)
      }
    }
    assignments.set(o, original)
    o.material = m
  })
  const nearby = Array.from({ length: 3 }, () => new PointLight(0xffc278, 0, 19, 2))
  const entrance = new PointLight(0xffb461, 0, 18, 2)
  entrance.position.set(0, 4, -34)
  scene.add(...nearby, entrance)
  const last = new Vector3(Infinity, Infinity, Infinity)
  const candidates = world.streetLights.slice()
  return {
    update({ light: f, params: p }: DayNightCycle) {
      const level = p.lights ? f.lamps : 0
      intensity.value = p.lights && p.windows ? f.lit : 0
      glaze.value = p.glass
      hue.value.set(f.edge.r, f.edge.g, f.edge.b)
      for (const m of bulbs) m.emissiveIntensity = level * 4
      entrance.visible =
        !!world.collisionRoot &&
        level > 0 &&
        camera.position.distanceToSquared(entrance.position) < 95 ** 2
      entrance.intensity = level * 155
      if (level > 0 && camera.position.distanceToSquared(last) > 16) {
        last.copy(camera.position)
        candidates.sort((a, b) => a.distanceToSquared(last) - b.distanceToSquared(last))
        nearby.forEach((l, i) => {
          if (candidates[i]) {
            l.position.copy(candidates[i])
            l.position.y -= 0.4
          }
        })
      }
      nearby.forEach((l, i) => {
        const distance = l.position.distanceTo(camera.position)
        l.visible = i < candidates.length && level > 0 && distance < 52
        l.intensity = level * 118 * Math.min(1, Math.max(0, (52 - distance) / 12))
      })
    },
    dispose() {
      scene.remove(...nearby, entrance)
      for (const [o, m] of assignments) o.material = m
      for (const m of owned.values()) m.dispose()
    },
  }
}
