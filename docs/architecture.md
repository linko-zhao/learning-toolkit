# 工程结构与验证

## 当前可运行的部分

单个私有开发包，Node.js 22+，严格 TypeScript，ESM。tsc 将 src 编译到 dist。内部导入写 .js 扩展，npm bin 指向 dist/cli.js，未导出公共库。命令、参数和诊断示例见 [README](../README.md)。不读取课程状态。

|模块|输入与结果|重要边界|
|---|---|---|
|markdown.ts|Markdown 字符串 → 带源位置的 MDAST → HAST 与索引|统一使用 unified、remark-parse 和 remark-gfm。单个波浪号保持原文，代码和原始 HTML 保留各自节点。|
|preview.ts|CLI 参数 → 转换结果|检查资源路径，序列化预览，仅 build 核对输出冲突并在同目录暂存、替换。|
|diagnostics.ts|诊断列表 → 排序副本|按文件、行列、目标与稳定字段比较，无行号须提供目标。避免本机语言环境改变顺序。|
|paths.ts|本地引用 → 路径和片段；文件名、引用文件和允许根 → 规范路径|先分离片段再分别解码一次。配置路径用字面值。检查词法边界、符号链接最终位置和普通文件类型。|
|svg.ts|作者 SVG 文本 → 是否接受|保守拒绝异常 XML、外部引用、活动内容和间接加载。局部片段可用。拒绝的输入不会被改写。|

路径检查要求调用方先区分页内片段、外链与本地文件。资源默认相对正文目录，脚本和样式相对配置目录，调用者需要给后两者传同一个正文资源根。返回规范路径后应读取该路径。检查不保证并发替换下的文件系统隔离。SVG 检查面向静态图片，可能拒绝带 CSS 注释、转义或动画的图片，不应当作通用清洗器使用。

## 后续接入

按[转换契约](rendering.md)，内部 `convertMarkdown(source, file)` 一次解析，经 remark-rehype 返回 HAST `tree`、标题 `title`、顶层标题 `headings`、章节 `sections`、代码块 `codes`、本地引用 `resources` 和 `diagnostics`。#35 从标题索引按深度 2、3 取目录，用同一 ID 定位正文。章节 path 从 H1 下的实际父节到当前节，line 和 endLine 均含端点。代码保留 MDAST 源位置和值。

#36 在序列化前接入。每处本地引用含 kind、原始 url、解码一次的 pathname 和 fragment、引用行列及可改写的 HAST node。当前 preview 只检查路径和文件类型，按输出目录重写 src 或 href，不读取资源字节、不检查媒体内容。只用可信本地资源。check 在序列化后返回，build 另拒绝重叠文件及输出符号链接。此处尚未实现完整的离线封装和失败恢复矩阵。

LDS 使用 [固定资源清单](history.md)，后续按正式资源锁核对文件和许可，调用方禁止跟随浮动版本。普通文档无需浏览器。

## 验证

干净检出后按 [README](../README.md) 安装。CI 在 main 和本轮隔离分支的 push、面向 main 的 PR 上运行，不按路径跳过。仅修改 tsconfig 或 vendor 也要执行严格类型检查、编译、测试和 CLI 冒烟检查。使用固定 Node 22.24.0，当前安装禁用生命周期脚本，基础任务上限 10 分钟。

[#42](https://github.com/linko-zhao/learning-toolkit/issues/42) 需要另设安装验证。禁脚本可能跳过浏览器下载，不能据当前 CI 推断 Mermaid 可用。接入时单独固定官方 CLI、浏览器与字体，给准备步骤分配隔离缓存和实测超时，记录来源和版本。用三种真实图断网复验，并验证无图时不启动浏览器。生成 SVG 的 ID 隔离和检查策略单独验收，不能放宽作者输入检查。

## Chromium 验收入口

编译后执行 `node_modules/.bin/playwright install --only-shell chromium`，也可用 CHROMIUM_PATH 指向可直接读取本地文件的 Chromium。CI 仅执行 `npm run browser:smoke`，在隔离副本内用真实 CLI 构建 [最小样板](../tests/fixtures/gate-a/lesson.md)，断网打开同目录 HTML 并验证正文与图片。

`npm run browser:gate-a` 会移动并重命名 HTML、移除源目录，直接用 file:// 测试 1280、390 和 320 像素模拟视口。此命令依赖 #35 和 #36，当前预期失败。BROWSER_ARTIFACTS 可指定证据父目录，默认在系统临时目录生成独立子目录，查看报告和截图。冒烟通过不能代替门 A 或真机验收。
