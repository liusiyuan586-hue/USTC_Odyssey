import {
  Box3,
  BoxGeometry,
  Group,
  InstancedMesh,
  Mesh,
  MeshStandardMaterial,
  Vector3,
  type Material,
  type Object3D,
} from 'three'
import { SPACE, type WorldData } from './index'
export function release(root: Object3D) {
  const materials = new Set<Material>()
  root.traverse((m) => {
    if (m instanceof Mesh) {
      m.geometry.dispose()
      if (m instanceof InstancedMesh) m.dispose()
      for (const mat of [m.material].flat()) materials.add(mat)
    }
  })
  materials.forEach((m) => m.dispose())
  root.removeFromParent()
}
export function emptyWorld(z: number): WorldData {
  const root = new Group()
  return {
    root,
    spawnPoint: new Vector3(0, SPACE.ground, z),
    colliders: [],
    landmarks: [],
    vegetationZones: [],
    streetLights: [],
    windowMaterials: [],
    getGroundHeight: () => SPACE.ground,
    dispose: () => release(root),
  }
}
export function box(
  root: Group,
  color: number | MeshStandardMaterial,
  w: number,
  h: number,
  d: number,
  x: number,
  y: number,
  z: number,
) {
  const m = new Mesh(
    new BoxGeometry(w, h, d),
    typeof color === 'number' ? new MeshStandardMaterial({ color }) : color,
  )
  m.position.set(x, y, z)
  m.castShadow = h > 0.1
  m.receiveShadow = true
  root.add(m)
  return m
}
export function lamp(world: WorldData, x: number, z: number) {
  box(world.root, 0x304653, 0.11, 4, 0.11, x, 2, z)
  box(world.root, 0x344851, 0.62, 0.09, 0.62, x, 4.35, z)
  box(
    world.root,
    new MeshStandardMaterial({ color: 0xffedbd, emissive: 0xffdb91, emissiveIntensity: 0.6 }),
    0.38,
    0.36,
    0.38,
    x,
    4.13,
    z,
  )
  world.streetLights.push(new Vector3(x, 4.13, z))
}
export function zone(x: number, z: number, w: number, d: number, seed: number) {
  return {
    bounds: new Box3(
      new Vector3(x - w / 2, SPACE.ground, z - d / 2),
      new Vector3(x + w / 2, SPACE.ground, z + d / 2),
    ),
    seed,
    density: 0.12,
    type: 'grass',
  }
}
