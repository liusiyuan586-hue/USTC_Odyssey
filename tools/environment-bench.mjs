import { createRequire } from 'node:module'
const { chromium } = createRequire(new URL('../.tools/package.json', import.meta.url))(
  'playwright-core',
)
import fs from 'node:fs'
const browser = await chromium.launch({ channel: 'msedge', headless: true })
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } })
const quick = process.argv[2] === 'quick',
  errors = [],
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
const key = (k) => page.keyboard.press(k)
const set = (changes) => page.evaluate((c) => Object.assign(window.probe.cycle.params, c), changes)
const wait = (ms) => page.waitForTimeout(ms)
const round = (v) => Math.round(100 * v) / 100
async function sample(k, ms = quick ? 1200 : 3000, mode = '') {
  await wait(quick ? 500 : 1050)
  const frames = await page.evaluate(
    ([ms, mode]) =>
      new Promise((resolve) => {
        const { engine, cycle } = window.probe,
          cam = engine.camera,
          info = engine.renderer.info,
          frames = []
        let first = 0,
          last = 0
        const walk = mode === 'walk',
          hold = (code, pressed) =>
            window.dispatchEvent(new KeyboardEvent(pressed ? 'keydown' : 'keyup', { code }))
        let direction = ''
        window.collect = () => {
          const now = performance.now()
          if (!first) first = last = now
          const elapsed = now - first
          if (now !== last)
            frames.push([
              Math.round((now - last) * 100) / 100,
              info.render.calls,
              info.render.triangles,
              info.memory.geometries,
              info.memory.textures,
              ...cam.position.toArray().map((v) => Math.round(v * 100) / 100),
            ])
          last = now
          if (mode === 'spin') cam.rotation.y += 0.105
          if (mode === 'cycle') cycle.setHour((elapsed * 24) / ms)
          if (walk) {
            const next = Math.floor(elapsed / 11400) % 2 ? 'KeyS' : 'KeyW'
            if (next !== direction) {
              if (direction) hold(direction, false)
              direction = next
              hold(next, true)
            }
          }
          if (elapsed >= ms) {
            if (direction) hold(direction, false)
            window.collect = null
            resolve(frames)
          }
        }
      }),
    [ms, mode],
  )
  const times = frames.map((f) => f[0]).sort((a, b) => a - b),
    n = times.length,
    avg = (a) => a.reduce((a, b) => a + b, 0) / a.length
  const metric = {
    frames: n,
    seconds: round((avg(times) * n) / 1000),
    fps: round(1000 / avg(times)),
    low1: round(1000 / avg(times.slice(-Math.ceil(n * 0.01)))),
    ms: round(avg(times)),
    p95: times[Math.ceil(0.95 * n) - 1],
    p99: times[Math.ceil(0.99 * n) - 1],
    ...Object.fromEntries(
      report.columns
        .slice(1, 5)
        .map((name, i) => [name, round(avg(frames.map((row) => row[i + 1])))]),
    ),
    peakCalls: Math.max(...frames.map((a) => a[1])),
  }
  report.samples[k] = frames
  report.summary[k] = metric
  console.log(k, metric.fps, metric.low1, metric.calls, metric.peakCalls, metric.triangles)
  fs.writeFileSync(
    quick ? '.tools/quick.json' : 'reports/environment_v4_performance.json',
    JSON.stringify(report),
  )
}
try {
  await page.goto('http://localhost:5173/')
  await page.waitForFunction(() => window.probe)
  report.gpu = await page.evaluate(() => {
    const g = window.probe.engine.renderer.getContext()
    return g.getParameter(g.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL)
  })
  for (const q of quick ? ['medium'] : ['medium', 'low', 'high']) {
    await page.evaluate(async (q) => {
      const { levels } = await import('/src/rendering/quality.ts')
      Object.assign(window.probe.cycle.params, { quality: q }, levels[q])
    }, q)
    await key('4')
    await key('1')
    await sample(q + '/library')
    await key('5')
    await key('2')
    await sample(q + '/lake')
    await key('3')
    await sample(q + '/night')
    await key('f')
    await sample(q + '/overview')
    await key('f')
    if (quick) continue
    await key('4')
    await key('1')
    await sample(q + '/walk', q === 'medium' ? 60500 : 5500, 'walk')
    await sample(q + '/spin', 3200, 'spin')
    await sample(q + '/cycle', 3500, 'cycle')
    await key('5')
    await key('2')
    await set({ reflection: true, paused: false })
    await sample(q + '/reflect')
    await key('4')
    await key('1')
    await page.keyboard.down('a')
    await wait(3400)
    await page.keyboard.up('a')
    await sample(q + '/grove')
    if (q === 'medium') {
      await set({ paused: false })
      for (const flag of [
        'trees',
        'windOn',
        'grass',
        'outside',
        'shadows',
        'bloom',
        'reflection',
      ]) {
        if (flag === 'reflection') {
          await key('5')
          await key('2')
          await set({ paused: false })
        }
        for (const enabled of [false, true]) {
          await set({ [flag]: enabled })
          await sample(flag + '/' + enabled, 2200)
        }
      }
    }
  }
} finally {
  console.log(errors)
  await browser.close()
}
