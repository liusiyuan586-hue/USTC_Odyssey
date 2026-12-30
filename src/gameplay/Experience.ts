import { Box3, Box3Helper, Vector3, MathUtils } from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { PLAYER, type Context, type Environment } from '../shared'
import {
  Navigation,
  places,
  keys as K,
  preferences,
  defaults,
  read,
  save,
  safe,
  discover,
  clock,
  type Mode,
  type Preferences,
} from './journey'
import { move } from './collision/move'
import { laboratory, passes } from './Lab'
import * as ui from './ui/screens'
import { atlas } from './ui/Atlas'

export function createExperience({
  engine,
  world,
  environment: env,
}: Context & { environment: Environment }) {
  const { camera: c, canvas, scene, renderer } = engine,
    p = env.options
  const nav = new Navigation(),
    sites = places(),
    visited = read<string[]>('places', [])
  for (const s of sites) s.visited = Array.isArray(visited) && visited.includes(s.id)
  const root = document.createElement('main')
  root.id = 'game'
  document.body.append(root)
  const abort = new AbortController(),
    { signal } = abort,
    held = new Set<string>(),
    lab = laboratory(engine)
  const orbit = new OrbitControls(c, canvas)
  orbit.enabled = false
  orbit.maxPolarAngle = Math.PI * 0.49
  orbit.maxDistance = 1100
  orbit.minDistance = 140
  const bounds = new Box3Helper(new Box3().setFromObject(world.root), 0xffce75)
  bounds.visible = false
  scene.add(bounds)
  const foot = world.spawnPoint.clone(),
    dir = new Vector3(),
    view = c.quaternion.clone(),
    look = new Vector3()
  const prefs = preferences()
  let elapsed = 0,
    entry = 0,
    vy = 0,
    hidden = false,
    drag = false,
    pass = 6,
    parallel = false,
    statsAt = 0,
    frames = 0,
    first = true,
    pending = '',
    lastId = '',
    lastClock = '',
    tipUntil = 0,
    unlockedAt = -1000
  let snapshot: ReturnType<typeof capture> | undefined
  const study = new URLSearchParams(location.search).has('study')
  const get = (selector: string) => root.querySelector<HTMLElement>(selector)!
  function lens(fov: number) {
    c.fov = fov
    c.updateProjectionMatrix()
  }
  function setTime(hour: number) {
    const paused = p.paused
    env.setHour(hour)
    p.paused = paused
  }
  function apply(v: Preferences) {
    env.applyQuality(v.quality)
    for (const key of [
      'aa',
      'bloom',
      'reflection',
      'shadows',
      'grassDensity',
      'speed',
      'paused',
    ] as const)
      Object.assign(p, { [key]: v[key] })
    engine.setScale?.(v.scale)
    lens(v.fov)
    setTime(v.hour)
  }
  function capture() {
    return {
      pos: c.position.clone(),
      rotation: c.quaternion.clone(),
      hour: env.getHour(),
      settings: { ...p },
      fov: c.fov,
      hidden,
      bounds: bounds.visible,
      collision: world.collisionRoot?.visible ?? false,
    }
  }
  function resetLens() {
    if (snapshot) {
      c.position.copy(snapshot.pos)
      c.quaternion.copy(snapshot.rotation)
      lens(snapshot.fov)
    }
  }
  function sync() {
    c.position.copy(foot)
    c.position.y += PLAYER.eye
  }
  function home() {
    foot.copy(world.spawnPoint)
    vy = 0
    sync()
    lens(prefs.fov)
    c.rotation.set(world.spawnView?.pitch ?? 0, world.spawnView?.yaw ?? 0, 0, 'YXZ')
  }
  function lake() {
    c.position.set(
      -52 + Math.sin(elapsed * 0.11) * 0.32,
      2.25 + 0.045 * Math.sin(elapsed * 0.16),
      48,
    )
    c.rotation.set(
      0.04 + 0.002 * Math.cos(elapsed * 0.1),
      1.32 + 0.009 * Math.sin(elapsed * 0.105),
      0,
      'YXZ',
    )
    if (c.fov !== 55) lens(55)
    setTime(18)
  }
  function clear() {
    held.clear()
    drag = false
    if (document.pointerLockElement === canvas) document.exitPointerLock()
  }
  function go(mode: Mode, kind: 'open' | 'back' | 'go' = 'open') {
    const old = nav.mode
    if (old === 'debug') env.debug(false)
    if (old === 'lab' || old === 'photo') {
      lab.restore()
      if (snapshot) {
        resetLens()
        Object.assign(p, snapshot.settings)
        setTime(snapshot.hour)
        hidden = snapshot.hidden
        bounds.visible = snapshot.bounds
        if (world.collisionRoot) world.collisionRoot.visible = snapshot.collision
        snapshot = undefined
      }
      parallel = false
      pass = 6
      pending = ''
    }
    if (mode === 'photo' || mode === 'lab') {
      snapshot = capture()
      bounds.visible = false
      if (world.collisionRoot) world.collisionRoot.visible = false
      hidden = false
    }
    if (kind === 'back') nav.back()
    else nav[kind](mode)
    orbit.enabled = nav.mode === 'overview'
    clear()
    if (nav.mode === 'debug') env.debug(true)
    if (nav.mode === 'menu') {
      hidden = false
      bounds.visible = false
      if (world.collisionRoot) world.collisionRoot.visible = false
      lake()
    }
    if (nav.mode === 'enter') {
      entry = 0
      hidden = false
      root.className = 'depart'
      return
    }
    if (nav.mode === 'explore' && old === 'enter') {
      tipUntil = elapsed + (first ? 6 : 2)
      first = false
    }
    draw()
  }
  function back() {
    if (nav.mode === 'explore') go('pause')
    else if (nav.mode === 'overview') ground()
    else if (nav.history.length) go(nav.history.at(-1)!, 'back')
  }
  function explore() {
    if (nav.base === 'menu') {
      home()
      setTime(prefs.hour)
    }
    go('explore', 'go')
  }
  function ground() {
    c.quaternion.copy(view)
    sync()
    lens(prefs.fov)
    go('explore', 'go')
  }
  function above() {
    if (nav.mode === 'menu') {
      home()
      setTime(prefs.hour)
    }
    view.copy(c.quaternion)
    orbit.target.set(32.5, 0, 20.5)
    c.position.set(86.5, 542, 428.5)
    orbit.update()
    go('overview', 'go')
  }
  function travel(v: Vector3, target?: Vector3, yaw = 0, pitch = 0) {
    if (!safe(world, v)) {
      const status = get('.info p')
      if (status) status.textContent = '落点暂不可通行'
      return
    }
    if (nav.base === 'menu') setTime(prefs.hour)
    foot.copy(v)
    sync()
    vy = 0
    lens(prefs.fov)
    hidden = false
    if (target) {
      c.rotation.order = 'YXZ'
      c.lookAt(target)
    } else c.rotation.set(pitch, yaw, 0, 'YXZ')
    go('explore', 'go')
  }
  function draw() {
    const mode = nav.mode
    lastId = ''
    lastClock = ''
    root.className = mode
    root.hidden = hidden && ['explore', 'photo', 'overview', 'lab'].includes(mode)
    switch (mode) {
      case 'menu':
        root.innerHTML = ui.menu
        break
      case 'pause':
        root.innerHTML = ui.pause
        break
      case 'about':
        root.innerHTML = ui.about
        break
      case 'help':
        root.innerHTML = ui.help
        break
      case 'explore':
      case 'overview':
        root.innerHTML = ui.hud(mode === 'overview', prefs.crosshair)
        break
      case 'map':
        atlas(
          root,
          sites,
          foot,
          nav.base === 'overview'
            ? Math.atan2(look.set(0, 0, 1).applyQuaternion(view).x, look.z)
            : c.rotation.y,
        )
        break
      case 'settings':
        root.innerHTML = ui.settings(prefs)
        break
      case 'photo':
        root.innerHTML = ui.photo(env.getHour(), c.fov, p.exposure)
        break
      case 'lab':
        root.innerHTML = ui.lab(p)
        const depth = get('[data-k=depth]') as HTMLInputElement
        lab.range.value = c.position.y > 95 ? 1100 : 200
        depth.value = String(lab.range.value)
        depth.nextElementSibling!.textContent = depth.value
        choose(6)
        statsAt = performance.now()
        frames = 0
        break
      case 'debug':
        root.innerHTML = '<div id="stats"></div>'
        statsAt = performance.now()
        frames = 0
        break
      default:
        root.innerHTML = ''
    }
  }
  function choose(i: number) {
    get('#depth-range').hidden = i !== 3
    lab.select(i)
    pass = i
    get('#explain').textContent = passes[i].join(' · ')
    root.querySelectorAll('.modes button').forEach((b, j) => b.classList.toggle('current', i === j))
  }
  function edit() {
    if (nav.base !== 'menu') prefs.hour = env.getHour()
    for (const k of [
      'paused',
      'speed',
      'quality',
      'grassDensity',
      'bloom',
      'aa',
      'shadows',
      'reflection',
    ] as const)
      Object.assign(prefs, { [k]: p[k] })
    go('settings')
  }
  root.onclick = (e) => {
    const b = (e.target as Element).closest('button')
    if (!b || nav.mode === 'enter') return
    b.blur()
    const i = Number(b.dataset.i)
    switch (b.dataset.do) {
      case 'enter':
        go('enter', 'go')
        break
      case 'back':
        back()
        break
      case 'menu':
        go('menu', 'go')
        break
      case 'overview':
        above()
        break
      case 'photo':
        go('photo')
        break
      case 'settings':
        edit()
        break
      case 'about':
        go('about')
        break
      case 'help':
        go('help')
        break
      case 'map':
        go('map')
        break
      case 'defaults':
        Object.assign(prefs, defaults())
        apply(prefs)
        save('settings', prefs)
        draw()
        break
      case 'clear':
        b.textContent = '确认清空全部记录？'
        b.dataset.do = 'confirm'
        break
      case 'confirm':
        for (const s of sites) s.visited = false
        save('places', [])
        b.textContent = '已清空'
        b.disabled = true
        break
      case 'pass':
        choose(i)
        break
      case 'visit':
        travel(sites[i].safeSpawnPoint, sites[i].cameraTarget)
        break
      case 'lens':
        resetLens()
        draw()
        break
      case 'save':
      case 'hd':
        pending = b.dataset.do
        break
    }
  }
  root.oninput = (e) => {
    const el = e.target as HTMLInputElement,
      k = el.dataset.k
    if (!k) return
    const n = Number(el.value),
      v = el.type === 'checkbox' ? el.checked : n
    if (el.type === 'range') el.nextElementSibling!.textContent = k === 'hour' ? clock(n) : el.value
    if (nav.mode === 'settings') {
      if (k === 'quality') {
        prefs.quality = el.value as Preferences['quality']
        env.applyQuality(prefs.quality)
        Object.assign(prefs, {
          grassDensity: p.grassDensity,
          bloom: p.bloom,
          reflection: p.reflection,
          aa: p.aa,
        })
        draw()
      } else if (k === 'auto') p.paused = prefs.paused = !el.checked
      else {
        Object.assign(prefs, { [k]: v })
        if (k === 'hour') setTime(n)
        else if (k === 'scale') engine.setScale?.(n)
        else if (k === 'fov') lens(n)
        else if (k in p) Object.assign(p, { [k]: v })
      }
      save('settings', prefs)
    } else if (nav.mode === 'photo') {
      if (k === 'hour') env.setHour(n)
      if (k === 'fov') lens(n)
      if (k === 'exposure') p.exposure = n
      if (k === 'grid') get('.grid').hidden = !el.checked
    } else if (nav.mode === 'lab') {
      if (k === 'depth') lab.range.value = n
      else if (k === 'parallel') parallel = el.checked
      else if (k === 'trees') p.trees = p.shrubs = p.grass = el.checked
      else Object.assign(p, { [k]: k === 'fresnel' ? Number(v) : v })
    }
  }
  function locked() {
    return document.pointerLockElement === canvas
  }
  canvas.addEventListener(
    'click',
    () => {
      if (nav.mode === 'explore' && !locked())
        void canvas.requestPointerLock()?.catch(() => {
          tipUntil = elapsed + 3
        })
    },
    { signal },
  )
  document.addEventListener(
    'pointerlockchange',
    () => {
      if (!locked() && nav.mode === 'explore') {
        unlockedAt = performance.now()
        go('pause')
      }
    },
    { signal },
  )
  canvas.addEventListener(
    'pointerdown',
    (e) => {
      if (nav.mode === 'photo') {
        drag = true
        canvas.setPointerCapture(e.pointerId)
      }
    },
    { signal },
  )
  canvas.addEventListener('lostpointercapture', () => (drag = false), { signal })
  document.addEventListener(
    'mousemove',
    (e) => {
      if (!((nav.mode === 'explore' && locked()) || (nav.mode === 'photo' && drag))) return
      c.rotation.reorder('YXZ')
      c.rotation.y -= e.movementX * 0.002 * prefs.sensitivity
      c.rotation.x = MathUtils.clamp(
        c.rotation.x - e.movementY * 0.002 * prefs.sensitivity * (prefs.invert ? -1 : 1),
        -1.54,
        1.54,
      )
    },
    { signal },
  )
  canvas.addEventListener(
    'wheel',
    (e) => {
      if (nav.mode !== 'photo') return
      lens(MathUtils.clamp(c.fov + Math.sign(e.deltaY) * 2, 20, 95))
      const input = get('[data-k=fov]') as HTMLInputElement
      input.value = String(c.fov)
      input.nextElementSibling!.textContent = input.value
    },
    { signal },
  )
  window.addEventListener(
    'blur',
    () => {
      held.clear()
      drag = false
    },
    { signal },
  )
  window.addEventListener('keyup', (e) => held.delete(e.code), { signal })
  window.addEventListener(
    'keydown',
    (e) => {
      const code = e.code,
        mode = nav.mode
      if ([K.debug, K.lab].includes(code)) e.preventDefault()
      if ([K.debug, K.clock].includes(code)) e.stopImmediatePropagation()
      if (e.repeat || e.altKey || e.ctrlKey || e.metaKey) return
      if (code === K.back) {
        if (performance.now() - unlockedAt > 250) back()
        return
      }
      if ((e.target as Element)?.closest?.('input,select,textarea,[contenteditable=true]')) return
      if (mode === 'debug') {
        if (code === K.debug) back()
        return
      }
      if (mode === 'lab') {
        if (code === K.lab) back()
        return
      }
      if (mode === 'map') {
        if (code === K.map) back()
        return
      }
      if (mode === 'photo' && code === K.photo) {
        back()
        return
      }
      if (mode === 'menu' && code === K.help) {
        go('help')
        return
      }
      if (!['explore', 'overview', 'photo'].includes(mode)) return
      if (code === K.hide) {
        root.hidden = hidden = !hidden
        return
      }
      if (mode === 'photo') {
        held.add(code)
        return
      }
      if (code === K.debug) go('debug')
      else if (code === K.lab) go('lab')
      else if (code === K.map) go('map')
      else if (code === K.help) go('help')
      else if (code === K.photo) go('photo')
      else if (code === K.view) {
        if (mode === 'overview') ground()
        else above()
      } else if (code === K.reset) {
        home()
        explore()
      } else if (code === K.clock) p.paused = !p.paused
      else if (K.times.includes(code)) env.setHour([14, 18, 22][K.times.indexOf(code)])
      else if (K.sites.includes(code)) {
        const s = world.landmarks[K.sites.indexOf(code)]
        if (s) travel(s.position, undefined, s.yaw, s.pitch)
      } else if (code === K.bounds) bounds.visible = !bounds.visible
      else if (code === K.collision && world.collisionRoot)
        world.collisionRoot.visible = !world.collisionRoot.visible
      else held.add(code)
    },
    { signal, capture: true },
  )
  const active = (key: string) => Number(held.has(key))
  function step(dt: number, photo: boolean) {
    const speed =
      held.has(K.fast) || held.has(K.fast2) ? (photo ? 32 : PLAYER.run) : photo ? 7 : PLAYER.walk
    dir
      .set(active(K.right) - active(K.left), 0, active(K.backward) - active(K.forward))
      .normalize()
      .multiplyScalar(dt * speed)
    const sin = Math.sin(c.rotation.y),
      cos = Math.cos(c.rotation.y),
      dx = dir.x * cos + dir.z * sin,
      dz = dir.z * cos - dir.x * sin
    if (photo) {
      c.position.x += dx
      c.position.z += dz
      c.position.y = Math.max(0.3, c.position.y + dt * speed * (active(K.up) - active(K.down)))
      return
    }
    move(foot, dx, dz, world.colliders, world.blocked)
    const floor = world.getGroundHeight(foot.x, foot.z, foot.y)
    vy -= PLAYER.gravity * dt
    foot.y += dt * vy
    if (foot.y <= floor) {
      foot.y = floor
      vy = 0
    }
    sync()
  }
  let lastTip = ''
  function hud() {
    const air = nav.mode === 'overview',
      h = env.getHour(),
      time = clock(h)
    if (time !== lastClock) {
      get('#time').innerHTML = ui.icon(h >= 6 && h < 19 ? 'sun' : 'moon') + time
      lastClock = time
    }
    const nearby = sites.find(
      (s) => s.position.distanceToSquared(foot) < (s.triggerRadius + 7) ** 2,
    )
    const name = air ? '校园总览' : (nearby?.name ?? (foot.x < -210 ? '生活区' : '高新校区'))
    if (lastId !== name) {
      get('#where').textContent = name
      lastId = name
      lastTip = '-'
      engine.events.emit('landmark', nearby?.id ?? null)
    }
    const tip = air
      ? '拖动旋转　滚轮缩放　 F 返回地面'
      : elapsed < tipUntil
        ? 'WASD 行走　 Shift 奔跑　 M 地图　 V 摄影　 / 帮助'
        : locked()
          ? ''
          : '点击画面继续探索'
    if (tip !== lastTip) {
      get('#tip').textContent = tip
      lastTip = tip
    }
    if (air) return
    const found = discover(sites, foot)
    if (found) {
      const box = get('#found')
      box.innerHTML = ui.notice(found, sites)
      box.getAnimations().forEach((a) => a.cancel())
      box.animate(
        [
          { opacity: 0, transform: 'translate(-50%,10px)' },
          { opacity: 1, offset: 0.14 },
          { opacity: 1, offset: 0.75 },
          { opacity: 0 },
        ],
        { duration: 3500 },
      )
    }
  }
  function stats() {
    frames++
    const now = performance.now()
    if (now - statsAt < 450) return
    const { render, memory } = renderer.info
    get('#stats').innerText =
      `${((1000 * frames) / (now - statsAt)).toFixed(1)} FPS   ·   ${render.calls} calls\n${render.triangles.toLocaleString()} triangles   ·   FOV ${c.fov.toFixed(0)}°\nXYZ   ${c.position
        .toArray()
        .map((v) => v.toFixed(1))
        .join('   ')}\n${memory.geometries} geo   ·   ${memory.textures} tex`
    statsAt = now
    frames = 0
  }
  function dimensions(w: number, h: number, dpr: number) {
    Object.assign(engine.size, { width: w, height: h, dpr })
    c.aspect = w / h
    c.updateProjectionMatrix()
    renderer.setPixelRatio(dpr)
    renderer.setSize(w, h, false)
    engine.events.emit('resize', engine.size)
  }
  function shoot() {
    const hd = pending === 'hd',
      original = { ...engine.size }
    pending = ''
    try {
      if (hd) {
        dimensions(1920, 1080, 1)
        env.render()
      }
      canvas.toBlob((blob) => {
        if (!blob) return
        const a = document.createElement('a')
        a.download = 'USTC-' + Date.now() + '.png'
        a.href = URL.createObjectURL(blob)
        a.click()
        setTimeout(() => URL.revokeObjectURL(a.href), 1000)
      }, 'image/png')
    } finally {
      if (hd) dimensions(original.width, original.height, original.dpr)
    }
  }
  function full() {
    env.render()
  }
  function frame(dt: number) {
    if (nav.mode === 'map') return
    elapsed += dt
    const mode = nav.mode
    if (mode === 'menu' || (mode === 'enter' && entry + dt < 0.8)) lake()
    if (mode === 'enter') {
      const before = entry
      entry += dt
      if (before < 0.45 && entry >= 0.45) {
        root.replaceChildren()
        root.className = 'enter'
      }
      if (before < 0.8 && entry >= 0.8) {
        home()
        setTime(prefs.hour)
        p.paused = prefs.paused
      }
      root.style.opacity = String(
        entry < 0.45
          ? 1 - MathUtils.smoothstep(entry, 0, 0.45)
          : MathUtils.smoothstep(entry, 0.45, 0.78) - MathUtils.smoothstep(entry, 0.86, 1.78),
      )
      if (entry >= 1.8) {
        root.style.opacity = ''
        go('explore', 'go')
      }
    }
    if (mode === 'overview') orbit.update()
    if (mode === 'explore' || mode === 'photo') step(dt, mode === 'photo')
    const animate = mode === 'menu' || mode === 'lab' || mode === 'photo'
    const paused = p.paused,
      speed = p.speed,
      reflection = p.reflection
    if (animate) {
      p.speed = 0
      p.paused = false
    }
    if (mode === 'lab' && parallel) p.reflection = false
    env.update(animate || ['explore', 'overview', 'debug'].includes(mode) ? dt : 0)
    if (mode === 'lab') lab.render(pass, parallel, full)
    else full()
    if (animate) {
      p.paused = paused
      p.speed = speed
      p.reflection = reflection
    }
    if (pending) shoot()
    if (mode === 'explore' || mode === 'overview') hud()
    if (mode === 'lab' || mode === 'debug') stats()
  }
  // The fixed study view already owns the requested hour and quality.
  if (!study) apply(prefs)
  home()
  go(study ? 'explore' : 'menu', 'go')
  return {
    frame,
    dispose() {
      abort.abort()
      clear()
      lab.dispose()
      orbit.dispose()
      bounds.removeFromParent()
      bounds.dispose()
      root.remove()
    },
  }
}
