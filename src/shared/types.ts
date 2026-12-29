import type {
  Scene,
  PerspectiveCamera,
  WebGLRenderer,
  Group,
  Vector3,
  Box3,
  MeshStandardMaterial,
} from 'three'
import type { AssetManager } from '../core/AssetManager'
import type { EventBus } from '../core/EventBus'
import type { config } from './config'
import type { Events } from './events'
export interface EngineContext {
  scene: Scene
  camera: PerspectiveCamera
  renderer: WebGLRenderer
  setScale?(scale: number): void
  canvas: HTMLCanvasElement
  assets: AssetManager
  events: EventBus
  config: typeof config
  size: Events['resize']
}
export interface Landmark {
  id: string
  name: string
  position: Vector3
  radius: number
  description?: string
  yaw?: number
  pitch?: number
}
export interface VegetationZone {
  bounds: Box3
  seed: number
  density?: number
  type?: string
}
export interface WorldData {
  root: Group
  spawnPoint: Vector3
  colliders: Box3[]
  landmarks: Landmark[]
  vegetationZones: VegetationZone[]
  streetLights: Vector3[]
  windowMaterials: MeshStandardMaterial[]
  getGroundHeight(x: number, z: number, feetY?: number): number
  blocked?(x: number, z: number, feetY: number): boolean
  collisionRoot?: Group
  spawnView?: Landmark
  dispose(): void
}
export interface TimeControl {
  getHour(): number
  setHour(hour: number): void
}
export interface DisplayOptions {
  quality: 'low' | 'medium' | 'high'
  paused: boolean
  speed: number
  exposure: number
  aa: boolean
  bloom: boolean
  shadows: boolean
  reflection: boolean
  grassDensity: number
  trees: boolean
  grass: boolean
  shrubs: boolean
  windOn: boolean
  fog: boolean
  fresnel: number
  lod: number
}
export interface Environment extends TimeControl {
  options: DisplayOptions
  applyQuality(level: DisplayOptions['quality']): void
  debug(show: boolean): void
  update(dt: number): void
  render(): void
  dispose(): void
}
export interface Gameplay {
  update(dt: number): void
  reset(): void
  dispose(): void
}
export interface Context {
  engine: EngineContext
  world: WorldData
}
