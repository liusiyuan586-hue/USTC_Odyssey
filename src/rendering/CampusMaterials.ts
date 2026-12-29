import {
  MeshStandardMaterial,
  Mesh,
  DataTexture,
  RepeatWrapping,
  LinearMipMapLinearFilter,
  LinearFilter,
} from 'three'
import type { WorldData } from '../shared'
import type { Settings } from './DayNightCycle'
import { random } from './quality'
import detail from './shaders/surface.glsl?raw'
export function campusMaterials(world: WorldData, p: Settings) {
  const r = random(129),
    pixels = new Uint8Array(256 * 256 * 4)
  for (let i = 0; i < pixels.length; i++) pixels[i] = r() * 256
  const grain = new DataTexture(pixels, 256, 256)
  grain.wrapS = grain.wrapT = RepeatWrapping
  grain.minFilter = LinearMipMapLinearFilter
  grain.magFilter = LinearFilter
  grain.generateMipmaps = true
  grain.needsUpdate = true
  const facade = { value: true },
    paths = { value: true }
  const changed = new Map<Mesh, MeshStandardMaterial>(),
    copies = new Map<MeshStandardMaterial, MeshStandardMaterial>()
  world.root.traverse((o) => {
    if (
      !(o instanceof Mesh) ||
      !(o.material instanceof MeshStandardMaterial) ||
      /^(Trees|Windows|Water|Lights)/.test(o.name)
    )
      return
    const base = o.material,
      n = base.name
    const kind = /草坪 ·|草坡/.test(n)
      ? 1
      : /沥青/.test(n)
        ? 2
        : /步道|铺地|石材|木栈/.test(n)
          ? 3
          : /科大红|陶板|陶砖/.test(n)
            ? 4
            : /铝|混凝土|水刷石|屋面/.test(n)
              ? 5
              : 0
    if (!kind) return
    let copy = copies.get(base)
    if (!copy) {
      copy = base.clone()
      copy.roughness = kind < 4 ? 0.92 : kind === 4 ? 0.77 : 0.55
      copy.customProgramCacheKey = () => 'v4-surface-' + kind
      copy.onBeforeCompile = (s) => {
        Object.assign(s.uniforms, { grain: { value: grain }, enhanced: kind < 4 ? paths : facade })
        s.fragmentShader =
          '#define SURFACE ' +
          kind +
          '\nuniform sampler2D grain;uniform bool enhanced;\n' +
          s.fragmentShader.replace(
            '#include <color_fragment>',
            '#include <color_fragment>\n' + detail,
          )
      }
      copies.set(base, copy)
    }
    changed.set(o, base)
    o.material = copy
  })
  return {
    update() {
      facade.value = p.facades
      paths.value = p.paving
    },
    dispose() {
      for (const [o, m] of changed) o.material = m
      for (const c of copies.values()) c.dispose()
      grain.dispose()
    },
  }
}
