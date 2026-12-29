import {
  WebGLRenderTarget,
  PerspectiveCamera,
  Vector3,
  Vector4,
  Plane,
  Frustum,
  Matrix4,
  Box3,
  type Mesh,
} from 'three'
import type { EngineContext } from '../../shared'
import type { Settings } from '../DayNightCycle'
export function shouldReflect(p: Settings, height: number, visible: boolean) {
  return p.water && p.reflection && height > 0.08 && height < 30 && visible
}
export function reflection(
  { camera, scene, renderer }: EngineContext,
  water: Mesh[],
  sky: Mesh,
  grass?: Mesh,
) {
  const target = new WebGLRenderTarget(1, 1),
    mirror = new PerspectiveCamera(),
    vp = new Matrix4(),
    frustum = new Frustum(),
    plane = new Plane(),
    clip = new Vector4(),
    q = new Vector4(),
    forward = new Vector3(),
    up = new Vector3(0, 1, 0)
  const uniforms = {
    mirrorMap: { value: target.texture },
    mirrorVP: { value: new Matrix4() },
    mirrored: { value: false },
  }
  const boxes: Box3[] = [],
    cells = new Set<number>(),
    lastVP = new Matrix4()
  let stamp = ''
  // Subdivide the lake footprint for view and proximity tests.
  for (const mesh of water) {
    const pos = mesh.geometry.attributes.position
    for (let i = 0; i < pos.count; i++)
      if (pos.getY(i) > 0.04) {
        const x = pos.getX(i),
          z = pos.getZ(i)
        const key = Math.floor(x / 5) * 1000 + Math.floor(z / 5)
        if (cells.has(key)) continue
        cells.add(key)
        boxes.push(new Box3(new Vector3(x - 6, 0, z - 6), new Vector3(x + 6, 0.08, z + 6)))
      }
  }
  let next = 0,
    busy = false
  const visible = (box: Box3) =>
    box.distanceToPoint(camera.position) < 53 && frustum.intersectsBox(box)
  return {
    uniforms,
    draw(p: Settings, hour: number) {
      if (busy || !water.length) return
      camera.updateMatrixWorld()
      vp.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
      frustum.setFromProjectionMatrix(vp)
      const active = shouldReflect(p, camera.position.y, boxes.some(visible))
      uniforms.mirrored.value = active
      if (!active) {
        next = 0
        return
      }
      const state = p.paused
        ? [
            hour,
            p.trees,
            p.detail,
            p.lod,
            p.shrubs,
            p.windows,
            p.lights,
            p.glass,
            p.facades,
            p.resolution,
            p.outside,
            p.city,
            p.shadows,
            p.paving,
            p.fog,
            p.density,
            p.clouds,
            p.sun,
            p.ambient,
            p.tint,
            p.stars,
            p.galaxy,
            p.halo,
          ].join()
        : ''
      if (next && state && state === stamp && lastVP.equals(vp)) return
      const now = performance.now()
      if (now < next && target.width === p.resolution) return
      stamp = state
      lastVP.copy(vp)
      next = now + 1000 / p.rate
      target.setSize(p.resolution, Math.round(p.resolution / camera.aspect))
      mirror.copy(camera, false)
      mirror.position.y = 0.1 - camera.position.y
      camera.getWorldDirection(forward)
      forward.y *= -1
      mirror.up.set(0, 1, 0).applyQuaternion(camera.quaternion)
      mirror.up.y *= -1
      mirror.lookAt(forward.add(mirror.position))
      mirror.far = 250
      mirror.updateProjectionMatrix()
      mirror.updateMatrixWorld()
      // Oblique near plane in mirror eye space. The horizon is y=0.05 m.
      plane.set(up, -0.05).applyMatrix4(mirror.matrixWorldInverse)
      clip.set(plane.normal.x, plane.normal.y, plane.normal.z, plane.constant)
      const proj = mirror.projectionMatrix,
        e = proj.elements
      q.set(Math.sign(clip.x), Math.sign(clip.y), 1, 1).applyMatrix4(mirror.projectionMatrixInverse)
      clip.multiplyScalar(2 / clip.dot(q))
      e[2] = clip.x
      e[6] = clip.y
      e[10] = clip.z + 1
      e[14] = clip.w
      uniforms.mirrorVP.value.multiplyMatrices(proj, mirror.matrixWorldInverse)
      const previous = renderer.getRenderTarget(),
        shadow = renderer.shadowMap.autoUpdate,
        xr = renderer.xr.enabled,
        show = grass?.visible
      busy = true
      try {
        for (const m of water) m.visible = false
        if (grass) grass.visible = false
        sky.position.copy(mirror.position)
        renderer.shadowMap.autoUpdate = false
        renderer.xr.enabled = false
        renderer.setRenderTarget(target)
        renderer.render(scene, mirror)
      } finally {
        renderer.setRenderTarget(previous)
        renderer.shadowMap.autoUpdate = shadow
        renderer.xr.enabled = xr
        sky.position.copy(camera.position)
        for (const m of water) m.visible = true
        if (grass) grass.visible = !!show
        busy = false
      }
    },
    dispose() {
      target.dispose()
    },
  }
}
