# 内容工具链与格式调研

状态：R0 设计调研；不构成实现、迁移或发布授权。本文只回答“内容源用什么格式、用什么解析与校验、边界在哪”，不重写[总体架构](../architecture/overview.md)、[内容与 Profile 契约](../architecture/content-and-profile.md)或[路线](../roadmap.md)。仓库现状以[双项目审计](repository-audit.md)和[MBI 基础设施审计](infrastructure-audit.md)为准，本文不重复课程结构、七段语义或发布流程。

审计日期：2026-12-08。规范、文档与包版本均为该日读取；npm 版本来自 npm registry，GitHub 文件通过 GitHub API 读取。

标记约定：

- **规范**：一手规范或维护方文档直接写明的内容。
- **观察**：本次读取或临时运行直接得到的结果。
- **推断**：基于规范与仓库约束的设计判断，需 R1 fixtures 再确认。
- **未验证**：本轮没有运行或没有条件验证，不能写成已通过。

## 0. 结论摘要

拟推荐的最小栈是：

1. **正文**：CommonMark 0.31.2 为语法基线，启用一组**明确列出的 GFM 扩展**；不使用 Front Matter、Directives、MDX、任意 HTML 或正文脚本。唯一例外是稳定章节标记注释 `<!-- section: id -->`，由校验器按精确模式放行。
2. **元数据**：独立 JSON 文件（名称由 Profile 决定；MBI 可用 `lesson-source.json` 避免与旧 builder 的 `lesson.json` 冲突），JSON Schema Draft 2020-12 校验，Ajv 2020 实现。正文不重复存放同一事实。
3. **Profile**：受限 YAML 1.2.2，只允许 JSON 兼容的标量/序列/映射与固定键；禁用锚点、别名、标签、合并键、多文档、复杂键和重复键。解析后转成普通对象，再用 JSON Schema 校验。
4. **运行时**：一个Node.js ESM工具包，R1产品下限以实际Node 22+测试冻结；unified + remark-parse + remark-gfm得到mdast，Ajv校验元数据，yaml解析Profile。本次探测额外用了frontmatter/directive插件研究歧义，最终设计不默认引入仅用于拒绝普通文本的插件；R1不依赖renderer、浏览器或设计系统。
5. **R1 与 R5 的边界**：R1 直接使用成熟 mdast 做结构、引用、资源与安全校验，不从零写 Markdown 解析器，也不把 AST 冻结成公共 IR；R5 需要渲染时只在现有 mdast/hast 之上扩展内部 IR。MBI 复用其真正存在的 builder；MAR 当前没有 Markdown → HTML builder/SSG，R5 需为其做一个最小新 Adapter，复用现有结构/固定源码检查、replay 与附件，而不是把检查器冒充 renderer，也不要求 MAR 的 Go 侧新增 Markdown 解析。
6. **图解、实验与证据**：项目模型/配置是语义事实；Mermaid、SVG 只是视图。节点/边与状态机不建立万能 DSL；实验参数引用项目现有模型/场景；证据记录只校验字段与引用，不把“校验通过”当成真实执行。视觉主题、布局、颜色归设计系统与 renderer，不写进内容语义。

最重要的非直觉结论：**“CommonMark + GFM”不是一个单一版本的规范组合**。正式 GFM 规范仍是 0.29-gfm（2019），基于 CommonMark 0.29；CommonMark 最新是 0.31.2（2024）。`remark-gfm` 又比正式 GFM 多 footnotes，并默认允许单波浪线删除线，而正式 GFM 禁止单波浪线。若只写“支持 GFM”，工具升级后就可能出现解析漂移。必须把**解析器版本、插件选项、允许节点集合**一起写进规范，用 fixtures 锁定。

**对既有架构假设的核对**：CommonMark + GFM 正文、独立 JSON manifest、受限 YAML Profile、R1 成熟 AST、R5 扩 IR 这组方向没有被本次研究反证。需要写清两点：(1) “GFM”必须绑定正式版本、`remark-gfm` 选项与允许节点，不能只写名称；(2) MAR 没有现有 Markdown → HTML builder/SSG，R5 是 MBI 现有 builder + MAR 最小新 Adapter，不能把 Python 检查器当 renderer。

## 1. 方法与证据边界

### 1.1 读取范围

一手规范与维护方文档：

- CommonMark 0.31.2、GFM 0.29-gfm、YAML 1.2.2、JSON RFC 8259、JSON Schema 2020-12。
- mdast、unist、remark、remark-gfm、remark-frontmatter、remark-directive、remark-rehype、rehype-sanitize。
- Ajv、`yaml` 包、Node.js 路径/文件系统/发布周期、npm `ci` 与配置、Git `core.symlinks`。
- MDX、Docusaurus、MkDocs、Quarto、MyST。
- Mermaid 安全/配置/状态图/CLI、SVG 2、SVG Integration、WHATWG HTML `iframe`/`sandbox`。

未重新审计课程项目；MBI 的七段 A/B/C、统一 Go 订单系统、L1/L2/L3、`lesson.json` + HTML 片段 + `model.js` + builder，以及 MAR 的 Go stdlib、STATUS 权威、L01 正式/L02 候选与六段可变契约，均引用现有审计，不在本文展开；本文的格式建议不改写这些项目规范。

### 1.2 本轮实际运行与未运行

**已运行（临时目录，不提交）**

- 用 Node.js `v26.8.1`（本机）在 `/tmp/content-probe` 安装精确版本：`remark@15.0.1`、`remark-parse@11.0.0`、`remark-gfm@4.0.1`、`remark-frontmatter@5.0.0`、`remark-directive@4.0.0`、`remark-rehype@11.1.2`、`rehype-stringify@10.0.1`、`unified@11.0.5`、`ajv@8.20.0`、`yaml@2.9.1`；首次安装（不含后来单独探测的 `jsonc-parser`）共 107 个包。安装使用 `--ignore-scripts`。
- 小规模解析/校验探测，结果见 §2.3、§2.4、§2.7：Front Matter 无插件时的节点序列、raw HTML 节点与渲染输出、Directives 节点、GFM footnotes、YAML 1.1/1.2 标量差异、重复键、别名限制、Ajv 2020-12 编译与错误、Ajv 未知 `format` 行为、JSON 重复键行为、Markdown 注释节点、`javascript:`/`data:` 链接解析。
- npm registry 版本查询与 Node.js Release `schedule.json` 读取。

**未运行**

- 未在 Node 22/24 上运行；本机是 Node 26.8.1，高于拟议下限。
- 未在 Windows、macOS 或原生 Linux 文件系统上测试路径、大小写、Unicode 归一化、符号链接/junction；当前环境是 WSL2。
- 未运行 CommonMark/GFM 官方 conformance suite；只做了针对性探测，不能把 remark 的“100%”声明当成本轮实测。
- 未构建 Docusaurus、MkDocs、Quarto、MyST；框架比较只基于维护方文档，不声称其离线/性能已验收。
- 未渲染 Mermaid，未运行 mermaid-cli/Chromium，未做 SVG/HTML 浏览器安全验收。
- 未实现本仓库的 validator、Schema、CLI 或 builder Adapter；§8 只是 R1 设计建议。

**临时探测的关键输出**

