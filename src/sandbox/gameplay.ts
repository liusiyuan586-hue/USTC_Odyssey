import { Vector3 } from 'three'
import { launch } from '../core'
import { createGameplay } from '../gameplay'
import { mockTime, mockWorld } from '../shared/mocks/world'
import { PLAYER } from '../shared'
import { lights, boxes } from './tools'
void launch(async (engine, own) => {
  const world = mockWorld()
  engine.scene.add(world.root)
  own(() => world.dispose())
  lights(engine)
  const helpers = boxes({ engine, world })
  own(helpers.dispose)
  const game = createGameplay({ engine, world, environment: mockTime() })
  own(game.dispose)
  const el = document.createElement('div')
  el.className = 'readout'
  el.style.bottom = '156px'
  document.body.append(el)
  own(() => el.remove())
  const p = new Vector3()
  return (dt) => {
    game.update(dt)
    p.copy(engine.camera.position)
    p.y -= PLAYER.eye
    const text =
      '交互测试 · 模拟时间\nXYZ  ' +
      p
        .toArray()
        .map((n) => n.toFixed(2))
        .join('  ')
    if (el.textContent !== text) el.textContent = text
    engine.renderer.render(engine.scene, engine.camera)
  }
})
