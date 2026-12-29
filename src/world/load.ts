import { Box3, Mesh, MeshBasicMaterial, MeshStandardMaterial, Vector3 } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { release } from '../shared/geometry'
import type { Landmark, WorldData } from '../shared'
import { surface } from './surface'

export async function loadCampus(): Promise<WorldData> {
  const base = import.meta.env.BASE_URL + 'assets/campus/'
  const progress = document.createElement('div')
  progress.className = 'hint'
  progress.textContent = '正在加载高新校区…'
  document.body.append(progress)
  const loader = new GLTFLoader()
  const pct = [0, 0]
  const load = (name: string, i: number) =>
    loader.loadAsync(base + name + '.glb', (e) => {
      pct[i] = e.total ? e.loaded / e.total : 0
      progress.textContent = '正在加载高新校区 · ' + Math.floor((pct[0] + pct[1]) * 50) + '%'
    })
  async function data<T>(file: string): Promise<T> {
    const res = await fetch(base + file + '.json')
    if (!res.ok) throw Error(file + ' ' + res.status)
    return res.json()
  }
  try {
    const [visual, physics, sites, lights, trees] = await Promise.all([
      load('campus', 0),
      load('collision', 1),
      data<(Omit<Landmark, 'position'> & { position: number[] })[]>('landmarks'),
      data<number[][]>('lights'),
      data<number[][]>('vegetation'),
    ])
    const root = visual.scene,
      collisionRoot = physics.scene
    const windows = new Set<MeshStandardMaterial>()
    root.traverse((o) => {
      if (!(o instanceof Mesh)) return
      o.castShadow = !/^(Water|Roads|Terrain|Grass)/.test(o.name)
      o.receiveShadow = true
      if (o.name.startsWith('Windows') && o.material instanceof MeshStandardMaterial)
        windows.add(o.material)
    })
    collisionRoot.traverse((o) => {
      if (o instanceof Mesh) {
        o.material.dispose()
        o.material = new MeshBasicMaterial({
          color: o.name === 'Walls' ? 0xff8844 : 0x26efe4,
          wireframe: true,
          transparent: true,
          opacity: 0.54,
          depthWrite: false,
        })
      }
    })
    collisionRoot.visible = false
    const landmarks = sites.map((s) => ({ ...s, position: new Vector3().fromArray(s.position) }))
    const spawnView = landmarks[0]
    return {
      root,
      collisionRoot,
      landmarks,
      spawnView,
      spawnPoint: spawnView.position.clone(),
      streetLights: lights.map((p) => new Vector3().fromArray(p)),
      windowMaterials: [...windows],
      colliders: [],
      vegetationZones: trees.map((p, i) => ({
        bounds: new Box3().setFromCenterAndSize(new Vector3().fromArray(p), new Vector3(1, 0, 1)),
        seed: i,
        type: 'existing-tree',
      })),
      ...surface(collisionRoot),
      dispose() {
        release(root)
        release(collisionRoot)
      },
    }
  } finally {
    progress.remove()
  }
}