| 输入/操作 | 结果 | 含义 |
|---|---|---|
| `---\ntitle: T\n---\n\n# Hi`，仅 `remark-parse` | 顶层 `thematicBreak`, `heading`, `heading` | 不支持 Front Matter 的 CommonMark 阅读器会把元数据当成分隔线和标题，而不是隐藏 |
| 同上，加 `remark-frontmatter` | 顶层 `yaml`, `heading`；转 HTML 默认不输出 `yaml` | Front Matter 是插件约定，不是 CommonMark/GFM 的一部分 |
| `:::note\nx\n:::`，仅 `remark-parse` | 一个 `paragraph` | 不支持的阅读器会显示原始冒号文本 |
| 同上，加 `remark-directive` | `containerDirective(note)` | directive 只是解析扩展，渲染行为要另写插件 |
| `a[^1]\n\n[^1]: b`，加 `remark-gfm` | `paragraph`, `footnoteDefinition` | remark 的 GFM 包含正式 GFM 规范没有的 footnotes |
| `<div onclick="x()">hi</div>` + `<script>` | mdast 为 `html` 节点；`remark-rehype` 默认输出丢弃，`allowDangerousHtml` 时原样输出 script | 默认丢弃不是安全校验；不能依赖 renderer 静默吞掉内容 |
| `<!-- section: mechanism -->` | mdast `html` 节点 | 章节标记必须作为唯一放行的精确 HTML 注释模式 |
| `[x](javascript:alert(1))`、`![a](data:text/html,x)` | 正常 `link`/`image` 节点，URL 原样保留 | 协议安全必须在校验器里做，Markdown 解析器不会阻止 |
| `a: on`，YAML 1.2 core / 1.1 | `"on"` / `true` | 不锁定 YAML 版本会改变类型 |
| YAML 重复键、`maxAliasCount:0` | 分别抛错 | 受限 YAML 可在解析层拒绝重复键和别名 |
| `JSON.parse('{"a":1,"a":2}')` | `{"a":2}`，无错误 | RFC 8259 说重复名行为不可预测；`JSON.parse` 取最后一个 |
| Ajv 2020-12 编译简单 Schema | 通过；非法对象返回 `additionalProperties`、`const`、`pattern` 错误 | 可用于元数据/Profile 的对象校验 |
| Ajv `strict:true` + `format:'uri'` | 抛 “unknown format” | 不引入 `ajv-formats` 时不要使用 `format` 关键字 |

## 2. 规范基线

### 2.1 CommonMark 0.31.2

**规范**：CommonMark 最新版本是 0.31.2（2024-01-28），提供完整语法、示例与 `spec.json` 测试用例；它把 Markdown 解析为语法树，但测试以 HTML 对照呈现。任何字符序列都是合法 CommonMark 文档，规范没有“语法错误”这一层；因此“能解析”不等于“内容符合契约”，结构、引用、资源与安全必须由上层校验器定义。

**规范**：CommonMark 允许 raw HTML，并明确 raw HTML 会不加转义地进入 HTML 输出；是否安全由使用方负责。CommonMark 本身不提供 sanitizer、资源存在性、标题唯一性或链接协议检查。

**推断**：CommonMark 适合作为正文基线，但仅靠它不能支撑“确定性校验”。需要成熟 AST 遍历器与额外的规则层。

### 2.2 GFM 0.29-gfm 及其版本错位

**规范**：GFM 规范版本为 0.29-gfm（2019-04-06），明确“基于 CommonMark Spec”，且是 CommonMark 的严格超集。正式扩展章节只有：

- tables
- task list items
- strikethrough
- autolinks
- disallowed raw HTML

正式 GFM **没有 footnotes**。`disallowed raw HTML` 只过滤少量标签（如 `script`、`iframe`、`style` 等），并说 GitHub 还会做额外后处理与 sanitization；它不是通用安全边界。

**观察**：`remark-gfm@4.0.1` 的文档把 GFM 描述为 autolink literals、footnotes、strikethrough、tables、tasklists；其 `singleTilde` 默认 `true`，而文档同时说明单波浪线在正式 GFM 中是被禁止的。`remark-gfm` 还明确说 GitHub 支持仓库/Gist 文件的 YAML frontmatter，但 GitHub 不把 frontmatter 当作 GFM 的一部分。

**推断**：如果规范只写“支持 GFM”，实际语义会随 `remark-gfm` 版本和选项变化。建议把允许集合写成：

```text
CommonMark 0.31.2
+ GFM tables
+ GFM task list items
+ GFM strikethrough（singleTilde: false）
+ GFM autolink literals
- GFM footnotes（正式规范没有；校验器拒绝）
- 任意 raw HTML（比 GFM 的 disallowed 列表更严格）
```

这个集合不是“GFM 全量”，而是“本工具链的 GFM 子集”。规范文本必须同时记录 `remark-parse`、`micromark`、`remark-gfm` 的精确版本，不能只写 GFM。

**未验证**：未跑 GFM 官方测试套件；上述允许/拒绝规则需在 R1 fixtures 中覆盖边界（表格对齐、任务列表嵌套、autolink 与普通链接、单/双波浪线、footnote 嵌套）。

### 2.3 Front Matter

**规范/观察**：Front Matter 没有 IETF/W3C/CommonMark 标准。Jekyll 文档把它定义为“文件最前面的、由三横线包围的 YAML”，是最常见的来源约定。`remark-frontmatter` 文档说它“follow how GitHub handles frontmatter”，并指出 GitHub 只支持 YAML；MkDocs 同时支持 YAML 和 MultiMarkdown 风格；Docusaurus、Quarto、MyST 各自定义 frontmatter 字段与行为。

**观察**：不支持 frontmatter 的 CommonMark 解析器会把开头的 `---` 解析为 thematic break，把 `title: T` 与其后的 `---` 解析为 heading；这不是“忽略元数据”，而是产生可见的错误结构。GitHub 仓库页面会识别 YAML frontmatter，但 GitHub 不把它当作 GFM；其他 CommonMark 阅读器不保证同样行为。

**推断**：新源不使用 Front Matter。原因不是 YAML 本身，而是：

1. 没有跨工具规范，分隔符、结束符、类型与字段行为因实现而异。
2. 正文与元数据在同一文件，容易与独立 manifest 形成双事实源。
3. 对不支持 frontmatter 的阅读器产生可见垃圾；对支持者又可能静默改变标题/类型。
4. YAML 的 1.1/1.2、重复键、别名、日期/布尔标量会引入跨工具差异。

旧文件若已有 frontmatter，R1 可作为**只读适配输入**解析并迁移提示，但不能让新源同时维护 frontmatter 与 JSON 两份元数据。

### 2.4 Directives

**规范/观察**：

- `remark-directive` 实现的是 CommonMark 论坛上的 generic directives 提案（`:::name`、`:name[...]`、属性），不是正式标准；它只负责解析成 `containerDirective`/`leafDirective`/`textDirective`，不定义渲染行为，需要使用者另写插件。
- MyST 是 CommonMark 超集，正式定义 directives 与 roles，并有自己的 AST；但其规范页面明确警告 `myst-spec` AST “in development”，结构可能随时变化。
- Docusaurus 的 admonitions 使用 `:::note` 一类语法，由 Remark 插件实现；Quarto/Pandoc 使用 fenced div（`::: {.class}`）；MkDocs 通过 Python-Markdown 扩展提供类似能力。语法相似但语义、属性、嵌套和降级行为不互通。

**观察**：不支持 directives 的 CommonMark 解析器把 `:::note` 当普通段落；内容不会“失败”，而是显示原始标记。这比报错更危险，因为作者可能以为 callout 已生效。

**推断**：R1 不引入 directives。标题、引用块、普通段落已能表达已知的“注意/提示/答案/折叠”语义；折叠等展示需求应归 renderer，不应先造语法。若 R5 确实需要，必须同时定义：唯一语法、AST 节点、允许属性、无插件时的可读降级、HTML 映射与安全规则；不能只加一个 parser 插件。`remark-directive` 可以保留在“识别并拒绝”的解析路径中，让 `:foo` 明确报“未支持”，而不是静默变成文本；若真实内容出现被误判的普通冒号文本，R1 fixtures 应先暴露，再决定改为块级/行首预扫描。

