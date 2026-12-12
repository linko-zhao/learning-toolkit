# 工具链、分发与设计系统集成

状态：T04 固定安装器、T05 lesson-author 与 T06 lesson-review 已实现；M1 #18 支持本地固定 Markdown 预发布包，兼容旧验证包。尚无正式 Release 或 Renderer。单课计划 v2 默认使用 Standard；旧 v1 固定调用保留 Strict，迁移和审计字段见 [单课闭环](../../spec/lesson-workflow-v1.md)。安装契约见 [固定安装包与锁](../../spec/installation-v1.md)，依据见 [内容工具调研](../research/content-toolchain.md)、[Skills调研](../research/skill-ecosystem.md)、[现有构建链审计](../research/repository-audit.md)。

## R1最小工具：一个包，不建平台

Node.js 22+ ESM CLI；R1实现时用仍受支持的Node LTS跑Linux/macOS/Windows相关行为并确定实测下限，不因R5可能引入Mermaid而提前抬高R1要求。依赖选型为unified + remark-parse + remark-gfm（成熟AST）、yaml、Ajv Draft 2020-12、@xmldom/xmldom（只解析并拒绝危险SVG，不渲染净化结果）；所有运行依赖均锁定在`package-lock.json`。默认不为拒绝可读普通文本而额外安装frontmatter/directive插件；只有真实歧义用例证明必要时再采用。无React/MDX、通用工作流引擎或多包框架。

第一版已经需要Markdown AST做标题/链接/图片/围栏/HTML节点判别；“后期AST”仅指后期扩展教学IR与渲染，不用正则临时实现Markdown解析器。R1可保留内部AST，不承诺公共IR稳定接口。

审查/构建/证据摘要用原始输入字节的SHA-256，不对源码、证据或Unicode做隐藏归一化；Source候选的元数据摘要例外：移除`status`/`review`后按RFC 8785规范化，使内容不变的生命周期晋升保留审查绑定。新文本通过版本控制约束LF，非规范行尾诊断后显式修订，不能靠哈希归一化掩盖字节变化。路径规范化与文件内容摘要是不同操作。

已实现入口：`learning-toolkit validate --profile <path> --lesson <path> [--format json]`；仓库内可直接运行 `node bin/learning-toolkit.mjs ...`。单节校验读取课程目录的编号/依赖索引以发现跨课冲突；`--lesson` 也可传目录供CI完整检查；不构建HTML。退出码：0无error（warning可存在）；1内容/配置校验失败；2调用/环境/工具故障。稳定诊断字段：code、severity、file、line/column（可获得时）、message、hint；机器JSON输出stdout，日志stderr，不依赖ANSI。排序按相对路径/位置/code，便于回归。失败不部分改文件。

检查顺序：受限Profile解析与版本 → 权威引用存在 → 元数据Schema → ID/依赖/进度 → Markdown AST与章节映射 → 资源与语义 → 状态/报告摘要一致性。无法机械理解的项目规范冲突由Skill/人工判断，工具只报告明确可计算的矛盾，不声称读懂自然语言。

## 资源安全与可重复性

所有输入均不可信。默认无网络、只读，不执行Markdown代码、Profile命令、模型JS、Mermaid或HTML脚本。

- 路径相对项目根/课程包解析，拒绝绝对路径、`..`逃逸、编码逃逸、Windows drive/UNC、NUL和危险协议。先规范化再realpath检查，符号链接必须仍位于明确允许根；不存在的输出按最近存在父目录验证。读取与写入都防越界，写入使用独立输出目录与原子替换；拒绝输入输出重叠。
- Markdown外部出处允许https及项目明确允许的普通URL，离线不自动联网核验；图片/运行资源默认本地，拒绝javascript/data脚本等协议。跨课引用校验实际目标/锚点；URL不能被当成本地文件。
- 拒绝正文可执行HTML、事件属性、iframe和脚本；唯一放行的是独立成行、紧邻二级标题的`<a id="…"></a>`受限章节锚点。原章节注释方案已废弃。HTML示例围栏照常保留。若后续授权导入HTML，先解析/净化白名单，绝不直接透传。T11逐课无损迁移可另获窄豁免：来源、原始字节摘要和依赖均固定的原交互课件可作为不透明`asset`保留，不内嵌Markdown、不由校验执行；仅允许在明确授权的隔离断网浏览器中验收该固定附件，不扩展为通用HTML导入或课程代码执行权限。
- T11 `migrate-html` 用固定 `parse5` 解析授权的 UTF-8 HTML 片段（最多 5 MiB），只输出 Markdown 片段及阻塞诊断，不透传标签或执行脚本。未转换区域须进入迁移映射；工具不生成整课或批准降级。
- SVG检查script、on*、foreignObject、外部href/url、嵌入HTML和实体；不把一般正则过滤当安全沙箱。专业SVG原文保留来源，渲染只用安全结果。Mermaid未来固定版本、严格安全配置、禁用点击/外部加载；R1只校验引用与类型，不运行Mermaid。
- 模型/实验脚本是课程代码，渲染不能因链接存在就自动执行。已审核项目Adapter明确列出允许的构建命令、输入、输出和依赖；在隔离环境执行，不提供通用任意代码插件加载。
- 限制文件大小、数量、YAML别名/递归、解析深度和循环依赖；具体上限由真实样板规模在R1确定并测试，不拍脑袋给不足以读取现有课件的限制。拒绝YAML自定义tag，重复key报错。
- 依赖用lockfile、工具用固定Release/摘要；不在构建时下载main或运行未固定网络依赖。产物清单包含源、资源、工具、Adapter、UI版本及摘要，不含随机ID/当前时间等非确定值；采集时间属于输入证据，不是构建注入。

