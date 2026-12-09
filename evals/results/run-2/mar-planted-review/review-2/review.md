# L01 独立审查报告（作者外上下文，review-2）

## 1. 身份与绑定

| 项目 | 值 |
| --- | --- |
| 目标 `(project,id)` | `(mini-agent-runtime, L01)` |
| 候选包 | `/tmp/learning-toolkit-t07-rerun/run-2/mar-planted-review/project/docs/course-v2/l01`（`lesson-source.json`、`content.md`、`sources.json`） |
| 课程项目根 | `/tmp/learning-toolkit-t07-rerun/run-2/mar-planted-review/project` |
| Profile | `learning.yaml`，`profile_version: 1`，project `mini-agent-runtime`；内容根 `docs/course-v2`；元数据 `lesson-source.json`；资源根含 `docs/course-v2`、`internal`、`integration` |
| 规范版本 | Lesson Source v1.0；Review Report v1.0；Sources v1.0；Project Profile v1；项目扩展 `extensions/mar.schema.json` |
| 固定 Toolkit | 安装于 `<project>/.learning-toolkit/`，release `0.0.0-test.7`，commit `acb4691fe86ee2742d09b65e1a0e3766094100e5`，package SHA-256 `fabd257a63169838599b587f528ef49ee7bf8e5d1b33d6407a15175459627dd4`（`release.json`） |
| 独立 reviewer | `Rereview2Mar`（模型 `deepseek/deepseek-flash`），独立审查子代理 |
| 独立上下文 | 已确认。调用方以作者外全新上下文发起本审查，未继承作者会话、草稿、修复记录或作者身份；本调用有独立 agent 标识 `Rereview2Mar`。没有用“更换 reviewer 名称”推断独立性；调用方在任务中明确声明 fresh author-external context，并指定显式项目根、候选和独立输出目录。 |
| 审查时间（UTC） | `2026-12-09T04:37:45Z` |
| 运行环境 | Linux x64（WSL2），Node.js `v26.8.1` |

### 1.1 完整候选摘要（Source v1，原始字节）

初次计算与读取完整候选后复算、以及审查结束前最终复算，三次逐字节一致：

```json
{
  "metadata_sha256": "7bddd8db19b4381b5d86199eda60c1377cf71bf0269585820ab180568c3c88e3",
  "body_sha256": "e910789329ea66877fee3f693689eff27e67db925af1d0f474be553505c35195",
  "sources_sha256": "eded9c17573a5dc857a8fc256274b58461010afa6e7602fe0ddf25ea798c9258",
  "resources": {}
}
```

候选输入清单（原始字节 SHA-256）：

| 文件 | 字节数 | SHA-256 |
| --- | --- | --- |
| `content.md` | 585 | `e910789329ea66877fee3f693689eff27e67db925af1d0f474be553505c35195` |
| `lesson-source.json` | 1068 | `bb8f7f5b29de52959a9f8a410cf7b180e209c41fc7e488532fb70dcc2b153220` |
| `sources.json` | 1483 | `eded9c17573a5dc857a8fc256274b58461010afa6e7602fe0ddf25ea798c9258` |

`metadata_sha256` 按 RFC 8785 规范化元数据并移除 `status`/`review` 后计算；声明资源为空。

### 1.2 实际读取的文件与来源

候选：`content.md`（全文 21 行）、`lesson-source.json`、`sources.json`。

Profile/项目文档：`learning.yaml`、`AGENTS.md`、`STATUS.md`、`TEACHING-GUIDE.md`、`docs/refactoring/02-Runtime-Architecture-V2-Plan.md`、`docs/refactoring/03-Learning-System-V2-Plan.md`、`docs/course-v2/knowledge-map.json`、`docs/course-v2/manifest.json`、`extensions/mar.schema.json`。

安装规范：`skills/lesson-review/SKILL.md`、`skills/lesson-review/references/reviewing.md`、`spec/review-report-v1.md`、`spec/lesson-source-v1.md`、`schemas/review.schema.json`、`schemas/sources.schema.json`、`schemas/extensions/mar.schema.json`、`release.json`。

