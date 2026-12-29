import { createRequire } from 'node:module'
const { chromium } = createRequire(new URL('../.tools/package.json', import.meta.url))(
  'playwright-core',
)

import fs from 'node:fs'
import assert from 'node:assert/strict'
const browser = await chromium.launch({ channel: 'msedge', headless: true })
const p = await browser.newPage({ viewport: { width: 1600, height: 900 }, acceptDownloads: true })
const path = 'screenshots/game_v5/',
  base = 'http://localhost:4195/'
const result = { errors: [], glb: [], steps: [], sizes: [], downloads: [], visits: [] }
p.on('pageerror', (e) => result.errors.push(e.message))
p.on('console', (m) => {
  if (m.type() === 'error' || m.text().includes('GL_INVALID'))
    result.errors.push(m.text().slice(0, 440))
})
p.on('response', (r) => {
  if (r.url().endsWith('glb')) result.glb.push([r.url(), r.status()])
})
p.setDefaultTimeout(12000)
const key = (k) => p.keyboard.press(k)
const click = (id) =>
  p
    .locator('main [data-do=' + id + ']')
    .first()
    .click()
const wait = (n) => p.waitForTimeout(n)
const mode = (m) => p.waitForSelector('main.' + m)
const shot = async (n, m, delay = 600) => {
  if (m) await mode(m)
  await wait(delay)
  await p.screenshot({ path: path + n + '.png' })
  console.log(n)
  result.steps.push(n)
}
const sample = async (label) => {
  const data = await p.evaluate(() => {
    const boxes = [
      ...document.querySelectorAll(
        'main button,main h1,main h2,main label,main .marker span,main .info',
      ),
    ].filter((e) => e.offsetWidth)
    const out = boxes
      .filter((e) => {
        let b = e.getBoundingClientRect()
        return b.left < 0 || b.top < 0 || b.right > innerWidth || b.bottom > innerHeight
      })
      .map((e) => e.innerText)
    const labels = [...document.querySelectorAll('main .marker span,main .marker b')].map((e) =>
      e.getBoundingClientRect(),
    )
    const overlaps = labels.filter((a, i) =>
      labels.some(
        (b, j) =>
          j > i && a.right > b.left && b.right > a.left && a.bottom > b.top && b.bottom > a.top,
      ),
    ).length
    return { width: innerWidth, height: innerHeight, out, overlaps }
  })
  result.sizes.push({ label, ...data })
}
try {
  await p.route(
    '**/campus.glb',
    async (route) => {
      await wait(780)
      await route.continue()
    },
    { times: 1 },
  )
  await p.goto(base, { waitUntil: 'domcontentloaded' })
  await shot('01_loading', null, 220)
  await mode('menu')
  await p.locator('#loading').waitFor({ state: 'hidden' })
  await shot('02_main_menu', 'menu')
  await click('enter')
  await mode('explore')
  await p.mouse.click(810, 480)
  await p.waitForFunction(() => !!document.pointerLockElement)
  await p.keyboard.down('w')
  await wait(1200)
  await p.keyboard.up('w')
  await shot('03_exploration', 'explore', 2700)
  await key('m')
  await mode('map')
  await p.waitForSelector('.chart img')
  await p.evaluate(() => document.querySelector('.chart img').decode())
  await shot('05_campus_map', 'map')
  await p.mouse.move(460, 420)
  await p.mouse.wheel(0, -120)
  await p.mouse.down()
  await p.mouse.move(555, 455, { steps: 3 })
  await p.mouse.up()
  await p.locator('[data-step="0"]').click()
  await p.locator('.search input').fill('思佩桥')
  await p.locator('.locations button:visible').click()
  await click('visit')
  await shot('06_landmark_discovery', 'explore', 790)
  assert.match(await p.locator('#found').innerText(), /思佩桥/)
  await key('b')
  await key('c')
  await key('v')
  await mode('photo')
  await p.locator('[data-k=hour]').fill('18')
  await p.locator('[data-k=grid]').check()
  await p.keyboard.down('e')
  await wait(435)
  await p.keyboard.up('e')
  await p.mouse.move(400, 390)
  await p.mouse.down()
  await p.mouse.move(130, 438, { steps: 8 })
  await p.mouse.up()
  await shot('07_photo_mode', 'photo')
  for (const id of ['save', 'hd']) {
    const [dl] = await Promise.all([p.waitForEvent('download'), click(id)])
    await dl.saveAs('.tools/v5-' + id + '.png')
    const bytes = fs.readFileSync('.tools/v5-' + id + '.png')
    result.downloads.push([id, bytes.readUInt32BE(16), bytes.readUInt32BE(20)])
  }
  await key('Escape')
  await mode('explore')
  await key('b')
  await key('c')
  await key('f')
  await shot('04_campus_overview', 'overview', 950)
  await key('f')
  await mode('explore')
  await key('4')
  await key('1')
  await key('F2')
  await mode('lab')
  for (const [i, n] of [
    [0, '11_white_model'],
    [1, '12_wireframe'],
    [2, '13_normals'],
    [3, '14_depth'],
    [4, 'base'],
    [5, 'lighting'],
    [6, '15_final_render'],
  ]) {
    await p.locator('.modes [data-i="' + i + '"]').click()
    if (i === 4 || i === 5) await wait(350)
    else await shot(n, 'lab', 920)
  }
  await p.locator('[data-k=parallel]').check()
  await wait(520)
  await p.screenshot({ path: '.tools/parallel.png' })
  await p.locator('[data-k=parallel]').uncheck()
  await key('Escape')
  await mode('explore')
  await key('F1')
  await mode('debug')
  await wait(520)
  await key('F1')
  await mode('explore')
  await key('Escape')
  await shot('08_pause', 'pause')
  await click('settings')
  await shot('09_settings', 'settings')
  for (const q of ['high', 'low', 'medium']) {
    await p.locator('main select').selectOption(q)
    await wait(300)
  }
  await click('back')
  await mode('pause')
  await click('menu')
  await mode('menu')
  await click('about')
  await shot('10_about', 'about')
  await click('back')
  await click('enter')
  await mode('explore')
  for (const [width, height] of [
    [1280, 720],
    [1366, 768],
    [1600, 900],
    [1920, 1080],
  ]) {
    await p.setViewportSize({ width, height })
    await key('m')
    await mode('map')
    await wait(420)
    await sample('map')
    await key('Escape')
    await key('v')
    await wait(430)
    await sample('photo')
    await key('Escape')
    await key('F2')
    await wait(460)
    await sample('lab')
    await key('Escape')
    await key('Escape')
    await mode('pause')
    await wait(730)
    await sample('pause')
    await click('settings')
    await wait(440)
    await sample('settings')
    await click('back')
    await click('menu')
    await mode('menu')
    await wait(840)
    await sample('menu')
    await click('enter')
    await mode('explore')
  }
  for (let i = 0; i < 8; i++) {
    await key('m')
    await mode('map')
    await p.locator('.locations [data-place="' + i + '"]').click()
    await click('visit')
    await mode('explore')
    await wait(160)
    result.visits.push(await p.locator('#where').innerText())
  }
  result.visited = await p.evaluate(() => localStorage.getItem('odyssey5.places'))
  assert.equal(JSON.parse(result.visited).length, 8)
  assert.equal(result.glb.length, 2)
  result.gameGlbRequests = result.glb.length
  assert.ok(result.sizes.every((s) => !s.out.length && !s.overlaps))
  assert.deepEqual(result.downloads, [
    ['save', 1600, 900],
    ['hd', 1920, 1080],
  ])
  await key('Escape')
  await click('settings')
  await click('clear')
  await click('confirm')
  assert.equal(await p.evaluate(() => localStorage.getItem('odyssey5.places')), '[]')
  for (const name of ['world', 'gameplay', 'rendering']) {
    await p.goto(base + name + '.html')
    await p.waitForSelector('.brand')
    result.steps.push(name)
  }
  console.log(
    result.sizes.filter((s) => s.out.length || s.overlaps),
    result.visits,
    result.downloads,
  )
  assert.equal(result.errors.length, 0)
} finally {
  console.log('errors', result.errors)
  fs.writeFileSync('reports/game_v5_browser.json', JSON.stringify(result, null, 2))
  await browser.close()
}
