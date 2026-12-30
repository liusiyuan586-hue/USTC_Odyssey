# 科大纪行 · USTC Odyssey

在浏览器里漫游中国科学技术大学高新校区。你可以从图书教育中心出发，走过思佩桥，看永怀湖上的晚霞与楼群倒影，也可以切换到鸟瞰视角查看整座校园。本项目是计算机图形学课程作品，课程交付版为 **V1.0**。场景采用 V6.3 建模数据，尺寸未经实地测量。

![永怀湖实时主菜单](release/screenshots/02_main_menu.png)

[第五阶段验收与已知限制](reports/game_v5.md) · [界面图鉴](screenshots/game_v5/ui_comparison.png) · [图形学同机位对照](screenshots/game_v5/graphics_lab_comparison.png)

## 快速开始

推荐 Node.js 24、npm 11、Git 和支持 WebGL 2 的桌面浏览器。游戏所需的 GLB、地标、灯光和植被数据均在 `public/assets/campus/`，可直接运行，无需安装 Blender 或 Git LFS。

**直接体验**　离线压缩包随课程材料单独提供，仓库不含 ZIP。解压「科大纪行-离线运行版.zip」后双击「科大纪行.html」，建议使用新版 Edge 或 Chrome。无需启动服务器。

**源码开发**　在工程根目录运行以下命令。

```bash
npm ci
npm run dev
```

打开 [完整游戏](http://localhost:5173/)，选择「进入校园」，淡入图书教育中心后点击画面锁定鼠标。按 **5** 到思佩桥，按 **2** 切换到黄昏，再按 **P** 让时间、风和水波继续流动。默认 16:30 开始，12 分钟经过一个完整昼夜。Windows PowerShell 限制脚本时可用 `npm.cmd`。

| 操作                         | 按键                                  |
| ---------------------------- | ------------------------------------- |
| 移动、奔跑、转向             | WASD、Shift、鼠标                     |
| 暂停或返回、重置位置         | Esc、R                                |
| 切换第一人称和鸟瞰           | F，鸟瞰时拖动旋转、滚轮缩放、右键平移 |
| 图书馆、思佩桥、宿舍区、食堂 | 4、5、6、7                            |
| 午后、黄昏、夜间             | 1、2、3，选定时刻后暂停               |
| 暂停或继续时间               | P                                     |
| 环境调试、画质与参数保存     | F1                                    |
| 包围盒、碰撞网格、隐藏界面   | B、C、H                               |
| 地图、摄影、操作帮助         | M、V、/                               |
| 摄影机升降、观察、变焦       | E / Q、拖动、滚轮                     |
| 图形学实验与线框等七种模式   | F2                                    |

## 课程交付与复验

[技术报告](docs/final_technical_report.md) · [使用说明](release/科大纪行-使用说明.md) · [最终验收](release/科大纪行-最终验收报告.md)

- 成员、角色、游戏显示版本统一在 `src/gameplay/credits.ts`。npm 私有包元数据和依赖锁沿用开发工程。
- `npm run check`、`npm run build` 检查四页工程。执行 `node tools/offline.mjs` 生成 `dist/offline/科大纪行.html`。常规 build 会重建 dist，请最后执行离线构建。
- 可选的浏览器验收需要已安装 Edge，在工程根目录运行 `npm install --prefix .tools playwright-core@1.56.1`。运行 `node tools/offline.mjs node_modules/.odyssey/便携版` 后，执行 `node tools/final-accept.mjs node_modules/.odyssey/便携版/科大纪行.html` 和 `node tools/final-panel.mjs` 可重新生成验收图。请在副本中操作以保留原图。用 `node tools/final-fps.mjs` 测离线帧间隔。开发服务器在 5173 时运行 `node tools/final-walk.mjs` 进行五分钟漫游。运行游戏无需安装这些测试工具。

## 实机画面与技术特点

![图书馆、湖畔、食堂平台与校园鸟瞰四时段实机对照](screenshots/environment_v4/comparison.png)

- **真实尺度校园**。Three.js 加载分批实例化 GLB，独立碰撞网格支持桥梁、楼梯和上下层平台。
- **昼夜与大气**。自定义 GLSL 天空、分层云、星带、日月方向光与动态窗灯共享八组时间关键帧。
- **植被与风场**。保留 1,618 个树位，用程序化枝叶、GPU 实例化、距离分级和分块草地表现近景。
- **湖面与材质**。双层波纹、菲涅耳反射和限频镜像反射共同表现水面。铺装、砖缝和玻璃使用世界空间着色。
- **画质调节**。默认 Medium。集成显卡可切 Low 或关闭平面反射，High 适合录屏。外围楼群用于视觉延伸，探索范围以校园碰撞边界为准。

[植被特写](screenshots/environment_v4/vegetation_detail.png) · [湖面特写](screenshots/environment_v4/water_detail.png) · [材质特写](screenshots/environment_v4/materials_detail.png) · [同机位升级对比](screenshots/environment_v4/before_after.png)

## 开发、测试与构建

项目采用严格 TypeScript、Three.js、WebGL 2、GLSL、Vite、lil-gui、stats.js 和 Vitest。四个开发入口可在不同终端并行启动。

| 命令                    | 地址                   | 用途                 |
| ----------------------- | ---------------------- | -------------------- |
| `npm run dev`           | http://localhost:5173/ | 完整校园与漫游       |
| `npm run dev:world`     | http://localhost:5174/ | 场景工作台           |
| `npm run dev:rendering` | http://localhost:5175/ | 使用模拟场景调试光照 |
| `npm run dev:gameplay`  | http://localhost:5176/ | 交互与碰撞工作台     |

```bash
npm run check
npm run build
npm run preview
```

`check` 包含 ESLint、Vitest、类型检查和构建。单独执行 `build` 可重新生成 `dist/`。生产预览默认在 http://localhost:4173/ 。部署时用 HTTP 服务托管整个 `dist/`。可选的浏览器验收脚本另需 Edge 和安装在 `.tools/` 下的 playwright-core，详见验收报告。

## 项目文档

- [图形学算法与公式](docs/graphics_algorithms.md) · [第四阶段验收与性能记录](reports/environment_v4.md) · [渲染系统](src/rendering/README.md)
- [模型审计](reports/model_audit.md) · [离线导出流程](tools/README.md)（仅重建模型时需要外部原版 Blender 工程）
- [开发指南](docs/DEVELOPMENT.md) · [架构](docs/ARCHITECTURE.md) · [接口](docs/API.md) · [坐标](docs/COORDINATES.md) · [美术](docs/ART_DIRECTION.md)
- [协作方案](科大纪行-三人协作开发方案.md) · [协作约定](AGENTS.md) · [分支](docs/GIT_WORKFLOW.md) · [任务](docs/TASKS.md) · [验收](docs/INTEGRATION.md) · [变更记录](docs/CHANGELOG.md)
