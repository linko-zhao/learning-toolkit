# 工程结构与验证

## 包和边界

单一 npm 包 learning-toolkit，技术候选版本 1.1.0，保留 private 标记。Node.js ≥22.13.0，严格 TypeScript，ESM。tsc 将 src 编译到 dist。内部导入写 .js 扩展，npm bin 指向 dist/cli.js，未导出公共库。只公开 `build` 和 `check`，命令、诊断、安装和回退见 [README](../README.md)。课程维护内容、实验、审查和发布，工具不读取课程状态。

|模块|输入与结果|重要边界|
|---|---|---|
|markdown.ts|Markdown 字符串 → 带源位置的 MDAST → HAST 与索引|统一使用 unified、remark-parse 和 remark-gfm。单个波浪号保持原文，代码和原始 HTML 保留各自节点。|
|preview.ts|CLI 参数 → 转换结果|检查资源路径，序列化预览，仅 build 核对输出冲突并在同目录暂存、替换。|
|diagnostics.ts|诊断列表 → 排序副本|按文件、行列、目标与稳定字段比较，无行号须提供目标。避免本机语言环境改变顺序。|
|paths.ts|本地引用 → 路径和片段。文件名、引用文件和允许根 → 规范路径|先分离片段再分别解码一次。配置路径用字面值。检查词法边界、符号链接最终位置和普通文件类型。|
|svg.ts|作者 SVG 文本 → 是否接受|保守拒绝异常 XML、外部引用、活动内容和间接加载。局部片段可用。拒绝的输入不会被改写。|

路径检查要求调用方先区分页内片段、外链与本地文件。资源默认相对正文目录，脚本和样式相对配置目录，调用者需要给后两者传同一个正文资源根。返回规范路径后应读取该路径。检查不保证并发替换下的文件系统隔离。SVG 检查面向静态图片，可能拒绝带 CSS 注释、转义或动画的图片，不应当作通用清洗器使用。

## 转换及输出

按[转换契约](rendering.md)，内部 `convertMarkdown(source, file)` 一次解析，经 remark-rehype 返回 HAST `tree`、标题 `title`、顶层标题 `headings`、章节 `sections`、代码块 `codes`、本地引用 `resources` 和 `diagnostics`。shell.ts 从标题索引按深度 2、3 取目录，用同一 ID 定位正文。章节 path 从 H1 下的实际父节到当前节，line 和 endLine 均含端点。代码保留 MDAST 源位置和值。

资源在序列化前接入。每处本地引用含 kind、原始 url、解码一次的 pathname 和 fragment、引用行列及可改写的 HAST node。resources.ts 按规范路径复用本地图片数据，按文件头识别 PNG、JPEG、GIF、WebP，UTF-8 SVG 须通过静态检查。单页图片按原字节编码为 data URL，保留片段。文件头检查不能保证图片可解码。本地文件链接保留每处文件名和原始字节，片段提示不支持跨页跳转。按设备和 inode 在一次构建内复用读取和 SHA-256。check 在序列化后返回，build 另拒绝重叠文件及输出符号链接。单文件目标必须是缺失路径或普通文件，父目录可为符号链接。通过设备和 inode 比对正文、资源及 LDS 文件。临时文件写完后在同一文件系统 rename 替换，失败清理暂存目录。

### LDS 与 Toolkit 的分工