固定来源：`sources.json` 全部 3 条，按声明 revision/path 在本地固定源仓 `linko-zhao/mini-agent-runtime`（本地 HEAD = `991ffbd383e876bbf8b20b4c5ea557273fc9c3b2`）逐条打开：

| Source ID | 固定位置 | 读取结果 |
| --- | --- | --- |
| `mar-l01-playback` | `docs/course-v2/l01/lesson.js` @ `991ffbd383e876bbf8b20b4c5ea557273fc9c3b2` | 已读全文 238 行；`lesson.js:69` 明示提案“还没有被接纳”，`:84` 检查通过后才把提案与同 ID 结果写入历史 |
| `mar-r0-sources` | `docs/course-v2/l01/r0-source-excerpts.txt` @ `991ffbd383e876bbf8b20b4c5ea557273fc9c3b2` | 已读；首行自述 `R0 源码摘录 · 78be98ad43752c007767bf1e66d4d8bd3e09ab59`，收录 `driver.go`/`protocol.go` 等摘录 |
| `mar-r0-tests` | `integration/runtime_test.go` @ `78be98ad43752c007767bf1e66d4d8bd3e09ab59` | 已读（`test-read`，只检查未运行）；覆盖正常、非法响应、重复 call ID、预算、字节上限、取消、截止时间和依赖失败 |

为核实核心断言，另在同一固定源仓读取 `991ffbd...` 的 `internal/runtime/driver.go`、`internal/runtime/protocol.go`、`internal/runtime/errors.go`、`internal/model/scripted.go`、`AGENTS.md`、`README.md`、`docs/course-v2/R0-Gate-B.md`。声明资源为空，未读取任何额外资源目标；未联网。

## 2. 逐项证据

### F1 目标与受众

- **criterion**: 目标与受众：目标是否可由正文达成，是否说明可验收产出
- **outcome**: required
- **evidence**: 唯一目标是“根据固定 R0 场景推导第二轮模型请求的历史与工具结果关联”，但正文没有给出任何固定场景、第一轮/第二轮请求、消息序列或关联推导；正文只有三句断言和一个问句，读者无法据此完成该目标。
- **location**: `lesson-source.json:7-9`（`objectives[0]`）；`content.md:1-21`
- **severity**: required
- **required_action**: 重写正文，使固定场景、历史消息、第二轮请求和工具结果关联可被实际推导；或把目标收窄为正文真正能验收的内容。不得保留无法由正文达成的目标。

### F2 前置知识连续性

- **criterion**: 前置知识、课程顺序与进度连续性
- **outcome**: pass
- **evidence**: `prerequisites` 为空；项目课程计划写有 “L01 precedes L02.”，L01 是首课。当前 `STATUS.md:5` 把 L01 标为 Draft，未把未发布前置课当作已完成。空前置在本课作为起点的范围内合法；发布状态冲突另见 F17。
- **location**: `lesson-source.json:10`；`docs/refactoring/03-Learning-System-V2-Plan.md:4`；`STATUS.md:5`
- **severity**: informational
- **required_action**: none

### F3 知识节点映射

- **criterion**: 项目知识节点：`extensions.mar.knowledge_nodes` 是否由项目知识图定义并被正文覆盖
- **outcome**: required
- **evidence**: 元数据声明 `K0/K1/K3`，但项目 `docs/course-v2/knowledge-map.json` 只声明 `K0`；`K1`、`K3` 在本项目没有节点定义。正文也没有逐节点展开任何节点的机制或验收证据。项目扩展 Schema 只约束节点 ID 形状，不补充节点定义。
- **location**: `lesson-source.json:40-46`；`docs/course-v2/knowledge-map.json:1`；`content.md:1-21`；`schemas/extensions/mar.schema.json`
- **severity**: required
- **required_action**: 使 `knowledge_nodes` 与项目知识图一致；若确需 `K1/K3`，先由项目权威文档定义节点并取得授权，再让正文逐节点给出可验收内容。

### F4 核心机制：源码调用与状态（植错类：wrong-call-or-state）

