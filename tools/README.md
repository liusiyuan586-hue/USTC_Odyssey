# V6.3 离线流程

使用 Blender 5.3 自带 Python 和 NumPy。以下命令在工程根目录运行，将 Blender 可执行文件加入 PATH，并将 $source 设为外部原版 USTC_Gaoxin_v6_3.blend 的路径。先备份任何手工修改的游戏派生文件。不要将游戏版当作输入。

```powershell
blender -b --factory-startup --disable-autoexec $source --python-exit-code 1 -P tools/audit.py
blender -b --factory-startup --disable-autoexec $source --python-exit-code 1 -P tools/campus.py
blender -b --factory-startup --disable-autoexec USTC_Gaoxin_Game.blend --python-exit-code 1 -P tools/verify.py
npm run check
```

audit.py 重写原场景统计，campus.py 在内存转换后另存游戏场景并更新 public/assets/campus，verify.py 复开后核对分组与三角形计数。原建模脚本保留在源文件旁的 scripts。此转换器针对 V6.3 静态网格、字体和纯色 PBR 编写，依赖固定的林带顶点结构；新版本如引入骨骼、图片、UV、透射或动画，需重新评估。GLB 来自与编辑版相同的批处理数据，使用 EXT_mesh_gpu_instancing，不能从游戏版直接普通导出替代该流程。
