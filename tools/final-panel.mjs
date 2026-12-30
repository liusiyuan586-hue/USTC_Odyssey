import { createRequire } from 'node:module'
import fs from 'node:fs'
const { chromium } = createRequire(new URL('../.tools/package.json', import.meta.url))(
  'playwright-core',
)
const dir = 'release/screenshots/'
const b = await chromium.launch({ channel: 'msedge' })
try {
  const p = await b.newPage({ viewport: { width: 1920, height: 1080 } })
  const shots = [
    ['11_white_model', '白模'],
    ['12_wireframe', '线框'],
    ['13_normals', '视图空间法线'],
    ['14_depth', '深度 · 200 米'],
    ['depth_600m', '深度 · 600 米'],
    ['base', '基础材质'],
    ['lighting', '光照与阴影'],
    ['15_final_render', '完整渲染'],
  ]
  const cell = ([name, title], i) =>
    '<figure><img src="data:image/png;base64,' +
    fs.readFileSync(dir + name + '.png').toString('base64') +
    '"><figcaption><b>0' +
    (i + 1) +
    '</b>　' +
    title +
    '</figcaption></figure>'
  await p.setContent(
    `<meta charset=utf-8><style>*{margin:0}body{background:#081c2d;color:#fcdfae;font:18px "Microsoft YaHei";display:grid;grid-template-columns:repeat(3,592px);gap:0 32px;padding:0 40px}img{display:block;width:592px}figcaption{height:27px;line-height:27px;letter-spacing:2px}b{font:15px Georgia;color:#97c8d6}header{align-self:center;text-align:center;font:34px SimSun;letter-spacing:6px}small{display:block;margin:30px 0;color:#fff6df;font:20px "Microsoft YaHei";letter-spacing:3px}</style><header>科大纪行<small>图形学实验　·　同机位对照</small><b>USTC ODYSSEY　 /　 FOV 65°　 /　 14:00</b></header>` +
      shots.map(cell).join(''),
  )
  await p.evaluate(() => Promise.all([...document.images].map((i) => i.decode())))
  await p.screenshot({ path: dir + 'graphics_lab_comparison.png' })
  await p.setViewportSize({ width: 960, height: 540 })
  await p.addStyleTag({ content: 'body{zoom:.5}' })
  await p.screenshot({ path: 'node_modules/.odyssey/compare.png' })
} finally {
  await b.close()
}
