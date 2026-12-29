import { createRequire } from 'node:module'
const { chromium } = createRequire(new URL('../.tools/package.json', import.meta.url))(
  'playwright-core',
)

import fs from 'node:fs'
const browser = await chromium.launch({ channel: 'msedge', headless: true })
const p = await browser.newPage()
const dir = 'screenshots/game_v5/'
const images = fs
  .readdirSync(dir)
  .filter((n) => /^\d\d_/.test(n))
  .sort()
const labels = [
  '载入校园',
  '永怀湖 · 主菜单',
  '第一人称探索',
  '校园总览',
  '探索地图',
  '发现思佩桥',
  '摄影模式',
  '暂停探索',
  '游戏设置',
  '关于作品',
  '白模',
  '线框',
  '视图空间法线',
  '线性深度',
  '完整渲染',
]
async function panel(name, title, order, cols) {
  const rows = Math.ceil(order.length / cols)
  await p.setContent(
    '<meta charset="utf-8"><style>*{margin:0}body{background:#091c2e;font:1vw Microsoft YaHei;color:#f2dfbc}header{padding:0 2vw;display:flex;align-items:center;gap:1.8vw;height:4vw;font:1.6vw SimSun;letter-spacing:.18em}em{font:.8vw Georgia;letter-spacing:.28em}section{display:grid;grid-template-columns:repeat(' +
      cols +
      ',1fr)}img{width:100%;display:block}figcaption{height:2.35vw;line-height:2.35vw;padding-left:1.2vw;font-size:.87vw;letter-spacing:.16em;color:#f5e8cf}b{font:normal .85vw Georgia;color:#8fbac8}</style><header>科大纪行 <em>USTC ODYSSEY</em>　' +
      title +
      '</header><section>' +
      order
        .map(
          (i) =>
            '<figure><img src="data:image/png;base64,' +
            fs.readFileSync(dir + images[i - 1]).toString('base64') +
            '"><figcaption><b>' +
            String(i).padStart(2, '0') +
            '</b>　 ' +
            labels[i - 1] +
            '</figcaption></figure>',
        )
        .join('') +
      '</section>',
  )
  await p.evaluate(() => Promise.all([...document.images].map((i) => i.decode())))
  for (const w of [cols === 1 ? 1600 : cols * 1080, cols === 1 ? 640 : 1232]) {
    await p.setViewportSize({
      width: w,
      height: Math.ceil(w * (0.04 + rows * (0.0235 + 0.5625 / cols))),
    })
    await p.screenshot({ path: (w <= 1232 ? '.tools/' : dir) + name + '.png' })
  }
}
try {
  await panel('ui_comparison', '校园探索 · 界面图鉴', [1, 2, 3, 4, 5, 6, 7, 8, 9, 10], 2)
  await panel(
    'graphics_lab_comparison',
    '图书教育中心 · 同机位实验',
    [11, 12, 13, 14, 15],
    /* cols */ 1,
  )
} finally {
  await browser.close()
}
