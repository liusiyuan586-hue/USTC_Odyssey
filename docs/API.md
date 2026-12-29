# 公共接口

下列定义对应 src/shared/types.ts。三维对象取自 three，业务模块只依赖共享协议和注入对象。

```ts
export interface EngineContext {
  scene: Scene
  camera: PerspectiveCamera
  renderer: WebGLRenderer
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
export interface Environment extends TimeControl {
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
```

## 调用示例

```ts
import { launch } from '../src/core'
import { createCampus } from '../src/world'
import { createEnvironment } from '../src/rendering'
import { createGameplay } from '../src/gameplay'

void launch(async (engine, own) => {
  const world = await createCampus()
  engine.scene.add(world.root)
  own(() => world.dispose())
  const environment = createEnvironment({ engine, world })
  own(() => environment.dispose())
  const gameplay = createGameplay({ engine, world, environment })
  own(() => gameplay.dispose())
  return (dt) => {
    gameplay.update(dt)
    environment.update(dt)
    environment.render()
  }
})
```

## 工厂与所有权

| 调用                                                            | 返回与约定                                                                                                                                |
| --------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| createCampus()                                                  | Promise&lt;WorldData&gt;。A 创建并释放根节点、网格、实例缓冲与材质。调用方负责挂载。                                                      |
| createEnvironment(context: Context)                             | Environment。B 创建并清理天空、灯光、阴影和雾，恢复借用的窗户发光值。render 无参数，完成当前帧绘制。                                      |
| createGameplay(options: Context & { environment: TimeControl }) | Gameplay。C 拥有输入监听、玩家脚底状态和 DOM，reset 重置位置、速度与视角。仅借用主相机和时间接口。                                        |
| launch(setup)                                                   | Promise&lt;void&gt;，启动调度后完成。setup 接收 Engine 和 own(cleanup)，返回 Promise&lt;(dt: number) =&gt; void&gt;，清理按登记逆序执行。 |

- root 保持单位变换。spawnPoint 只读使用，colliders 为世界空间轴对齐盒。V6.3 使用 collisionRoot 和 blocked 检测阻挡，colliders 为空。getGroundHeight 按当前脚底高度 feetY（默认 0）向下查询，允许向上 0.34 米台阶，无命中返回负无穷。调用者先检查 blocked。spawnView 使用弧度 yaw 和 pitch。旧沙盒可省略可选字段。已有树位用 existing-tree 区域标记，勿重复种植。
- landmarks 使用唯一 id，position 为脚底参考点，三维距离小于等于 radius 米触发。vegetationZones 用世界包围盒、整数种子及可选密度、类别描述；streetLights 为灯头位置。缺省集合为空数组。
- windowMaterials 只存窗材质。B 不销毁 A 的资源。使用引擎 textures 时通过 assets.texture(url: string) 取得 Promise&lt;Texture&gt;，同 URL 复用，由 AssetManager.dispose 统一释放。自行创建的纹理由创建者显式释放。
- 两个 update 接收秒。getHour 返回 [0,24) 浮点小时，setHour 接收有限数，跨日取模，非有限数抛 RangeError。dispose 后勿再调用模块。
- Engine.start(frame)、pause()、resume()、dispose() 仅由集成层调用。size 为 CSS 像素 width、height 与封顶后的 dpr。config 包含 space、player、camera、maxDelta、quality、profiles、dev。
- events.on(name, fn) 返回取消订阅函数，emit(name, data) 同步广播，clear() 清空。pause 载荷为暂停布尔值，resize 为 size，landmark 为当前地标 id 或 null。
- 测试可直接导入 shared/mocks/world 的 mockWorld(rendering=false): WorldData 和 mockTime(): TimeControl。接口变更时同步更新模拟数据、测试与本文。

## 第五阶段完整游戏接入

- 完整入口通过 createExperience({ engine, world, environment }) 获得 frame(dt) 和 dispose()。由 launch 注册帧函数与销毁回调。交互工作台仍使用 createGameplay 和 TimeControl 模拟对象。
- Environment 新增 options、applyQuality(level) 与 debug(show)。options 是环境持有的可变 DisplayOptions，涵盖画质、时间、曝光、后处理、阴影、反射、植被、风、雾、Fresnel 和 LOD。设置页同步修改，摄影和实验退出时按快照还原。切档必须调用 applyQuality 来同步内部配置。debug 控制已有 GUI 的可见性。
- EngineContext.setScale?(scale) 设置渲染比例并触发尺寸更新，设置页范围为 0.5 到 1。测试替身可以省略。全局快捷键表见 src/gameplay/journey.ts。游戏存档使用 odyssey5.settings 和 odyssey5.places。