- [LDS 0.3.0 正式版](https://github.com/linko-zhao/learning-design-system/releases/tag/v0.3.0)提供通用样式、响应式布局、目录跟随与高亮、Figure 放大。通用能力缺口先在上游评估，不改写锁定文件。
- Toolkit 生成语义 DOM、标题 ID、两级目录和原生链接，接入代码复制与换行、折叠、预览和工作台。对历史导航补充标题聚焦，在刷新已展开章节时补偿定位，不记录章内进度。
- shell.ts 按顺序加载 tokens、foundations、layout、components 样式。独立图片和静态图示另用 controls、figure 样式及 figure.js。有主目录才加入 LDS page-shell.js；折叠配置启用目录排除或快捷入口时，即使主目录为空也装配 Toolkit 标题焦点逻辑。每页各用一次，单文件内嵌，目录模式用相对路径。

显式传入配置时，bindings.ts 用 jsonc-parser 严格读取 JSON，检查重复键、定位和冲突。在同一棵树内插入折叠、源码面板与工作台占位。workbench.ts 按已定位的实例读取脚本、样式并验证数据 JSON，合并重复源码，在浏览器中独立调用 mount。构建和检查均不执行课程脚本。挂载约定见[作者规范](authoring.md#怎样指定增强)。

目录模式由 directory.ts 收集两种模式共用的序列化结果和分类资源。图片、图示、样式和脚本用相对 URL。同名冲突加摘要。Chromium 打开本地附件时可能忽略 download，因此保留 assets/files 原件并用 data URL 提供禁脚本下载。目录总字节数包含这份重复数据及 .learning-toolkit.json 清单。替换前核对实际目录、受保护路径、文件列表和摘要。通过同级暂存目录备份和切换，失败时尝试恢复，不保证跨平台原子替换。清单用于识别意外改动，不能防止人为伪造。

### 资源核对与许可

升级时先核对正式 ZIP、发布摘要及 [vendor-lock.json](../vendor/lds/vendor-lock.json)，再从通过校验的 ZIP 取上述八个文件。lds.ts 在生成页面时核对锁的版本、来源、ZIP 摘要和本次读取文件的 SHA-256。锁和资源随提交一起回退。复核 0.3.0 时在仓库根目录设置 RELEASE 指向存有三份正式资产的本地目录，执行以下命令。

```bash
set -eu
(cd "$RELEASE" && sha256sum -c learning-design-system-0.3.0.zip.sha256)
cmp "$RELEASE/learning-design-system-0.3.0.vendor-lock.json" vendor/lds/vendor-lock.json
zip="$RELEASE/learning-design-system-0.3.0.zip"
hash=$(node -p 'require("./vendor/lds/vendor-lock.json").sha256')
echo "$hash  $zip" | sha256sum -c -
for asset in styles/{tokens,foundations,layout,components,controls}.css diagrams/figure.css runtime/{page-shell,figure}.js; do
  unzip -p "$zip" "$asset" | cmp - "vendor/lds/$asset"
done
```

按权利人另行提供的 [LDS 专项许可](../vendor/lds/LICENSE)，仅权利人可随 Toolkit 源码及安装包公开分发上述八份 0.3.0 资源和锁。权利人及其明确授权的使用者可在课件中拼接、压缩、内嵌或随附所需样式和脚本。许可范围不扩及整个上游 ZIP。升级时须重新核对授权。安装包附 README、[LICENSE](../LICENSE)、[NOTICE](../NOTICE)、LDS 专项许可和自带授权的作者规范。独立规范从同一提交按原字节取出，按[规范末节](authoring.md#固定规范版本)复核。

notice.ts 从包根 NOTICE 读取第三方 MIT 版权与许可段，统一换行为 LF 并核对摘要。shell.ts 在两种模式的 HTML 中写入同一段不可见注释。更新声明时同步核对原许可、摘要和[双模式输出](rendering.md#双模式与回归)。

## 验证

以下为[源码阶段记录](https://github.com/linko-zhao/learning-toolkit/issues/31)。[安装包验收](https://github.com/linko-zhao/learning-toolkit/issues/46)另用干净安装，开发锁和测试浏览器的体积不代表用户安装成本。

|阶段|已验范围|
|---|---|
|M0|[旧工具恢复](history.md)、固定样板、隔离 TypeScript 工程。|
|M1|门 A、B 通过。移动单页后离线核对正文、目录、图片、代码、图示、下载及无脚本阅读。|
|M2|门 C 通过。单页和目录均覆盖显式增强、无脚本回退、工作台失败和重复构建。|
|M3|[独立验收](https://github.com/linko-zhao/learning-toolkit/issues/39#issuecomment-8033960941)通过。Ubuntu 24.04 / Node 22.24.0 与 Debian 13 / Node 24.22.3 的三引擎样板矩阵各 48/48，Chromium 原生缩放 4/4。普通笔记与历史迁移 20/20，[原生两课](https://github.com/linko-zhao/learning-toolkit/issues/38#issuecomment-8032336512)离线 32/32，MBI 01B 历史导航修复后 Chromium 真课复验 64/64 步。|

1.0.0 对 MAR L02 的复核记录了窄屏表格滚动提示较弱。1.1.0 技术候选新增 LDS 滚动提示。未验 Windows、macOS、真机、读屏和其他引擎的真课历史导航专项。未重跑课程 Go、模型或数据库实验。

### 源码检查

干净检出后按 [README 源码步骤](../README.md#验证范围与源码) 安装。CI 在 main 和本轮隔离分支的 push、面向 main 的 PR 上运行，不按路径跳过。仅修改 tsconfig 或 vendor 也要执行严格类型检查、编译、测试和 CLI 冒烟检查。使用固定 Node 22.24.0，当前安装禁用生命周期脚本，基础任务上限 20 分钟。

## 浏览器与图示

用户安装按 [README](../README.md#准备-mermaid) 复用兼容 Chromium 或用 Puppeteer 准备 Chrome Headless Shell。普通文档和纯代码不启动浏览器。

以下命令仅供源码回归，使用开发依赖 Playwright 1.66.1 安装三个阅读引擎。CI 使用 Ubuntu 24.04、fonts-noto-cjk 和隔离浏览器目录，在单次任务内复用测试用 shell。

```bash
export PLAYWRIGHT_BROWSERS_PATH="$(mktemp -d)"
node_modules/.bin/playwright install --with-deps chromium firefox webkit
export PUPPETEER_EXECUTABLE_PATH="$(find "$PLAYWRIGHT_BROWSERS_PATH" -name chrome-headless-shell -type f -print -quit)"
"$PUPPETEER_EXECUTABLE_PATH" --version
fc-match 'Noto Sans CJK SC'
```

确保已安装 Noto Sans CJK SC，Debian 和 Ubuntu 使用 fonts-noto-cjk。标准开发配置保留 Chromium 沙箱。仅在已隔离且无法使用 Chromium 沙箱的测试环境中，LEARNING_TOOLKIT_NO_SANDBOX=1 会显式关闭图示浏览器的沙箱。不要用该模式处理不可信文档。

mermaid.ts 按围栏原文分组，临时目录内的独立进程调用官方 @mermaid-js/mermaid-cli 12.2.0 的 renderMermaid API，使用 Puppeteer 25.19.0 和 Chromium headless shell。通过管道控制浏览器，页面离线并拦截资源请求，拒绝图内初始化指令和前置配置。生成 SVG 复用静态检查，为每个实例改写内部 ID 和引用，再交由 Figure 展示。临时目录在返回前清理。环境错误退出 2，语法错误退出 1。比较摘要需固定系统字体、工具版本及浏览器。

highlight.ts 仅对已知语言按需加载 Shiki 4.8.2 和高对比度主题，复用高亮器，把 token 写回 HAST。为避免机器负载影响摘要，按固定长度限制高亮，单行达到 20000 个 UTF-16 代码单元时保留纯文本，不按耗时截断。复制值为 Markdown 代码节点内容，CRLF、CR 统一为 LF，不额外补换行。无脚本保留代码和语言标签。脚注 ID 与标题隔离。开头的完整 YAML 映射按等长空白屏蔽，疑似含正文标题的映射保守保留。

## 离线回归

安装依赖并编译后执行以下命令。

```sh
npm run browser:smoke
npm run browser:gate-a
npm run browser:features
npm run browser:gate-b -- --matrix
npm run browser:gate-c -- --matrix
```

门 A 移动改名后在 Chromium 1280、390、320px 逐项启用及禁用脚本。专项入口验证复制、换行、长目录、原生 200% 缩放、折叠样板和三类图示。门 B 比较 check 和两次 build，再移除源文件并断网打开。默认 Chromium，--matrix 加测 Firefox 和 WebKit。Chromium 实际下载并比对原名与字节。模拟视口不能替代真机。BROWSER_ARTIFACTS 指定报告及截图父目录，默认使用临时目录。

CI 使用仓内最小课件。完整门 B 另需设置 COURSE_REPOS 为两份本地 Git 仓库 mini-agent-runtime 和 modern-backend-infrastructure 的共同父目录，执行 `npm run browser:gate-b`。脚本按[固定子集](../tests/fixtures/gate-b/courses.json)从指定提交只读导出并核对摘要，不访问远程仓库。未设置时会提示省略真实课程，不能据此判定完整门 B。

门 C 用[同一增强输入](../tests/fixtures/gate-c/view/render.json)分别检查两种输出，再在两个工作目录各构建一次，比较单文件摘要、目录相对路径和逐文件摘要。搬移后删除两份输入。跨环境按请求到查单的图示关系、正文、原名下载与交互结果核对。按 1280 和 390px 断网验证折叠、深链、源码和工作台，另在 390px 禁用脚本。正式联验还须在相同提交设置 COURSE_REPOS 复跑门 B。真实工作台适配和完整矩阵分别验收。

### M3 浏览器矩阵

编译后执行 `npm run browser:matrix`。用 `npm run browser:matrix -- webkit` 等命令可单独定位某个引擎的问题。矩阵在门 C 样板的临时副本中加入长目录、重复标题、脚注、宽表和代码。单文件改名、目录整体移动，删除输入副本后断网直开。Chromium、Firefox、WebKit 各跑两种输出、四种视口和脚本开关，共 48 组。320×640、390×844、768×1024 和 1440×900 均为模拟视口，平板视口模拟系统深色偏好，LDS 页面仍为浅色。另由 `npm run browser:features` 在完整 Chromium 用扩展设置 200% 原生缩放，验证两种输出及脚本开关。

通过 BROWSER_ARTIFACTS 指定仓库外的证据目录。matrix 子目录的 report.json 记录版本、提交、构建摘要、每组断言和失败原因。结合首页、目录、提示、宽表、源码、图示、工作台截图和缩放截图做独立视觉复核。CI 的 m3-browser 归档只覆盖仓内样板。真机和真实课程验收单列。

运行 `npm run browser:history` 复查 [MBI 01B 的 F01](https://github.com/linko-zhao/learning-toolkit/issues/38#issuecomment-8032336512)。仓内用三段长正文重现目录连续跳转，在 Chromium 320 和 1440px 下分别检查普通版、折叠版的单文件和目录。后退、前进和刷新后，目标标题应可见并获得焦点。真实课件另按固定提交复测。

### 真实课程迁移复核

仅在本地准备两份固定仓库的只读副本。按门 B 设置 COURSE_REPOS，确保 Git 可读取[完整清单](../tests/fixtures/migration/baselines.sha256.json)中的提交，并安装 unzip。运行 `npm run browser:migration`，可追加 `-- mar` 或 `-- mbi` 单验。脚本按 SHA-256 核对历史清单和原始字节，再从临时目录构建。旧 HTML 只用来对照，旧构建器、工程示例和课内脚本均不在构建时执行。阅读阶段只运行已核对的可信课程样板。默认在系统临时目录生成 migration 子目录，可用 BROWSER_ARTIFACTS 指定仓库外的父目录。输出含课程材料，仅用于本地复验。

- MAR L01 按冻结工程提交提取 13 个闭区间，分别提供摘录和完整工程下载。八份数据独立挂载，按原预测、步骤和静态结论核对。
- MBI 01A 沿用三份完整工程文件，取证范围另注。补导读、图源和答案，把课程回放脚本和 LDS 播放器限定在实例内。五个场景是 L1 教学模拟，未运行数据库或真实模型。
- 两课均比较移除配置前后、单文件与目录、断网开关脚本时的静态正文、代码与附件。报告列出迁移差异、输入输出摘要、耗时、体积和实际断言。回退时丢弃临时副本，按[历史记录](history.md)使用原锁和冻结预览，不覆盖课程原件。
- CI 仅执行 `npm run browser:migration -- note`，直接转换仓内历史笔记。MAR L02 和 MBI 01B 的原生输入、独立复验与限制见 [T13 实测记录](https://github.com/linko-zhao/learning-toolkit/issues/38#issuecomment-8032336512)。这些课件不随仓内样板分发。
