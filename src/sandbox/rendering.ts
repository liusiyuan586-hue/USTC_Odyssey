import GUI from 'lil-gui'
import Stats from 'stats.js'
import { launch } from '../core'
import { createEnvironment } from '../rendering'
import { mockWorld } from '../shared/mocks/world'
import { orbit, panel } from './tools'
void launch(async (engine, own) => {
  const world = mockWorld(true)
  engine.scene.add(world.root)
  own(() => world.dispose())
  const env = createEnvironment({ engine, world })
  own(env.dispose)
  const controls = orbit(engine, 10, 6, 15)
  own(() => controls.dispose())
  const gui = new GUI({ title: '环境检查' })
  own(() => gui.destroy())
  const proxy = {
    get hour() {
      return env.getHour()
    },
    set hour(h: number) {
      env.setHour(h)
    },
  }
  const timeControl = gui.add(proxy, 'hour', 0, 23.99, 0.01).name('时间 / h · P 继续')
  const stats = new Stats()
  Object.assign(stats.dom.style, { top: '120px', left: '24px' })
  document.body.append(stats.dom)
  own(() => stats.dom.remove())
  const ui = panel('光照环境', 'RENDERING   /   02')
  own(ui.dispose)
  return (dt) => {
    controls.update()
    ui.show(engine.camera.position, '\n时间   ' + env.getHour().toFixed(2) + ' h')
    env.update(dt)
    if (!timeControl.domElement.contains(document.activeElement)) timeControl.updateDisplay()
    env.render()
    stats.update()
  }
})