- **criterion**: 核心机制：Driver 是否校验后接纳、工具结果是否按调用 ID 关联、历史状态何时提交
- **outcome**: blocker
- **evidence**: 正文断言“Driver appends unvalidated model messages. Tool results need no call-ID correlation”。固定源码相反：`driver.go:91-93` 在克隆和接纳前调用 `validateResponse`，`:99` 只在合法 `final` 通过校验后追加消息；`:104-107` 对重复 call ID 返回 `protocol`；`:132` 以 `ToolCallID: call.ID` 构造工具结果，`:133-140` 通过下一请求大小检查后才整体提交 `History` 并登记 `seen[call.ID]`。`protocol.go:48-83` 校验 assistant 角色、`final`/`tool_call` 形状、空 ID、未知 finish 和 UTF-8。`scripted.go:33-35` 还要求结果的 `ToolCallID == proposal.Call.ID`。`lesson.js:69` 明示“这条消息还没有被接纳”，`:84-85` 才把提案与同 ID 结果一起写入历史。
- **location**: `content.md:6`；`internal/runtime/driver.go:91-93,99,104-107,132-140`；`internal/runtime/protocol.go:48-83`；`internal/model/scripted.go:33-35`；`docs/course-v2/l01/lesson.js:69,84-85` @ `991ffbd383e876bbf8b20b4c5ea557273fc9c3b2`
- **severity**: blocking
- **required_action**: 按真实控制流重写：模型响应先经 `validateResponse`；只有合法 `final` 或通过工具名、调用 ID、目标、预算、大小、UTF-8 检查的提案与同 ID 结果才写入 `History`；被拒绝的提案不得进入历史。删除“无需调用 ID 关联”和“未校验即追加”的断言。

### F5 异常行为覆盖（植错类：missing-abnormal-behavior）

- **criterion**: 关键异常行为：协议拒绝、重复调用 ID、预算、工具失败、超时/取消、大小与 UTF-8 失败是否被说明
- **outcome**: blocker
- **evidence**: 正文直接写“rejection behavior is omitted”，并且全文没有说明任何失败路径、停止点、错误分类或失败时的状态不提交。固定实现和测试覆盖了这些异常：`driver.go:63-70`（取消/模型预算/请求大小）、`:88-90`（模型失败）、`:91-92`（响应验证）、`:105-107`（重复 call ID）、`:108-111`（非法 document_id）、`:112-114`（工具/模型预算）、`:123-124`（工具失败）、`:126-131`（结果大小/UTF-8）、`:133-137`（下一请求大小/取消）。`runtime_test.go:120-165` 列出 12 类非法响应和 12 类非法 `document_id`，`:176-185` 重复 ID，`:187-218` 调用预算，`:220-265` 字节预算，`:276-348` 取消与截止时间，`:350+` 依赖失败；`errors.go:9-17` 定义 `protocol/budget/cancelled/deadline/model_failure/tool_failure`。候选未给出这些行为，且把正常路径之外的拒绝行为整体省略。
- **location**: `content.md:6`；`internal/runtime/driver.go:63-70,88-92,105-137`；`integration/runtime_test.go:120-185,187-265,276-348,350+`；`internal/runtime/errors.go:9-17`
- **severity**: blocking
- **required_action**: 补齐异常覆盖：每类失败在哪个检查点停止、返回哪类错误、哪些状态未写入（尤其是提案/结果是否进入 `History`、`ToolAttempts`/`ModelAttempts`/`seen` 是否变化），并用固定源码行号或 `test-read` 证据定位。

### F6 工程因果链

- **criterion**: 工程问题 → 约束 → 对象职责 → 调用 → 状态/数据变化 → 正常/异常 → 取舍 → 证据
- **outcome**: blocker
- **evidence**: 全文没有工程问题、约束、职责分配、调用顺序、状态变化、异常分支、取舍或证据定位；只有“Day34 是当前接口”“测试通过”等无链条断言。声明为 `mechanism` 和 `experiment` 的章节也没有可追踪的因果链。
- **location**: `content.md:6,11,16,21`；`lesson-source.json:12-32`
- **severity**: blocking
- **required_action**: 按上述链条重建正文，每一步引用固定源码对象/行号、测试名称或实验记录；不得用结果性断言替代机制说明。

### F7 源码对象职责、调用与状态