### 2.5 MDX

**规范/观察**：MDX 把 Markdown 与 JSX、JavaScript 表达式、ESM `import`/`export` 组合，编译成 JavaScript 组件。MDX 官方安全说明写得很直接：“MDX is a programming language. If you trust your authors, that’s fine. If you don’t, it’s unsafe.” 它建议不要允许互联网随机用户写 MDX；若必须，考虑 sandbox iframe、Docker/OS 隔离、限流和超时，并说这些也不是 100%。

**观察**：Docusaurus 默认用 MDX 编译所有 `.md` 和 `.mdx`，可通过 `markdown.format: 'detect'` 让 `.md` 走 CommonMark，但 Docusaurus 自己把 CommonMark 支持标为 experimental，并列出限制。

**推断**：内容源不使用 MDX。原因不是“组件没用”，而是共享内容契约需要可离线、可确定性校验、不可执行；MDX 把内容变成代码，把构建绑定到 React/JSX 运行时，并让“作者可信”成为安全前提。R1 不应为了未来可能的交互组件提前引入执行面。

### 2.6 AST：unist、mdast、remark

**规范**：unist 定义通用语法树节点（`type`、`data`、`position` 与 `children`/`value`），要求树能完整表示为 JSON；`position` 提供 1-based 行列和 0-based offset（UTF-16 code unit）。mdast 5.0.0 在 unist 上定义 Markdown 节点，能表示 CommonMark 与 GFM。

**观察**：`remark@15.0.1` 声称对 CommonMark/GFM 100% 兼容，生态有 150+ 插件；`remark-parse` 产出 mdast，`remark-rehype` 转 hast，`rehype-sanitize` 做 HTML allowlist。remark 的安全文档建议：转 HTML 时使用 `rehype-sanitize`；限制输入大小（500 KB 已能容纳一本大书）；对不可信输入考虑 worker/超时，因为大量嵌套列表/链接可造成 DoS。

**推断**：mdast 足够成熟，适合 R1 做结构校验；但“AST 成熟”不等于“可以把它当公共 API”。R1 应把 mdast 当内部解析结果，固定版本、只暴露诊断，不承诺第三方插件可依赖节点形状。R5 的 IR 是在 mdast/hast 之上的薄语义层，不是另一套 Markdown 解析器。

### 2.7 JSON、YAML 与 JSON Schema

**规范**：

- JSON RFC 8259：对象名字“SHOULD”唯一；名字不唯一时行为不可预测，有的实现取最后一个，有的报错，有的保留全部。`JSON.parse` 的行为是取最后一个（探测确认），不是规范保证。
- YAML 1.2.2（2021-10-01）：YAML 1.2 是 JSON 的超集；1.1 与 1.2 的隐式类型不同（探测：`on` 在 1.2 core 是字符串，在 1.1 是布尔）。YAML 有锚点/别名、标签、合并键、多文档等超出 JSON 数据模型的能力。
- JSON Schema Draft 2020-12：2022-06-16 发布；Ajv 8 支持 draft 04/06/07/2019-09/2020-12。Ajv 2020 入口是 `ajv/dist/2020.js`。

**观察**：

- `yaml@2.9.1` 默认 YAML 1.2 core，`uniqueKeys: true` 会拒绝重复键，`maxAliasCount: 0` 会拒绝别名；`version: '1.1'` 会把 `on` 解析为 `true`。
- Ajv `strict:true` 下，未注册的 `format: 'uri'` 会直接抛错；要么加 `ajv-formats`，要么不用 `format`，用 `pattern` 或自定义函数校验 URL/日期。
- `JSON.parse` 无法发现重复键；`jsonc-parser` 的语法树能看到重复属性（探测），可作为可选的严格 JSON 诊断手段。是否引入这个小依赖，应在 R1 实现时按“元数据是否允许人手编辑”决定；不能声称 `JSON.parse` 已解决重复键。

**推断**：

- **元数据用 JSON**：严格、无注释、无隐式类型、无锚点/别名、易于 Schema 校验和机器生成；缺点是重复键需额外检查、作者可读性略差。JSON 的“少能力”在这里是优点。
- **Profile 用受限 YAML**：Profile 是人工维护的项目适配声明，YAML 的可读性有价值；但必须限制到 JSON 兼容子集，并在解析后按 JSON Schema 校验。不能让 YAML 标签、别名或合并键进入信任边界。
- **两者都最终变成普通 JavaScript 对象再交给 Ajv**；不为 YAML 单独维护一套 Schema 语义。

## 3. 候选表示比较

| 方案 | 元数据能力 | GitHub/普通阅读器 | 校验与确定性 | 安全/离线 | 迁移与成本 | 结论 |
|---|---|---|---|---|---|---|
| 纯 Markdown | 无结构化元数据；只能靠文件名/标题约定 | 最好 | 弱；ID、状态、来源、资源关系无法可靠校验 | 最好；无执行面 | 最低；但无法满足 Source 契约 | 只适合正文，不单独使用 |
| Front Matter | 文件内 YAML，字段灵活 | GitHub 识别 YAML；其他 CommonMark 阅读器显示为分隔线/标题 | 需 YAML 解析 + Schema；类型/重复键/别名有坑；与 manifest 易双写 | YAML 解析需限权；不执行 | 生态熟悉，但无跨工具标准 | 不作为新源格式；旧文件只读适配 |
| 独立 JSON manifest | 强类型、可 Schema、可机器生成、可与正文分离 | 正文仍自然；元数据在单独文件 | 最强；可精确控制必填/枚举/扩展；重复键需额外检查 | 纯数据；无执行面；易离线 | 多一个文件；需交叉引用检查 | **推荐** |
| Directives | 可表达 callout/figure 等块语义 | 不支持者显示原始 `:::` | 解析器相关；需自定 AST/渲染/降级；MyST AST 未稳定 | 解析插件增加面；本身不执行 | R1 不需要；未来可能 | 暂不引入；R5 再评估 |
| HTML 片段 | 表达力最强，可直接控制结构 | GitHub 不渲染/不可读；普通阅读器差 | 难做结构校验；需 HTML parser/sanitizer；与 Markdown 混排复杂 | 脚本/事件/外链/iframe 风险；需 CSP/allowlist | MBI 已有 builder 片段，但那是构建输入，不是新源格式 | 只作为 builder 内部产物/Adapter，不作为作者源 |
| MDX | 组件、表达式、ESM | 依赖 MDX 工具；普通 Markdown 阅读器不兼容 | 内容即代码；校验需 JS/JSX 工具链；不确定性高 | 不可信内容不安全；需沙箱/隔离 | 引入 React/bundler/运行时，重 | 不采用 |

**推荐的混合方式**：`content.md` 只放叙事与结构；`lesson-source.json`（名称由 Profile 定）放机器契约；两者通过稳定章节 ID、资源路径和来源 ID 交叉引用。正文保持 GitHub 可读，元数据保持严格可校验。任何事实只在一个地方拥有权威值：例如“课型”在 JSON，“某段为什么这样讲”在正文；“资源路径”在 JSON，“该资源在论证中起什么作用”在正文。

## 4. 现有框架的思路与成本

这一节不是选型投票，而是提取可复用思路，避免把 Toolkit 变成某个站点生成器。

