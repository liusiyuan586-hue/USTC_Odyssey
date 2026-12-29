# 校园场景 V6.3

`createCampus()` 从 public/assets/campus 并行加载视觉 GLB、碰撞 GLB、地标、灯头和树位；只读使用 Y-up 米制坐标，勿再旋转。旧白模保留为 `createBlockout()` 供小型单元测试。

`npm run dev:world` 在 5174 打开校园，拖动旋转，右键平移，滚轮缩放。可切换碰撞网格、线框、网格和俯视。完整游戏用 B 显示包围盒。

碰撞层用 Surfaces、Walls 和 Water 命名，必须保持世界坐标烘入顶点。surface.ts 初始化 6 米网格索引。位置与实际测试见 [审计报告](../../reports/model_audit.md)。修改导出器后复跑 npm run check 和 4–7 号机位。
