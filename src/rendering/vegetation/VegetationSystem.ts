import {
  Mesh,
  Group,
  InstancedMesh,
  MeshLambertMaterial,
  MeshDepthMaterial,
  RGBADepthPacking,
  DoubleSide,
  Vector3,
  Vector2,
  Matrix4,
  Color,
  type Material,
} from 'three'
import type { Context } from '../../shared'
import type { DayNightCycle } from '../DayNightCycle'
import { random, treeLevel, windAxis } from '../quality'
import { leafMap, plant } from './TreeFactory'
import { shore } from '../water/Shore'
import lawns from './lawns.json?raw'
export function vegetation({ world, engine: { scene, camera } }: Context, cycle: DayNightCycle) {
  if (!world.collisionRoot) return
  const p = cycle.params,
    group = new Group(),
    map = leafMap(),
    originals: Mesh[] = []
  world.root.traverse((o) => {
    if (o instanceof Mesh && o.name.startsWith('Trees_')) {
      originals.push(o)
      o.visible = false
    }
  })
  scene.add(group)
  const u = { breeze: { value: new Vector2() }, gust: { value: 0 }, tick: { value: 0 } }
  function wind(m: Material, grass = false) {
    m.customProgramCacheKey = () => (grass ? 'meadow' : 'canopy')
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, u)
      s.vertexShader =
        'uniform vec2 breeze;uniform float gust,tick;\n' +
        s.vertexShader.replace(
          '#include <project_vertex>',
          `
 vec4 mvPosition=modelMatrix*instanceMatrix*vec4(transformed,1.);
 float phase=dot(mvPosition.xz,vec2(.43,.16));
 float swing=sin(phase+tick*1.75)+gust*sin(phase*.37+tick*.65)+.23*sin(tick*4.+phase*3.+position.y);
 ${grass ? 'mvPosition.y=mix(instanceMatrix[3].y,mvPosition.y,1.-smoothstep(18.,32.,distance(cameraPosition,mvPosition.xyz)));' : ''}
 mvPosition.xz+=breeze*swing*${grass ? 'position.y*.24' : 'position.y*position.y*.0018'};
 mvPosition=viewMatrix*mvPosition;
 gl_Position=projectionMatrix*mvPosition;`,
        )
    }
  }
  const material = new MeshLambertMaterial({
    side: DoubleSide,
    map,
    alphaTest: 0.32,
    vertexColors: true,
  })
  const depth = new MeshDepthMaterial({
    depthPacking: RGBADepthPacking,
    map,
    alphaTest: 0.32,
    side: DoubleSide,
  })
  const blades = new MeshLambertMaterial({ side: DoubleSide, vertexColors: true })
  wind(material)
  wind(depth)
  wind(blades, true)
  const trees = world.vegetationZones
    .filter((v) => v.type === 'existing-tree')
    .map(({ bounds, seed }) => {
      const pos = bounds.getCenter(new Vector3()),
        r = random(seed * 3957),
        tall = seed % 2 === 0
      const w = (tall ? 0.8 : 1.08) * (0.8 + r() * 0.36)
      const matrix = new Matrix4()
        .makeRotationY(r() * 6.28)
        .scale(new Vector3(w, (tall ? 1.21 : 1) * (0.82 + r() * 0.32), w))
        .setPosition(pos)
      return {
        pos,
        matrix,
        level: -1,
        variant: seed % 3,
        tint: new Color().setHSL(0.13 + r() * 0.17, 0.23, 0.79 + r() * 0.18),
      }
    })
  const batches = Array.from({ length: 12 }, (_, i) => {
    const mesh = new InstancedMesh(plant(i % 3, Math.floor(i / 3)), material, 1000)
    mesh.count = 0
    mesh.castShadow = i < 6
    mesh.customDepthMaterial = depth
    mesh.receiveShadow = true
    group.add(mesh)
    return mesh
  })
  const turf = new InstancedMesh(plant(0, 0, true), blades, 16000)
  turf.receiveShadow = true
  group.add(turf)
  const patches = new Map<number, number[]>()
  const key = (x: number, z: number) => x * 10000 + z
  const matrix = new Matrix4(),
    scale = new Vector3(),
    tint = new Color()
  for (const [z, x, end] of JSON.parse(lawns) as number[][])
    for (let i = x; i < end; i++) {
      const X = i / 2 + 0.25,
        Z = z / 2 + 0.25
      if (Math.abs(X) < 12 && Z < -29 && Z > -215) continue
      const k = key(Math.floor(X / 8), Math.floor(Z / 8))
      let bucket = patches.get(k)
      if (!bucket) {
        bucket = []
        patches.set(k, bucket)
      }
      bucket.push(X, Z)
      const r = random((i * 137 + z * 4711) ^ 12345)
      if (r() < 0.00086 && Math.abs(X) > 18) {
        const shrub = batches[9 + Math.floor(r() * 3)]
        if (shrub.count >= 997) continue
        for (let j = 0; j < 3; j++) {
          const w = 0.11 + r() * 0.087
          shrub.setMatrixAt(
            shrub.count++,
            matrix
              .makeRotationY(r() * 6)
              .scale(scale.set(w, 0.115 + r() * 0.095, w))
              .setPosition(X + j * 0.15, -0.26, Z),
          )
        }
      }
    }
  const reeds = new InstancedMesh(turf.geometry, blades, 1600)
  reeds.count = 0
  const bank = shore(),
    rr = random(239)
  for (const [x, z] of bank.points) {
    if (rr() > 0.042 || z < 0 || Math.abs(z - 64) < 8 || x > 0 || reeds.count > 1580) continue
    // The east-bank paving ends at x = -59 here. Keep the roots on its water side.
    const eastLip = x === -59.75 && z === 38.25
    for (let i = 0; i < 12; i++) {
      reeds.setMatrixAt(
        reeds.count++,
        matrix
          .makeRotationY(rr() * 6.28)
          .scale(scale.set(1.1, 1.6 + rr() * 2.5, 1.1))
          .setPosition(
            x + (eastLip ? 0.45 : 0) + 0.42 * (rr() - 0.5),
            eastLip ? -0.045 : 0.02,
            z + (eastLip ? 1.55 : 0.42) * (rr() - 0.5),
          ),
      )
    }
  }
  bank.texture.dispose()
  group.add(reeds)
  const last = new Vector3(Infinity, 0, 0)
  let oldLod = 0,
    oldGrass = -1
  function scatter() {
    turf.count = 0
    const cx = Math.floor(last.x / 8),
      cz = Math.floor(last.z / 8)
    for (let x = cx - 4; x <= cx + 4; x++)
      for (let z = cz - 4; z <= cz + 4; z++) {
        const patch = patches.get(key(x, z))
        if (!patch) continue
        const r = random(key(x, z))
        for (let j = 0; j < patch.length; j += 2) {
          const X = patch[j],
            Z = patch[j + 1],
            d = (X - last.x) ** 2 + (Z - last.z) ** 2
          const density = (d < 200 ? 2.8 : d < 500 ? 1 : 0.28) * p.grassDensity
          const count = Math.floor(density + r())
          for (let i = 0; i < 3; i++) {
            const a = r(),
              b = r(),
              h = 0.58 + r() * 0.6,
              c = r()
            if (i >= count || d > 1024 || turf.count >= 16000) continue
            turf.setMatrixAt(
              turf.count,
              matrix
                .makeRotationY(a * 6.28)
                .scale(scale.set(1, h, 1))
                .setPosition(X + 0.38 * (a - 0.5), -0.09, Z + 0.38 * (b - 0.5)),
            )
            turf.setColorAt(turf.count++, tint.setScalar(0.7 + c * 0.55))
          }
        }
      }
    turf.instanceMatrix.needsUpdate = true
    if (turf.instanceColor) turf.instanceColor.needsUpdate = true
    turf.computeBoundingSphere()
  }
  return {
    grass: turf,
    update(dt: number) {
      const at = camera.position,
        aerial = at.y > 95
      if (!cycle.params.paused) u.tick.value += dt * p.velocity
      u.breeze.value.set(...windAxis(p.angle)).multiplyScalar(p.windOn ? p.amplitude : 0)
      u.gust.value = p.gust
      material.emissive.setRGB(0.013, 0.035, 0.029).multiplyScalar(0.38 + cycle.light.stars)
      blades.emissive.copy(material.emissive)
      reeds.visible = p.shrubs && !aerial
      turf.visible = p.grass && at.y < 14
      const lod = aerial ? 0 : p.detail ? p.lod : -p.lod
      for (let i = 0; i < 12; i++) batches[i].visible = i < 9 ? p.trees : p.shrubs && !aerial
      if (last.distanceToSquared(at) < 6 && oldLod === lod && oldGrass === p.grassDensity) return
      oldLod = lod
      oldGrass = p.grassDensity
      last.copy(at)
      for (let i = 0; i < 9; i++) batches[i].count = 0
      for (const t of trees) {
        const d = at.distanceTo(t.pos)
        if (!aerial && d > 380) continue
        t.level = aerial ? 2 : Math.max(p.detail ? 0 : 1, treeLevel(d, p.lod, t.level))
        const b = batches[t.level * 3 + t.variant]
        b.setMatrixAt(b.count, t.matrix)
        b.setColorAt(b.count++, t.tint)
      }
      for (let i = 0; i < 9; i++) {
        const b = batches[i]
        b.instanceMatrix.needsUpdate = true
        if (b.instanceColor) b.instanceColor.needsUpdate = true
        b.computeBoundingSphere()
      }
      if (at.y < 14) scatter()
    },
    dispose() {
      for (const o of originals) o.visible = true
      group.removeFromParent()
      for (const b of [...batches, turf]) {
        b.dispose()
        b.geometry.dispose()
      }
      reeds.dispose()
      material.dispose()
      depth.dispose()
      blades.dispose()
      map.dispose()
    },
  }
}
