# 架构

```mermaid
flowchart TD
  main[main.ts] --> launch[core / launch]
  launch --> E[Engine]
  main --> A[World]
  main --> B[Rendering]
  main --> C[Gameplay]
  A -->|WorldData| B
  A -->|WorldData| C
  B -->|TimeControl| C
  E -->|EngineContext| B
  E -->|EngineContext| C
  W[world.html] --> A
  R[rendering.html] --> B
  G[gameplay.html] --> C
  M[shared / mocks] --> R
  M --> G
```

箭头包含调用与运行时数据流。只有 main 组合三个业务模块，各模块不导入彼此的实现。shared 只公开类型、常量与配置，模拟数据单独导入。sandbox/tools 提供观察器、辅助线、基础光照和读数。Vite 以 mode 区分开发入口和缓存，四页共用构建配置。

1. launch 建立 Engine，检测 WebGL 2，创建唯一场景、透视相机、渲染器和动画调度器，监听尺寸与页面可见性。
2. 初始化函数异步获取世界，将根节点加入场景，依次构造环境、游戏并登记销毁回调。环境可以读写窗户发光属性。
3. 每帧由 Engine 传入秒数，依次调用 gameplay.update、environment.update、environment.render。当前时间由用户设置。B 可在 update 增加自动推进。
4. pause 停止调度，resume 重置时间基准。标签隐藏时暂停调度，恢复首帧 dt 为零。手动暂停状态独立保留。
5. 离页（进入往返缓存除外）、入口热替换或帧异常时逆序清理游戏、环境、世界和引擎。错误显示在页面并写入控制台。不要在模块内建立第二个主循环。