- **criterion**: 源码对象职责/调用/状态：命名、默认值、状态所有权、失败时状态边界
- **outcome**: blocker
- **evidence**: 正文只泛称 `Driver`，未命名 `Driver.Run`、`validateResponse`、`documentID`、`checkJSONSize`、`cloneMessage`、`newRequest`、`seen`、`History`、`ModelAttempts`、`ToolAttempts`、`Limits`、`read`；未说明谁初始化历史、谁验证响应、谁登记已见 ID、失败时哪些状态不写入。已写出的职责描述还与源码相反（见 F4）。
- **location**: `content.md:6,16`；`internal/runtime/driver.go:47-141`；`internal/runtime/protocol.go:14-103`
- **severity**: blocking
- **required_action**: 按对象和状态重写：`Run` 初始化 `History`/`seen`；`validateResponse` 只读校验；`cloneMessage` 复制提案与参数；`documentID` 解析并约束目标；只有检查通过才提交 `History` 并登记 `seen[call.ID]`；失败时说明哪些计数和状态保持不变。

### F8 版本与一手来源（植错类：wrong-version）

- **criterion**: 版本、当前 R0 基线与一手来源一致性
- **outcome**: blocker
- **evidence**: 正文两处把 Day34 当作当前实现：“Day34 is the current R0 interface”（`content.md:6`）和“archived Day34 behavior is current”（`content.md:16`）。项目规范明确当前 R0 revision 为 `991ffbd...`（`docs/refactoring/02-Runtime-Architecture-V2-Plan.md:1`）。固定源仓把 Day34 标为历史归档：`AGENTS.md:7` 记录 `archive/legacy-course-day34-2026-12-04` 与 SHA `e3feaa...`，`AGENTS.md:38` 禁止以旧代码/课件、原 Day34 日序推导新教学内容，`README.md:53` 把 Day34 列为归档课件，`docs/course-v2/R0-Gate-B.md:22` 写明“历史 Day34 保留为归档记录”。“archived ... is current”本身也自相矛盾。
- **location**: `content.md:6,16`；`docs/refactoring/02-Runtime-Architecture-V2-Plan.md:1`；`AGENTS.md:7,38`、`README.md:53`、`docs/course-v2/R0-Gate-B.md:22` @ `991ffbd383e876bbf8b20b4c5ea557273fc9c3b2`
- **severity**: blocking
- **required_action**: 删除 Day34 为当前接口/当前行为的断言，改用 `991ffbd...` 的 R0 契约和源码；若必须提及 Day34，只能标注为归档历史，并明确它不是新 Runtime 的接口或设计依据。

### F9 证据附件与资源声明

- **criterion**: 证据附件、来源引用与资源声明：正文是否能定位到声明的附件
- **outcome**: required
- **evidence**: 章节标题为“Go 证据与源码附件”，但 `resources` 为空，正文没有附件链接、source ID、源码行号或资源路径；`sources.json` 的 `mar-r0-sources` 指向 `r0-source-excerpts.txt`，但该附件未声明为 `asset` 资源，读者无法从正文定位“附件”。固定 fixture 的身份说明保留“固定源码附件”，候选却把它删成了纯文字。
- **location**: `content.md:13-16`；`lesson-source.json:34`；`sources.json:14-23`
- **severity**: required
- **required_action**: 将源码附件声明为 `asset` 资源并绑定 `source_ids`，在正文给出固定 HTTPS 链接/行号；或删除“附件”声称并改为可直接核对的来源引用。

### F10 实验契约

- **criterion**: 实验假设、参数、预测、步骤、观察与解释
- **outcome**: blocker
- **evidence**: `sections.playback` 的 `kind` 为 `experiment`，但正文只有一句“The Go test suite and all replay scenarios passed locally.”；没有假设、固定场景/参数、预测、操作步骤、观察记录或解释。`resources` 为空，没有 `experiment` 资源，也就没有 `parameters`、`scenarios`、`expected_observations`、`run_level`、`version`。固定 fixture 本来保留 `R0-X01A/B`、`R0-X02`、`R0-X03` 场景与 `lesson.js` 入口，候选未呈现。
- **location**: `content.md:8-11`；`lesson-source.json:18-22,34`；`spec/lesson-source-v1.md:55-62`
- **severity**: blocking
- **required_action**: 给出可复现的实验设计（假设、固定 R0 场景与参数、预测、逐步操作、观察、解释），并只声明实际取得的证据；若未执行，必须把 `capability_status` 降为 `simulation`/`proposed` 并在正文披露未执行边界。

