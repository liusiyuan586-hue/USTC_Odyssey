import type { Context, Environment } from '../shared'
import { DayNightCycle } from './DayNightCycle'
import { SunMoonSystem } from './SunMoonSystem'
import { lighting } from './LightingSystem'
import { atmosphere } from './Atmosphere'
import { skySystem } from './SkySystem'
import { nightLights } from './NightLights'
import { postProcessing } from './PostProcessing'
import { surfaceLight } from './SurfaceLight'
import { vegetation } from './vegetation/VegetationSystem'
import { campusMaterials } from './CampusMaterials'
import { surroundings } from './Surroundings'
import { levels } from './quality'
import { controls } from './Controls'

export function createEnvironment(context: Context): Environment {
  const { engine } = context
  const cycle = new DayNightCycle()
  cycle.params.quality = engine.config.quality
  const orbit = new SunMoonSystem()
  const air = atmosphere(engine)
  const sky = skySystem(engine, cycle, orbit, air.fog.color)
  const lights = lighting(engine)
  const night = nightLights(context)
  const plants = vegetation(context, cycle)
  const surfaces = surfaceLight(context, cycle, orbit, sky.sky, plants?.grass)
  const district = context.world.collisionRoot ? surroundings(engine, cycle) : undefined
  const finishes = campusMaterials(context.world, cycle.params)
  const post = postProcessing(engine)
  const gui = controls(cycle, engine)
  // A fixed study view is opt-in. Normal gameplay retains full camera ownership.
  const views: Record<string, number[]> = {
    tree_close: [-54, 1.57, 34.5, 0.83, 0.59],
    grass_close: [-36, 1.57, -95, 1.3, -0.61],
    library_material: [1, 1.57, -42, 3.14159, 0.29],
    roadside: [-131, 1.77, 8, 3.01, 0.055],
    surroundings: [-376, 1.57, 36, 1.58, 0.09],
    platform_walk: [-149, 6.22, 82, -1.37, 0],
    night_lights: [-253, 1.57, 150, 0.24, 0.27],
    lake_reflection: [-57.4, 1.75, 42, 1.07, -0.065],
    lake_sunset: [-57.4, 1.75, 42, 0.97, 0.04],
    lake_night: [-57.4, 1.75, 42, 1.27, 0.01],
    library: [0, 1.57, -94, 3.141593, 0.45],
    lake: [-57.4, 1.75, 42, 0.97, 0.13],
    platform: [-147.4, 6.22, 81, -1.04, 0.27],
    overview: [86.5, 542, 428.5, 0.1316, -0.921],
  }
  const query = new URLSearchParams(location.search)
  const study = query.get('study') ?? ''
  const view = Object.hasOwn(views, study) ? views[study] : undefined
  const hour = Number(query.get('hour'))
  if (view && query.has('hour') && Number.isFinite(hour)) {
    cycle.setHour(hour)
    cycle.params.paused = true
  }
  return {
    options: cycle.params,
    applyQuality(quality) {
      Object.assign(cycle.params, levels[quality], { quality })
    },
    debug: gui.show,
    getHour: cycle.getHour,
    setHour(hour) {
      cycle.setHour(hour)
      cycle.params.paused = true
    },
    update(dt) {
      if (view) {
        engine.camera.position.set(view[0], view[1], view[2])
        engine.camera.rotation.set(view[4], view[3], 0, 'YXZ')
      }
      cycle.update(dt)
      orbit.update(cycle.getHour())
      air.update(cycle)
      lights.update(cycle, orbit)
      sky.update(dt)
      night.update(cycle)
      finishes.update()
      district?.update()
      plants?.update(dt)
      surfaces.update(dt)
    },
    render() {
      post.render(cycle, surfaces.draw)
      gui.update()
    },
    dispose() {
      finishes.dispose()
      district?.dispose()
      plants?.dispose()
      gui.dispose()
      post.dispose()
      night.dispose()
      surfaces.dispose()
      lights.dispose()
      sky.dispose()
      air.dispose()
    },
  }
}
