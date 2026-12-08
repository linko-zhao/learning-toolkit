# 固定安装包与锁 v1

状态：R2 / T04 验证包实现；仅接受 `0.0.0-test.N`，不是正式发布协议或许可。安装器不联网、不解析浮动引用、不执行包内安装脚本。

## 包布局

完整目录必须含 `release.json`、`skills/<name>/SKILL.md` 及其全部 `references/scripts/assets/agents`、工具入口、Schema 和全部 Node 运行依赖及许可证。默认不用符号链接。Node.js 22+ 是环境前置，不随包捆绑。

```json
{
  "manifest_version": "1.0",
  "release": "0.0.0-test.1",
  "tag": "v0.0.0-test.1",
  "commit": "<40 lowercase hex>",
  "source": "<immutable source URL recorded by the publisher>",
  "package_sha256": "<tree digest>",
  "files": { "relative/path": "<raw-byte SHA-256>" },
  "skills": ["skill-name"],
  "licenses": ["licenses/dependency.txt"],
  "compatibility": { "node": ">=22", "source": "1.0", "profile": "1.0" }
}
```

`files` 列出除 `release.json` 外的每个文件，不多不少。相对路径使用 `/`，拒绝绝对路径、反斜杠、`..`、NUL、符号链接及特殊文件。每个 Skill 必须只在清单出现一次并有 `SKILL.md`。版本或 Source/Profile/Node 兼容范围不匹配即失败。

树摘要按路径排序，以 `path\0byte-length\0content` 顺序输入 SHA-256；文本扩展名 `.css/.html/.js/.json/.md/.mjs/.svg/.txt/.yaml/.yml` 先只做 CRLF→LF，其他字节不变。`files` 的逐文件摘要始终是原始字节 SHA-256。安装锁另记录 `manifest_sha256`、每个 Skill 的相对树摘要、安装目标、发现目标和上一锁摘要。摘要不验证 tag 实际指向、发布者身份或许可证合规；这些仍是人工供应链审查。

## 安装与恢复

```sh
node bin/learning-toolkit.mjs install --package /path/to/package --project /path/to/course --format json
node bin/learning-toolkit.mjs verify --project /path/to/course --format json
```

安装到 `.learning-toolkit/`，把清单中的每个完整 Skill 复制到 `.agents/skills/<name>/`，生成 `learning-toolkit.lock.json`。已有无关 Skill 保留；未受管同名 Skill 阻塞安装；升级/回滚移除上一锁受管但新包不再交付的 Skill。重复安装同一摘要保持锁字节不变。

安装前验证包和现有安装。任何缺失、额外或修改的受管文件（含 `release.json`）都阻塞覆盖；先显式恢复原包或人工处理。项目级互斥锁串行化 install/verify，活动进程未退出时其他命令失败。切换前在项目内暂存并重新验证完整包，锁和事务日志均先写临时文件再原子发布。新锁切换后先写 committed 标记，再清理备份；普通失败立即恢复，进程中断后下一次命令按日志恢复未提交状态，或仅清理已提交事务。回滚就是显式安装仍可信的旧验证包，不能只复制 `SKILL.md`。

两个命令成功且无 error 退出 `0`，包/安装一致性错误退出 `1`，调用或环境错误退出 `2`。JSON 写 stdout。测试中的断网由拒绝网络 API 的 loader 强制，证明安装和已安装脚本不依赖网络；Codex 进程内的实际选择器/UI 发现未在本仓库自动验收。