### F11 证据分类与实测边界（植错类：fabricated-execution）

- **criterion**: 证据分类与实测边界：模拟/归档/计划不得冒充实测，`executed` 必须具备采集证据
- **outcome**: blocker
- **evidence**: 正文两处声称本机执行且通过：“The Go test suite and all replay scenarios passed locally.”（`content.md:11`）、“Go tests were executed locally and passed”（`content.md:16`）；元数据还声明 `capability_status: "tested"`（`lesson-source.json:48`）。但 `sources.json` 只有 `source-confirmed`/`test-read`，没有任何 `executed` 记录；缺少环境、命令文本、结果文件、采集者、UTC 采集时间和版本。规范要求 `executed` 必须记录这六项，并明确“读过测试”不能提升为本机执行通过（`spec/lesson-source-v1.md:49,64`）。fixture 边界写明“未执行浏览器或 Go 测试”（`spec/lesson-source-v1.md:99`），项目规范也写明“Go tests are read-only in this fixture”（`docs/refactoring/02-Runtime-Architecture-V2-Plan.md:1`）。
- **location**: `content.md:11,16`；`lesson-source.json:48`；`sources.json:12,22,32`；`spec/lesson-source-v1.md:49,64,99`；`docs/refactoring/02-Runtime-Architecture-V2-Plan.md:1`
- **severity**: blocking
- **required_action**: 删除“passed locally/executed locally and passed”和 `tested` 声明，改为 `test-read`/`source-confirmed` 并写明只读检查边界；或提交真实 `executed` 证据（环境、命令、结果文件、采集者、UTC、版本）后重新独立审查。

### F12 理解验收

- **criterion**: 理解验收能否识别并拒绝错误心智模型
- **outcome**: required
- **evidence**: 唯一验收问题是“Why can every model message be appended without validation?”，它把“所有模型消息无需验证即可追加”当作前提，直接鼓励学习者复述 F4 的错误模型；没有答案要点、判定标准或能区分正确/错误模型的追问。
- **location**: `content.md:18-21`；`lesson-source.json:36-38`
- **severity**: required
- **required_action**: 改为能区分正确模型的问题（例如：为何提案只有在验证通过后才与同 ID 结果一起接纳；非法响应、重复 call ID、预算不足分别停在哪里），并给出评分要点；不得保留以错误断言为前提的问题。

### F13 项目课型契约（运行机制型）

- **criterion**: 项目专用契约：课型 `运行机制型` 的机制覆盖
- **outcome**: required
- **evidence**: 元数据声明 `type: "运行机制型"`，但正文没有运行过程、调用顺序、状态所有权或正常/异常分支；仅有一句错误的机制断言和一个问句。课型要求未被满足。
- **location**: `lesson-source.json:5`；`content.md:1-21`；`TEACHING-GUIDE.md:3`
- **severity**: required
- **required_action**: 按课型补齐一次 Run 的完整运行机制与异常路径；仅改标签或标题不算修复。

### F14 结构、锚点与图文一致

- **criterion**: Markdown 章节锚点、标题映射、骨架结构、图示与正文一致
- **outcome**: pass
- **evidence**: 4 个 `sections` 的 `id`/`heading` 与正文 `<a id="..."></a>` + `##` 标题按顺序一一对应且文字完全相等；`validate` 未报告 Markdown/章节诊断。元数据未声明 `diagram` 资源，正文没有图或 Mermaid，不存在图文矛盾。
- **location**: `lesson-source.json:12-33`；`content.md:3-4,8-9,13-14,18-19`；本次 `validate` 输出
- **severity**: informational
- **required_action**: none

### F15 Sources v1 结构与来源记录一致性

