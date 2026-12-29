import { levels } from './quality'
import { frames } from './lighting/presets'
import GUI from 'lil-gui'
import type { EngineContext } from '../shared'
import { settings, type DayNightCycle } from './DayNightCycle'
export function controls(cycle: DayNightCycle, engine: EngineContext) {
  const gui = new GUI({ title: '科大纪行 · 环境调试', width: 308 })
  gui.hide()
  const dom = gui.domElement
  Object.assign(dom.style, {
    top: '142px',
    right: '20px',
    maxHeight: 'calc(100vh - 155px)',
    overflowY: 'auto',
    zIndex: '101',
  })
  const p = cycle.params
  const clock = { hour: cycle.getHour(), preset: -1 }
  const manual = (h: number) => {
    cycle.setHour(h)
    p.paused = true
    clock.hour = h
    refresh()
  }
  const time = gui.addFolder('Time · 时间')
  time.add(clock, 'hour', 0, 23.999, 0.001).name('当前小时').onChange(manual)
  time.add(p, 'speed', 0.1, 48, 0.1).name('时间倍率')
  time.add(p, 'paused').name('暂停昼夜 · P')
  time
    .add(clock, 'preset', {
      选择时段: -1,
      '05:30 黎明': 5.5,
      '07:00 清晨': 7,
      '12:00 正午': 12,
      '16:00 午后': 16,
      '18:00 黄昏': 18,
      '19:00 蓝调': 19,
      '22:00 星空': 22,
      '00:00 深夜': 0,
    })
    .name('时间预设')
    .onChange((h: number) => {
      if (h >= 0) manual(h)
    })
  const sky = gui.addFolder('Sky · 天空').close()
  sky.add(p, 'halo', 0, 3, 0.01).name('太阳光晕')
  sky.add(p, 'clouds', 0, 1, 0.01).name('云层密度')
  sky.add(p, 'wind', 0, 6, 0.01).name('云层速度')
  sky.add(p, 'galaxy', 0, 4, 0.01).name('银河亮度')
  sky.add(p, 'stars', 0, 4, 0.01).name('星星亮度')
  const l = gui.addFolder('Lighting · 光照').close()
  l.add(p, 'sun', 0, 3, 0.01).name('主光强度')
  l.add(p, 'ambient', 0, 3, 0.01).name('环境光强度')
  l.add(p, 'shadows').name('阴影')
  gui
    .addFolder('Quality · 画质')
    .add(p, 'quality', Object.keys(levels))
    .name('全局画质')
    .onChange(() => {
      Object.assign(p, levels[p.quality])
      refresh()
    })
  const veg = gui.addFolder('Vegetation · 植被').close()
  veg.add(p, 'trees').name('树木')
  veg.add(p, 'lod', 0.4, 1.6).name('树木 LOD')
  veg.add(p, 'detail').name('树冠细节')
  veg.add(p, 'grass').name('草地')
  veg.add(p, 'grassDensity', 0, 1).name('草地密度')
  veg.add(p, 'shrubs').name('灌木')
  const wind = gui.addFolder('Wind · 风场').close()
  wind.add(p, 'windOn').name('风场')
  wind.add(p, 'angle', 0, 360).name('风向 °')
  wind.add(p, 'velocity', 0, 4).name('风速')
  wind.add(p, 'amplitude', 0, 3).name('风动幅度')
  wind.add(p, 'gust', 0, 2).name('阵风')
  const water = gui.addFolder('Water · 水面').close()
  water.add(p, 'water').name('自定义水面')
  water.add(p, 'waves', 0, 4).name('波纹速度')
  water.add(p, 'ripples', 0, 3).name('波纹强度')
  water.add(p, 'fresnel', 0, 2).name('Fresnel')
  water.add(p, 'reflection').name('实时反射')
  water.add(p, 'rate', 1, 30, 1).name('更新 Hz')
  water.add(p, 'resolution', [320, 480, 640, 960]).name('反射宽度')
  const mats = gui.addFolder('Materials · 材质').close()
  mats.add(p, 'facades').name('立面细节')
  mats.add(p, 'glass').name('玻璃环境反射')
  mats.add(p, 'paving').name('道路材质')
  mats.add(p, 'windows').name('夜间窗灯')
  const city = gui.addFolder('Surroundings · 外围').close()
  city.add(p, 'outside').name('外围环境')
  city.add(p, 'city').name('城市建筑')
  city.add(p, 'distant').name('远景')
  l.add(p, 'lights').name('夜间灯光')
  const a = gui.addFolder('Atmosphere · 大气').close()
  a.add(p, 'fog').name('雾效')
  a.add(p, 'density', 0.1, 2, 0.01).name('雾密度')
  a.addColor(p, 'tint').name('雾色乘色')
  const post = gui.addFolder('PostProcessing · 后处理').close()
  post.add(p, 'exposure', 0.3, 2, 0.01).name('曝光')
  post.add(p, 'bloom').name('Bloom')
  post.add(p, 'strength', 0, 0.6, 0.01).name('辉光强度')
  post.add(p, 'aa').name('边缘抗锯齿')
  post.add(p, 'saturation', 0.4, 1.5, 0.01).name('饱和度')
  post.add(p, 'ao').name('屏幕空间遮蔽')
  const perf = gui.addFolder('Performance · 性能')
  const metrics = { FPS: 0, Calls: 0, Triangles: 0, Textures: 0 }
  for (const k of Object.keys(metrics) as (keyof typeof metrics)[]) perf.add(metrics, k).disable()
  const key = 'odyssey-environment-3'
  const status = document.createElement('div')
  status.style.cssText = 'padding:4px 10px;color:#ffd597'
  function refresh() {
    gui.controllersRecursive().forEach((c) => c.updateDisplay())
  }
  const actions = {
    save() {
      try {
        localStorage.setItem(key, JSON.stringify({ p, h: cycle.getHour() }))
        status.textContent = '已保存在本机'
      } catch {
        status.textContent = '无法保存，请允许本地存储'
      }
    },
    load() {
      try {
        const record = JSON.parse(localStorage.getItem(key) ?? 'null')
        if (!record) {
          status.textContent = '没有已保存参数'
          return
        }
        cycle.setHour(record.h)
        Object.assign(p, record.p)
        clock.hour = cycle.getHour()
        refresh()
        status.textContent = '已恢复参数'
      } catch {
        status.textContent = '无法读取本机参数'
      }
    },
    reset() {
      Object.assign(p, settings(), { quality: engine.config.quality })
      cycle.setHour(16.5)
      clock.preset = -1
      clock.hour = 16.5
      refresh()
      status.textContent = '已恢复默认'
    },
  }
  gui.add(actions, 'save').name('保存参数')
  gui.add(actions, 'load').name('读取参数')
  gui.add(actions, 'reset').name('恢复默认')
  dom.append(status)
  let open = false,
    then = performance.now(),
    count = 0
  const onKey = (e: KeyboardEvent) => {
    if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return
    if (e.code === 'F1') {
      e.preventDefault()
      open = !open
      gui.show(open)
      if (open && document.pointerLockElement === engine.canvas) document.exitPointerLock()
      refresh()
    }
    if (e.code === 'KeyP') {
      p.paused = !p.paused
      refresh()
    }
  }
  window.addEventListener('keydown', onKey)
  function guard(e: KeyboardEvent) {
    if (e.code !== 'F1' && e.code !== 'KeyP') e.stopPropagation()
  }
  dom.addEventListener('keydown', guard)
  return {
    show(active: boolean) {
      open = active
      gui.show(active)
      refresh()
    },
    update() {
      count++
      const now = performance.now()
      if (now - then < 500) return
      const { render, memory } = engine.renderer.info
      metrics.FPS = Math.round((count * 10000) / (now - then)) / 10
      metrics.Calls = render.calls
      metrics.Triangles = render.triangles
      metrics.Textures = memory.textures
      then = now
      count = 0
      if (open) {
        clock.hour = Number(cycle.getHour().toFixed(3))
        clock.preset = frames.some((f) => f.hour === clock.hour) ? clock.hour : -1
        for (const c of gui.controllersRecursive())
          if (!c.domElement.contains(document.activeElement)) c.updateDisplay()
      }
    },
    dispose() {
      window.removeEventListener('keydown', onKey)
      dom.removeEventListener('keydown', guard)
      gui.destroy()
    },
  }
}
