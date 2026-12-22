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

## 转换及输出

按[转换契约](rendering.md)，内部 `convertMarkdown(source, file)` 一次解析，经 remark-rehype 返回 HAST `tree`、标题 `title`、顶层标题 `headings`、章节 `sections`、代码块 `codes`、本地引用 `resources` 和 `diagnostics`。#35 从标题索引按深度 2、3 取目录，用同一 ID 定位正文。章节 path 从 H1 下的实际父节到当前节，line 和 endLine 均含端点。代码保留 MDAST 源位置和值。

#36 在序列化前接入。每处本地引用含 kind、原始 url、解码一次的 pathname 和 fragment、引用行列及可改写的 HAST node。resources.ts 按规范路径复用本地图片数据，按文件头识别 PNG、JPEG、GIF、WebP，UTF-8 SVG 须通过静态检查。图片按原字节编码为 data URL，保留片段。文件头检查不能保证图片可解码。普通文件链接按输出目录重写 href，附件字节封装留待 M1-B。check 在序列化后返回，build 另拒绝重叠文件及输出符号链接。目标必须是缺失路径或普通文件，父目录可为符号链接。通过设备和 inode 比对正文、资源及 LDS 文件。临时文件写完后在同一文件系统 rename 替换，失败清理暂存目录。

shell.ts 内嵌 [LDS 0.3.0 正式版](https://github.com/linko-zhao/learning-design-system/releases/tag/v0.3.0) 的 tokens、foundations、layout、components 样式。仅有目录时内嵌一次原版 page-shell.js，原生 details 和片段链接可独立工作。普通文档构建无需浏览器。

升级时先核对正式 ZIP、发布摘要及 [vendor-lock.json](../vendor/lds/vendor-lock.json)，再从通过校验的 ZIP 取上述五个文件。lds.ts 在每次转换时核对锁的版本、来源、ZIP 摘要和各文件 SHA-256。锁和资源随提交一起回退。复核 0.3.0 时在仓库根目录设置 RELEASE 指向存有三份正式资产的本地目录，执行以下命令。

```sh
set -eu
(cd "$RELEASE" && sha256sum -c learning-design-system-0.3.0.zip.sha256)
cmp "$RELEASE/learning-design-system-0.3.0.vendor-lock.json" vendor/lds/vendor-lock.json
zip="$RELEASE/learning-design-system-0.3.0.zip"
hash=$(node -p 'require("./vendor/lds/vendor-lock.json").sha256')
echo "$hash  $zip" | sha256sum -c -
for asset in styles/{tokens,foundations,layout,components}.css runtime/page-shell.js; do
  unzip -p "$zip" "$asset" | cmp - "vendor/lds/$asset"
done
```

上游正式 ZIP 未附独立 LICENSE，GitHub 未标明许可证。当前按同一所有者的集成说明用于开发验证，正式分发前须确认许可范围。

## 验证

干净检出后按 [README](../README.md) 安装。CI 在 main 和本轮隔离分支的 push、面向 main 的 PR 上运行，不按路径跳过。仅修改 tsconfig 或 vendor 也要执行严格类型检查、编译、测试和 CLI 冒烟检查。使用固定 Node 22.24.0，当前安装禁用生命周期脚本，基础任务上限 10 分钟。

[#42](https://github.com/linko-zhao/learning-toolkit/issues/42) 需要另设安装验证。禁脚本可能跳过浏览器下载，不能据当前 CI 推断 Mermaid 可用。接入时单独固定官方 CLI、浏览器与字体，给准备步骤分配隔离缓存和实测超时，记录来源和版本。用三种真实图断网复验，并验证无图时不启动浏览器。生成 SVG 的 ID 隔离和检查策略单独验收，不能放宽作者输入检查。

## Chromium 验收入口

编译后执行 `node_modules/.bin/playwright install --only-shell chromium`，也可用 CHROMIUM_PATH 指向可直接读取本地文件的 Chromium。CI 执行 `npm run browser:smoke`，在隔离副本内用真实 CLI 构建 [最小样板](../tests/fixtures/gate-a/lesson.md)，断网打开同目录 HTML 并验证正文与图片。

`npm run browser:gate-a` 会移动并重命名 HTML、移除源目录，直接用 file:// 测试 1280、390 和 320 像素模拟视口。CI 在每个视口分别启用和禁用脚本，验证中文编码直达、两级目录点击、正文、图片及整页宽度。BROWSER_ARTIFACTS 可指定证据父目录，默认在系统临时目录生成独立子目录，查看报告和截图。冒烟通过不能代替门 A 或真机验收。