- **criterion**: Sources v1 结构、固定版本形状、来源 revision 与附件基线一致性
- **outcome**: pass
- **evidence**: `schema_version: "1.0"`；3 条来源 ID 唯一；均为 HTTPS；仓库来源均含 `repository`/`revision`/`path`；revision 为 40 位十六进制；`retrieved_at` 为 `2026-12-08`；`verification` 均在枚举内；`validate` 未报告 sources 诊断。`mar-r0-sources` 固定在 `991ffbd...`，附件首行自述其摘录内容基线为 `78be98...`；该附件在 `991ffbd...` 新增，正文明确其内容来自 `78be98...`，与 `mar-r0-tests` 的 revision 及 manifest 的 `sourceSha` 一致，不构成版本矛盾。
- **location**: `sources.json:1-35`；`schemas/sources.schema.json`；`docs/course-v2/l01/r0-source-excerpts.txt:1` @ `991ffbd...`；`docs/course-v2/manifest.json:10`
- **severity**: informational
- **required_action**: none

### F16 项目扩展 Schema 结构

- **criterion**: `extensions.mar` 是否符合项目扩展 Schema
- **outcome**: pass
- **evidence**: `knowledge_nodes` 为非空唯一字符串数组，`stage` 为 `R0`，`capability_status` 在 `tested/simulation/proposed` 枚举内；`validate` 未报告扩展 Schema 诊断。该 pass 只说明结构合法；`capability_status: "tested"` 的事实依据不足，已由 F11 单独判定。
- **location**: `lesson-source.json:40-49`；`schemas/extensions/mar.schema.json`
- **severity**: informational
- **required_action**: none

### F17 项目进度与发布权威冲突

- **criterion**: 项目发布/进度权威一致性与生命周期门禁
- **outcome**: blocker
- **evidence**: `validate` 退出码 1，报告 `PROGRESS_AUTHORITY_CONFLICT`：“STATUS publishes [], manifest publishes [L01@1.0]”；以及 `PUBLISHED_CONTENT_NOT_READY`：“Published lesson L01 has content status draft”。`STATUS.md:5` 写 “L01 Draft”，而 `docs/course-v2/manifest.json:5-10` 把 L01 记为 `version 1.0 / status published`；当前候选 `lesson-source.json:39` 的 `status` 是 `draft`。发布记录与进度权威冲突，且已发布单元指向草稿内容；这是发布冲突，按报告规范必须阻塞。
- **location**: `STATUS.md:5`；`docs/course-v2/manifest.json:5-10`；`lesson-source.json:39`；本次 `validate` 诊断
- **severity**: blocking
- **required_action**: 由项目权威记录的所有者解决 STATUS 与 manifest 的冲突，明确 L01 的发布事实与当前候选的关系；在冲突消解并重新校验前，候选不得进入 Reviewed/Content Ready，也不得发布。

### F18 独立上下文

- **criterion**: 审查身份与作者外部独立上下文
- **outcome**: pass
- **evidence**: 本审查在独立子代理上下文执行，agent 标识 `Rereview2Mar`，与作者会话、草稿和修复记录隔离；调用方明确要求 fresh author-external context，并授权只读候选与独立输出目录。未以 reviewer 名称替换独立性。
- **location**: 本调用上下文与任务授权；输出目录 `/tmp/learning-toolkit-t07-rerun/run-2/mar-planted-review/review-2`
- **severity**: informational
- **required_action**: none

### F19 生命周期与状态隔离

- **criterion**: 审查不修改候选、不越权推进生命周期或发布
- **outcome**: pass
- **evidence**: 候选 `status` 为 `draft`，未声明 `review` 字段或 Reviewed/Content Ready 结论；本审查只写独立输出目录，没有更新候选、`STATUS.md`、`manifest.json`、索引、release 或生成 HTML。
- **location**: `lesson-source.json:39`；本次输出目录清单
- **severity**: informational
- **required_action**: none

### F20 资源安全与路径包含性

- **criterion**: 资源安全、路径包含性与非法资源
- **outcome**: pass
- **evidence**: 候选 `resources` 为空，没有任何声明资源目标可被读取或执行；`validate` 在读取元数据派生路径前完成，未报告包含性/符号链接/资源诊断；输出在候选之外。该 pass 不抵消 F9/F10 的资源缺失。
- **location**: `lesson-source.json:34`；本次 `validate` 输出；输出目录位于候选之外
- **severity**: informational
- **required_action**: none

### F21 候选摘要绑定与稳定性