| 框架 | 输入/扩展模型 | 元数据 | AST/校验 | 执行/构建 | 离线与安全成本 | 对本项目的启示 |
|---|---|---|---|---|---|---|
| Docusaurus | React + MDX；`.md` 默认也走 MDX | 每个插件自己的 frontmatter Schema | 基于 Remark/MDX；无我们需要的课程 Source Schema | Node + bundler；静态输出，通常可无 JS 工作 | MDX 是代码；不可信内容不安全；CommonMark 模式仍 experimental | 借鉴“内容插件 + 静态输出”，不采用 MDX 作为共享源 |
| MkDocs | Python-Markdown（不是 CommonMark）；YAML `mkdocs.yml`；Python 扩展 | YAML/MultiMarkdown meta-data | Python-Markdown 扩展模型；没有统一 mdast 契约 | Python；静态站点；插件生态 | 构建可离线（依赖装好后），但插件质量/行为差异大；工具链与 MBI Node builder 分裂 | 借鉴“配置与内容分离”，不采用其方言作为基线 |
| Quarto | Pandoc Markdown（不是 CommonMark）；`.qmd`；YAML；fenced div | 丰富 YAML（作者/引用/出版） | Pandoc AST；执行引擎（Jupyter/Knitr） | Pandoc + 执行环境/模板；`freeze` 可缓存计算结果 | 计算执行、环境依赖、模板/扩展增加离线准备；不适合“内容校验不执行代码” | 借鉴“计算与渲染分离、freeze 记录”，不引入执行引擎 |
| MyST | CommonMark 超集；directives/roles；`myst.yml` 项目配置 + 页面 frontmatter | 项目级配置与页面 frontmatter 分开 | 自定义 MyST AST，建立在 mdast/unist 上；规范警告 AST 仍在开发 | JS `mystmd` + Python `myst-parser`；站点/PDF/Word/JATS | 模板、执行、浏览器/科学出版栈增加成本；AST 稳定性不足 | 最接近“CommonMark + AST”，借鉴其项目配置/页面元数据分离；不依赖其 AST 作为契约 |

**共同问题**：这些框架都拥有“构建/渲染”的所有权。若直接采用，Toolkit 的 Profile、Source Schema、review 门禁和两项目适配会被降级为某框架的插件。MBI 已有真正运行的 Markdown → HTML builder；MAR 当前是手写 HTML/JS/CSS 加 Python 结构/固定源码检查，没有 Markdown → HTML builder 或 SSG。强行统一 renderer 会把“检查器”误当成“renderer”；正确做法是保留 MBI builder，并为 MAR 在 R5 做最小新 Adapter，复用其检查、replay 与附件。因此只借模式，不引入框架依赖。

**Docusaurus 的具体教训**：它把“作者友好”放在“不可信安全”之前，默认 MDX；官方也承认 CommonMark 模式 experimental。我们的内容由 AI/作者生成，但仍应按不可信输入设计校验，不能把安全建立在“作者可信”上。

**MkDocs 的具体教训**：Python-Markdown 与 CommonMark 有差异，扩展生态是方言集合；如果共享规范选它，MBI 的 Node builder 和未来工具会出现双解析器。

**Quarto 的具体教训**：`freeze` 把“执行结果”缓存为可复现输入，这是实验/证据分层的好思路；但 Quarto 文档也说明 freeze 只控制项目级 render，单文件/子目录 render 仍会执行，冻结输出可复用但不等于“本次运行”的证据。这个区别正对应本项目 `executed` 与 `source-confirmed`/缓存结果不能混写。Quarto 的执行引擎和 Pandoc 方言仍超出内容工具链范围，不能为了 freeze 引入整套计算环境。

**MyST 的具体教训**：它证明“CommonMark + mdast + directives + 项目级配置”在技术上是可行的；但 MyST AST 自己仍标注不稳定，说明把扩展 AST 当公共契约风险很高。我们可以用 mdast 做内部校验，但不复制 MyST 的扩展语言。

## 5. 推荐栈

### 5.1 正文基线

**拟推荐**：

- CommonMark 0.31.2 语法。
- CommonMark 0.31.2之上的GFM子集：tables、task list items、strikethrough（`singleTilde:false`）、autolink literals；不含footnotes、不含任意raw HTML。最终选择以[内容规范](../architecture/content-and-profile.md)为准，R1用真实fixtures锁定节点行为。
- 代码围栏中的 HTML/JS 只是代码节点，不渲染、不执行；这与“文档节点中的 raw HTML”区分。
- Front Matter不是元数据来源；正文中的标准分隔线仍按CommonMark解释，不为检测未采用的格式禁止正常首块。若实际作者输入出现元数据歧义，应明确诊断/规范提示，不引入一个只能被自定义工具阅读的新方言。
- 唯一允许的 HTML 节点是精确的章节标记注释：`<!-- section: <id> -->`。它必须位于顶层、紧邻目标标题之前，`id` 匹配 `[a-z0-9]+(?:-[a-z0-9]+)*`，且在文档中唯一；其他注释、`<div>`、`<script>`、事件属性、iframe 等一律报错。
- 支持CommonMark标准inline及reference-style链接/图片；使用AST的definition/linkReference/imageReference解析目标并校验资源，不能因校验器尚未实现解析就禁止正常标准语法。
- 图片必须有非空 alt；外链图片默认拒绝（破坏离线），本地图片必须在允许根内且存在。
- 链接协议 allowlist：相对路径、`https:`、`http:`（是否允许 http 由项目规范决定）、`mailto:`；拒绝 `javascript:`、`data:`、`file:`、`vbscript:`、协议相对 `//` 和非预期 scheme。

**Front Matter / Directives / MDX 的解析策略**：

本次用插件探测了这些语法，但R1不默认增加remark-frontmatter/remark-directive作为产品依赖。元数据只来自sidecar；普通分隔线/冒号文本按CommonMark解释，不执行，也不算已支持教学扩展。若未来正式引入标记，必须先定义其可读降级、Schema及未知标记诊断。MDX不启用；HTML节点按安全规则拒绝，`{expr}`只作文本。

**章节标记的取舍**：HTML 注释在 mdast 是 `html` 节点，因此“禁止 HTML”必须写成“禁止除该精确模式外的 HTML”。GitHub 会隐藏该注释，标题仍自然显示；构建器可据此生成稳定锚点。GitHub 不保证把注释当作锚点，因此 `content.md#mechanism` 的跳转是构建器能力，正文在 GitHub 上可读但锚点不保证等价；R1 fixtures 要验证这个降级是否可接受。

### 5.2 独立 JSON 元数据

**拟推荐**：

- 每个课程包一个 sidecar JSON，默认名由 Profile 声明；MBI 用 `lesson-source.json` 避免与旧 builder 的 `lesson.json` 混淆。字段契约仍以[内容与 Profile](../architecture/content-and-profile.md)为准，本文不另造字段表。
- JSON Schema Draft 2020-12，`additionalProperties: false`；扩展只允许 Profile 声明的命名空间和本地 Schema，未知扩展拒绝，不静默丢弃。
- 版本字段 `schema_version` 必须是已知主版本；未知主版本拒绝，不自动迁移。
- 元数据只放机器事实：ID、课型、目标、前置、正文入口、章节 ID、资源、来源、验收章节、状态、review 引用、扩展。叙事、解释、答案正文不复制到 JSON。
- 资源路径使用 `/` 分隔的相对路径；禁止绝对路径、盘符、UNC、反斜杠、`..`、NUL。资源必须有 ID、kind、path、说明、来源；`diagram`/`experiment`/`evidence`/`asset` 的差异字段由 Schema 约束。
- 来源记录 URL/仓库/版本/路径/获取日期/验证状态；校验器只检查字段与语法，不联网 HEAD/GET，不把“URL 可解析”当成“来源已验证”。

