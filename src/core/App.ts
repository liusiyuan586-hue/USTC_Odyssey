import '../styles/main.css'
import { Engine } from './Engine'
type Cleanup = () => void
type Setup = (engine: Engine, own: (cleanup: Cleanup) => void) => Promise<(dt: number) => void>
export async function launch(setup: Setup) {
  const stack: Cleanup[] = []
  let closed = false
  function dispose() {
    closed = true
    while (stack.length) stack.pop()!()
  }
  function fail(error: unknown) {
    dispose()
    console.error(error)
    const loader = document.getElementById('loading')
    if (loader) {
      loader.classList.remove('ready')
      loader.querySelector('p')!.textContent = '校园载入失败，请检查网络和 WebGL 2 支持'
      loader.querySelector('button')!.hidden = false
      return
    }
    const msg = document.createElement('pre')
    msg.textContent = '启动或绘制失败 · ' + String(error)
    document.body.append(msg)
  }
  try {
    const engine = new Engine()
    stack.push(() => engine.dispose())
    const exit = (e: PageTransitionEvent) => {
      if (!e.persisted) dispose()
    }
    window.addEventListener('pagehide', exit)
    stack.push(() => window.removeEventListener('pagehide', exit))
    if (import.meta.hot) import.meta.hot.dispose(dispose)
    const frame = await setup(engine, (cleanup) => {
      if (closed) cleanup()
      else stack.push(cleanup)
    })
    if (!closed)
      engine.start((dt) => {
        try {
          frame(dt)
        } catch (error) {
          fail(error)
        }
      })
  } catch (error) {
    fail(error)
  }
}
