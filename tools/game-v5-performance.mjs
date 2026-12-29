import { createRequire } from 'node:module'
const { chromium } = createRequire(new URL('../.tools/package.json', import.meta.url))(
  'playwright-core',
)

import fs from 'node:fs'
const browser = await chromium.launch({ channel: 'msedge', headless: true })
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } })
const errors = [],
  report = {
    errors,
    columns: ['ms', 'calls', 'triangles', 'geometries', 'textures', 'x', 'y', 'z'],
    samples: {},
    summary: {},
  }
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
const key = (k) => page.keyboard.press(k),
  wait = (n) => page.waitForTimeout(n)
const click = (id) =>
  page
    .locator('[data-do=' + id + ']')
    .first()
    .click()
const mode = (n) => page.waitForSelector('main.' + n)
const state = () =>
  page.evaluate(() => {
    const {
      engine: { camera: c, renderer },
      cycle,
    } = window.probe
    return {
      xyz: c.position.toArray(),
      q: c.quaternion.toArray(),
      fov: c.fov,
      hour: cycle.getHour(),
      exposure: cycle.params.exposure,
      paused: cycle.params.paused,
      memory: { ...renderer.info.memory },
      programs: renderer.info.programs.length,
    }
  })
const run = async (name, time = 3200, walking = false) => {
  await wait(950)
  if (walking) await page.keyboard.down('w')
  const rows = await page.evaluate(
    (ms) =>
      new Promise((resolve) => {
        const data = [],
          r = window.probe.engine.renderer.info
        let start = 0,
          last = 0
        window.collect = () => {
          const now = performance.now()
          if (!last) start = last = now
          if (last !== now)
            data.push([
              +(now - last).toFixed(2),
              r.render.calls,
              r.render.triangles,
              r.memory.geometries,
              r.memory.textures,
              ...window.probe.engine.camera.position.toArray().map((x) => +x.toFixed(3)),
            ])
          if (now - start >= ms) {
            window.collect = null
            resolve(data)
          }
          last = now
        }
      }),
    time,
  )
  if (walking) await page.keyboard.up('w')
  const n = rows.length,
    t = rows.map((r) => r[0]).sort((a, b) => a - b),
    avg = (a) => a.reduce((m, v) => m + v, 0) / a.length
  report.samples[name] = rows
  report.summary[name] = {
    fps: +(1000 / avg(t)).toFixed(2),
    p99: t[Math.ceil(0.99 * n) - 1],
    calls: Math.round(avg(rows.map((r) => r[1]))),
    tris: Math.round(avg(rows.map((r) => r[2]))),
  }
  console.log(name, report.summary[name])
}
const save = () => fs.writeFileSync('reports/game_v5_performance.json', JSON.stringify(report))
try {
  await page.goto('http://localhost:5173/')
  await mode('menu')
  report.gpu = await page.evaluate(() => {
    let gl = window.probe.engine.renderer.getContext()
    return gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL)
  })
  await run('menu')
  await click('enter')
  await mode('explore')
  await key('1')
  await run('library')
  await key('5')
  await key('2')
  await run('lake')
  await key('3')
  await run('night')
  await key('f')
  await run('overview')
  await key('f')
  await key('4')
  await key('1')
  await run('walk', 10000, true)
  save()
  await key('5')
  await key('2')
  await page.evaluate(() => Object.assign(window.probe.cycle.params, { speed: 48, paused: false }))
  await run('fast-lake', 6000)
  await page.evaluate(() => Object.assign(window.probe.cycle.params, { speed: 1, paused: true }))
  await key('3')
  report.before = await state()
  await key('v')
  await wait(150)
  await page.keyboard.down('e')
  await wait(500)
  await page.keyboard.up('e')
  await page.mouse.wheel(0, -210)
  await page.locator('[data-k=exposure]').fill('1.8')
  await page.locator('[data-k=hour]').fill('7')
  report.during = await state()
  await key('Escape')
  await wait(300)
  report.after = await state()
  console.log('restore', JSON.stringify(report.before) === JSON.stringify(report.after))
  report.loop = []
  for (let i = 0; i < 4; i++) {
    await key('m')
    await mode('map')
    await key('m')
    await key('v')
    await mode('photo')
    await key('v')
    await key('Escape')
    await mode('pause')
    await click('settings')
    for (const label of ['high', 'low', 'medium']) {
      await page.locator('select:visible').selectOption(label)
      await wait(100)
    }
    await click('back')
    await click('menu')
    await mode('menu')
    await click('enter')
    await mode('explore')
    await key('4')
    await key('1')
    await wait(350)
    report.loop.push(await state())
  }
  console.log(
    'loop',
    report.loop.map((v) => [v.memory, v.programs]),
  )
} finally {
  save()
  console.log(errors)
  await browser.close()
}
