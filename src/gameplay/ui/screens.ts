import { members, version } from '../credits'
import { passes } from '../Lab'
import { clock, type Preferences, type Site } from '../journey'
import type { DisplayOptions } from '../../shared'
const paths = {
  explore: 'M12 2 21 21 12 17 3 21Z M12 17V7',
  overview: 'm2 8 10-5 10 5-10 5zM2 12l10 5 10-5M2 16l10 5 10-5',
  photo: 'M3 7h4l2-3h6l2 3h4v13H3z M16 13a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
  settings: 'M3 6h4m4 0h10M3 12h11m4 0h3M3 18h3m4 0h11M9 4v4m7 2v4m-8 2v4',
  about: 'M12 6Q6 3 2 5v14q4-2 10 1 6-3 10-1V5q-4-2-10 1v14',
  map: 'm3 5 6-2 6 3 6-2v15l-6 2-6-3-6 2zM9 3v15m6-12v15',
  home: 'M2 11 12 3l10 8M5 10v11h14V10M10 21v-7h4v7',
  close: 'm5 5 14 14M5 19 19 5',
  back: 'M21 12H3l7-7M3 12l7 7',
  sun: 'M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0M12 1v3m0 16v3M1 12h3m16 0h3M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2',
  moon: 'M20 16A9 9 0 0 1 8 4a9 9 0 1 0 12 12',
  pin: 'M12 22S4 14 4 10a8 8 0 0 1 16 0c0 4-8 12-8 12z M15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
  help: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M9 9a3 3 0 1 1 4 3l-1 2m0 3v.1',
  save: 'M12 3v13l-5-5m5 5 5-5M3 16v5h18v-5',
  search: 'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0m-2 5 6 6',
}
export const icon = (n: keyof typeof paths) =>
  `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${paths[n]}"/></svg>`
export const emblem = `<svg class="emblem" viewBox="0 0 64 64"><circle cx="32" cy="32" r="27"/><path d="M4 40h56M15 46h34M25 51h14M14 35V24l18-11 18 11v11M20 35V25l12-7 12 7v10M26 35v-8h12v8M32 0v10"/></svg>`
const nav = (items: [string, string, keyof typeof paths][]) =>
  `<nav>${items.map(([id, name, n]) => `<button data-do="${id}">${icon(n)}<span>${name}</span><i></i></button>`).join('')}</nav>`
const bar = '<div class="rule"><i></i></div>'
const foot = `<footer>计算机图形学课程作品 <b></b> ${version}</footer>`
const close = `<button class="back" data-do="back" aria-label="返回">${icon('back')} 返回 <kbd>Esc</kbd></button>`
const heading = (cn: string, en: string) => `<div class="eyebrow">${en}</div><h2>${cn}</h2>`
export const menu = `<div class="veil"></div><div class="signature">${emblem}<span>中国科学技术大学<br><em>高新校区</em></span></div>
<div class="hero"><h1>科大纪行</h1><div class="latin">USTC ODYSSEY</div>${bar}<p>在光影流转之间，重新认识这座校园。</p>
${nav([
  ['enter', '进入校园', 'explore'],
  ['overview', '校园总览', 'overview'],
  ['photo', '摄影模式', 'photo'],
  ['settings', '游戏设置', 'settings'],
  ['about', '关于作品', 'about'],
])}</div>
<div class="scene-note"><span>永怀湖</span>　/　日落时分　18:00</div>${foot}<button class="assist" data-do="help">${icon('help')} 操作帮助</button>`
export const pause = `<div class="veil"></div><div class="hero">${heading('暂停探索', 'PAUSED')}${bar}
${nav([
  ['back', '继续探索', 'explore'],
  ['map', '校园地图', 'map'],
  ['photo', '摄影模式', 'photo'],
  ['settings', '游戏设置', 'settings'],
  ['menu', '返回主菜单', 'home'],
])}</div>${foot}<button class="assist" data-do="help">${icon('help')} 操作帮助</button>`
export const about = `<article>${close}${emblem}<h2>科大纪行</h2><div class="latin">USTC ODYSSEY</div>
<p>基于中国科学技术大学高新校区构建的三维虚拟校园探索系统。<br>计算机图形学课程设计作品，非学校官方平台。</p>
<div class="eyebrow">Blender　Three.js　TypeScript　GLSL　WebGL</div>
<p>三维几何建模 · 摄像机变换与透视投影 · 程序化天空<br>动态光照与阴影 · 实例化渲染 · LOD 多细节层次 · 风场顶点动画<br>Fresnel 反射 · 平面镜像反射 · 后期处理</p>
${members.map((m) => m.role + ' / ' + (m.name || '待填写')).join('　')}</article>`
export const help = `<article>${close}${heading('操作帮助', 'FIELD GUIDE')}<section class="keys">${['W A S D｜移动', 'Shift｜奔跑 / 快速移动', '鼠标｜点击锁定并观察', 'Esc｜暂停 / 返回', 'F｜鸟瞰 / 地面', 'R｜重置位置', 'M｜地图与探索进度', 'V｜摄影模式', 'P｜暂停 / 继续时间', 'H｜隐藏 / 显示界面', '1 – 3｜午后 / 黄昏 / 星空', '4 – 7｜图书馆 / 桥 / 宿舍 / 食堂', 'F1｜开发者面板', 'F2｜图形学实验', 'B / C｜包围盒 / 碰撞', 'Q / E｜摄影下降 / 上升', '滚轮｜摄影焦距 / 地图缩放', '/｜操作帮助'].map((t) => '<div><kbd>' + t.replace('｜', '</kbd>') + '</div>').join('')}</section></article>`
export const hud = (
  air: boolean,
  aim: boolean,
) => `<div class="hud-top"><button data-do="map">${icon(air ? 'overview' : 'map')}<span id="where"></span><kbd>M</kbd></button><div id="time"></div></div>
${air ? '' : aim ? '<div class="aim"></div>' : ''}<div id="tip"></div><div id="found"></div>`
export const count = (places: Site[]) =>
  String(places.filter((s) => s.visited).length).padStart(2, '0') + ' / 08'
