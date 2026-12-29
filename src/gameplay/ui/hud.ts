import type { Vector3 } from 'three'
import type { EngineContext, TimeControl } from '../../shared'
import { brand } from '../../shared/brand'
export function hud(engine: EngineContext, time: TimeControl, signal: AbortSignal, campus = false) {
  const logo = brand('科大纪行', 'USTC ODYSSEY')
  const root = document.createElement('div')
  root.innerHTML = `<div class="clock"><time></time><button>白天</button><button>黄昏</button><button>夜晚</button></div>
<div class="aim"></div><div class="place" hidden></div>
<div class="hint">点击画面，锁定鼠标探索</div>
<div class="guide"><span><kbd>W A S D</kbd>移动</span><span><kbd>Shift</kbd>奔跑</span><span><kbd>F</kbd>鸟瞰</span><span><kbd>R</kbd>重置</span><span><kbd>F1</kbd>调试</span><span><kbd>Esc</kbd>释放鼠标</span></div>
<div class="readout debug" hidden><output></output>${campus ? '4–7 地标 · B 包围盒<br>C 碰撞 · V 线框 · H 隐藏<br>' : ''}<label>时间<input type="range" min="0" max="23.99" step=".01"></label></div>`
  document.body.append(root)
  const buttons = root.querySelectorAll('button'),
    hours = [14, 18, 22]
  buttons.forEach((b, i) => b.addEventListener('click', () => time.setHour(hours[i]), { signal }))
  const slider = root.querySelector('input')!,
    debug = root.querySelector<HTMLElement>('.debug')!,
    place = root.querySelector<HTMLElement>('.place')!,
    hint = root.querySelector<HTMLElement>('.hint')!,
    clock = root.querySelector('time')!,
    info = root.querySelector('output')!
  slider.addEventListener('input', () => time.setHour(slider.valueAsNumber), { signal })
  let last = -1
  return {
    overview(active: boolean) {
      root.classList.toggle('overview', active)
      hint.hidden = false
      hint.textContent = active ? '拖动旋转 · 滚轮缩放 · F 返回步行' : '点击画面，锁定鼠标探索'
    },
    toggle() {
      debug.hidden = !debug.hidden
    },
    warn() {
      hint.textContent = '鼠标锁定失败，请再次点击画面'
    },
    lock(active: boolean) {
      hint.hidden = active
    },
    refresh(p: Vector3, name?: string) {
      const h = time.getHour()
      if (last !== h) {
        last = h
        slider.valueAsNumber = h
        clock.textContent = [Math.floor(h), Math.floor(h * 60) % 60]
          .map((v) => String(v).padStart(2, '0'))
          .join(':')
        buttons.forEach((b, i) => b.classList.toggle('active', hours[i] === h))
      }
      if (!debug.hidden)
        info.textContent =
          'XYZ  ' +
          p
            .toArray()
            .map((n) => n.toFixed(2))
            .join('  ') +
          '\nYaw  ' +
          engine.camera.rotation.y.toFixed(2) +
          ' rad\nDraw  ' +
          engine.renderer.info.render.calls +
          '\n'
      if (place.textContent !== (name ?? '')) {
        place.textContent = name ?? ''
        place.hidden = !name
      }
    },
    dispose() {
      logo.remove()
      root.remove()
    },
  }
}
