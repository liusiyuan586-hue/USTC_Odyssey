import './styles/game.css'
import { launch } from './core'
import { createCampus } from './world'
import { createEnvironment } from './rendering'
import { createExperience } from './gameplay'

const loader = document.getElementById('loading')!
loader.querySelector('button')!.onclick = () => location.reload()
async function phase(name: string, width: number) {
  loader.querySelector('p')!.textContent = name
  loader.querySelector('i')!.style.width = width + '%'
  await new Promise((resolve) => setTimeout(resolve, 32))
}
void launch(async (engine, own) => {
  await phase('正在载入校园', 8)
  const campus = createCampus()
  const hint = document.querySelector('.hint')
  const observer = new MutationObserver(() => {
    if (hint) loader.querySelector('p')!.textContent = hint.textContent
  })
  if (hint) observer.observe(hint, { childList: true })
  const world = await campus.finally(() => observer.disconnect())
  own(() => world.dispose())
  await phase('正在准备建筑资源', 58)
  engine.scene.add(world.root)
  if (world.collisionRoot) engine.scene.add(world.collisionRoot)
  await phase('正在初始化自然环境', 74)
  const environment = createEnvironment({ engine, world })
  own(() => environment.dispose())
  await phase('正在准备光照与阴影', 88)
  const game = createExperience({ engine, world, environment })
  own(game.dispose)
  game.frame(0)
  await phase('正在进入校园', 100)
  loader.classList.add('ready')
  return game.frame
})