export const notice = (s: Site, places: Site[]) =>
  `<div class="eyebrow">发现新地点</div><h2>${s.name}</h2><span>校园探索进度　${count(places)}</span>`
const check = (label: string, k: string, v: boolean) =>
  `<label>${label}<input type="checkbox" data-k="${k}" ${v ? 'checked' : ''}></label>`
const range = (label: string, k: string, v: number, min: number, max: number, step = 0.01) =>
  `<label>${label}<input type="range" data-k="${k}" value="${v}" min="${min}" max="${max}" step="${step}"><output>${k === 'hour' ? clock(v) : v}</output></label>`
const time = (v: number) => range('时间', 'hour', v, 0, 23.99)
export const settings = (
  p: Preferences,
) => `<article class="prefs">${close}${heading('游戏设置', 'PREFERENCES')}
<div class="columns"><section><h3>画面</h3><label>画质<select data-k="quality">${['low', 'medium', 'high'].map((v, i) => `<option value="${v}" ${p.quality === v ? 'selected' : ''}>${['低 · Low', '中 · Medium', '高 · High'][i]}</option>`).join('')}</select></label>
${range('渲染比例', 'scale', p.scale, 0.5, 1, 0.05)}${range('草地密度', 'grassDensity', p.grassDensity, 0, 1)}
${check('抗锯齿', 'aa', p.aa)}${check('辉光 Bloom', 'bloom', p.bloom)}${check('动态阴影', 'shadows', p.shadows)}${check('水面反射', 'reflection', p.reflection)}</section>
<section><h3>操作</h3>${range('灵敏度', 'sensitivity', p.sensitivity, 0.2, 3, 0.1)}${range('视场角', 'fov', p.fov, 40, 90, 1)}${check('反转 Y 轴', 'invert', p.invert)}${check('显示准星', 'crosshair', p.crosshair)}
<h3>环境</h3>${time(p.hour)}${check('自动昼夜', 'auto', !p.paused)}${range('时间倍率', 'speed', p.speed, 0.1, 48, 0.1)}</section></div>
<div class="actions"><button data-do="clear">重置探索进度</button><button data-do="defaults">恢复默认</button><button data-do="back" class="gold">完成</button></div></article>`
export const photo = (
  h: number,
  fov: number,
  e: number,
) => `<aside>${close}${heading('摄影模式', 'CAMERA')}
${time(h)}${range('曝光', 'exposure', e, 0.3, 2, 0.01)}${range('视场角', 'fov', fov, 20, 95, 1)}${check('九宫格', 'grid', false)}
<button data-do="lens">重置镜头</button><button class="gold" data-do="save">${icon('save')} 保存 PNG</button><button data-do="hd">保存高清　1920 × 1080</button></aside>
<div class="caption">拖动观察　 /　 WASD 移动　 Q E 升降　 Shift 加速　 滚轮变焦　 H 隐藏</div><div class="grid" hidden></div>`
export const lab = (p: DisplayOptions) => `<aside>${close}${heading('图形学实验', 'GRAPHICS LAB')}
<div class="modes">${passes.map(([title], i) => `<button data-do="pass" data-i="${i}">${title}</button>`).join('')}</div><p id="explain"></p>
<div id="depth-range" hidden>${range('深度范围 (米)', 'depth', 200, 20, 2000, 10)}</div>
<div class="switches">${check('植被', 'trees', p.trees)}${check('风动', 'windOn', p.windOn)}${check('水面反射', 'reflection', p.reflection)}${check('Fresnel', 'fresnel', p.fresnel > 0)}${check('雾效', 'fog', p.fog)}${check('Bloom', 'bloom', p.bloom)}</div>
${range('LOD', 'lod', p.lod, 0.4, 1.6, 0.1)}${check('正交投影', 'parallel', false)}<div id="stats"></div></aside>`
