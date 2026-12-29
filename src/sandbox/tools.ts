import { AmbientLight, Box3Helper, Color, DirectionalLight, Group, type Vector3 } from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { brand } from '../shared/brand'
import type { Context, EngineContext } from '../shared'
export function lights({ scene }: EngineContext) {
  scene.background = new Color(0xb5d9ed)
  const sun = new DirectionalLight(0xfff4db, 2)
  sun.position.set(20, 40, 18)
  scene.add(sun, new AmbientLight(0xffffff, 1.55))
}
export function boxes({ engine, world }: Context) {
  const group = new Group()
  world.colliders.forEach((b) => group.add(new Box3Helper(b, 0xffb121)))
  engine.scene.add(group)
  return {
    group,
    dispose() {
      group.removeFromParent()
      group.children.forEach((h) => (h as Box3Helper).dispose())
    },
  }
}
export function orbit({ camera, canvas }: EngineContext, x: number, y: number, z: number) {
  camera.position.set(x, y, z)
  const controls = new OrbitControls(camera, canvas)
  controls.target.y = 3
  controls.update()
  controls.saveState()
  return controls
}
export function panel(name: string, sub: string) {
  const logo = brand(name, sub),
    el = document.createElement('div')
  el.className = 'readout'
  document.body.append(el)
  return {
    show(p: Vector3, extra = '') {
      const text =
        'XYZ   ' +
        p
          .toArray()
          .map((v) => v.toFixed(2))
          .join('   ') +
        extra
      if (el.textContent !== text) el.textContent = text
    },
    dispose() {
      el.remove()
      logo.remove()
    },
  }
}