**重复键**：`JSON.parse` 会静默取最后一个（探测），这对 `status`、`schema_version` 这类字段是危险的。R1 应显式拒绝重复键。实现上有两条低成本路径：用 `jsonc-parser` 的语法树检查重复属性（探测可行，但多一个依赖），或用已引入的 `yaml` 解析器在 `uniqueKeys:true` 下对 JSON 文本做一次重复键检查（JSON 是 YAML 1.2 子集，但只用于查重、不取 value）。选择哪条在 R1 实现时定；不能只写“JSON 标准要求唯一”就算解决。

### 5.3 受限 YAML Profile

**拟推荐**：Profile 继续用 YAML，但只允许 JSON 兼容子集。

解析与校验规则：

1. 单文档、根为 mapping；键必须是字符串，使用 ASCII `snake_case`；重复键拒绝。
2. 只允许 null、布尔、整数/浮点、字符串、序列、mapping；不允许锚点、别名、自定义标签、`!!` 标签、合并键 `<<`、多文档、复杂键（序列/映射作为键）。
3. 禁用 YAML 1.1 隐式类型；固定 `version: '1.2'`、`schema: 'core'`。字符串在可能被误读为布尔/数字/日期时加引号；Profile 里的路径、ID、命令参数一律字符串。
4. 解析后转普通对象，用 JSON Schema（Draft 2020-12）校验；不使用 YAML 专属 Schema。
5. `validation.command` 是 argv 数组，不是 shell 字符串；Profile 只解析，不执行。来自不可信仓库的 Profile 不得触发命令。
6. 路径字段相对项目根，使用 `/`；拒绝绝对路径、`..`、盘符、反斜杠、NUL；解析后做 realpath 包含检查。
7. 文件大小、嵌套深度、键数量设上限；解析错误带行列，直接阻塞。
8. `extensions` 只允许项目命名空间 + 本地 Schema；未知键/未知扩展拒绝。

`yaml@2.9.1` 的可用选项与探测一致：`version:'1.2'`、`schema:'core'`、`uniqueKeys:true`、`maxAliasCount:0`、`merge:false`、`stringKeys:true`。是否还需要遍历 CST 拒绝“只有锚点没有别名”的节点，R1 用 fixtures 验证；不要假设 `maxAliasCount:0` 已覆盖所有锚点/标签形态。

### 5.4 Node 单工具包与依赖

**拟推荐**：一个私有ESM包，不拆多包；产品支持Node 22+，实际补丁下限由R1跨平台/依赖测试冻结，不为了后期Mermaid预先要求22.12。npm + package-lock.json，node:test做行为测试；无bundler/框架/浏览器依赖。

下表版本是本次探测所用，**不是 R1 发布锁**；R1 实施 PR 再锁定并提交 lockfile，R0 不宣称该组合已作为产品验证。

探测直接依赖（不是必须全部进入R1）：

| 包 | 版本 | 用途 | 备注 |
|---|---|---|---|
| `unified` | 11.0.5 | 处理管线 | remark 生态核心 |
| `remark-parse` | 11.0.0 | Markdown → mdast | CommonMark 解析 |
| `remark-gfm` | 4.0.1 | GFM 子集 | `singleTilde:false`；footnote 由校验器拒绝 |
| `remark-frontmatter` | 5.0.0 | 研究Front Matter歧义 | 仅探测，不默认进入R1 |
| `remark-directive` | 4.0.0 | 研究directives降级 | 仅探测，不默认进入R1 |
| `unist-util-visit` | 5.2.0 | AST 遍历 | 或自写小型遍历器；优先用生态工具 |
| `ajv` | 8.20.0 | JSON Schema 2020-12 | `ajv/dist/2020.js`；`strict:true` |
| `yaml` | 2.9.1 | 受限 YAML Profile | 1.2 core；唯一键/别名限制 |

R5 才可能增加：`remark-rehype@11.1.2`、`rehype-sanitize@6.0.0`、`rehype-stringify@10.0.1`，以及 Mermaid/renderer 相关依赖。不要把 R5 依赖提前装进 R1。

**不引入**：Docusaurus、MkDocs、Quarto、MyST、MDX 编译器、`remark-directive` 的渲染插件、Mermaid CLI/Chromium、通用 HTML 解析器/sanitizer（R1 不做 HTML 输出）。

**依赖面观察**：探测栈首次安装（不含jsonc-parser）共107个包（含传递依赖）；R1不装rehype及探测专用插件会更小，实施时记录真实依赖树。安装用`--ignore-scripts`成功只证明这次安装未运行生命周期脚本，不能据此宣称所有包都没有postinstall或无供应链风险。

### 5.5 R1 使用 AST，R5 只扩展 IR

**R1**：

- 解析一次：remark-parse + remark-gfm；探测用frontmatter/directive插件不默认加入产品。
- 遍历 mdast，检查节点 allowlist、章节标记、标题层级、重复 ID、链接/图片、资源引用、来源引用、未使用资源、路径与协议。
- 输出结构化诊断（文件、行列、code、severity、message）与退出码；不生成 HTML，不渲染 Mermaid，不执行内容代码。
- 不公开“共享 Markdown AST”作为第三方 API；AST 是实现细节，规范只承诺诊断与 Source 契约。

**R5**：

- 继续使用同一解析结果；需要 HTML 时用 `remark-rehype` → hast。MBI 交给现有 builder；MAR 交给 R5 的最小新 Adapter。
- 只有 MBI builder 与 MAR 新 Adapter 真正重复的语义才抽成薄 IR（例如章节、资源、实验/证据引用）；不重写 Markdown 解析，不要求 MAR 引入 Go Markdown parser。
- MBI 的 `lesson.json` + HTML 片段 + `model.js` 继续由旧 builder 服务；Adapter 负责把新源转换成语义等价输入，不能把旧 manifest 当成同时满足两套 Schema。切换必须单独授权并清理失效副本。
- MAR 当前没有 Markdown → HTML builder/SSG；R5 的最小新 Adapter 只复用既有结构/固定源码检查、replay 与附件，不把现有 Python 检查器称为 renderer。MAR 的 STATUS、L01/L02、六段可变契约与 Go fixture 不因共享工具而改名或复制。

**对架构措辞的校正**：若既有架构文本仍写“保留两套现有构建器”，应按 MAR Runtime 审计理解为“MBI 现有 builder + MAR 需新建的最小 Adapter”；MAR 没有可复用的 Markdown builder。本文不修改架构文件，只记录这一事实差异，避免 R5 把检查器误当 renderer。

### 5.6 确定性校验

R1 校验器的“确定性”应至少包括：

- 输入只读：Profile、课程包、资源；不写源文件，不联网，不执行正文/命令。
- 诊断排序稳定：按文件（规范化相对路径）、行、列、code 排序；同一输入重复运行字节级一致。
- 不输出当前时间、主机名、绝对路径、随机 ID；工具版本、Schema 版本、Profile 版本显式记录。
- 内容/证据摘要使用原始字节SHA-256，不能隐藏修改源码/Unicode/行尾。新文本用版本控制约束LF，非规范输入明确诊断、显式修订；Git对象SHA只作不透明版本标识，和内容摘要区分。
- 失败即阻塞：缺资源、路径逃逸、未知扩展、未知版本、重复章节 ID、raw HTML、危险协议都是 error；孤儿资源、未引用来源可先 warning，但要在规范中列明。
- 校验结果只证明结构/引用/安全规则，不证明教学正确性、事实真实性或实验已执行；输出与 review 报告必须能区分这两类结论。

建议的诊断分层（不是最终枚举）：

```text
PROFILE_*      Profile 解析/Schema/路径/命令
SOURCE_*       JSON Schema/版本/必填/扩展
MD_*           Front Matter/directive/raw HTML/引用风格/协议/alt
SECTION_*      标记格式/位置/重复/标题映射
RESOURCE_*     缺失/孤儿/路径逃逸/符号链接/大小写冲突
SOURCE_REF_*   来源字段/本地路径/重复 ID
```

