import { createRequire } from 'node:module'
const { chromium } = createRequire(new URL('../.tools/package.json', import.meta.url))(
  'playwright-core',
)

import { pathToFileURL } from 'node:url'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const browser = await chromium.launch({ channel: 'msedge', headless: true })
const p = await browser.newPage({ viewport: { width: 1920, height: 1080 }, acceptDownloads: true })
const path = 'release/screenshots/',
  base = pathToFileURL(process.argv[2] ?? 'node_modules/.odyssey/独立 验收 目录/科大纪行.html').href
const result = { errors: [], external: [], steps: [], sizes: [], downloads: [], visits: [] }
p.on('pageerror', (e) => result.errors.push(e.message))
p.on('console', (m) => {
  if (m.type() === 'error' || m.text().includes('GL_INVALID'))
    result.errors.push(m.text().slice(0, 440))
})
p.on('request', (r) => {
  if (!r.url().startsWith('blob:') && !r.url().startsWith('data:') && r.url() !== base)
    result.external.push(r.url())
})
await p.context().setOffline(true)
p.setDefaultTimeout(24000)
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
  await p.goto(base, { waitUntil: 'commit' })
  await p.waitForSelector('#loading h1')
  await shot('01_loading', null, 0)
  await mode('menu')
  await p.locator('#loading').waitFor({ state: 'hidden' })
  await shot('02_main_menu', 'menu')
  result.offline = await p.evaluate(() => !navigator.onLine)
  result.version = await p.locator('main footer').innerText()
  assert.ok(result.offline)
  assert.match(result.version, /V1\.0/)
  result.resources = await p.evaluate(async () =>
    Object.fromEntries(
      await Promise.all(
        Object.entries(globalThis.campusFiles).map(async ([name, url]) => [
          name,
          (await (await fetch(url)).arrayBuffer()).byteLength,
        ]),
      ),
    ),
  )
  for (const [name, size] of Object.entries(result.resources))
    assert.equal(
      size,
      fs.statSync((name.endsWith('png') ? 'public/ui/' : 'public/assets/campus/') + name).size,
    )
  for (const [id, m] of [
    ['help', 'help'],
    ['photo', 'photo'],
    ['settings', 'settings'],
  ]) {
    await click(id)
    await mode(m)
    await click('back')
    await mode('menu')
  }
  await click('overview')
  await mode('overview')
  await key('f')
  await mode('explore')
  await key('Escape')
  await click('menu')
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
    await dl.saveAs('node_modules/.odyssey/v6-' + id + '.png')
    const bytes = fs.readFileSync('node_modules/.odyssey/v6-' + id + '.png')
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
    if (i === 3) {
      await p.locator('[data-k=depth]').fill('600')
      await shot('depth_600m', 'lab')
      await p.locator('[data-k=depth]').fill('200')
    }
    await shot(n, 'lab', 920)
  }
  for (const k of ['trees', 'windOn', 'reflection', 'fresnel', 'fog', 'bloom']) {
    const el = p.locator('[data-k=' + k + ']')
    await el.click()
    await wait(120)
    await el.click()
  }
  await p.locator('[data-k=lod]').fill('0.6')
  await p.locator('[data-k=lod]').fill('1')
  await p.locator('[data-k=parallel]').check()
  await wait(520)
  await p.screenshot({ path: path + 'orthographic.png' })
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
  for (const id of ['help', 'map', 'photo']) {
    await click(id)
    await mode(id)
    await key('Escape')
    await mode('pause')
  }
  await click('back')
  await mode('explore')
  for (const code of ['/', 'h', 'h', 'p', 'p', '1', '2', '3', '4', '5', '6', '7', 'r']) {
    await key(code)
    if (code === '/') {
      await mode('help')
      await key('Escape')
    }
    await wait(130)
  }
  for (const code of ['a', 's', 'd', 'Shift+w']) {
    await p.keyboard.down(code === 'Shift+w' ? 'Shift' : code)
    if (code === 'Shift+w') await p.keyboard.down('w')
    await wait(220)
    await p.keyboard.up(code === 'Shift+w' ? 'Shift' : code)
    await p.keyboard.up('w')
  }
  await key('v')
  await mode('photo')
  for (const k of ['e', 'q']) {
    await p.keyboard.down(k)
    await wait(280)
    await p.keyboard.up(k)
  }
  await p.mouse.wheel(0, 110)
  await click('lens')
  await key('v')
  await key('Escape')
  await mode('pause')
  await click('settings')
  await shot('09_settings', 'settings')
  for (const q of ['high', 'low', 'medium']) {
    await p.locator('main select').selectOption(q)
    await wait(300)
  }
  await click('defaults')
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
    await p.locator('[data-i="3"]').click()
    await sample('lab')
    assert.ok(
      await p.locator('main aside').evaluate((el) => el.scrollHeight <= el.clientHeight + 1),
    )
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
  assert.deepEqual(result.external, [])
  assert.ok(result.sizes.every((s) => !s.out.length && !s.overlaps))
  assert.deepEqual(result.downloads, [
    ['save', 1920, 1080],
    ['hd', 1920, 1080],
  ])
  await key('Escape')
  await click('settings')
  await click('clear')
  await click('confirm')
  assert.equal(await p.evaluate(() => localStorage.getItem('odyssey5.places')), '[]')
  console.log(
    result.sizes.filter((s) => s.out.length || s.overlaps),
    result.visits,
    result.downloads,
  )
  assert.equal(result.errors.length, 0)
} finally {
  console.log('errors', result.errors)
  fs.writeFileSync('reports/final_browser.json', JSON.stringify(result, null, 2))
  await browser.close()
}