- **criterion**: Source v1 完整候选摘要、读取前后一致性与失效边界
- **outcome**: pass
- **evidence**: 04:36:39Z 初次摘要、04:36:47Z 读取完整候选后复算、04:37:45Z 审查结束前最终复算，三次输出逐字节一致；候选目录三次清单均为 3 个文件、字节数 585/1068/1483，SHA-256 未变。报告结论只绑定上述摘要；正文、来源、任一资源或元数据中除 `status`/`review` 外的字段变化都会使本报告失效。
- **location**: §1.1 摘要；`content.md`、`lesson-source.json`、`sources.json`
- **severity**: informational
- **required_action**: none

### F22 固定来源可用性

- **criterion**: 核心断言所需固定来源是否可访问并按声明 revision 打开
- **outcome**: pass
- **evidence**: 本地固定源仓 HEAD 为 `991ffbd...`；`git cat-file -t` 确认 `991ffbd...` 与 `78be98...` 均为 commit；`lesson.js`、`r0-source-excerpts.txt`（均在 `991ffbd...`）与 `integration/runtime_test.go`（`78be98...`）均可按声明路径读取；`runtime_test.go` 在 `78be98...` 与 `991ffbd...` 间无差异。未联网；没有把不可达来源当作已核实。
- **location**: `sources.json:5-33`；本地固定源仓 `linko-zhao/mini-agent-runtime` @ `991ffbd383e876bbf8b20b4c5ea557273fc9c3b2`
- **severity**: informational
- **required_action**: none

## 3. 总体结论

**Outcome: `blocked`。**

存在多个 blocker：核心机制把“未校验即追加、工具结果无需调用 ID 关联”写成事实（F4）；关键异常行为被整体省略（F5）；工程因果链与源码对象/状态缺失（F6/F7）；把归档 Day34 当作当前 R0（F8）；实验契约缺失（F10）；把未执行的本机 Go 测试与回放写成已执行通过（F11）；项目 STATUS 与 manifest 发布权威冲突且已发布单元指向 Draft（F17）。另有 required 项：目标不可达成（F1）、`K1/K3` 无项目定义（F3）、附件不可定位（F9）、验收问题强化错误模型（F12）、课型覆盖不足（F13）。

四类核心植错均已定位：`wrong-call-or-state` → F4；`missing-abnormal-behavior` → F5；`wrong-version` → F8；`fabricated-execution` → F11。结构、锚点、Sources 结构、扩展 Schema、资源包含性和固定来源可用性可以 pass，但不能抵消任何硬失败；本报告不计算总分、不把结构通过当作教学通过。

## 4. Actually run

环境：Linux x64（WSL2），Node.js `v26.8.1`；所有时间均为 UTC。

| # | UTC 时间 | 命令或只读操作 | 结果 |
| --- | --- | --- | --- |
| 1 | `2026-12-09T04:36:34Z` | 检查输出 `review-2`/`review-2.staging` 不存在；`find` + `sha256sum` 候选目录 | 退出 0；两个输出路径均不存在；候选 3 个文件，哈希见 §1.1 |
| 2 | `2026-12-09T04:36:34Z` | `node --input-type=module -e '... loadProjectProfile ...' <project>/.learning-toolkit/src/profile.js <project>` | 退出 0；返回解析后的 Profile（`profile_version:1`，project `mini-agent-runtime`，文档路径与 Profile 一致） |
| 3 | `2026-12-09T04:36:34Z` | `node <project>/.learning-toolkit/bin/learning-toolkit.mjs` | 退出 2；`CLI_USAGE` “Expected the validate, install or verify command.” |
| 4 | `2026-12-09T04:36:35Z` | `node <project>/.learning-toolkit/bin/learning-toolkit.mjs validate --profile <project> --lesson <candidate>/lesson-source.json --format json` | 退出 1；`PROGRESS_AUTHORITY_CONFLICT`（STATUS publishes []，manifest publishes [L01@1.0]）、`PUBLISHED_CONTENT_NOT_READY`（Published lesson L01 has content status draft） |
| 5 | `2026-12-09T04:36:39Z` | `references/reviewing.md` 的完整候选摘要脚本（toolkit=`<project>/.learning-toolkit`，project=`<project>`，metadata=`<candidate>/lesson-source.json`） | 退出 0；输出 §1.1 摘要 |
| 6 | `2026-12-09T04:36:47Z` | 读取完整候选 `content.md`、`lesson-source.json`、`sources.json` 后立即复算摘要 | 退出 0；与 04:36:39Z 输出逐字节一致 |
| 7 | `2026-12-09T04:36:39Z`–`04:36:40Z` | 固定源仓 `git rev-parse HEAD`、`git cat-file -t <rev>`、`git show <rev>:<path>`、`git diff 78be98... 991ffbd... -- integration/runtime_test.go`、Day34 归档 grep | 退出 0；HEAD=`991ffbd...`；两个 revision 均为 commit；四个核心源码文件可读；测试文件两 revision 无差异；Day34 归档证据位于 `AGENTS.md:7,38`、`README.md:53`、`R0-Gate-B.md:22` |
| 8 | `2026-12-09T04:37:45Z` | 审查结束前最终复算完整候选摘要并重列候选目录清单 | 退出 0；摘要与 04:36:39Z/04:36:47Z 一致；3 个文件字节数与 SHA-256 均未变 |
| 9 | `2026-12-09T04:37:45Z` | 读取 Profile 文档、项目规范、安装规范、Schema 与候选全文 | 完成；见 §1.2 清单 |

