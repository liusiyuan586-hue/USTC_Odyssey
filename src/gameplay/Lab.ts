import {
  Mesh,
  MeshBasicMaterial,
  MeshLambertMaterial,
  MeshNormalMaterial,
  ShaderMaterial,
  Color,
  DoubleSide,
  Matrix4,
  type Material,
} from 'three'
import type { EngineContext } from '../shared'
export const passes = [
  ['白模', '统一象牙白材质，观察建筑体量与明暗。'],
  ['线框', '绘出网格三角形的边，观察拓扑与密度。'],
  ['视图法线', '将观察空间的单位法线映射到 RGB。'],
  ['线性深度', '由裁剪面还原视距，近白远蓝。'],
  ['基础材质', '保留表面基色，去除光照和后处理。'],
  ['光照与阴影', '用统一漫反射材质观察光源与投影。'],
  ['完整渲染', '组合校园材质、动态光照、雾与后处理。'],
]
export function laboratory({ scene, camera, renderer }: EngineContext) {
  const near = { value: 0 },
    far = { value: 1 },
    ortho = { value: false },
    range = { value: 200 }
  const depth = new ShaderMaterial({
    side: DoubleSide,
    uniforms: { n: near, f: far, parallel: ortho, span: range },
    vertexShader: `void main(){
vec4 p=vec4(position,1.);
#ifdef USE_INSTANCING
p=instanceMatrix*p;
#endif
gl_Position=projectionMatrix*modelViewMatrix*p;
}`,
    fragmentShader: `uniform float n,f,span;uniform bool parallel;
void main(){
float z=gl_FragCoord.z;
float d=parallel?mix(n,f,z):n*f/(f-z*(f-n));
float v=clamp((d-n)/(min(f,span)-n),0.,1.);
gl_FragColor=vec4(mix(vec3(.99,.97,.87),vec3(.018,.047,.114),v),1.);
}`,
  })
  const modes = [
    new MeshLambertMaterial({ color: 0xa49f96, emissive: 0x484640, side: DoubleSide, fog: false }),
    new MeshBasicMaterial({ color: 0x79cec9, wireframe: true }),
    new MeshNormalMaterial({ side: DoubleSide }),
    depth,
    null,
    new MeshLambertMaterial({ color: 0xe6e3dc, side: DoubleSide, fog: false }),
  ]
  const originals = new Map<Mesh, Material>(),
    base = new Map<Material, MeshBasicMaterial>()
  const background = new Color(0x0c2031),
    project = new Matrix4(),
    inverse = new Matrix4()
  const sky = scene.children.find((o) => o.renderOrder === 1000)
  function restore() {
    for (const [m, mat] of originals) m.material = mat
    originals.clear()
  }
  function select(i: number) {
    restore()
    if (i !== 4) return
    scene.traverse((o) => {
      if (!(o instanceof Mesh) || Array.isArray(o.material) || o === sky) return
      const m: Material = o.material
      if (!('color' in m) || !(m.color instanceof Color)) return
      let flat = base.get(m)
      if (!flat) {
        flat = new MeshBasicMaterial({
          color: m.color,
          side: DoubleSide,
          vertexColors: m.vertexColors,
          fog: false,
          map: o.material.map,
          alphaTest: m.alphaTest,
        })
        base.set(m, flat)
      }
      originals.set(o, m)
      o.material = flat
    })
  }
  return {
    range,
    select,
    restore,
    render(i: number, parallel: boolean, full: () => void) {
      const old = scene.overrideMaterial,
        bg = scene.background,
        visible = sky?.visible
      near.value = camera.near
      far.value = camera.far
      ortho.value = parallel
      if (parallel) {
        project.copy(camera.projectionMatrix)
        inverse.copy(camera.projectionMatrixInverse)
        const h = Math.tan((camera.fov * Math.PI) / 360) * (camera.position.y > 95 ? 640 : 66),
          w = h * camera.aspect
        camera.projectionMatrix.makeOrthographic(-w, w, h, -h, near.value, far.value)
        camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()
      }
      try {
        if (i !== 6 || parallel) {
          if (sky) sky.visible = false
          scene.background = background
        }
        if (i === 6) {
          full()
          return
        }
        scene.overrideMaterial = modes[i]
        renderer.info.reset()
        renderer.render(scene, camera)
      } finally {
        if (sky) sky.visible = !!visible
        scene.overrideMaterial = old
        scene.background = bg
        if (parallel) {
          camera.projectionMatrix.copy(project)
          camera.projectionMatrixInverse.copy(inverse)
        }
      }
    },
    dispose() {
      restore()
      for (const m of modes) m?.dispose()
      for (const m of base.values()) m.dispose()
    },
  }
}
