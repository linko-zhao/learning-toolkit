# T10 原始执行与恢复记录

临时根：`/tmp/learning-toolkit-t10.eB8rK7`。安装使用公共 CLI；验证命令统一为：

```sh
node --require <guard> <project>/.learning-toolkit/bin/learning-toolkit.mjs <verify|validate> … --format json
```

[guard](block-network.cjs) 将 `net.connect`、`net.createConnection`、`Socket.prototype.connect`、HTTP(S) `request/get` 替换为抛出 `T10_NETWORK_BLOCKED` 的函数。所有下列 verify/validate/负例进程退出 0 或预期内容错误 1，没有该异常，因此未观测到网络尝试。此 guard 是本次命令级证据，不声称证明所有可能网络 API 的通用沙箱。

| 顺序 | 实际动作 | 退出码 | 保存输出 |
|---|---|---:|---|
| 1 | MBI install `0.0.0-test.8` | 0 | [install](mbi-install.json) |
| 2 | MBI verify（guard） | 0 | [verify](mbi-verify.json) |
| 3 | MBI validate 最终 02A（guard） | 0 | [validate](mbi-validate.json) |
| 4 | MAR install `0.0.0-test.9` | 0 | [install](mar-install.json) |
| 5 | MAR verify（guard） | 0 | [verify](mar-verify.json) |
| 6 | MAR validate 最终 L01（guard） | 0 | [validate](mar-validate.json) |
| 7 | 临时移走 MBI `samples/v2/week-02/02a-source/model.js`，validate（guard） | 1 | [RESOURCE_MISSING](mbi-missing-resource.json) |
| 8 | 恢复原 model.js，validate（guard） | 0 | [恢复输出](mbi-missing-resource-restored.json) |
| 9 | 用 `HEAD:index.html` 临时替换隔离进度视图，validate（guard） | 1 | [PUBLISHED_CONTENT_NOT_READY](mbi-publication-conflict.json) |
| 10 | 恢复隔离 index，validate（guard） | 0 | [恢复输出](mbi-publication-conflict-restored.json) |
| 11 | `git diff --name-status HEAD` / `git status --porcelain=v1` | 0 | [MBI diff](mbi-worktree.diff)、[MBI status](mbi-status.txt)、MAR diff（空输出）、[MAR status](mar-status.txt) |

MBI diff 只有有意移除已发布 02A 的 `index.html`；其余新增是 Profile、固定安装及隔离候选。MAR tracked diff 为空；新增仅为 Profile、Draft 进度视图、固定安装和隔离候选。正式 MBI `lessons/`、`samples/`、`labs/` 与 MAR STATUS/manifest/正式 L01/工作流均不在差异清单。
