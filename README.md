# Learning Toolkit

将一份 UTF-8 Markdown 转成可移动、断网直读的 HTML。默认生成单文件，也可生成静态目录。两种模式都无需配置，支持两级目录、本地图片、附件原名下载、静态代码高亮和 Mermaid 图示。公开命令只有 `check` 和 `build`。

**Learning Toolkit 1.1.0 技术候选**使用正式 Learning Design System（LDS）0.3.0 逐件固定资源进行本地验证，附[作者规范 1.1](docs/authoring.md)。正式组合待 LDS 0.3.1 获授权发行后再固定接入并重验。设计规格基线为 1.0。

## 使用与交付权限

- **工具与规范**　权利人 linko-zhao 可通过 GitHub Release 公开提供安装包和独立作者规范。公开下载不代表可自由使用或再分发。按 [LICENSE](LICENSE)，权利人及其明确授权的使用者可在自有设备、受控 CI 和受托环境中安装、复制、备份、运行和修改工具，制作免费或收费课件。课程仓库、协作者及受托 AI 使用规范的权限见[规范内的授权](docs/authoring.md#作者规范使用授权)。
- **课件**　按 [LICENSE](LICENSE) 和 [LDS 专项许可](vendor/lds/LICENSE) 的课件输出例外，上述使用者可免费或收费交付、展示、发布和销售生成的课件，无需展示 Toolkit 或 LDS 品牌、公开源码或支付版税。接收者可阅读、保存、打印、使用交互功能并作必要复制，转载按课程许可。未经授权不得提取 Toolkit 或 LDS 代码作为独立组件使用或分发。
- **第三方材料**　各自适用原许可。单页和目录版 `index.html` 都以不可见注释保留 [NOTICE](NOTICE) 中的第三方 MIT 版权与许可段。交付时保留该注释。课程方仍须逐项核对正文、图片、图标、脚本和附件等材料的授权及署名要求，需可见署名的应另行展示。

## 从本地包安装

需要 Node.js ≥22.13.0 和 npm。下列示例使用 Linux Bash、npm 默认目录布局。将同一版本的安装包（.tgz）、独立作者规范、发行说明、`package-files.json` 和 `SHA256SUMS` 放在可信的空目录。从独立可信记录核对清单来源后，在该目录执行以下命令。摘要不符就停止。

```bash
node -v
npm -v
sha256sum -c SHA256SUMS
```

选择以下一种安装方式。首次安装通常需要联网获取 npm 依赖。安装时跳过生命周期脚本，避免自动下载浏览器。含 Mermaid 的文档另按下文准备浏览器。

**项目固定安装**　以下命令适用于新建的独立项目和 npm 默认扁平布局。用 npm 支持的目录名（如 `course-demo`），把包保存在项目内并用相对路径安装。

```bash
npm init -y
npm install --save-exact --ignore-scripts --no-audit --no-fund ./learning-toolkit-1.1.0.tgz
CLI="$(npm root)/.bin/learning-toolkit"
PUP="$(npm root)/.bin/puppeteer"
```

下载浏览器前，运行 `"$PUP" --version` 确认输出为 `25.19.0`。已有项目混装多个版本时，npm 可能将其他版本的 Puppeteer 提升到项目根，导致下载的 Chrome Headless Shell 与 Toolkit 不匹配。若版本不符或命令不存在，请在新的独立目录按上文重装并复核。

保留 `.tgz`、`package.json` 和 `package-lock.json`，核对清单和锁中的本地包路径相对项目根，移动时保持布局。重装用 `npm ci --ignore-scripts --no-audit --no-fund`，它会重建整个项目的 node_modules 并跳过所有依赖的安装脚本。新生成的项目锁可能与 Toolkit 开发锁不同。

**个人全局安装**　用独立前缀避免覆盖已有命令。这里按绝对路径调用，无需修改 PATH。

```bash
PREFIX="$HOME/.local/learning-toolkit-1.1.0"
npm install -g --prefix "$PREFIX" --ignore-scripts --no-audit --no-fund ./learning-toolkit-1.1.0.tgz
CLI="$PREFIX/bin/learning-toolkit"
PUP="$(npm root -g --prefix "$PREFIX")/learning-toolkit/node_modules/.bin/puppeteer"
```

## 先转换一份笔记

沿用所选安装方式的变量，在没有同名文件的目录运行。重新打开终端后重新设置变量。`--version` 只输出 `1.1.0`，`--help` 另列 `LDS 0.3.0`。

```bash
"$CLI" --version
"$CLI" --help
printf '# 重试\n\n## 结论\n\n先查原单。\n' > note.md
"$CLI" check note.md --json
"$CLI" build note.md
"$CLI" check note.md --mode directory
"$CLI" build note.md --mode directory -o lesson
```

单独移动或改名 `note.html`，或整体移动 `lesson/` 后打开 `index.html`。两者都支持离线 `file://` 阅读，无需服务器。禁用脚本仍可读正文、目录链接、答案、图片和图示，并下载附件。复制、放大、滚动高亮及工作台可降级。

## 准备 Mermaid

普通 Markdown 和纯代码不启动浏览器。含 `mermaid` 围栏时，检查和构建都要用随 npm 安装的官方 Mermaid CLI 12.2.0、Puppeteer 25.19.0、兼容 Chromium 和系统字体。Linux 请备齐浏览器运行库及 Noto Sans CJK SC（Debian/Ubuntu 的 `fonts-noto-cjk`）。

- 已有可信兼容浏览器时，将 `PUPPETEER_EXECUTABLE_PATH` 导出为其可执行文件的绝对路径，无需重复下载。浏览器必须能读取本地页面。
- 否则在没有 Puppeteer 配置的可信空目录中运行下列命令。Linux 上请先安装 `unzip`，供 Puppeteer 解压浏览器。使用所选安装方式设置的 `PUP`，只下载匹配的 Chrome Headless Shell（158.0.8127.88）。沿用同一用户和绝对缓存路径可跨安装复用。日常转换无需联网或重复安装。

```bash
unset PUPPETEER_EXECUTABLE_PATH
export PUPPETEER_CACHE_DIR="$HOME/.cache/learning-toolkit/puppeteer"
"$PUP" browsers install chrome-headless-shell
printf '# 查询\n\n```mermaid\nflowchart LR\n  A[超时] --> B[查单]\n```\n' > diagram.md
"$CLI" check diagram.md
"$CLI" build diagram.md
```

下载失败先核对代理、证书及缓存写权限。若 `CONVERSION_ERROR` 提示启动失败，先检查优先于缓存的显式路径，或取消它并恢复上述缓存变量。再核对执行权限、系统库、沙箱、临时目录和本地文件访问策略。保持浏览器沙箱开启。`INVALID_MERMAID` 请按围栏位置改图，移除图内配置和外部引用。转换失败不会替换旧预览。

## 输入、增强与输出

- 输入紧跟命令，选项不可重复。命令行路径相对调用目录，以连字符开头的文件名加 `./`。正文引用相对正文目录，该目录也是默认资源根。跨课共享附件可在共同父目录加 `--resource-root .`，只扩大允许范围。
- 仅显式传入 `--render render.json` 才启用折叠、源码预览或工作台。按[作者规范](docs/authoring.md#怎样指定增强)的示例三准备文件后，可执行 `"$CLI" build replay.md --render render.json`。**只使用已审阅的自有可信脚本**。检查和构建不执行它们，阅读时它们可访问整个页面。去掉配置重新生成可保留正文与下载。
- `build` 默认 `--mode single`，写入正文同目录的同名 HTML。用 `-o` 或 `--output` 改目标，父目录须已存在。成功时替换已有普通文件，拒绝覆盖输入、配置、资源及其硬链接或输出符号链接。
- 目录构建必须指定输出目录，如 `build note.md --mode directory -o lesson`。仅接受新目录、空目录或经隐藏清单核对完整的旧产物。勿额外写入或并发构建同一目标。切换失败会尝试恢复，若恢复也失败，按诊断找回旧副本。
- `check` 执行同样的内容转换，清理临时文件，不写预览、不接受输出参数，也不验证目标可写性。生产可直接构建，避免重复构图。

成功退出 0，内容错误退出 1，参数、输入读取、环境或写入错误退出 2。文本模式成功时输出绝对路径或 `OK` 及总字节数，诊断写标准错误。超过 10 MiB 仅警告。`--json` 的标准输出只有一份 JSON，包含 `success`、排序后的 `diagnostics`，成功另含 `bytes`，构建成功还有绝对路径 `output`。行列从 1 开始。若 `a.md` 只有 `![图](missing.png)` 且图片缺失，结果如下。

```json
{"success":false,"diagnostics":[{"file":"a.md","line":1,"column":1,"code":"MISSING_RESOURCE","severity":"error","message":"本地资源不存在：missing.png"}]}
```

## 升级与回退

保留已验证包、摘要、作者规范、浏览器、字体和环境版本。在项目副本或新前缀核对新包并按上文安装，复查版本、两种输出、离线导航、图示、下载和工作台。失败时项目恢复旧包、清单和锁再执行 `npm ci`（沿用上述参数），全局切回保留的前缀或重装旧包。重新设置 CLI 和浏览器路径后复验。全局重装及无锁首装可能解析到不同的传递依赖，固定包本身不能保证相同输出。回退到 [Toolkit 1.0.0](https://github.com/linko-zhao/learning-toolkit/releases/tag/v1.0.0) 时恢复同版作者规范、LDS 0.3.0、项目锁和适用的课程消费锁。含 `inToc` 或 `shortcutLabel` 的候选配置须另存，使用仅含 `section` 的兼容折叠配置重建验证。保留历史成品。

## 验证范围与源码

[M0–M3 源码验收](https://github.com/linko-zhao/learning-toolkit/issues/31)覆盖历史恢复、单页、双模式增强、Linux 三引擎样板和固定课程。模拟视口不能代表真机。该记录对应 1.0.0。请按安装包的 SHA-256 查阅同版发行说明，核对候选实测、安装与回退范围。Windows、macOS、真机、读屏待验。

仅在源码检出根目录执行以下命令。`npm test` 先编译再测试。仓内另有 AGENTS.md 及 docs 下的 architecture.md、rendering.md 和 history.md。

```bash
npm ci --ignore-scripts --no-audit --no-fund
npm run typecheck
npm test
node dist/cli.js --help
node dist/cli.js check tests/fixtures/gate-a/lesson.md --json
```
