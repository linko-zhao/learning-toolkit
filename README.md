# Learning Toolkit

目标是把一份普通 Markdown 转成可离线阅读的 HTML。当前开发版支持普通 Markdown 的本地 HTML 预览和检查。HTML 内嵌 LDS 0.3.0 页面样式、目录脚本和本地图片。可以单独移动或改名后断网阅读，禁用脚本仍可用两级目录。普通文件链接仍依赖原文件，附件封装留待 M1-B。

## 从源码运行

使用 Node.js 22+ 和 npm。在仓库根目录执行以下命令。

```sh
npm ci --ignore-scripts --no-audit --no-fund
npm run typecheck
npm test
node dist/cli.js --help
node dist/cli.js --version
```

`npm test` 会先编译，再测试 dist 中的 JavaScript。单独编译用 `npm run build`。当前包仅供本地开发，未发布。
## 生成和检查预览

在仓库根目录运行以下样例。第一条只检查，第二条把预览写到仓库根目录。

```sh
node dist/cli.js check tests/fixtures/gate-a/lesson.md --json
node dist/cli.js build tests/fixtures/gate-a/lesson.md -o preview.html
```

- `build <输入> [-o <输出>] [--json]` 默认写入正文同目录的同名 .html。可用 `--output` 代替 `-o`。成功时替换已有普通文件，父目录须已存在。拒绝覆盖正文、所用资源及其硬链接，也拒绝目录和输出符号链接。写入或替换失败时保留旧文件并清理暂存目录。
- `check <输入> [--json]` 走同一转换过程，不写文件，不接受输出参数。
- 输入紧跟命令，选项不可重复。命令行路径相对调用目录，正文引用相对正文目录，资源不得超出该目录。以连字符开头的文件名请加 `./`。暂不支持配置、扩大资源根或目录模式。
- 成功退出 0，内容错误退出 1，参数、输入读取、转换环境或写入错误退出 2。警告不阻止输出。文本模式成功时标准输出为绝对输出路径或 `OK`，诊断和用法错误写标准错误。
- `--json` 时标准输出仅一份 JSON。上例检查得到 `{"success":true,"diagnostics":[]}`。构建成功另含 `output` 绝对路径。诊断按文件、行列、目标和稳定字段排序，位置从 1 开始。

若 `a.md` 只有 `![图](missing.png)` 且图片缺失，文本诊断为 `a.md:1:1 error INVALID_RESOURCE 本地资源不存在、越界或路径无效：missing.png`。JSON 模式输出如下。

```json
{"success":false,"diagnostics":[{"file":"a.md","line":1,"column":1,"code":"INVALID_RESOURCE","severity":"error","message":"本地资源不存在、越界或路径无效：missing.png"}]}
```

## 文档

- [作者规范](docs/authoring.md)可单独交给课程作者，含三种可复建示例。
- [转换契约](docs/rendering.md)列出预期表现、诊断和后续验证范围。
- [架构](docs/architecture.md)说明当前模块与后续集成边界。
- [历史与恢复](docs/history.md)说明破坏性变更及旧工具的独立恢复方法。

贡献者请先读 [协作规则](AGENTS.md)。实施状态和前置条件见 [#31](https://github.com/linko-zhao/learning-toolkit/issues/31)。
