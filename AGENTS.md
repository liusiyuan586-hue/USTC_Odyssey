# 科大纪行协作约定

中科大高新校区第一人称图形学课程项目，使用原生严格 TypeScript、Three.js、WebGL 2、GLSL、Vite、lil-gui、stats.js 和 Vitest。开始前读根目录协作方案、docs/API.md 与所属模块 AGENTS.md，核对 git status 和分支。

| 角色             | 所有权                                                                               | 分支及命令                               |
| ---------------- | ------------------------------------------------------------------------------------ | ---------------------------------------- |
| A 校园与空间数据 | src/world、public/models、public/textures                                            | feature/world，npm run dev:world         |
| B 光照与环境     | src/rendering、public/environment                                                    | feature/rendering，npm run dev:rendering |
| C 交互与集成     | src/gameplay、public/ui、src/core、src/shared、src/main.ts、公共配置、文档与公共测试 | feature/gameplay，npm run dev:gameplay   |

每人还维护 src/sandbox 下自己的同名 .ts 和 tests 下同名目录。公共沙盒工具由 C 维护。禁止覆盖其他人未提交的修改、无关重构、未经协调修改公共依赖或锁文件。接口变更写明字段、用途、影响与需要时间，交 C 统一维护并同步模拟数据、调用点、测试、文档。

右手系，东 +X、上 +Y、南 +Z，图书教育中心地面中心为原点。米、秒、弧度，FOV 用度，时间用 [0,24) 小时，出生点取脚底。参数读取 shared。业务模块间只用注入的接口，不得跨目录引用内部实现。只允许一个主循环、渲染器、场景和主相机。遵循 ESLint、Prettier 和严格类型，避免 any、每帧分配及本机绝对路径。重复对象优先实例化，谁创建谁清理，释放监听、DOM、GPU 资源。

从 main 建分支，小步提交，同步 origin/main 后发 PR，由 C 逐一合并，C 的变更交 A 或 B 复核。完成后运行所属沙盒、npm run dev 和 npm run check，报告修改范围、结果、未验证内容与截图。禁止未经用户授权远程推送。
