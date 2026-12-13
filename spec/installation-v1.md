# 固定安装包与锁 v1

状态：支持本地 `0.1.0-alpha.N`（N 为正整数）固定预发布包，继续兼容 `0.0.0-test.N` 验证包。安装器不联网、不解析浮动引用、不执行包内安装脚本。制作本地包不等于发布授权。

## 包布局

完整目录必须含 `release.json`、`skills/<name>/SKILL.md` 及其全部 `references/scripts/assets/agents`、工具入口、Schema 和全部 Node 运行依赖及许可证。默认不用符号链接。Node.js 22+ 是环境前置，不随包捆绑。

```json
{
  "manifest_version": "1.0",
  "release": "0.1.0-alpha.1",
  "tag": "v0.1.0-alpha.1",
  "commit": "<full lowercase Git object ID>",
  "source": "<immutable source URL recorded by the publisher>",
  "package_sha256": "<tree digest>",
  "files": { "relative/path": "<raw-byte SHA-256>" },
  "skills": ["skill-name"],
  "licenses": ["licenses/dependency.txt"],
  "compatibility": { "node": ">=22", "source": "1.0", "profile": "1.0" }
}
```

`files` 列出除 `release.json` 外的每个文件，不多不少。相对路径使用 `/`，拒绝绝对路径、反斜杠、`..`、NUL、符号链接及特殊文件。每个 Skill 必须只在清单出现一次并有 `SKILL.md`。版本或 Source/Profile/Node 兼容范围不匹配即失败。

alpha 的 `tag` 必须为 `v` 加版本号（仅标识，不要求创建 Git tag），`commit` 为完整 Git SHA-1（40 位）或 SHA-256（64 位）。旧 `test.N` 清单和锁沿用原格式及 40 位提交字段；通过新安装器升级或安装旧包回滚，无须修改课程源、Profile 或旧包。旧安装器不能安装 alpha。

## 制作固定包

用支持此契约的可信固定提交制作包（Git、tar、Node.js 22+、npm；仅这一步可使用 registry 获取 lockfile 指定依赖）：

```sh
node scripts/pack-markdown.mjs 0.1.0-alpha.1 <full-commit> /path/to/new-package-directory
```

制作器从 Git 对象取源码，不读工作树或现有 `node_modules`，用 `npm ci` 安装生产依赖且禁止生命周期脚本。包包含部署所需的完整工具、Skill、规范及依赖原有许可证；不需要 Renderer、LDS 或课程 builder。向接收方独立提供可信的 `manifest_sha256`，安装前核对 `release.json` 原字节（例如 `shasum -a 256 release.json`）；清单中的树摘要不覆盖清单自身。可将完整目录打成归档，解包后安装；归档字节摘要与目录树摘要不是一回事。

树摘要按路径排序，以 `path\0byte-length\0content` 顺序输入 SHA-256；alpha 对文本扩展名 `.css/.html/.js/.json/.md/.mjs/.svg/.txt/.yaml/.yml` 逐字节将 CRLF 转为 LF，其他字节不变。旧 `test.N` 保留原 UTF-8 解码后规范化的算法。`files` 的逐文件摘要始终是原始字节 SHA-256。安装锁另记录 `manifest_sha256`、每个 Skill 的相对树摘要、安装目标、发现目标和上一锁摘要。摘要不验证 tag 实际指向、发布者身份或许可证合规；这些仍是人工供应链审查。

## 安装与恢复

```sh
node /path/to/package/bin/learning-toolkit.mjs install --package /path/to/package --project /path/to/course --format json
node /path/to/package/bin/learning-toolkit.mjs verify --project /path/to/course --format json
```

保留完整可信的包作为恢复入口。切换中断时项目里的 `.learning-toolkit/` 可能暂不存在，此时必须从项目外的包运行 `verify` 或 `install`。

安装到 `.learning-toolkit/`，把清单中的每个完整 Skill 复制到 `.agents/skills/<name>/`，生成 `learning-toolkit.lock.json`。已有无关 Skill 保留；未受管同名 Skill 阻塞安装；升级/回滚移除上一锁受管但新包不再交付的 Skill。重复安装同一摘要保持锁字节不变。

安装前验证包和现有安装。任何缺失、额外或修改的受管文件（含 `release.json`）都阻塞覆盖；先显式恢复原包或人工处理。项目级互斥锁串行化 install/verify，活动进程未退出时其他命令失败。切换前在项目内暂存并重新验证完整包，锁和事务日志均先写临时文件再原子发布。新锁切换后先写 committed 标记，再清理备份；普通失败立即恢复，进程中断后下一次命令按日志恢复未提交状态，或仅清理已提交事务。回滚用 alpha 安装器显式安装仍可信的旧包；新锁记录回滚前的版本及锁摘要，不是把历史锁字节复制回来。

两个命令成功且无 error 退出 `0`，包/安装一致性错误退出 `1`，调用或环境错误退出 `2`。JSON 写 stdout。测试中的断网由拒绝网络 API 的 loader 强制，证明安装和已安装脚本不依赖网络；Codex 进程内的实际选择器/UI 发现未在本仓库自动验收。

### 单课工作流兼容性

升级后日常生产可用宿主直接调用已安装 Skills 和 `lesson-check`，不安装 Worker、不改 Source/Profile 或安装锁格式。从旧 v2 Worker 计划保留固定包、工程 SHA、输入、前置及权限，改用宿主计划并去掉 `mode` 和 Worker 路径；不转换历史运行。保留 `lesson-run` 自动化时旧计划及批准记录继续可读：v1 强制 macOS Strict，v2 保留原 Standard/Strict 行为。详见 [单课闭环](lesson-workflow-v1.md)。
