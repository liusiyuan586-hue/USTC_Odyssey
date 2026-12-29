import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { Box3, Vector3 } from 'three'
import { PLAYER, type Gameplay, type Context, type TimeControl } from '../shared'
import { move, nearby } from './collision/move'
import { hud } from './ui/hud'
export function createGameplay({
  engine,
  world,
  environment,
}: Context & { environment: TimeControl }): Gameplay {
  const { camera, canvas } = engine,
    controller = new AbortController(),
    { signal } = controller
  const keys = new Set<string>(),
    foot = new Vector3(),
    direction = new Vector3()
  const ui = hud(engine, environment, signal, !!world.collisionRoot)
  let speedY = 0,
    last: string | null = null
  function sync() {
    camera.position.copy(foot)
    camera.position.y += PLAYER.eye
  }
  const orbit = new OrbitControls(camera, canvas)
  orbit.enabled = false
  orbit.maxPolarAngle = Math.PI * 0.49
  orbit.maxDistance = 1100
  const center = new Box3().setFromObject(world.root).getCenter(new Vector3())
  const saved = camera.quaternion.clone()
  function fly(active: boolean) {
    if (active === orbit.enabled) return
    keys.clear()
    ui.overview(active)
    orbit.enabled = active
    if (active) {
      if (document.pointerLockElement === canvas) document.exitPointerLock()
      saved.copy(camera.quaternion)
      orbit.target.copy(center)
      orbit.target.y = 0
      camera.position
        .copy(orbit.target)
        .add(world.collisionRoot ? new Vector3(54, 542, 408) : new Vector3(12, 25, 26))
      orbit.update()
    } else {
      camera.quaternion.copy(saved)
      sync()
    }
  }
  function reset() {
    fly(false)
    foot.copy(world.spawnPoint)
    speedY = 0
    camera.rotation.set(world.spawnView?.pitch ?? 0.12, world.spawnView?.yaw ?? 0, 0, 'YXZ')
    keys.clear()
    sync()
  }
  reset()
  const locked = () => document.pointerLockElement === canvas
  canvas.addEventListener(
    'click',
    () => {
      if (!orbit.enabled && !locked()) void canvas.requestPointerLock()?.catch(() => ui.warn())
    },
    { signal },
  )
  document.addEventListener('pointerlockerror', ui.warn, { signal })
  document.addEventListener(
    'pointerlockchange',
    () => {
      keys.clear()
      ui.lock(locked())
    },
    { signal },
  )
  document.addEventListener(
    'mousemove',
    (e) => {
      if (!locked()) return
      camera.rotation.y -= e.movementX * 0.002
      camera.rotation.x = Math.max(-1.55, Math.min(1.55, camera.rotation.x - e.movementY * 0.002))
    },
    { signal },
  )
  window.addEventListener(
    'keydown',
    (e) => {
      if (e.code === 'F1') {
        e.preventDefault()
        if (!e.repeat) ui.toggle()
        return
      }
      if (e.ctrlKey || e.metaKey || e.altKey) return
      if (e.code === 'KeyF' && !e.repeat) fly(!orbit.enabled)
      if (e.code === 'KeyR') reset()
      if (!e.repeat && /^Digit[4-7]$/.test(e.code) && world.collisionRoot) {
        const site = world.landmarks[Number(e.code.slice(-1)) - 4]
        if (site) {
          reset()
          foot.copy(site.position)
          camera.rotation.set(site.pitch ?? 0, site.yaw ?? 0, 0, 'YXZ')
          sync()
        }
      }
      if (e.code === 'Escape' && locked()) document.exitPointerLock()
      if (['Digit1', 'Digit2', 'Digit3'].includes(e.code))
        environment.setHour([14, 18, 22][Number(e.code.slice(-1)) - 1])
      keys.add(e.code)
    },
    { signal },
  )
  window.addEventListener('keyup', (e) => keys.delete(e.code), { signal })
  window.addEventListener('blur', () => keys.clear(), { signal })
  const off = engine.events.on('pause', () => keys.clear())
  const held = (code: string) => Number(keys.has(code))
  return {
    reset,
    update(dt) {
      if (orbit.enabled) {
        orbit.update()
        ui.refresh(camera.position)
        return
      }
      const speed = held('ShiftLeft') || held('ShiftRight') ? PLAYER.run : PLAYER.walk
      direction
        .set(held('KeyD') - held('KeyA'), 0, held('KeyS') - held('KeyW'))
        .normalize()
        .multiplyScalar(speed * dt)
      const sin = Math.sin(camera.rotation.y),
        cos = Math.cos(camera.rotation.y)
      move(
        foot,
        direction.x * cos + direction.z * sin,
        direction.z * cos - direction.x * sin,
        world.colliders,
        world.blocked,
      )
      const floor = world.getGroundHeight(foot.x, foot.z, foot.y)
      speedY -= PLAYER.gravity * dt
      foot.y += speedY * dt
      if (foot.y <= floor) {
        foot.y = floor
        speedY = 0
      }
      sync()
      const site = nearby(foot, world.landmarks),
        id = site?.id ?? null
      if (id !== last) {
        last = id
        engine.events.emit('landmark', id)
      }
      ui.refresh(foot, site?.name)
    },
    dispose() {
      orbit.dispose()
      controller.abort()
      off()
      if (locked()) document.exitPointerLock()
      ui.dispose()
    },
  }
}
