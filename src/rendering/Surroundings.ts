import {
  BoxGeometry,
  Group,
  MeshLambertMaterial,
  Matrix4,
  Vector3,
  Color,
  InstancedMesh,
} from 'three'
import type { EngineContext } from '../shared'
import type { DayNightCycle } from './DayNightCycle'
import { random } from './quality'
import { plant, leafMap } from './vegetation/TreeFactory'
export function surroundings({ scene, camera }: EngineContext, cycle: DayNightCycle) {
  const root = new Group(),
    r = random(830),
    box = new BoxGeometry(),
    m = new Matrix4(),
    scale = new Vector3(),
    color = new Color()
  scene.add(root)
  const level = { value: 0 }
  const wall = new MeshLambertMaterial()
  wall.onBeforeCompile = (s) => {
    s.uniforms.illumination = level
    s.vertexShader =
      'varying vec3 district;\n' +
      s.vertexShader.replace(
        '#include <project_vertex>',
        '#include <project_vertex>\ndistrict=(instanceMatrix*vec4(position,1.)).xyz;',
      )
    s.fragmentShader =
      'varying vec3 district;uniform float illumination;\n' +
      s.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
 vec2 cell=vec2((district.x+district.z)/3.,district.y/3.3);
 vec2 edge=abs(fract(cell)-.5);
 float windowMask=(1.-smoothstep(.21,.26,max(edge.x,edge.y)))*(1.-smoothstep(.22,.49,fwidth(cell.x)));
 float lamp=step(.74,fract(sin(dot(floor(cell),vec2(1.32,5.74)))*927.));
 outgoingLight=mix(outgoingLight,outgoingLight*.5+illumination*lamp*vec3(.91,.6,.28),windowMask);
 #include <opaque_fragment>`,
      )
  }
  const ground = new MeshLambertMaterial(),
    map = leafMap(),
    green = new MeshLambertMaterial({ map, alphaTest: 0.32, side: 2, vertexColors: true })
  const streets = new InstancedMesh(box, ground, 150),
    blocks = new InstancedMesh(box, wall, 300),
    far = new InstancedMesh(box, wall, 300),
    row = new InstancedMesh(plant(0, 2), green, 500)
  const meshes = [streets, blocks, far, row]
  for (const b of meshes) {
    b.count = 0
    root.add(b)
  }
  function add(
    b: InstancedMesh,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    c: number,
  ) {
    b.setMatrixAt(b.count, m.makeScale(w, h, d).setPosition(x, y, z))
    b.setColorAt(b.count++, color.setHex(c))
  }
  add(streets, 32, -1.02, 20, 2600, 1, 2200, 0x82936c)
  for (const north of [true, false])
    for (const sign of [-1, 1]) {
      const half = north ? 462 : 282,
        edge = north ? 283 : 463
      function strip(off: number, w: number, h: number, c: number) {
        add(
          streets,
          32.5 + (north ? 0 : sign * (edge + off)),
          h - 0.6,
          20.5 + (north ? sign * (edge + off) : 0),
          north ? half * 2 : w,
          1,
          north ? w : half * 2,
          c,
        )
      }
      strip(3, 6, 0.33, 0xb7b1a0)
      strip(15, 18, 0.22, 0x616570)
      strip(27, 6, 0.32, 0xb7b1a0)
      for (let i = -half + 6; i < half; i += 10) {
        const off = sign * (edge + 3)
        row.setMatrixAt(
          row.count++,
          m
            .makeRotationY(r() * 6)
            .scale(scale.set(0.81, 0.85 + r() * 0.46, 0.81))
            .setPosition(32.5 + (north ? i : off), -0.24, 20.5 + (north ? off : i)),
        )
      }
      for (let k = 0; k < 3; k++)
        for (let i = -half; i < half; i += 29 + r() * 22) {
          const off = sign * (edge + 58 + k * 84 + r() * 30),
            h = 12 + r() * (34 + k * 24)
          add(
            k === 2 ? far : blocks,
            32.5 + (north ? i : off),
            h / 2 - 0.48,
            20.5 + (north ? off : i),
            17 + r() * 20,
            h,
            18 + r() * 15,
            [0xc4c2bc, 0xa0b0b8, 0xc0aa93, 0x96a5b0][Math.floor(r() * 4)],
          )
        }
    }
  return {
    update() {
      const p = cycle.params
      root.visible = p.outside && camera.position.y < 95
      blocks.visible = p.city
      far.visible = p.distant && p.quality !== 'low'
      level.value = p.windows ? cycle.light.lit : 0
    },
    dispose() {
      root.removeFromParent()
      for (const b of meshes) b.dispose()
      row.geometry.dispose()
      box.dispose()
      wall.dispose()
      ground.dispose()
      map.dispose()
      green.dispose()
    },
  }
}
