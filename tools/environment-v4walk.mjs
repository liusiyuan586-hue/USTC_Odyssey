import { createRequire } from 'node:module'
const { chromium } = createRequire(new URL('../.tools/package.json', import.meta.url))(
  'playwright-core',
)
import fs from 'node:fs'
const browser = await chromium.launch({ channel: 'msedge', headless: true })
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } })
const errors = []
page.on('pageerror', (e) => errors.push(e.message))
page.on('console', (m) => {
  if (m.type() === 'error') errors.push(m.text().slice(0, 400))
})
await page.route(/\/src\/rendering\/Environment\.ts/, async (route) => {
  const response = await route.fetch()
  await route.fulfill({
    response,
    body: (await response.text())
      .replace('const gui =', 'window.probe={cycle,engine,world:context.world}; const gui =')
      .replace('gui.update();', 'gui.update();window.collect?.();'),
  })
})

try {
  await page.goto('http://localhost:5173/')
  await page.waitForFunction(() => window.probe)
  const trace = await page.evaluate(async () => {
    const { engine, world, cycle } = window.probe
    const { move } = await import('/src/gameplay/collision/move.ts')
    const result = []
    const ground = (x, z, h) => world.getGroundHeight(x, z, h)
    for (const [label, x, z, h, dx, dz] of [
      ['图书馆正门', 0, -94, 0, 0, 71],
      ['思佩桥东端', -76.5, 64, 1.85, 42, -8.4],
      ['思佩桥西端', -76.5, 64, 1.85, -47, 9.4],
      ['食堂下层', -150.95, 81, 0.114, 5, 0],
      ['食堂二层', -150.95, 81, 4.57, 5, 0],
      ['九章路', -131, 8, 0.125, 0, 38],
      ['体育馆南侧', -172, -61, 0.12, -30, 0],
      ['西门', -350, -29, 0, -42, 0],
      ['北门', -86.5, -190, 0, 0, -36],
      ['湖岸绕行', -54, 42, 0.1, 0, -16],
      ['体育馆至生活区连接段', -211, -61, 0, 0, 48],
      ['湖岸', -57.4, 42, 0.1, 1, -12],
    ]) {
      const y = ground(x, z, h),
        pos = world.spawnPoint.clone().set(x, y, z),
        n = Math.ceil(Math.hypot(dx, dz) * 10)
      let maxStep = 0,
        passed = 0,
        reason = '到达'
      if (!Number.isFinite(y) || world.blocked(x, z, y)) reason = '起点受阻'
      else
        for (let i = 0; i < n; i++) {
          const X = pos.x,
            Z = pos.z
          move(pos, dx / n, dz / n, world.colliders, world.blocked)
          const Y = ground(pos.x, pos.z, pos.y)
          if (!Number.isFinite(Y) || Math.abs(pos.y - Y) > 0.35) {
            reason = '高差异常'
            break
          }
          if (pos.x === X && pos.z === Z) {
            reason = '碰撞停止'
            break
          }
          maxStep = Math.max(maxStep, Math.abs(pos.y - Y))
          pos.y = Y
          passed++
        }
      result.push({
        label,
        start: [x, y, z],
        end: pos.toArray(),
        passed,
        n,
        maxStep,
        reason,
        miss: Math.hypot(pos.x - x - dx, pos.z - z - dz),
      })
    }
    // Grid search on layered collision surfaces, with 10 cm validation inside each edge.
    const start = { x: 0, z: -94, h: -0.08, parent: null },
      queue = [start],
      seen = new Set(),
      goal = [-56, 42]
    let route = null
    for (let i = 0; i < queue.length && i < 32000; i++) {
      const node = queue[i]
      if (Math.hypot(node.x - goal[0], node.z - goal[1]) < 1.8) {
        route = []
        for (let u = node; u; u = u.parent) route.push([u.x, u.h, u.z])
        route.reverse()
        break
      }
      for (const [dx, dz] of [
        [-1, 0],
        [0, 1],
        [1, 0],
        [0, -1],
      ]) {
        const x = node.x + dx,
          z = node.z + dz,
          key = x * 10000 + z
        if (x < -90 || x > 40 || z < -100 || z > 55 || seen.has(key)) continue
        let h = node.h,
          ok = true
        for (let k = 1; k <= 10; k++) {
          const xx = node.x + (dx * k) / 10,
            zz = node.z + (dz * k) / 10
          if (world.blocked(xx, zz, h)) {
            ok = false
            break
          }
          const next = ground(xx, zz, h)
          if (!Number.isFinite(next) || Math.abs(h - next) > 0.35) {
            ok = false
            break
          }
          h = next
        }
        if (ok) {
          queue.push({ x, z, h, parent: node })
          seen.add(key)
        }
      }
    }
    return { result, route }
  })
  const physical = []
  for (const [code, dir] of [
    ['4', 'w'],
    ['5', 'd'],
    ['6', 'w'],
    ['7', 'w'],
  ]) {
    await page.keyboard.press(code)
    await page.waitForTimeout(240)
    const pos = () => page.evaluate(() => window.probe.engine.camera.position.toArray())
    const start = await pos()
    await page.keyboard.down(dir)
    await page.waitForTimeout(1500)
    await page.keyboard.up(dir)
    const end = await pos()
    await page.keyboard.press('f')
    await page.waitForTimeout(240)
    const orbit = await pos()
    await page.keyboard.press('f')
    await page.waitForTimeout(240)
    physical.push({ code, dir, start, end, orbit, back: await pos() })
  }
  await page.keyboard.press('F1')
  for (const q of ['high', 'low', 'medium'])
    await page.locator('select').nth(1).selectOption({ label: q })
  await page.getByText('保存参数', { exact: true }).click()
  await page.locator('select').nth(1).selectOption({ label: 'low' })
  await page.getByText('读取参数', { exact: true }).click()
  const saved = await page.evaluate(() => window.probe.cycle.params.quality)
  console.log(
    trace.result.map((a) => [a.label, a.passed, a.n, a.reason, a.miss]),
    trace.route?.length,
    physical.map((a) => a.end),
    errors,
    saved,
  )
  fs.writeFileSync(
    'reports/environment_v4_walk.json',
    JSON.stringify({ errors, saved, ...trace, physical }, null, 2),
  )
} finally {
  await browser.close()
}

