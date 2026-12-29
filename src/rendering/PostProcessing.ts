import {
  DepthTexture,
  UnsignedInt101111Type,
  RGBFormat,
  RGBAFormat,
  NoToneMapping,
  ShaderMaterial,
  SRGBColorSpace,
  Vector2,
  WebGLRenderTarget,
  UnsignedByteType,
} from 'three'
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js'
import type { EngineContext } from '../shared'
import type { DayNightCycle } from './DayNightCycle'
import fragmentShader from './shaders/grade.frag.glsl?raw'
import blur from './shaders/blur.frag.glsl?raw'

const vertexShader = 'varying vec2 coord;void main(){coord=uv;gl_Position=vec4(position.xy,0.,1.);}'
export function postProcessing({ renderer, camera, scene, events, size }: EngineContext) {
  const old = { toneMapping: renderer.toneMapping, outputColorSpace: renderer.outputColorSpace }
  const reset = renderer.info.autoReset
  renderer.info.autoReset = false
  renderer.outputColorSpace = SRGBColorSpace
  renderer.toneMapping = NoToneMapping
  const type = renderer.extensions.has('EXT_color_buffer_float')
    ? UnsignedInt101111Type
    : UnsignedByteType
  const format = type === UnsignedByteType ? RGBAFormat : RGBFormat
  const hdr = new WebGLRenderTarget(1, 1, { type, format, depthTexture: new DepthTexture(1, 1) })
  const small = new WebGLRenderTarget(1, 1, { type, format, depthBuffer: false })
  const glow = small.clone()
  const u = {
    source: { value: hdr.texture },
    depthMap: { value: hdr.depthTexture },
    bloomMap: { value: glow.texture },
    pixel: { value: new Vector2() },
    planes: { value: new Vector2() },
    exposure: { value: 1 },
    strength: { value: 0 },
    saturation: { value: 1 },
    aa: { value: true },
    ao: { value: false },
  }
  const b = {
    source: { value: hdr.texture },
    axis: { value: new Vector2() },
    extract: { value: true },
  }
  const grade = new ShaderMaterial({
    vertexShader,
    fragmentShader,
    uniforms: u,
    depthTest: false,
    depthWrite: false,
  })
  const filter = new ShaderMaterial({
    vertexShader,
    fragmentShader: blur,
    uniforms: b,
    depthTest: false,
    depthWrite: false,
  })
  const quad = new FullScreenQuad(grade)
  function resize() {
    const w = Math.max(1, Math.floor(size.width * size.dpr)),
      h = Math.max(1, Math.floor(size.height * size.dpr))
    hdr.setSize(w, h)
    u.pixel.value.set(1 / w, 1 / h)
    small.setSize(Math.ceil(w / 4), Math.ceil(h / 4))
    glow.setSize(small.width, small.height)
  }
  resize()
  const off = events.on('resize', resize)
  return {
    render({ light: f, params: p }: DayNightCycle, reflect: () => void) {
      renderer.info.reset()
      reflect()
      renderer.setRenderTarget(hdr)
      renderer.render(scene, camera)
      if (p.bloom) {
        quad.material = filter
        b.extract.value = true
        b.source.value = hdr.texture
        b.axis.value.set(1 / small.width, 0)
        renderer.setRenderTarget(small)
        quad.render(renderer)
        b.extract.value = false
        b.source.value = small.texture
        b.axis.value.set(0, 1 / small.height)
        renderer.setRenderTarget(glow)
        quad.render(renderer)
      }
      quad.material = grade
      u.planes.value.set(camera.near, camera.far)
      u.strength.value = p.bloom ? p.strength : 0
      u.exposure.value = p.exposure * f.exposure
      u.saturation.value = p.saturation
      u.aa.value = p.aa
      u.ao.value = p.ao
      renderer.setRenderTarget(null)
      quad.render(renderer)
    },
    dispose() {
      off()
      quad.dispose()
      filter.dispose()
      grade.dispose()
      hdr.dispose()
      small.dispose()
      glow.dispose()
      renderer.info.autoReset = reset
      Object.assign(renderer, old)
    },
  }
}
