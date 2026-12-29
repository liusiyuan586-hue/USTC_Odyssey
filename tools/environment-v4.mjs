import { createRequire } from 'node:module'
const { chromium } = createRequire(new URL('../.tools/package.json', import.meta.url))(
  'playwright-core',
)
import fs from 'node:fs'
const browser = await chromium.launch({ channel: 'msedge', headless: true })
const draft = process.argv[2] === 'draft'
const w = draft ? 720 : 1600
const page = await browser.newPage({ viewport: { width: w, height: (w * 9) / 16 } })
const errors = []
page.on('pageerror', (e) => {
  console.log(e.message)
  errors.push(e.message)
})
page.on('console', (m) => {
  if (m.type() === 'error' || m.text().includes('Shader')) {
    console.log(m.text().slice(0, 1200))
    errors.push(m.text())
  }
})
const dir = draft ? '.tools/v4' : 'screenshots/environment_v4'
fs.mkdirSync(dir, { recursive: true })
const names = {
  library: '图书馆正门广场',
  lake: '永怀湖畔',
  platform: '学生食堂二层平台',
  overview: '校园鸟瞰',
}
const hours = ['07', '12', '18', '22']
try {
  const more = {
    tree_close: 12,
    grass_close: 14,
    lake_reflection: 14,
    lake_sunset: 18,
    lake_night: 22,
    library_material: 14,
    roadside: 16,
    surroundings: 16,
    platform_walk: 16,
    night_lights: 22,
  }
  for (const name of process.argv.length > 3
    ? process.argv.slice(3)
    : [...Object.keys(more), ...Object.keys(names)]) {
    for (const hour of more[name] ? [more[name]] : hours) {
      const file = more[name] ? name + '.png' : name + '_' + hour + '00.png'
      await page.goto('http://localhost:5173/?study=' + name + '&hour=' + hour)
      await page.waitForSelector('.aim', { timeout: 10000 })
      await page.keyboard.press('h')
      await page.waitForFunction(() => document.body.classList.contains('clean'))
      await page.waitForTimeout(draft ? 270 : 650)
      if (errors.length) throw Error('render failed')
      await page.screenshot({ path: dir + '/' + file })
    }
    console.log(name)
  }
  if (process.argv.length > 3) process.exitCode = 0
  else {
    await page.goto('about:blank')
    const build = () =>
      Object.entries(names)
        .map(([name, label]) =>
          hours
            .map(
              (h) =>
                '<figure><img src="data:image/png;base64,' +
                fs.readFileSync(dir + '/' + name + '_' + h + '00.png').toString('base64') +
                '"><figcaption>' +
                h +
                ':00　' +
                label +
                '</figcaption></figure>',
            )
            .join(''),
        )
        .join('')
    const width = draft ? 1280 : 2880
    await page.setViewportSize({ width, height: (width * 9) / 16 + 52 })
    await page.setContent(
      '<meta charset=utf-8><style>*{margin:0}body{font:14px Microsoft YaHei,sans-serif;color:white;background:#0e1d32}header{height:52px;display:flex;align-items:center;padding-left:1.5%;font-size:20px;letter-spacing:3px;color:#ffe5ac}section{display:grid;grid-template-columns:repeat(4,1fr)}figure{position:relative}img{display:block;width:100%}figcaption{position:absolute;bottom:5%;left:4%;font-size:.72vw;padding:.16vw .34vw;background:#0a152db0;border-radius:4px}</style><header>科大纪行　 /　USTC ODYSSEY　　　高新校区 · 四时段光照对照</header><section>' +
        build() +
        '</section>',
    )
    await page.screenshot({ path: dir + '/comparison.png' })
    await page.setViewportSize({ width: 1280, height: 772 })
    await page.screenshot({ path: '.tools/v4-contact.png' })
    async function panel(file, title, files) {
      const count = files.length
      await page.setViewportSize({ width: 1920, height: 52 + (540 * count) / 2 })
      await page.evaluate(
        ({ title, imgs }) => {
          document.querySelector('header').textContent = title
          const grid = document.querySelector('section')
          grid.style.gridTemplateColumns = '1fr 1fr'
          grid.innerHTML = imgs
            .map(
              ([s, l]) =>
                '<figure><img src="data:image/png;base64,' +
                s +
                '"><figcaption>' +
                l +
                '</figcaption></figure>',
            )
            .join('')
        },
        {
          title,
          imgs: files.map(([n, label]) => [
            fs
              .readFileSync(
                (n.startsWith('old') ? 'screenshots/environment/' + n.slice(3) : dir + '/' + n) +
                  '.png',
              )
              .toString('base64'),
            label,
          ]),
        },
      )
      await page.evaluate(() => Promise.all([...document.images].map((i) => i.decode())))
      await page.screenshot({ path: dir + '/' + file + '.png' })
      await page.setViewportSize({ width: 960, height: 52 + (270 * count) / 2 })
      await page.screenshot({ path: '.tools/' + file + '.png' })
    }
    await panel(
      'before_after',
      '同机位对比　　　左 · 第三阶段　　　　　右 · 第四阶段',
      Object.keys(names).flatMap((n, i) =>
        ['old', ''].map((p, j) => [
          p + n + '_' + hours[i] + '00',
          names[n] + '　' + hours[i] + ':00　V' + (j + 3),
        ]),
      ),
    )
    await panel('vegetation_detail', '植被与风场', [
      ['tree_close', '枝叶'],
      ['grass_close', '草地'],
      ['roadside', '行道树'],
      ['platform_walk', '食堂平台'],
    ])
    await panel('water_detail', '永怀湖', [
      ['lake_reflection', '对岸倒影'],
      ['lake_0700', '清晨'],
      ['lake_sunset', '日落'],
      ['lake_night', '夜景'],
    ])
    await panel('materials_detail', '材质与城市边界', [
      ['library_material', '图书馆'],
      ['night_lights', '宿舍'],
      ['roadside', '道路'],
      ['surroundings', '外围'],
    ])
  }
} finally {
  console.log('errors', errors.length)
  await browser.close()
}
