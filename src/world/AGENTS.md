# A · 校园场景

在 feature/world 上维护 src/world、src/sandbox/world.ts、tests/world、public/models、public/textures。禁止直接修改 core、shared、main.ts、沙盒公共工具和工程配置。禁止修改其他成员模块、沙盒、测试与资产。不得覆盖未提交改动或擅改依赖。

职责与下一步工作见本目录 README。先校准 data/layout.ts，再按实拍替换建筑生成器并同步更新碰撞盒、地标、植被区域、地面高度与灯位。保留独立窗材质。 对外保持 `createCampus(): Promise<WorldData>`。不引用其他业务模块内部文件，不启动额外动画循环。按根规范管理单位与资源。接口提案记录字段、用途、影响与时间，交 C 统一处理。

验收前执行 npm run dev:world。俯视核对原点、入口与主路，切换线框和碰撞盒，确保出生点可走、地标可达，固定种子区域不覆盖道路。 完成后执行 npm run check，附截图、复现步骤及未验证项。