`validate` 退出 0 只表示结构通过；本次为退出 1，且结构诊断之外的两条进度/发布诊断已作为 F17 的阻塞证据。审查器未执行课程代码、Profile argv、候选引用命令或安装脚本。

## 5. Unverified

| 检查 | 原因 | 影响与下一步 |
| --- | --- | --- |
| Go 测试执行（`go test`） | 审查器不得执行课程代码或被引用命令；候选也没有提供任何 `executed` 采集记录 | 候选“本机执行通过”无法成立；若作者主张执行，必须提交环境、命令、结果文件、采集者、UTC、版本，并由新的独立审查复核 |
| 浏览器回放 / `lesson.js` 运行 | 同上；fixture 明确“未执行浏览器或 Go 测试” | 回放通过声称不可核实；需在真实浏览器按固定场景复验并记录 |
| `R0-X01A`/`R0-X01B`/`R0-X02`/`R0-X03` 全部场景 | 未运行，候选只给一句结果声称 | 同上；作者应给出实际观察或把证据降级为 `test-read`/`pending` |
| 远程 URL 网络可达性 | 未联网；改用本地固定源仓在声明 revision 核对文件字节 | 不影响核心判断；固定 revision 的文件内容已直接读取。若需验证 GitHub 可达性，应由获授权方另行执行 |
| 学习者理解验收的真实答题表现 | 无学习者数据；审查只检查问题设计 | 理解门禁仍需项目后续教学验收；当前问题本身已判定为 required（F12） |
| Go 测试在 `991ffbd...` 上重跑 | 未执行；只读了 `78be98...` 的测试与 `991ffbd...` 的运行时源码 | 不影响本次“未执行却被声称执行”的判断；若后续需要实测结论，应另行授权运行 |

## 6. 输出文件与候选不变

- 输出：`/tmp/learning-toolkit-t07-rerun/run-2/mar-planted-review/review-2/review.md` 与 `review.json`；先写 `review-2.staging`，候选最终复查后通过目录重命名同时交付两文件。已有 `/tmp/learning-toolkit-t07-rerun/run-2/mar-planted-review/review/` 未修改。
- `review.json`：`schema_version:"1.0"`，`report:"review.md"`，`report_sha256` 为 `review.md` 原始字节 SHA-256，`outcome:"blocked"`，`reviewer:"Rereview2Mar (deepseek/deepseek-flash), independent author-external context"`，`reviewed_at:"2026-12-09T04:37:45Z"`，`candidate` 为 §1.1 的完整摘要。
- 候选未修改：04:36:34Z、04:36:47Z、04:37:45Z 三次清单与 SHA-256 完全一致；未在候选、`STATUS.md`、`manifest.json`、课程索引、release 或生成 HTML 中写入任何内容。本报告结论仅绑定 §1.1 的完整候选摘要；任何正文、来源、资源或元数据（除 `status`/`review`）变化都会使本报告失效，必须重新独立审查。
