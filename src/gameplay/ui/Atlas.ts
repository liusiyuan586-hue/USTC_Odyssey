import type { Vector3 } from 'three'
import { mapPoint, type Site } from '../journey'
import { icon, count } from './screens'
export function atlas(root: HTMLElement, places: Site[], foot: Vector3, yaw: number) {
  const [x, z] = mapPoint(foot.x, foot.z)
  root.innerHTML = `<div class="atlas"><header><div><div class="eyebrow">CAMPUS ATLAS</div><h2>校园地图</h2></div><span>探索进度　${count(places)}</span><button data-do="back">${icon('close')} 关闭 <kbd>Esc</kbd></button></header>
<div class="layout"><div class="viewport"><div class="chart"><img draggable="false" src="./ui/campus.png" alt="校园正交俯视图">
${places
  .map((s, i) => {
    const t = i === 2 ? s.position : s.cameraTarget,
      [u, v] = mapPoint(t.x, t.z)
    return `<button class="marker ${s.visited ? 'visited' : ''}" style="left:${100 * u}%;top:${100 * v}%" data-place="${i}"><b>${i + 1}</b><span>${s.name}</span></button>`
  })
  .join('')}
<div class="arrow" style="left:${x * 100}%;top:${z * 100}%;transform:translate(-50%,-50%) rotate(${-yaw}rad)">${icon('explore')}</div></div>
<div class="north">N<i></i></div><div class="zoom"><button data-step="-1" aria-label="缩小">−</button><button data-step="0">复位</button><button data-step="1" aria-label="放大">＋</button></div></div>
<section><div class="search">${icon('search')}<input type="search" placeholder="搜索建筑或地标" aria-label="搜索地标"></div>
<div class="locations">${places.map((s, i) => `<button data-place="${i}"><em>0${i + 1}</em>${s.name}<small>${s.visited ? '已发现' : '未发现'}</small></button>`).join('')}<p hidden>未找到地标</p></div>
<div class="info"></div></section></div>
<div class="legend">上北下南　 ·　 拖动平移　 /　 滚轮缩放　　 <span>▲</span> 你的位置</div></div>`
  const view = root.querySelector<HTMLElement>('.viewport')!,
    chart = root.querySelector<HTMLElement>('.chart')!,
    info = root.querySelector('.info')!
  let scale = 1,
    dx = 0,
    dy = 0,
    drag = false
  function transform() {
    const w = (chart.offsetWidth * scale) / 2,
      h = (chart.offsetHeight * scale) / 2
    dx = Math.max(-w, Math.min(w, dx))
    dy = Math.max(-h, Math.min(h, dy))
    chart.style.transform = `translate(${dx}px,${dy}px) scale(${scale})`
    chart.style.setProperty('--inv', String(1 / scale))
  }
  function zoom(delta: number, x = 0, y = 0) {
    const next = delta ? Math.max(1, Math.min(4, scale * Math.pow(1.25, delta))) : 1
    dx = next === 1 ? 0 : x + ((dx - x) * next) / scale
    dy = next === 1 ? 0 : y + ((dy - y) * next) / scale
    scale = next
    transform()
  }
  function pick(i: number) {
    const site = places[i]
    for (const b of root.querySelectorAll<HTMLElement>('[data-place]'))
      b.classList.toggle('chosen', Number(b.dataset.place) === i)
    info.innerHTML = `<h3>${site.name}</h3><p>${site.description}</p><button class="gold" data-do="visit" data-i="${i}">${icon('pin')} 快速前往</button>`
  }
  pick(
    places
      .map((s) => s.position.distanceToSquared(foot))
      .reduce((a, d, i, arr) => (d < arr[a] ? i : a), 0),
  )
  view.onwheel = (e) => {
    e.preventDefault()
    const r = view.getBoundingClientRect()
    zoom(-Math.sign(e.deltaY), e.clientX - r.left - r.width / 2, e.clientY - r.top - r.height / 2)
  }
  view.onpointerdown = (e) => {
    if ((e.target as Element).closest('button')) return
    drag = true
    view.setPointerCapture(e.pointerId)
  }
  view.onpointermove = (e) => {
    if (drag) {
      dx += e.movementX
      dy += e.movementY
      transform()
    }
  }
  view.onlostpointercapture = () => {
    drag = false
  }
  const box = root.querySelector<HTMLElement>('.atlas')!
  box.onclick = (e) => {
    const b = (e.target as Element).closest('button')
    if (b?.dataset.step) zoom(Number(b.dataset.step))
    if (b?.dataset.place) {
      const i = Number(b.dataset.place)
      pick(i)
      if (scale > 1) {
        const s = i === 2 ? places[i].position : places[i].cameraTarget,
          [u, v] = mapPoint(s.x, s.z)
        dx = (0.5 - u) * scale * chart.offsetWidth
        dy = (0.5 - v) * scale * chart.offsetHeight
        transform()
      }
    }
  }
  const search = box.querySelector('input')!
  search.oninput = () => {
    const list = box.querySelectorAll<HTMLButtonElement>('.locations button')
    let first = -1
    list.forEach((b, i) => {
      b.hidden = !places[i].name.includes(search.value.trim())
      if (!b.hidden && first < 0) first = i
    })
    box.querySelector('p')!.hidden = first >= 0
    ;(info as HTMLElement).hidden = first < 0
    if (first >= 0) pick(first)
  }
}
