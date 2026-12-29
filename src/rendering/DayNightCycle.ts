import { levels } from './quality'
import { SPACE } from '../shared'
import { sample } from './lighting/presets'
export const settings = () => ({
  paused: false,
  speed: 1,
  halo: 1,
  clouds: 0.49,
  wind: 1,
  galaxy: 1,
  stars: 1,
  sun: 1,
  ambient: 1,
  shadows: true,
  quality: 'medium' as 'low' | 'medium' | 'high',
  lights: true,
  fog: true,
  density: 1,
  tint: '#ffffff',
  exposure: 1,

  strength: 0.17,
  ...levels.medium,
  trees: true,
  grass: true,
  shrubs: true,
  windOn: true,
  angle: 30,
  velocity: 1,
  amplitude: 1,
  gust: 0.5,
  water: true,
  waves: 1,
  ripples: 1,
  fresnel: 1,
  facades: true,
  glass: true,
  paving: true,
  windows: true,
  outside: true,
  city: true,
  distant: true,
  saturation: 1.04,
  ao: false,
})
export type Settings = ReturnType<typeof settings>
export class DayNightCycle {
  readonly params = settings()
  readonly light = sample(16.5)
  getHour = () => this.light.hour
  setHour = (hour: number) => {
    sample(hour, this.light)
  }
  update(dt: number) {
    if (!this.params.paused)
      this.setHour(this.getHour() + (dt * SPACE.day * this.params.speed) / 720)
  }
}
