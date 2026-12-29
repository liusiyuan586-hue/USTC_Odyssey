# 本地开发

安装 Node.js 24（含 npm）、Git，确认 node -v、npm -v、git --version。在根目录 npm ci，开发期间不依赖外部 CDN。依赖版本由 package-lock.json 锁定。使用 npm run format 前注意检查工作区，避免格式化他人进行中的文件。

- npm run dev 加载真实模块。npm run dev:world、dev:rendering、dev:gameplay 分别使用 5174、5175、5176 端口，各开一个终端。Ctrl+C 停止。访问根路径或同名 HTML。
- A 打开俯视和线框，核对网格与碰撞盒。B 调整时间并观察帧率和窗灯。C 从测试场向前穿过黄色标记，撞墙后重置，右侧有阶梯。
- npm run typecheck、npm run lint、npm run test 可单独执行。npm run build 检查类型并构建全部页面，npm run check 串行执行 lint、测试和构建。独立开发只要求对应页面可用，完整检查需所有模块齐全。
- GLSL 用 `import shader from './sky.frag.glsl?raw'`。public 下资源用 import.meta.env.BASE_URL 拼接相对路径，路径大小写一致。
- 端口占用时先停止旧进程，开发服启用 strictPort。WebGL 2 初始化失败时检查硬件加速和驱动。鼠标未锁定时先按 Esc 再点击画布。缓存异常时用 npm run dev -- --force。不要双击 dist 中的 HTML。
- src/shared/config.ts 的 quality 选择 low、medium、high，对应像素比上限 1、1.5、2 和阴影尺寸 512、1024、2048。正式模式由 Vite 置 dev 为 false；保留课程演示 F1。
