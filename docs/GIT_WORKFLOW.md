# 三人 GitHub 流程

## 首次发布，由仓库负责人执行一次

在 GitHub 新建空仓库 USTC-Odyssey，不预置 README、许可证或忽略文件。先检查 git status。如果 Windows 提示 dubious ownership，核实仓库归属后可仅对当前命令使用 `git -c safe.directory="实际仓库路径" status`，后续 Git 命令同样加该选项。不要关闭全局所有权校验。

若无作者身份，在仓库内填入个人真实提交信息。以下假定已暂存初始化文件且尚无提交。检查没有密钥和本地工具，再把 OWNER 替换成 GitHub 用户名。

```bash
git config --local user.name "你的名字"
git config --local user.email "你的提交邮箱"
git diff --cached --stat
git commit -m "chore: initialize USTC Odyssey collaborative framework"
git remote add origin https://github.com/OWNER/USTC-Odyssey.git
git remote -v
git push -u origin main
```

个人仓库进入 Settings → Collaborators → Add people，按用户名分别邀请另外两位组员，等待接受。参考 [GitHub 上传说明](https://docs.github.com/en/migrations/importing-source-code/using-the-command-line-to-import-source-code/adding-locally-hosted-code-to-github) 和 [邀请说明](https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/repository-access-and-collaboration/inviting-collaborators-to-a-personal-repository)。

## 组员首次开工

新工作区执行以下命令。已有本地仓库的负责人可直接从 main 建分支。

```bash
git clone https://github.com/OWNER/USTC-Odyssey.git
cd USTC-Odyssey
npm ci
```

| 角色 | 只创建自己的分支                | 启动                  |
| ---- | ------------------------------- | --------------------- |
| A    | git switch -c feature/world     | npm run dev:world     |
| B    | git switch -c feature/rendering | npm run dev:rendering |
| C    | git switch -c feature/gameplay  | npm run dev:gameplay  |

## 提交与同步

以下为 A 的示例。B、C 替换目录和分支，资源按实际文件单独暂存。先保存并提交本轮改动，再同步主线。

```bash
git status
git add src/world src/sandbox/world.ts tests/world
git diff --cached
git commit -m "feat(world): 完成图书馆立面"
git fetch origin
git merge origin/main
npm ci
npm run check
npm run dev
```

冲突时用 git status 列出文件，与负责人核对双方改动，手工合并并移除冲突标记，git add 已解决的路径，再 git merge --continue。若无法决定且合并前工作区干净，用 git merge --abort 返回，勿强推。公共依赖冲突交 C 处理并重新验证锁文件。

停止开发服，执行 `git push -u origin feature/world`。新建 Pull Request，base 选 main，compare 选本人分支，附步骤、截图、已知问题和接口变化。C 按 [验收清单](INTEGRATION.md) 逐个复测合并，自己的 PR 交另一人复核。合并后 git switch main、git pull --ff-only，下一轮从更新后的主线创建带轮次的分支。
