import GUI from 'lil-gui'
import { AxesHelper, GridHelper, Mesh, MeshStandardMaterial } from 'three'
import { launch } from '../core'
import { createCampus } from '../world'
import { boxes, lights, orbit, panel } from './tools'
void launch(async (engine, own) => {
  const world = await createCampus()
  own(() => world.dispose())
  const { scene, camera, renderer } = engine
  scene.add(world.root)
  lights(engine)
  const controls = orbit(engine, 54, 542, 408)
  own(() => controls.dispose())
  const grid = new GridHelper(1000, 500),
    axes = new AxesHelper(40)
  grid.position.y = axes.position.y = 0.06
  scene.add(grid, axes)
  own(() => {
    grid.dispose()
    axes.dispose()
  })
  if (world.collisionRoot) scene.add(world.collisionRoot)
  const helpers = boxes({ engine, world })
  own(helpers.dispose)
  const gui = new GUI({ title: '场景检查' })
  own(() => gui.destroy())
  gui.add(grid, 'visible').name('网格 · 2 m')
  gui.add(axes, 'visible').name('坐标轴')
  gui.add(world.collisionRoot ?? helpers.group, 'visible').name('碰撞网格')
  gui
    .add({ wire: false }, 'wire')
    .name('线框')
    .onChange((v: boolean) =>
      world.root.traverse((o) => {
        if (o instanceof Mesh && o.material instanceof MeshStandardMaterial)
          o.material.wireframe = v
      }),
    )
  gui
    .add(
      {
        top() {
          controls.target.set(0, 0, 0)
          camera.position.set(0, 750, 0.001)
          controls.update()
        },
      },
      'top',
    )
    .name('俯视全图')
  gui.add({ reset: () => controls.reset() }, 'reset').name('重置机位')
  const ui = panel('校园场景', 'WORLD   /   01')
  own(ui.dispose)
  const sites = world.landmarks
    .map((l) => '\n' + l.name + '   ' + l.position.toArray().join('   '))
    .join('')
  return () => {
    controls.update()
    camera.near = Math.max(engine.config.camera.near, camera.position.y / 90)
    camera.updateProjectionMatrix()
    ui.show(camera.position, sites)
    renderer.render(scene, camera)
  }
})
