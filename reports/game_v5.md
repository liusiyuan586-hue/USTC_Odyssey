# 科大纪行 · 第五阶段体验版验收

本地分支 `feature/gameplay`。第四阶段基线为 `69381ff14bcf9f2b649c77131b31f7f72e00005d`，原工作树和暂存区干净。动工前已用 `git bundle` 保存 main 和 v0.4.0，复验为完整历史，含跟踪的运行资源。可在工程根目录执行 `git clone -b main .tools/v040-stable.bundle ../Odyssey-v4-restore` 恢复到独立目录。未覆盖主分支或推送远程。界面 V0.5 表示开发阶段，npm 版本及已有锁文件未变。

## 体验路线

运行 `npm ci`、`npm run dev`，访问 [完整游戏](http://localhost:5173/)。生产复验用 `npm run check`、`npm run build`、`npm run preview -- --port 4195 --strictPort`，访问 [生产预览](http://localhost:4195/)。

1. 主菜单选「进入校园」。淡入图书教育中心后点击画面，移动鼠标转向。第一次进入地标半径时自动收集。
2. 按 M，输入「思佩桥」，选中并快速前往。按 V，拖动构图，调到 18 时，点「保存 PNG」。退出后回到桥面。
3. F 查看全校，再按 F 返回。按 4、1、F2，从同一机位比较白模、线框、法线、深度、基础材质、光照与阴影和完整渲染。使用完整渲染演示环境开关。
4. Esc 退回探索，再按 Esc 暂停。可以更改设置、返回菜单或继续。浏览器解锁后需要再次点击画面。

| 按键或手势 | 用途 |
| --- | --- |
| WASD、左右 Shift | 移动、奔跑，摄影时平移、加速 |
| 点击画布、鼠标移动 | 锁定指针、转向 |
| Esc | 暂停、退回上层，鸟瞰返回地面 |
| F、R | 切换鸟瞰、重置出生点 |
| 鸟瞰拖动、右键拖动、滚轮 | 旋转、平移、缩放 |
| P、1 / 2 / 3 | 暂停或继续时间，预设 14 / 18 / 22 时并暂停 |
| 4 / 5 / 6 / 7 | 图书馆、思佩桥、宿舍、食堂原有机位 |
| M、拖动、滚轮 | 地图、平移、缩放，复位按钮还原全图 |
| V、Q / E、拖动、滚轮 | 摄影、下降 / 上升、观察、调整 FOV |
| H、/ | 隐藏或显示 HUD 与摄影界面、打开操作帮助 |
| F1、F2 | 开发者面板、图形学实验，重复按键或 Esc 退出 |
| B、C | 校园包围盒、碰撞网格 |

输入框、滑块与选择器聚焦期间普通游戏快捷键停用。可按 Esc 返回，或点击画布再操作。原线框快捷键 V 改为摄影，线框移至 F2。

## 实现与变更范围

- `index.html`、`src/main.ts`、`src/core/{App,Engine}.ts` 负责真实任务阶段、原 GLB 进度、失败重试和渲染比例。文本百分比沿用两项 GLB 各自传输比例的均值，细线标记初始化阶段。验收人为延后一次响应以捕获加载画面。单独中断一次 GLB 请求，点击重试后成功进入游戏。
- `src/gameplay/{index,Experience,journey}.ts` 管理 loading → menu → enter → explore，overview 接管轨道控制，map、photo、pause、settings、about、help、debug、lab 使用返回栈。模式切换清键、交还指针、清除拖动并调整相机控制权。失锁触发暂停并防止 Esc 连退。复用一个引擎、场景和主循环。地图跳过三维帧，暂停和设置下环境步长为零。摄影与实验退出时恢复快照和原辅助线。旧 Gameplay 保留给模拟工作台。
- `src/gameplay/ui/{screens,Atlas}.ts`、`src/styles/game.css`、`src/gameplay/credits.ts` 提供宋体标题、线性 SVG、菜单、HUD、图鉴、摄影、暂停、帮助、关于和设置。成员姓名待填，作品非学校官方平台。对比三个真实机位后选第 2 个，约 (−52, 2.25, 48)，FOV 55°。夕阳位于标题右侧，湖面保留完整反光带。时刻固定 18 时，更新时暂停时钟推进并保留动画步长，叠加轻微机位运动。入场采用 1.8 秒淡出淡入，在遮挡时切换到安全位置，视点高 1.65 米。截图复核后加强标题下方对比度、调整地图标签、摄影构图线和面板间距。暂停页保留原场景景深感。
- `src/shared/types.ts`、`src/rendering/{Environment,Controls}.ts` 暴露已有画质、调试界面和环境选项。设置页支持三档、比例、抗锯齿、Bloom、阴影、反射、草地密度、灵敏度、视场、反转、准星和时间控制。存档使用同源 localStorage 的 odyssey5.settings 与 odyssey5.places。支持默认值恢复和二次确认清空收集。未改原 GLB、碰撞数据、建筑材质、植被、天空、水面和昼夜算法。
- 摄影复用主相机，仅移动镜头，保留脚底位置。截图在渲染后对画布调用 toBlob，高清临时切到 1920×1080 并恢复尺寸。界面、九宫格、包围盒与碰撞网格不入镜。
- 同步 `README.md`、`docs/API.md`、`src/gameplay/README.md`，新增测试、浏览器复验工具及下述资源。

## 地图与通行

`public/ui/campus.png` 为原校园正交俯视实拍，2775×1695。镜头从 (32.5,700,20.5) 向下，北方为 −Z，东方为 +X。米制坐标投影到左上原点的像素位置为 `u=(x+430)/925, v=(z+262)/565, px=2775u, py=1695v`。朝向箭头旋转 −yaw。底图和标记共用平移缩放。地图打开时玩家静止，每次打开读取最新位置。建筑标注指向目标，桥标注指向桥面，收集点设在可到达的观察位置。

八个地点为图书教育中心、永怀湖、思佩桥、信智大楼、体育馆、学生食堂、田径场、师生活动中心。每次传送检查当前层高与预设脚底差小于 0.12 米，并查询阻挡。文字只描述模型可见景物。搜索范围为这八个地标。

复用第四阶段分步移动检测，结果见 [路线记录](game_v5_walk.json)。

- 思佩桥东西两端、食堂下层与二层各 5 米、九章路、体育馆南侧、西门、北门和 X=−54 湖岸绕行均到达。双旋梯 56 级另有单测。图书馆正门在立面前停止，符合预期。
- X=−211 从 Z=−61 向南走 46.5 米后停于 −14.5。对可见模型从 (−211,1,−16) 朝 +Z 射线检查，在 Z≈−14.10 命中蓝黑龙骨，后方还有铝材和玻璃。该线确有实体立面，保留碰撞。未证明从此处直穿可达生活区。
- 从 (−57.4,42) 斜向湖岸的直线在约 (−56.61,32.78) 停止，距目标 2.78 米。建议沿 X=−54 通行。已验证的落点与路线不能覆盖所有树木和墙角。
- 22 时宿舍树下实拍仍能辨认道路和窗灯，局部树冠与草地较暗。保留第四阶段光照。

## 图形学实验

`src/gameplay/Lab.ts` 用独立材质和 scene.overrideMaterial 绘制白模、线框、视图空间法线、深度及漫反射光影。基础材质按原材质缓存无光照版本，切换时恢复引用。完整渲染回到既有后处理。法线使用 MeshNormalMaterial 映射到 RGB。深度着色器处理实例矩阵，从窗口深度 z、近面 n 和远面 f 还原透视轴向距离 `d=n*f/(f-z*(f-n))`，正交使用 `n+(f-n)*z`。归一化后放大 2.35 倍并截断，近白远蓝。正交演示临时替换投影及逆矩阵，绘制后恢复。

实验提供植被、风、反射、Fresnel、雾、Bloom、LOD 和投影控制，显示 FPS、调用、三角形、相机位置、FOV。线框按线段提交，三角形计数可为 0。调试材质不复现全部风动、透明裁切和后处理，基础材质只替换可读取基色的单材质网格。正交演示关闭天空与平面反射。五张对照在同一图书馆机位、65°、14 时、1600×900 下切换，动态植被相位可能不同。

## 实测

- ESLint、严格类型、Vitest 7 文件共 28 项、生产构建均通过。新增 `tests/gameplay/journey.test.ts` 覆盖状态栈、地图、发现去重、设置恢复与损坏降级、真实 collision.glb 八处落点。构建提示 geometry 分块 557.96 kB，尚未拆分。
- [Edge 生产验收](game_v5_browser.json) 走完加载、进入、锁鼠行走、地图缩放拖动复位、搜索传送、发现桥、黄昏摄影、两种 PNG 下载、鸟瞰往返、七种实验与正交、F1、暂停、切档、菜单再进入。普通与高清 PNG 文件头为 1600×900、1920×1080。全部八处已发现，二次确认后存档清空。单独验证失锁暂停。
- 1280×720、1366×768、1600×900、1920×1080 各抽查地图、摄影、实验、暂停、设置、主菜单。24 组检查中所选控件无越界，地图标签与编号无重叠。生产主页面反复切换仅请求两项 GLB 各一次，后续独立工作台重新加载资源。三个工作台均启动。正常流程无控制台或页面错误。
- 复现工具沿用本机 Edge 和 .tools 下的 playwright-core。生产预览运行时依次执行 `node tools/game-v5-accept.mjs`、`node tools/game-v5-panel.mjs`。开发服务在 5173 时单独执行 `node tools/game-v5-performance.mjs`。性能探针仅注入测试浏览器的开发响应，未打入生产包。

### 中档性能

[原始帧记录](game_v5_performance.json) 来自 Edge 无头浏览器、Intel UHD 730、ANGLE D3D11、1920×1080。开发版帧末采样，常规点约 3.2 秒，行走 10 秒，48 倍速 6 秒。与第四阶段的路径、时长和时刻不完全一致，尤其原行走约 60 秒。下表仅用于短测对照。

| 场景 | 第四阶段 FPS | 本次 FPS | P99 帧间隔 ms | 平均调用 | 平均三角形 |
| --- | ---: | ---: | ---: | ---: | ---: |
| 主菜单 | — | 57.93 | 36.2 | 196 | 990861 |
| 图书馆午后 | 53.26 | 56.14 | 19.0 | 271 | 1285523 |
| 湖区黄昏 | 59.99 | 59.99 | 17.8 | 179 | 766969 |
| 湖区夜间 | 60.02 | 60.03 | 18.2 | 179 | 766969 |
| 鸟瞰 | 51.39 | 53.68 | 19.8 | 356 | 1399251 |
| 连续行走 | 47.04 | 50.73 | 24.7 | 263 | 1278755 |
| 湖区 48 倍速含反射 | — | 53.09 | 32.2 | 312 | 1554312 |

摄影前后相机坐标、四元数、暂停标记一致，FOV 65→63→65，曝光 1→1.8→1，时刻 22→7→22。四轮地图、摄影、暂停、高低中切档、菜单再进入后，同机位均为 366 个几何体、11 张纹理和 70 个程序。未观察到持续增长，未做长时间显存分析。加速昼夜时反射开销和帧间隔波动较大，答辩建议保持中档常速。未覆盖其他浏览器、移动端及全部环境开关组合。摄影自由镜头不做建筑避障。没有加入额外的剧情或联网系统。

## 截图索引

- [01_loading.png](../screenshots/game_v5/01_loading.png)
- [02_main_menu.png](../screenshots/game_v5/02_main_menu.png)
- [03_exploration.png](../screenshots/game_v5/03_exploration.png)
- [04_campus_overview.png](../screenshots/game_v5/04_campus_overview.png)
- [05_campus_map.png](../screenshots/game_v5/05_campus_map.png)
- [06_landmark_discovery.png](../screenshots/game_v5/06_landmark_discovery.png)
- [07_photo_mode.png](../screenshots/game_v5/07_photo_mode.png)
- [08_pause.png](../screenshots/game_v5/08_pause.png)
- [09_settings.png](../screenshots/game_v5/09_settings.png)
- [10_about.png](../screenshots/game_v5/10_about.png)
- [11_white_model.png](../screenshots/game_v5/11_white_model.png)
- [12_wireframe.png](../screenshots/game_v5/12_wireframe.png)
- [13_normals.png](../screenshots/game_v5/13_normals.png)
- [14_depth.png](../screenshots/game_v5/14_depth.png)
- [15_final_render.png](../screenshots/game_v5/15_final_render.png)
- [candidate_1.png](../screenshots/game_v5/candidate_1.png)
- [candidate_2.png](../screenshots/game_v5/candidate_2.png)
- [candidate_3.png](../screenshots/game_v5/candidate_3.png)
- [graphics_lab_comparison.png](../screenshots/game_v5/graphics_lab_comparison.png)
- [ui_comparison.png](../screenshots/game_v5/ui_comparison.png)
