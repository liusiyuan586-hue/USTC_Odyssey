# 交互与集成

第五阶段完整游戏由 `createExperience` 负责输入、状态、视点和帧内调度。`journey.ts` 维护键表、地标和存档，`Lab.ts` 维护实验材质，`ui/Atlas.ts` 与 `ui/screens.ts` 负责地图和游戏界面。详见[验收报告](../../reports/game_v5.md)。

独立交互沙盒从 `src/gameplay/index.ts` 导入 `createGameplay({ engine, world, environment }): Gameplay`。参数、所有权和释放规则见[公共接口](../../docs/API.md)。

Gameplay.ts 连接指针锁定、输入、重力和地标，collision/move.ts 实现分步圆柱与轴对齐盒碰撞，ui/hud.ts 为临时界面。测试页使用 mockWorld 和 mockTime。

运行 `npm run dev:gameplay`，打开 http://localhost:5176/ 。验证转向、贴墙、上下台阶、失焦清键、地标进出、R、F1 与 Esc，再检查完整构建四页。

## 替换临时实现

把控制器逐步拆入 player 与 camera，按实际入口校准碰撞，扩展地图、摄影和调试 UI。保留 TimeControl 注入，模拟时钟只更新读数。 保持工厂签名和 dispose 语义，更新 tests/gameplay，用 npm run check 回归。
V6.3 完整游戏注入 blocked 与分层落脚高度。F 共用主摄像机切换 OrbitControls，4–7 切换观察点，C 查看三角碰撞层。
