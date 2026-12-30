import { createRequire } from 'node:module'
import { pathToFileURL } from 'node:url'
import fs from 'node:fs'
const { chromium } = createRequire(new URL('../.tools/package.json', import.meta.url))(
  'playwright-core',
)
const browser = await chromium.launch({ channel: 'msedge' })
const p = await browser.newPage({ viewport: { width: 1920, height: 1080 } })
const errors = [],
  stats = { errors, samples: {} }
p.on('pageerror', (e) => errors.push(e.message))
p.on('console', (m) => {
  if (m.type() === 'error') errors.push(m.text().slice(0, 200))
})
const key = (k) => p.keyboard.press(k)
async function sample(name) {
  await p.waitForTimeout(1000)
  const data = await p.evaluate(
    () =>
      new Promise((resolve) => {
        let start = 0,
          last = 0
        const frames = []
        function frame(t) {
          if (!start) start = t
          if (last) frames.push(t - last)
          last = t
          if (t - start >= 5000) resolve(frames)
          else requestAnimationFrame(frame)
        }
        requestAnimationFrame(frame)
      }),
  )
  const n = data.length
  stats.samples[name] = {
    frames: n,
    fps: +((1000 * n) / data.reduce((s, x) => s + x, 0)).toFixed(2),
    p99: +data.sort((a, b) => a - b)[Math.ceil(n * 0.99) - 1].toFixed(2),
  }
}
try {
  await p.context().setOffline(true)
  await p.goto(pathToFileURL(process.argv[2] ?? 'node_modules/.odyssey/便携版/科大纪行.html').href)
  await p.locator('#loading').waitFor({ state: 'hidden' })
  stats.version = await p.locator('main footer').innerText()
  stats.gpu = await p.evaluate(() => {
    const gl = document.querySelector('#view').getContext('webgl2')
    return gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL)
  })
  await sample('menu')
  await p.locator('[data-do=enter]').click()
  await p.waitForSelector('main.explore')
  await key('1')
  await sample('library')
  await key('5')
  await key('2')
  await sample('sunset')
  await key('3')
  await sample('night')
  await key('f')
  await sample('overview')
  console.log(stats)
  fs.writeFileSync('reports/final_fps.json', JSON.stringify(stats, null, 2))
} finally {
  await browser.close()
}