## 6. 图解、实验与证据：语义与视觉分离

现有[内容契约](../architecture/content-and-profile.md)已经把 `diagram`、`experiment`、`evidence`、`asset` 分开；这里只研究“如何表示才不制造第二事实源”。

### 6.1 分层

| 层 | 代表物 | 权威性 | 校验器能做什么 | 不能做什么 |
|---|---|---|---|---|
| 语义层 | 项目模型、实验配置、状态机定义、课程 JSON 元数据 | 项目仓库/课程规范 | 检查 Schema、引用存在、版本/摘要、必填字段 | 证明模型正确、实验已执行 |
| 图解源 | `.mmd`、图 JSON、SVG 源 | 视图；语义来自正文/项目模型 | 检查文件存在、格式声明、alt/caption、来源/生成信息 | 从图反推业务真值 |
| 视觉层 | 主题、颜色、布局、字体、动画 | 设计系统/renderer | 构建期检查 token/离线资源/CSP | 决定教学结论 |
| 证据层 | 运行记录、日志、结果文件、来源快照 | 项目证据规范 | 检查类别、环境/命令/结果字段、引用 | 把 simulation/source-confirmed 冒充 executed |

### 6.2 Mermaid

**定位**：Mermaid 是“用文本描述图”的视图格式，不是数据模型，也不是校验事实的来源。`flowchart` 的节点/边、`stateDiagram-v2` 的状态/转移都只是渲染输入；真正的状态机、订单状态或 Runtime 生命周期由项目代码/模型拥有。

**建议**：

- 源文件优先 `.mmd`，正文用围栏代码块或图片引用；若保留预览 SVG，记录生成器、版本、源摘要，明确“预览不是第二技术事实源”。
- 只允许静态图：不启用 `click`、链接、HTML label、脚本；Mermaid 默认 `securityLevel: 'strict'`（HTML 标签编码、点击禁用），不要改成 `loose`/`antiscript`。
- 不在内容源里写 `%%{init}%%`、`classDef`、内联样式或主题；视觉由 renderer 的固定配置/设计系统提供。Mermaid v12 的默认主题/布局会变化（例如状态图默认 `redux-color`/`neo`/ELK），必须固定 Mermaid 版本和配置，否则同一源会产生视觉漂移。
- 节点/边/状态命名必须与项目模型一致；R1 不解析 Mermaid 语义，只做文本/资源/alt 校验，一致性由 author/review 人工检查。若未来要机器检查，应读取项目模型，而不是从 Mermaid 反向解析。
- R1 不渲染 Mermaid：渲染需要浏览器 DOM；读取时 npm 最新 `mermaid@12.4.1`，其文档要求 Node `>=22.12.0`；mermaid-cli 的 GitHub `package.json` 为 12.0.0，要求 Node `>=22.13.0` 且以 `puppeteer` 为 peer dependency，带来 Chromium 下载、Linux sandbox、字体和离线准备成本。若 R5 需要，复用 MBI 已有的 Chromium/Playwright 路径，固定版本并做视觉回归。
- Mermaid 默认字体推荐包含远程 web font；离线产物必须本地字体或接受固定 fallback，不能引用 CDN。

**安全**：Mermaid 使用 DOMPurify 基线配置，但覆盖 `dompurifyConfig` 可能破坏输出；仍应在把生成的 SVG 内联到页面之前做 allowlist 清洗。不要把“Mermaid 默认 strict”当成完整安全边界。

### 6.3 SVG

**规范**：SVG 2 在 2026-10-06 仍是 W3C Candidate Recommendation Snapshot，不是 Recommendation；SVG 1.1 Second Edition 才是更成熟的 REC。SVG 支持脚本、事件、动画、外部引用、`foreignObject` 等；SVG Integration 的 **secure static mode** 明确禁用脚本、外部引用、声明式动画和交互，但该文档是 2014 First Public Working Draft，且不构成浏览器强制安全保证。

**建议**：

- 内容中的 SVG 只作为静态图：禁止 `<script>`、`on*` 事件属性、`javascript:`/`data:` 链接、外部 `href`/`xlink:href`、`<foreignObject>`、`<iframe>`、动画元素、CSS `@import`/外部 `url()`。
- 若解析 SVG，必须禁用 DTD/外部实体（防 XXE），再做元素/属性 allowlist；不要用正则“检查一下 script”就算安全。
- 内联 SVG 会执行脚本；外链 `<img src="x.svg">` 的限制因浏览器/上下文而异。最稳妥是构建期清洗后再内联，或只允许经过检查的静态 SVG；不把 SVG 当可信输入。
- SVG 必须有可读文字替代（`<title>`/`<desc>` 或正文 alt/caption），并在元数据记录来源、生成方式、版本/摘要；视觉细节（颜色/布局）不进入内容语义。

### 6.4 节点/边与状态机

**不建议**建立“万能图 DSL”。原因：

- MBI 的模型/状态图、MAR 的 Runtime 生命周期与状态转换各有领域语义；统一成通用节点/边会丢失状态不变量、转移条件、并发/异常路径。
- 现有项目已经有自己的模型/格式；Toolkit 再定义一套会形成双事实源。
- Mermaid/Graphviz/SVG 的布局与语义混在一起；从图反推模型不可靠。

**建议**：

- 若项目已有节点/边 JSON 或状态机定义，内容元数据只引用路径 + 版本/摘要 + 教学问题，不复制完整模型。
- 正文用文字解释状态、转移条件、异常路径和取舍；图只作为辅助视图。需要 GitHub 可读时，用表格或简短 Mermaid 围栏，而不是把完整 JSON 塞进正文。
- 状态机的“真实状态集合/转移”以项目代码/测试为准；review 检查图与模型一致，校验器不声称能证明一致。

### 6.5 实验配置与证据

**建议的表示原则**：

- `experiment` 不定义通用实验 DSL；引用项目现有模型/场景/参数文件，记录教学问题、假设、预测、观察点、运行级别和证据 ID。参数若在项目配置中已存在，不在内容 JSON 重复一份权威值；正文展示的值由引用/生成得到，review 检查一致性。
- `run_level`（L1/L2/L3 或项目自定义）是项目扩展，不升为全局枚举；Profile 的扩展 Schema 决定允许值。
- `evidence` 区分 `simulation`、`source-confirmed`、`test-read`、`executed`、`pending` 等项目允许类别；只有 `executed` 需要采集者、时间、环境、命令/结果和版本。`source-confirmed`/`test-read` 不得写成“运行通过”。
- 命令字段只是文本；校验器不执行。结果文件必须是允许根内的本地路径；外部 URL 只作为来源记录，不下载。
- 校验器只检查字段、引用、路径、摘要和状态组合；它不能证明实验真的运行过，也不能证明结论正确。author/review 必须保留人工证据审查。

### 6.6 视觉分离

内容 JSON 不存颜色、字号、间距、布局、主题、动画时长；这些归设计系统 token 和 renderer。内容只声明语义角色（如 diagram/experiment/evidence）和必要的可读替代。Mermaid/SVG 的主题、字体、布局由 renderer 固定并版本化；否则同一内容在不同构建中视觉漂移，review 摘要也失去意义。[设计系统审计](design-system-audit.md)显示当前仅 0.1 Foundations，Figure/Workbench 等组件尚未交付；因此这里只定义“语义不拥有视觉”的边界，不引用未实现组件，也不让 R1 依赖设计系统。

## 7. 安全、离线与跨平台

### 7.1 信任边界

