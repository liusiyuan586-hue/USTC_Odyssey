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
  await page.locator('[data-do=enter]').click()
  await page.waitForSelector('main.explore')
  await page.mouse.click(940, 500)
  await page.waitForFunction(() => !!document.pointerLockElement)
  await page.evaluate(() => {
    const {
      engine: { camera: c, renderer: r },
    } = window.probe
    let z = c.position.z,
      last = performance.now(),
      start = last,
      dist = 0,
      count = 0,
      moving = 0
    const samples = [],
      dt = []
    window.collect = () => {
      const now = performance.now(),
        d = Math.abs(z - c.position.z)
      dist += d
      if (d > 0.0001) moving++
      count++
      dt.push(now - last)
      last = now
      z = c.position.z
      if (!samples.length || now - start >= samples.length * 10000)
        samples.push({
          seconds: (now - start) / 1000,
          z,
          dist,
          frames: count,
          ...r.info.memory,
          programs: r.info.programs.length,
          calls: r.info.render.calls,
          tris: r.info.render.triangles,
        })
    }
    window.results = () => ({
      seconds: (last - start) / 1000,
      dist,
      moving,
      count,
      samples,
      fps: (count * 1000) / (last - start),
      p99: dt.slice().sort((a, b) => a - b)[Math.floor(count * 0.99)],
      locked: !!document.pointerLockElement,
      lost: r.getContext().isContextLost(),
    })
  })
  let dir = 'w'
  await page.keyboard.down(dir)
  for (;;) {
    await page.waitForTimeout(500)
    const { t, z } = await page.evaluate(() => ({
      t: window.results().seconds,
      z: window.probe.engine.camera.position.z,
    }))
    if (t > 305) break
    if ((dir === 'w' && z > -43) || (dir === 's' && z < -92)) {
      await page.keyboard.up(dir)
      dir = dir === 'w' ? 's' : 'w'
      await page.keyboard.down(dir)
      console.log(t, z)
    }
  }
  await page.keyboard.up(dir)
  const data = await page.evaluate(() => window.results())
  fs.writeFileSync('reports/final_walk.json', JSON.stringify({ ...data, errors }, null, 2))
  console.log({ ...data, samples: data.samples.length, errors })
} finally {
  await browser.close()
}
