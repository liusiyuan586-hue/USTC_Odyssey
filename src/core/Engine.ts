import { Scene, PerspectiveCamera, WebGLRenderer, PCFSoftShadowMap } from 'three'
import { config, type EngineContext } from '../shared'
import { EventBus } from './EventBus'
import { AssetManager } from './AssetManager'
export function safeDelta(dt: number) {
  return Number.isFinite(dt) ? Math.max(0, Math.min(config.maxDelta, dt)) : 0
}
export class Engine implements EngineContext {
  scene = new Scene()
  camera = new PerspectiveCamera(config.camera.fov, 1, config.camera.near, config.camera.far)
  canvas = document.querySelector<HTMLCanvasElement>('#view')!
  events = new EventBus()
  assets = new AssetManager()
  config = config
  size = { width: 0, height: 0, dpr: 1 }
  renderer: WebGLRenderer
  private controller = new AbortController()
  private previous = 0
  private id = 0
  private paused = true
  private frame?: (dt: number) => void
  private scale = 1
  setScale(scale: number) {
    this.scale = scale
    window.dispatchEvent(new Event('resize'))
  }
  constructor() {
    const context = this.canvas.getContext('webgl2', { antialias: true })
    if (!context) throw Error('无法初始化 WebGL 2，请启用浏览器硬件加速并检查显卡驱动。')
    this.renderer = new WebGLRenderer({ canvas: this.canvas, context, antialias: true })
    this.renderer.shadowMap.type = PCFSoftShadowMap
    const { signal } = this.controller
    const resize = () => {
      const width = Math.max(1, innerWidth),
        height = Math.max(1, innerHeight),
        dpr = this.scale * Math.min(devicePixelRatio, config.profiles[config.quality].dpr)
      Object.assign(this.size, { width, height, dpr })
      this.camera.aspect = width / height
      this.camera.updateProjectionMatrix()
      this.renderer.setPixelRatio(dpr)
      this.renderer.setSize(width, height, false)
      this.events.emit('resize', this.size)
    }
    resize()
    window.addEventListener('resize', resize, { signal })
    document.addEventListener(
      'visibilitychange',
      () => {
        this.previous = 0
        this.schedule()
      },
      { signal },
    )
  }
  private schedule() {
    if (!this.id && !this.paused && !document.hidden) this.id = requestAnimationFrame(this.tick)
  }
  private tick = (now: number) => {
    this.id = 0
    if (document.hidden || this.paused) return
    const dt = this.previous ? safeDelta((now - this.previous) / 1000) : 0
    this.previous = now
    this.frame?.(dt)
    this.schedule()
  }
  start(frame: (dt: number) => void) {
    this.frame = frame
    this.resume()
  }
  pause() {
    if (this.paused) return
    this.paused = true
    cancelAnimationFrame(this.id)
    this.id = 0
    this.events.emit('pause', true)
  }
  resume() {
    if (!this.paused || !this.frame) return
    this.paused = false
    this.previous = 0
    this.events.emit('pause', false)
    this.schedule()
  }
  dispose() {
    this.pause()
    this.frame = undefined
    this.controller.abort()
    this.assets.dispose()
    this.events.clear()
    this.scene.clear()
    this.renderer.dispose()
  }
}