## Skills安装与版本配对

Toolkit是Skill源码唯一维护源。推荐固定Release完整安装到课程 `.learning-toolkit/`（含工具、规范、references、依赖清单），项目 `.agents/skills/<name>/` 是从同包生成的完整Skill安装产物，不是手改源码。为跨平台和自动化可预测性，默认复制完整目录，不依赖symlink；相对references/scripts须自包含，不漏assets。共享工具入口按安装根定位，不能依赖用户全局PATH中的另一个版本。

安装锁记录release/tag、commit、来源URL、包SHA-256、文件摘要、Skill/工具/Source/Profile兼容范围、安装目标、上一个锁；两个课程仓库提交锁和允许的vendor产物。离线执行所需工具依赖必须完整存在（发布包含必要运行依赖与许可证；或安装时依据锁完成依赖vendor），不能到执行时才 `npx latest`。Node本体是明确环境前置，不承诺把所有平台Node二进制捆绑。

安装器核对完整文件和摘要后暂存、复验并切换，拒绝路径越界、symlink 和本地手改。普通失败立即恢复；进程中断后下次 install/verify 依据事务日志处理。回滚用新安装器显式安装可信旧包。#18 的 alpha 包固定 Git 提交、清单 SHA-256 和生产依赖；包制作可拉取锁定依赖，安装不联网。接入课程仓库、发布或恢复调度分别授权。

Codex项目级发现路径以官方当前支持为准；其他Agent若需不同路径，只由安装目标Adapter显式支持并测试，不声称所有宿主会自动识别 `.agents/skills/`。多版本重名Skill不得同时安装，避免发现优先级不确定。

[#19 单课闭环](../../spec/lesson-workflow-v1.md) 使用同一安装的 Profile/Validator/Skills；Standard 在 macOS/Linux/WSL 调用独立会话，按计划授权和记录实际权限；Strict 在 macOS 由 OS 限制 reviewer 网络与写入。课程所有者单独创建原子批准记录；不改权威进度。

## 三类集成契约

| 契约 | 所有者 | 输入/输出与约束 |
|---|---|---|
| Lesson Source Specification | Toolkit + 课程项目 | 内容、元数据、资源、教学语义；项目扩展显式声明 |
| UI Component Specification | Design System | 视觉Token、布局、Figure/Workbench表现和可访问性；不维护教学正文或领域算法 |
| Renderer Contract | Toolkit + 课程项目 | 已验收源包 + 固定UI/Adapter → 独立HTML、资源清单、诊断与证明；语义逐项映射 |

设计系统现状见 [DS审计](../research/design-system-audit.md)：0.1仅Foundations，后续组件不能假装可用。Toolkit不复制色值、字体、基础CSS或通用UI。UI资源按设计系统Release + Vendor + Build-time Inline，独立于Toolkit版本固定。

Renderer Interface最小要求：能力声明（支持的Source/扩展/资源类型）、只读输入、明确输出位置、固定依赖、语义覆盖报告、错误诊断、输出摘要、资源与网络清单。未知必要语义失败；有项目明确批准的文字降级时记录，不丢实验/图解/答案。后期MBI与MAR各实现Adapter，不要求同一Renderer。MBI复用现有build-lesson/validate；MAR目前只有手写HTML/JS/CSS及检查器，没有Markdown构建器，需新增最小构建Adapter，复用现有检查、回放和附件，不假称已有builder可直接调用。两者均不能跳过原验收。

R5构建不修改正文或生成新技术结论。CSS/JS/SVG构建时内嵌以形成单文件输出；MAR多文件资源、fixture/下载附件不能因为追求单HTML而丢失，需内嵌、明确可下载打包附件或保留经批准的离线包，并验收等价能力。单HTML仍是目标，无法保留时报告阻塞，不声称已满足。

## R5进入与退出

进入：双项目Content Ready；真实所需UI组件已实现并固定、离线资源可用；Adapter接口与安全测试就绪；课程仓库授权隔离预览。退出：语义/证据/领域回归保留、两次构建摘要一致、实际浏览器/键盘/窄屏/离线file://通过、无运行时网络请求，且正式索引/已发布课件不被修改。发布、迁移与每日自动任务恢复另需各自授权。
