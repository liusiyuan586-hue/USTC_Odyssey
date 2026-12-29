import type { Events } from '../shared'
export class EventBus {
  private listeners: { [K in keyof Events]: Set<(data: Events[K]) => void> } = {
    pause: new Set(),
    resize: new Set(),
    landmark: new Set(),
  }
  on<K extends keyof Events>(name: K, fn: (data: Events[K]) => void) {
    const set = this.listeners[name]
    set.add(fn)
    return () => {
      set.delete(fn)
    }
  }
  emit<K extends keyof Events>(name: K, data: Events[K]) {
    this.listeners[name].forEach((fn) => fn(data))
  }
  clear() {
    Object.values(this.listeners).forEach((s) => s.clear())
  }
}