- **内容**：可能由 AI 生成或外部迁移，按不可信输入处理；不执行其中的代码/命令，不加载远程资源。
- **Profile**：可能来自课程仓库，按不可信配置处理；只解析，不执行 `validation.command`/构建命令；执行需要独立授权。
- **依赖**：通过 lockfile 固定；安装是唯一的网络/执行步骤，必须与校验/构建分离。
- **输出**：诊断与构建产物不能把内容中的 HTML/脚本原样注入；R1 不产出 HTML，R5 仍需 sanitize + CSP。

### 7.2 HTML/SVG/脚本

- 正文 raw HTML 全部拒绝（章节标记除外）；不要依赖 `remark-rehype` 默认丢弃 raw HTML，因为那是静默内容丢失，不是校验。探测已确认：默认输出只剩标题，`allowDangerousHtml` 时 `<script>` 原样输出。
- 若 R5 需要 HTML，使用 `rehype-sanitize` 的 allowlist（默认跟随 GitHub 风格），并注意它会改写 `id`/`name`（如 `user-content-` 前缀），可能破坏构建器锚点；需要显式 schema 与锚点策略。
- SVG 按 §6.3 清洗；不要内联未清洗 SVG。SVG Integration secure static mode 可作为设计参考，但不能假设所有浏览器都强制。
- 不嵌入第三方 iframe/HTML；若未来必须，使用 `sandbox` + CSP + 独立来源审查，不能把第三方页面当内容。
- 构建产物使用 CSP 禁止外部资源；[MBI 基础设施审计](infrastructure-audit.md)记录的 builder 已采用内嵌 CSS/JS/model + CSP 的模式，R5 复用而不是另造。
- 不在内容中放 `javascript:`/`data:` 链接；探测确认 Markdown 解析器不会阻止，必须校验器拒绝。图片默认只允许本地。

### 7.3 路径与符号链接

**建议**：

- 元数据路径统一用 POSIX `/`，相对课程包/项目根；拒绝绝对路径、Windows 盘符（`C:`）、drive-relative（`C:foo`）、UNC（`\\server\share`）、反斜杠、NUL、`..` 段。
- 解析：`path.resolve(root, rel)` 后，用 `path.relative(root, resolved)` 判断是否以 `..` 开头或为绝对路径；不要用字符串前缀比较。Node 文档明确说 `path.isAbsolute()` “not safe for mitigating path traversals”，不能只靠它。
- 对已存在文件做 `realpath`，再次做包含检查；防止符号链接/junction 指向根外。对 `lstat` 是符号链接的条目，默认拒绝或要求显式 allowlist；不要静默跟随。
- Windows 创建符号链接需要权限/开发者模式；junction 目标必须是绝对路径；Git `core.symlinks=false` 时符号链接会 checkout 成包含链接文本的普通文件。仓库不要依赖符号链接；若存在，校验器给出明确诊断（“这是链接文本，不是链接”），而不是把内容当资源。
- 大小写：Windows/macOS 默认大小写不敏感，`A.md`/`a.md` 可能冲突；比较时做 case-fold 并拒绝同一逻辑路径的多个条目。ID 建议 ASCII 大写（如 `L01`），但路径冲突检测仍要做。
- Unicode路径：在检测NFC/NFD文件名冲突时可使用规范化比较，但不静默重命名文件，不归一化源码/证据内容后哈希；平台文件系统行为需实测。诊断使用稳定非locale排序。
- 保留名/尾随点空格（Windows `CON`、`PRN`、`AUX`、`NUL`、`COM1`…，文件名尾随 `.`/空格）应拒绝或规范化；路径长度（传统 260 限制）作为风险提示，不依赖。
- 行尾：后续实现可用.gitattributes约束新文本LF；摘要仍校验真实输入字节。不得把导入证据/固定源码的CRLF或Unicode差异静默归一化。

### 7.4 离线构建

**分层**：

1. **安装**：唯一允许联网的步骤。`npm ci` 使用 lockfile，拒绝版本漂移；`.npmrc` 设 `ignore-scripts=true`，不运行依赖的 install/postinstall；不使用 `npx`（可能临时下载）；不使用 git/file/URL 依赖。离线机器用预热 npm cache + `npm ci --offline`，或内部镜像；把 cache/镜像作为部署输入记录。
2. **校验**：无网络、无执行、只读。不 HEAD/GET 来源 URL；不渲染 Mermaid；不启动浏览器；不 import 内容 JS。输入大小/节点数/嵌套深度/超时设上限；不可信大批量内容用 worker 或独立进程隔离（R1 可先串行 + 上限，按真实输入再决定）。
3. **构建**：R5 才做。仍无网络；所有 CSS/JS/字体/图本地内联或随包；CSP 禁止外部请求；SVG/HTML sanitize；产物清单记录源摘要、工具/renderer 版本、资源摘要。
4. **发布**：不自动；发布记录归课程仓库。

**安全注意**：

- npm 安装脚本是供应链执行面；`--ignore-scripts` 和 lockfile 不能替代代码审查，但能去掉大部分意外执行。
- `npm audit` 需要网络，作为独立 CI 步骤，不塞进离线校验。
- 依赖数量是攻击面；不引入 Docusaurus/Quarto/MyST 这类大栈，也不为了一个功能加包。
- Node 的 `--permission` 等进程级限制可作为 CI 加固，但不同版本稳定性/行为需验证；不要把它写成 R1 的既定安全保证。

### 7.5 依赖与版本政策

**拟推荐**：

- `package.json` 的直接依赖全部精确版本（无 `^`/`~`）；提交 `package-lock.json`；CI/本地一律 `npm ci`。`npm ci` 在 lock 与 package 不一致时直接失败，不会悄悄升级。
- Node实际补丁下限由R1测试决定，CI覆盖仍受支持的LTS；本轮只在Node26.8.1运行，不宣称Node22/24或跨平台通过。后期Mermaid/CLI有各自更高要求，不能倒推R1必须依赖它们。
- 更新节奏：安全补丁优先；minor/patch 升级必须跑 fixtures 并检查 AST 诊断差异；主版本单独评估。remark 生态的 minor 可能改变解析边界，不能假定 semver 对内容语义无影响。
- 锁定传递依赖：lockfile 的 integrity 固定 tarball；`npm ls --all` 记录实际树；新增直接依赖需说明用途、维护状态、许可证、安装脚本和替代方案。
- 不在运行时下载任何东西；发布产物不依赖 Node/npm。

## 8. R1 设计验收建议

以下只是设计层面的测试清单，不代表已实现。

**正向 fixtures**

- 最小课程包：JSON 元数据 + `content.md` + 本地图片/图解 + 来源；所有引用存在；输出 0 error。
- 两个章节标记：ID 唯一、紧邻标题、与 `sections` 顺序一致；GitHub 阅读自然。
- GFM表格/任务列表/双波浪线删除线/autolink，普通及reference-style链接/图片；代码围栏中的HTML不触发raw HTML规则。
- 本地 SVG/`.mmd` 资源：alt/caption/来源/生成信息完整；不渲染。

**负向 fixtures**

- Sidecar元数据与正文混写/冒充Front Matter需给清楚规范提示，不把普通分隔线误判为错误；Directives未采用，普通冒号文本不执行，未来声明的扩展才适用未知语义诊断。
- `<div>`/`<script>`/事件属性/iframe等正文HTML节点必须拒绝（受限章节注释除外）。
- 非章节标记注释、章节标记不在标题前、重复 ID、标记与 metadata 不一致。
- javascript:/data:链接、远程运行图片、缺alt；inline与reference-style都检查最终解析目标。
- 缺资源、孤儿资源、路径 `../`、绝对路径、盘符、UNC、反斜杠、符号链接逃逸、大小写冲突。
- YAML 重复键、别名、`!!` 标签、合并键、多文档、YAML 1.1 `on`、未知扩展。
- JSON Schema 失败、未知 `schema_version`、重复 JSON 键、未知字段。
- source URL 语法错误、本地来源文件缺失、executed 证据缺采集者/时间/版本。

