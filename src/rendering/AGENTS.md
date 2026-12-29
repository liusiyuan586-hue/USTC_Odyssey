# B · 图形渲染

在 feature/rendering 上维护 src/rendering、src/sandbox/rendering.ts、tests/rendering、public/environment。禁止直接修改 core、shared、main.ts、沙盒公共工具和工程配置。禁止修改其他成员模块、沙盒、测试与资产。不得覆盖未提交改动或擅改依赖。

职责与下一步工作见本目录 README。用 lighting/presets.ts 校准时段，替换 shaders 中的天空程序。在 update 中扩展太阳、月亮、风动与实例植被，保留 render 作为唯一最终绘制入口。 对外保持 `createEnvironment({ engine, world }): Environment`。不引用其他业务模块内部文件，不启动额外动画循环。按根规范管理单位与资源。接口提案记录字段、用途、影响与时间，交 C 统一处理。

验收前执行 npm run dev:rendering。同机位切换 14、18、22 点，核对窗亮墙暗、阴影与雾，检查 FPS 和 GLSL 日志。销毁时恢复借用材质，不释放世界资源。 完成后执行 npm run check，附截图、复现步骤及未验证项。
