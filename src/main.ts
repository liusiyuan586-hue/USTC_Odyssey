import { Box3Helper, Box3, Mesh, MeshStandardMaterial } from 'three'
import { launch } from './core'
import { createCampus } from './world'
import { createEnvironment } from './rendering'
import { createGameplay } from './gameplay'
void launch(async (engine, own) => {
  const start = performance.now()
  const world = await createCampus()
  engine.scene.add(world.root)
  own(() => world.dispose())
  const environment = createEnvironment({ engine, world })
  own(() => environment.dispose())
  const gameplay = createGameplay({ engine, world, environment })
  own(() => gameplay.dispose())
  const bounds = new Box3Helper(new Box3().setFromObject(world.root), 0xffcc33)
  bounds.visible = false
  engine.scene.add(bounds)
  own(() => bounds.dispose())
  const collision = world.collisionRoot
  if (collision) engine.scene.add(collision)
  const mats = new Set<MeshStandardMaterial>()
  world.root.traverse((m) => {
    if (m instanceof Mesh && m.material instanceof MeshStandardMaterial) mats.add(m.material)
  })
  const panel = document.createElement('div')
  panel.className = 'metrics'
  document.body.append(panel)
  const onKey = (e: KeyboardEvent) => {
    if (e.repeat || e.ctrlKey || e.altKey || e.metaKey) return
    if (e.code === 'KeyB') bounds.visible = !bounds.visible
    if (e.code === 'KeyC' && collision) collision.visible = !collision.visible
    if (e.code === 'KeyV') mats.forEach((m) => (m.wireframe = !m.wireframe))
    if (e.code === 'KeyH') document.body.classList.toggle('clean')
  }
  window.addEventListener('keydown', onKey)
  own(() => {
    panel.remove()
    document.body.classList.remove('clean')
    window.removeEventListener('keydown', onKey)
  })
  let then = performance.now(),
    count = 0
  const load = Math.round(then - start)
  return (dt) => {
    gameplay.update(dt)
    environment.update(dt)
    environment.render()
    count++
    const now = performance.now()
    if (now - then >= 1000) {
      const { render, memory } = engine.renderer.info
      panel.textContent =
        ((count * 1000) / (now - then)).toFixed(1) +
        ' FPS  ·  ' +
        render.calls +
        ' calls  ·  ' +
        render.triangles +
        ' tris  ·  ' +
        memory.geometries +
        ' geo  ·  ' +
        memory.textures +
        ' tex  ·  ' +
        load +
        ' ms'
      then = now
      count = 0
    }
  }
})