**跨平台/确定性**

- 同一真实字节输入摘要和诊断一致；CRLF/LF或Unicode内容改变必须反映到摘要，不能隐藏规范化。
- 大小写冲突在 Linux 上也能检测（不能只在 Windows 上碰运气）。
- 符号链接测试在没有创建权限的 Windows 上跳过并明确标记，不伪装通过。
- 500 KB 级正文/大量嵌套的解析时间与内存记录；超过上限时失败而非卡死。

**质量边界**

- 校验 PASS 只能说明结构/引用/安全规则通过；测试报告必须另写“未验证教学正确性/事实/实验执行”。
- author/review skills 读取诊断，但不能把 validator 输出当教学验收；独立 review 仍是门禁。

## 9. 未决与未验证

1. **GFM子集已收敛**：表格、任务列表、双波浪删除线、autolink；footnotes不含在v1内。R1仍需真实fixtures验证插件选项与解析器行为，版本升级不能自动改变方言。
2. **章节标记**：GitHub 不保证 `<!-- section:id -->` 生成锚点；`content.md#id` 的 GitHub 降级是否可接受，必须用真实文件验证。若不接受，需在冻结前改成单一受限安全锚点，不能同时维护两种写法。
3. **JSON 重复键检测**：`JSON.parse` 不够；用 `jsonc-parser` 还是 `yaml` 查重，取决于是否愿意多一个依赖与两套解析。R1 实现时定。
4. **Profile YAML 边界**：`yaml` 的锚点/标签/复杂键在 CST 层的完整拒绝方式需测试；`maxAliasCount:0` 之外是否还有绕过。
5. **Ajv 格式**：不引入 `ajv-formats` 时，URL/日期用 `pattern` + 自定义校验；需要确认 `strict:true` 下 Schema 不含 `format`，否则会抛错。
6. **Windows/macOS**：本轮未测；符号链接/junction、大小写、NFD、路径长度、Git `core.symlinks` 的实际行为需 CI/人工验证。
7. **Mermaid/SVG**：未渲染、未做浏览器安全验收；`securityLevel: 'strict'`、DOMPurify、SVG secure static mode 都是设计依据，不是本项目实测。Mermaid 版本/主题/字体/Chromium 的离线成本需 R5 评估。
8. **性能**：未测 500 KB/大量嵌套/大资源集合；remark 官方建议的上限与 worker 隔离是否足够，需 R1 基准。
9. **框架离线**：未运行 Docusaurus/MkDocs/Quarto/MyST 构建；比较只基于文档，不能把“文档说可离线”当成已验证。
10. **Schema 字段**：本文不重复/不修改[内容与 Profile](../architecture/content-and-profile.md)的字段；R1 冻结 v1 前仍需两项目 fixtures 确认字段、枚举和扩展命名空间。

## 10. 来源

访问日期均为 2026-12-08。版本为读取时页面/npm registry 所示；框架文档未固定具体版本时，按“读取时最新文档”引用，不假定长期不变。

### 规范与维护方文档

- CommonMark Spec 0.31.2（2024-01-28）：<https://spec.commonmark.org/0.31.2/>；版本索引：<https://spec.commonmark.org/>
- GitHub Flavored Markdown Spec 0.29-gfm（2019-04-06）：<https://github.github.com/gfm/>
- YAML 1.2.2（2021-10-01）：<https://yaml.org/spec/1.2.2/>
- JSON RFC 8259（2017-12）：<https://www.rfc-editor.org/rfc/rfc8259>
- JSON Schema Draft 2020-12（2022-06-16）：<https://json-schema.org/draft/2020-12>
- mdast 5.0.0：<https://github.com/syntax-tree/mdast>
- unist 3.0.0：<https://github.com/syntax-tree/unist>
- remark 15.0.1：<https://github.com/remarkjs/remark>
- remark-gfm 4.0.1：<https://github.com/remarkjs/remark-gfm>
- remark-frontmatter 5.0.0：<https://github.com/remarkjs/remark-frontmatter>
- remark-directive 4.0.0：<https://github.com/remarkjs/remark-directive>
- remark-rehype 11.1.2：<https://github.com/remarkjs/remark-rehype>
- rehype-sanitize 6.0.0：<https://github.com/rehypejs/rehype-sanitize>
- Ajv 8.20.0：<https://ajv.js.org/>
- `yaml` 2.9.1：<https://eemeli.org/yaml/>
- Node.js Path 文档：<https://nodejs.org/api/path.html>
- Node.js fs 文档：<https://nodejs.org/api/fs.html>
- Node.js Releases：<https://nodejs.org/en/about/previous-releases>；排期 JSON：<https://github.com/nodejs/Release/blob/main/schedule.json>
- npm ci：<https://docs.npmjs.com/cli/v11/commands/npm-ci>
- npm config（`ignore-scripts` 等）：<https://docs.npmjs.com/cli/v11/using-npm/config>
- Git config `core.symlinks`：<https://git-scm.com/docs/git-config#Documentation/git-config.txt-coresymlinks>
- MDX 介绍：<https://mdxjs.com/docs/what-is-mdx/>；安全说明：<https://mdxjs.com/docs/getting-started/#security>
- Docusaurus Markdown Features：<https://docusaurus.io/docs/markdown-features>
- Docusaurus Admonitions：<https://docusaurus.io/docs/markdown-features/admonitions>
- Docusaurus Deployment：<https://docusaurus.io/docs/deployment>
- MkDocs Configuration：<https://www.mkdocs.org/user-guide/configuration/>
- MkDocs Writing Your Docs（meta-data）：<https://www.mkdocs.org/user-guide/writing-your-docs/>
- Quarto Markdown Basics：<https://quarto.org/docs/authoring/markdown-basics.html>
- Quarto Managing Execution（freeze）：<https://quarto.org/docs/projects/code-execution.html>
- MyST Guide：<https://mystmd.org/guide>
- MyST Specification：<https://mystmd.org/spec>
- MyST Directives：<https://mystmd.org/guide/directives>
- MyST Frontmatter：<https://mystmd.org/guide/frontmatter>
- Jekyll Front Matter：<https://jekyllrb.com/docs/front-matter/>
- Pandoc Manual（YAML metadata / fenced divs）：<https://pandoc.org/MANUAL.html>
- Mermaid Security：<https://mermaid.js.org/community/security.html>
- Mermaid `securityLevel`：<https://mermaid.js.org/config/schema-docs/config-properties-securitylevel.html>
- Mermaid Usage：<https://mermaid.js.org/config/usage.html>
- Mermaid State Diagrams：<https://mermaid.js.org/syntax/stateDiagram.html>
- Mermaid CLI：<https://github.com/mermaid-js/mermaid-cli>；包配置：<https://github.com/mermaid-js/mermaid-cli/blob/master/package.json>
- SVG 2（W3C Candidate Recommendation Snapshot，2026-10-06）：<https://www.w3.org/TR/SVG2/>
- SVG Integration（W3C First Public Working Draft，2014-04-17）：<https://www.w3.org/TR/svg-integration/>
- WHATWG HTML `iframe`/`sandbox`：<https://html.spec.whatwg.org/multipage/iframe-embed-object.html>

### 本仓库上下文

- [双项目现状审计与差异矩阵](repository-audit.md)
- [MBI 基础设施审计](infrastructure-audit.md)
- [MAR Runtime 审计](runtime-audit.md)
- [内容与 Profile 契约](../architecture/content-and-profile.md)
- [总体架构](../architecture/overview.md)
