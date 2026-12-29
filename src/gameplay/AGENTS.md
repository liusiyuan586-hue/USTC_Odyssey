# C · 交互与集成

在 feature/gameplay 上维护 src/gameplay、src/sandbox/gameplay.ts、tests/gameplay、public/ui。作为工程负责人另可维护 core、shared、main.ts、公共测试、沙盒工具和配置。公共调整需单独说明影响并同步各调用点。禁止修改其他成员模块、沙盒、测试与资产。不得覆盖未提交改动或擅改依赖。

职责与下一步工作见本目录 README。把控制器逐步拆入 player 与 camera，按实际入口校准碰撞，扩展地图、摄影和调试 UI。保留 TimeControl 注入，模拟时钟只更新读数。 对外保持 `createGameplay({ engine, world, environment }): Gameplay`。不引用其他业务模块内部文件，不启动额外动画循环。按根规范管理单位与资源。接口提案记录字段、用途、影响与时间，交 C 统一处理。

验收前执行 npm run dev:gameplay。验证转向、贴墙、上下台阶、失焦清键、地标进出、R、F1 与 Esc，再检查完整构建四页。 完成后执行 npm run check，附截图、复现步骤及未验证项。
