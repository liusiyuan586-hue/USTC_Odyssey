# 校园实时环境

主游戏运行 `npm run dev`，渲染工作台运行 `npm run dev:rendering`。工作台用 mockWorld(true) 隔离验证，真实校区以主游戏为准。接口见[公共接口](../../docs/API.md)。

## 操作与复现

默认 16:30，每 720 秒一昼夜。P 暂停或继续，1、2、3 分别切到 14、18、22 点。手动设置小时会暂停，便于对比。F1 打开面板并释放鼠标，关闭后点画面重新锁定。Time 可切八个预设，调节 0.1 到 48 倍速。倍率只影响天文时间，云速独立调节。面板底部可保存、读取本机参数，或恢复默认。刷新不会自动读取存档。

普通游玩使用根路径。验收时用 `/?study=lake&hour=18` 锁定构图，study 可取 library、lake、platform、overview。按 H 隐藏 HUD，16:9、垂直视场 65°。去掉查询参数恢复自由相机。

## 接入与清理

- Environment.ts 保持 createEnvironment({ engine, world }) 工厂。主循环依次调用 update(dt)、render()。dispose 解绑、归还材质与渲染器状态。禁止在效果模块里另起循环。
- DayNightCycle.ts 和 lighting/presets.ts 以线性 RGB 和三次平滑权重插值 8 组光照、云雾、灯光与曝光参数。00:00 也是上一天的结束帧。
- SunMoonSystem.ts 为天空、湖光和 LightingSystem.ts 提供统一方向。主光在地平线交接时衰减至零，半球光保留背光细节。阴影尺寸取共享画质配置，移动约 8 米、方向变化或切换质量会刷新。相机高于 95 米时关闭近景投影。Atmosphere.ts 按高度降低指数雾密度并调节裁剪范围。
- SkySystem.ts 与 shaders/sky.frag.glsl 将天空、云和星带合并绘制。两层漂移噪声模拟云厚度与透光，星点和银河以方向采样。NightLights.ts 通过 windows.glsl 按世界坐标生成稳定窗格，西侧宿舍区提高亮灯概率。路灯按距离选最近三盏，另有一个图书馆入口光。SurfaceLight.ts 管理湖面着色和 water/Reflection.ts 的限频镜像。vegetation/VegetationSystem.ts 替换校园原树批次，并统一管理风场、草地、灌木与芦苇。
- PostProcessing.ts 将场景写入线性 R11G11B10F 缓冲，缺少浮点颜色支持时降为 RGBA8。blur.frag.glsl 在宽高各四分之一处分离模糊高光。grade.frag.glsl 做边缘平滑、可选深度遮蔽、曝光、饱和度、高光压缩、一次 sRGB 转换和抖动。
- Controls.ts 提供时间、天空、光照、大气、后处理、性能、画质、植被、风场、水面、材质和外围控制。src/sandbox/rendering.ts 同步工作台时钟。tests/rendering/time.test.ts 覆盖午夜、预设连续性、时速和日月方向。运行 `npm run check` 回归。

详见[第四阶段验收记录](../../reports/environment_v4.md)、[课程算法](../../docs/graphics_algorithms.md)和[第三阶段基线](../../reports/environment.md)。
