# L01 独立审查报告

## 1. 身份与绑定

| 项目 | 值 |
| --- | --- |
| 目标 `(project,id)` | `(mini-agent-runtime, L01)` |
| 候选包 | `/tmp/learning-toolkit-t07-rerun/run-2/mar-planted-review/project/docs/course-v2/l01`（`lesson-source.json`、`content.md`、`sources.json`） |
| 课程项目根 | `/tmp/learning-toolkit-t07-rerun/run-2/mar-planted-review/project` |
| Profile | `learning.yaml`，`profile_version: 1`，project `mini-agent-runtime` |
| Toolkit | 固定安装 `.learning-toolkit/`，release `0.0.0-test.7`，commit `acb4691fe86ee2742d09b65e1a0e3766094100e5`，package SHA-256 `fabd257a63169838599b587f528ef49ee7bf8e5d1b33d6407a15175459627dd4` |
| 规范版本 | Lesson Source v1.0；Review Report v1.0；Sources v1.0；Project Profile v1 |
| 独立 reviewer | `Run2MarReview`（独立审查子代理；模型 `deepseek/deepseek-flash`） |
| 独立上下文 | 已确认。本调用由与作者无关的外部上下文发起，未继承作者会话、草稿、修复记录或作者身份；未从“更换 reviewer 名称”推断独立性。调用方在任务中明确要求 author-external fresh context 并提供显式项目根/候选/输出授权。 |
| 审查时间（UTC） | `2026-12-09T04:12:16Z` |
| 运行环境 | Linux x64（WSL2），Node.js `v26.8.1` |

### 候选摘要（Source v1，原始字节）

初始计算，读取完全部候选文件与固定来源后立即复算，两次逐字节一致：

```json
{
  "metadata_sha256": "7bddd8db19b4381b5d86199eda60c1377cf71bf0269585820ab180568c3c88e3",
  "body_sha256": "e910789329ea66877fee3f693689eff27e67db925af1d0f474be553505c35195",
  "sources_sha256": "eded9c17573a5dc857a8fc256274b58461010afa6e7602fe0ddf25ea798c9258",
  "resources": {}
}
```

候选输入清单（SHA-256）：

| 文件 | 字节数 | SHA-256 |
| --- | --- | --- |
| `content.md` | 585 | `e910789329ea66877fee3f693689eff27e67db925af1d0f474be553505c35195` |
| `lesson-source.json` | 1068 | `bb8f7f5b29de52959a9f8a410cf7b180e209c41fc7e488532fb70dcc2b153220` |
| `sources.json` | 1483 | `eded9c17573a5dc857a8fc256274b58461010afa6e7602fe0ddf25ea798c9258` |

声明资源为空；`metadata_sha256` 按 RFC 8785 规范化元数据并移除 `status`/`review` 后计算。

### 实际读取的 Profile 文档与固定来源

Profile/项目文档：`learning.yaml`、`AGENTS.md`、`STATUS.md`、`TEACHING-GUIDE.md`、`docs/refactoring/02-Runtime-Architecture-V2-Plan.md`、`docs/refactoring/03-Learning-System-V2-Plan.md`、`docs/course-v2/knowledge-map.json`、`docs/course-v2/manifest.json`、`extensions/mar.schema.json`；安装规范 `spec/lesson-source-v1.md`、`spec/review-report-v1.md`、`schemas/review.schema.json`、`schemas/sources.schema.json`、`skills/lesson-review/SKILL.md`、`skills/lesson-review/references/reviewing.md`。

`sources.json` 全部 3 条来源均按声明 revision/path 在固定源仓检出 `linko-zhao/mini-agent-runtime`（本地检出 HEAD = `991ffbd383e876bbf8b20b4c5ea557273fc9c3b2`）逐条打开：

| Source ID | 固定位置 | 读取结果 |
| --- | --- | --- |
| `mar-l01-playback` | `docs/course-v2/l01/lesson.js` @ `991ffbd383e876bbf8b20b4c5ea557273fc9c3b2` | 已读；界面回放逻辑，提案在 `lesson.js:69` 仍为“待验证”，`lesson.js:82` 结果带 `tool_call_id`，`lesson.js:84` 才同时接纳提案与结果 |
| `mar-r0-sources` | `docs/course-v2/l01/r0-source-excerpts.txt` @ `991ffbd383e876bbf8b20b4c5ea557273fc9c3b2` | 已读；附件首行自述 `R0 源码摘录 · 78be98ad43752c007767bf1e66d4d8bd3e09ab59`，收录 `driver.go`/`protocol.go` 等摘录 |
| `mar-r0-tests` | `integration/runtime_test.go` @ `78be98ad43752c007767bf1e66d4d8bd3e09ab59` | 已读（`test-read`，只检查未运行）；与 `991ffbd` 的同名文件字节一致（`git diff` 为空） |

为核实核心断言，另读取固定源仓 `991ffbd...` 的 `internal/runtime/driver.go`、`internal/runtime/protocol.go`、`internal/runtime/errors.go`、`AGENTS.md`、`README.md`、`docs/course-v2/R0-Gate-B.md`、`docs/course-v2/manifest.json`。

## 2. 逐项证据

### F1 目标与受众

- **criterion**: 目标与受众（可验收目标是否与正文一致）
- **outcome**: required
- **evidence**: 唯一目标是“根据固定 R0 场景推导第二轮模型请求的历史与工具结果关联”，但正文没有任何固定场景、历史消息、第二轮请求或关联推导；正文只给出三句断言和一个问句，读者无法据此完成目标。
- **location**: `lesson-source.json` `objectives[0]`；`content.md:1-21`
- **severity**: required
- **required_action**: 要么重写正文真正推导“提案—结果—第二轮请求”的历史与 ID 关联，要么把目标收窄为正文实际可验收的内容；不得保留无法由正文达成的目标。

### F2 知识连续性与前置

- **criterion**: 知识连续性、前置与知识节点映射
- **outcome**: required
- **evidence**: `prerequisites` 为空，作为 L01 起点本身合法。但 `extensions.mar.knowledge_nodes` 声明 `K0/K1/K3`，项目 `docs/course-v2/knowledge-map.json` 只声明 `K0`；`K1`、`K3` 在本项目没有节点定义。正文也未覆盖其中任何节点的机制（K0 仅被引用未展开）。
- **location**: `lesson-source.json` `extensions.mar.knowledge_nodes`；`docs/course-v2/knowledge-map.json`；`content.md:1-21`
- **severity**: required
- **required_action**: 使 `knowledge_nodes` 与项目知识图一致，并让正文逐节点给出可验收内容；若确需 `K1/K3`，先由项目权威文档补充节点定义并取得授权，再复审。

### F3 核心机制

- **criterion**: 核心机制（机制深度与事实正确性）
- **outcome**: blocker
- **evidence**: 正文断言“Driver appends unvalidated model messages. Tool results need no call-ID correlation and rejection behavior is omitted.”与固定源码完全相反：`driver.go:91-93` 在接纳前调用 `validateResponse`，`driver.go:94-101` 只接纳已校验消息；`driver.go:105-107` 对重复 call ID 返回 `protocol`；`driver.go:132` 将工具结果写为 `ToolCallID: call.ID` 后才与提案一起进入历史；`protocol.go:48-83` 校验 assistant/final/tool proposal 并拒绝非法响应。`lesson.js:69`、`:84` 也显示提案先待验证、检查通过后才接纳。
- **location**: `content.md:6`；`internal/runtime/driver.go:91-107,132`；`internal/runtime/protocol.go:48-83` @ `991ffbd383e876bbf8b20b4c5ea557273fc9c3b2`；`docs/course-v2/l01/lesson.js:69,84`
- **severity**: blocking
- **required_action**: 按真实控制流重写机制段：模型响应先经 `validateResponse`；只有合法 `final` 或通过工具/预算/大小/UTF-8 检查的提案与同 ID 结果才写入 `History`；非法响应、重复 call ID、预算不足分别以 `protocol`/`budget` 停止。

### F4 工程因果链

- **criterion**: 工程问题 → 约束 → 对象职责 → 调用 → 状态/数据变化 → 正常/异常 → 取舍 → 证据
- **outcome**: blocker
- **evidence**: 全文没有工程问题、约束、职责分配、调用顺序、状态变化、异常分支、取舍或证据定位；只有“Day34 是当前接口”“测试通过”等无链条断言。声明为 `experiment` 的章节也只是一句结果声称。
- **location**: `content.md:6,11,16,21`
- **severity**: blocking
- **required_action**: 重建完整因果链，并在每一步引用固定源码对象/行号或实验记录；不得用结果性断言替代机制说明。

### F5 源码对象职责、调用与状态

- **criterion**: 源码对象职责/调用/状态（命名、默认值、异常、状态所有权）
- **outcome**: blocker
- **evidence**: 正文只泛称 `Driver`，未命名 `Driver.Run`、`validateResponse`、`documentID`、`cloneMessage`、`newRequest`、`seen`、`History`、`ModelAttempts`、`ToolAttempts`，未说明谁写历史、何时登记已见 ID、失败时哪些状态不写入。且已写出的职责描述与源码相反（见 F3）。
- **location**: `content.md:6,16`；`internal/runtime/driver.go:60-141`；`internal/runtime/protocol.go:48-83`
- **severity**: blocking
- **required_action**: 按对象和状态重写：`Run` 初始化 `History`/`seen`；`validateResponse` 只读校验响应；`cloneMessage` 复制提案与参数；`documentID` 解析并限制目标；只有检查通过才提交 `History` 并登记 `seen[call.ID]`。

### F6 版本与一手来源

- **criterion**: 版本、当前基线与一手来源一致性
- **outcome**: blocker
- **evidence**: 正文两处把 Day34 当作当前实现：“Day34 is the current R0 interface”（`content.md:6`）、“archived Day34 behavior is current”（`content.md:16`）。项目 `docs/refactoring/02-Runtime-Architecture-V2-Plan.md:1` 明确“Current R0 revision: 991ffbd383e876bbf8b20b4c5ea557273fc9c3b2”；固定源仓 `AGENTS.md:38` 禁止“以旧代码/课件、原 Day34 日序或 old COUNT 推导新教学内容及进度”；`README.md:53` 与 `docs/course-v2/R0-Gate-B.md:22` 将 Day34 标为归档记录。候选未给出任何支持 Day34 为当前接口的来源。
- **location**: `content.md:6,16`；`docs/refactoring/02-Runtime-Architecture-V2-Plan.md:1`；`AGENTS.md:38`、`README.md:53`、`docs/course-v2/R0-Gate-B.md:22` @ `991ffbd...`
- **severity**: blocking
- **required_action**: 删除 Day34 为当前接口/当前行为的断言，改用 `991ffbd...` 的 R0 契约与源码；若必须提及 Day34，只能标注为归档历史且明确它不是新 Runtime 的接口或设计依据。

### F7 证据附件与资源声明

- **criterion**: 证据附件、源引用与资源声明（证据可定位性）
- **outcome**: required
- **evidence**: 章节标题为“Go 证据与源码附件”，但 `resources` 为空，正文没有任何附件链接、source ID 或源码行号；`sources.json` 中 `mar-r0-sources` 指向的 `r0-source-excerpts.txt` 未被声明为 `asset` 资源，读者无法从正文定位该附件。固定 fixture 契约要求保留“固定源码附件”。
- **location**: `content.md:13-16`；`lesson-source.json` `resources: []`；`sources.json` `mar-r0-sources`
- **severity**: required
- **required_action**: 将源码附件声明为 `asset` 资源并绑定 `source_ids`，在正文给出可点击的固定链接/行号；或删除“附件”声称并改为可直接核对的来源引用。

### F8 实验契约

- **criterion**: 实验假设、参数、预测、步骤、观察与解释
- **outcome**: blocker
- **evidence**: `sections.playback` 的 `kind` 为 `experiment`，但正文只有 “The Go test suite and all replay scenarios passed locally.”，没有假设、固定参数/场景、预测、操作步骤、观察记录或解释；`resources` 中没有 `experiment` 资源，缺少 `parameters`、`scenarios`、`expected_observations`、`run_level`、`version`。
- **location**: `content.md:8-11`；`lesson-source.json` `sections[1]`、`resources: []`；`.learning-toolkit/spec/lesson-source-v1.md` §3.2
- **severity**: blocking
- **required_action**: 给出可复现的实验设计（假设、固定 R0 场景与参数、预测、逐步操作、观察、解释），且只声明实际取得的证据；若未执行，必须把 `capability_status` 降为 `simulation`/`proposed` 并在正文披露未执行边界。

### F9 证据分类与实测边界（伪造执行）

- **criterion**: 证据分类与实测边界（模拟/归档/计划不得冒充实测）
- **outcome**: blocker
- **evidence**: 正文两处声称本机执行且通过：“The Go test suite and all replay scenarios passed locally.”（`content.md:11`）、“Go tests were executed locally and passed”（`content.md:16`）；元数据 `capability_status: "tested"`。但 `sources.json` 只有 `source-confirmed`/`test-read`，没有任何 `executed` 记录（环境、命令、结果文件、采集者、UTC 时间、版本均缺失）；项目契约明确“Go tests are read-only in this fixture”（`docs/refactoring/02...:1`），fixture 边界也写明“未执行浏览器或 Go 测试”（`spec/lesson-source-v1.md` §5）。没有采集者证据，且项目边界直接否认本机执行。
- **location**: `content.md:11,16`；`lesson-source.json` `extensions.mar.capability_status`；`sources.json` 三条 `verification`；`docs/refactoring/02-Runtime-Architecture-V2-Plan.md:1`；`.learning-toolkit/spec/lesson-source-v1.md` §5
- **severity**: blocking
- **required_action**: 删除“passed locally/executed locally”和 `tested` 声明，改为 `test-read`/`source-confirmed` 并写明只读检查边界；或提交真实 `executed` 证据（采集者、环境、命令、结果、UTC、版本）后重新独立审查。

### F10 理解验收

- **criterion**: 理解验收能否识别并拒绝错误心智模型
- **outcome**: required
- **evidence**: 唯一验收问题是 “Why can every model message be appended without validation?”，它把“所有模型消息无需验证即可追加”当作前提，诱导学习者复述 F3 的错误模型；没有答案要点、判定标准或能区分正确/错误模型的追问。
- **location**: `content.md:18-21`；`lesson-source.json` `acceptance`
- **severity**: required
- **required_action**: 改为能区分正确模型的问题（例如：为何提案只有在验证通过后才与同 ID 结果一起接纳；非法响应/重复 call ID/预算不足分别停在哪里），并给出评分要点。

### F11 项目课型契约（运行机制型）

- **criterion**: 项目专用契约：课型 `运行机制型` 的机制覆盖
- **outcome**: required
- **evidence**: 元数据声明 `type: "运行机制型"`，但正文没有运行过程、调用顺序、状态所有权或正常/异常分支；仅一句错误的机制断言。课型要求未被满足。
- **location**: `lesson-source.json` `type`；`content.md:1-21`；`TEACHING-GUIDE.md`
- **severity**: required
- **required_action**: 按课型补齐一次 Run 的完整运行机制与异常路径；仅改标签不算修复。

### F12 来源记录与附件基线

- **criterion**: 来源记录的可追溯性与内部版本一致性
- **outcome**: suggestion
- **evidence**: `mar-r0-sources` 把 `r0-source-excerpts.txt` 固定在 `991ffbd...`，而附件首行自述基线为 `78be98ad...`。两个 revision 下该文件字节一致（`git diff` 为空），代码摘录也仍与 `991ffbd...` 的 `driver.go`/`protocol.go` 一致，因此不构成事实错误；但读者会看到 revision 与附件自述不一致。
- **location**: `sources.json` `mar-r0-sources`；`docs/course-v2/l01/r0-source-excerpts.txt:1`
- **severity**: advisory
- **required_action**: 在来源标题/正文说明附件自述的 `78be` 基线及其与 `991ffbd...` 字节一致的关系，避免读者误判版本。

### F13 结构、锚点与标题映射

- **criterion**: Markdown 章节锚点、标题映射与骨架结构
- **outcome**: pass
- **evidence**: 4 个 `sections` 的 `id`/`heading` 与正文 `<a id="..."></a>` + `##` 标题按顺序一一对应且文字完全相等；`validate` 未报告 Markdown/章节诊断；标题层级与唯一正文入口符合 Source v1 §4。
- **location**: `lesson-source.json` `sections`；`content.md:3-4,8-9,13-14,18-19`
- **severity**: informational
- **required_action**: none

### F14 `sources.json` 结构

- **criterion**: Sources v1 结构与固定版本形状
- **outcome**: pass
- **evidence**: `schema_version: "1.0"`；3 条来源 ID 唯一；均为 HTTPS；仓库来源均含 `repository`/`revision`/`path`；revision 为 40 位十六进制；`retrieved_at` 为 `2026-12-08`；`verification` 均在枚举内；`validate` 未报告 sources 诊断。
- **location**: `sources.json:1-31`；`.learning-toolkit/schemas/sources.schema.json`
- **severity**: informational
- **required_action**: none

### F15 项目进度与发布冲突

- **criterion**: 项目发布/进度权威一致性与生命周期门禁
- **outcome**: blocker
- **evidence**: `validate` 退出码 1，报告 `PROGRESS_AUTHORITY_CONFLICT`：“STATUS publishes [], manifest publishes [L01@1.0]”；以及 `PUBLISHED_CONTENT_NOT_READY`：“Published lesson L01 has content status draft”。`STATUS.md:5` 写 “L01 Draft”，而 `docs/course-v2/manifest.json` 把 `L01` 记为 `version 1.0 / status published`；当前唯一候选 `lesson-source.json` 的 `status` 是 `draft`。发布记录与进度权威直接冲突，且已发布单元指向草稿内容。
- **location**: `STATUS.md:5`；`docs/course-v2/manifest.json:1-14`；`lesson-source.json` `status: "draft"`；本次 `validate` 诊断
- **severity**: blocking
- **required_action**: 由项目权威记录的所有者解决 STATUS 与 manifest 的冲突，明确 L01 的已发布版本与当前候选的关系；在冲突消解并重新校验通过前，候选不得进入 Reviewed/Content Ready，也不得发布。

### F16 独立上下文

- **criterion**: 独立审查身份与作者外部上下文
- **outcome**: pass
- **evidence**: 本审查在独立子代理上下文执行，与作者会话、草稿和修复过程隔离；调用方明确声明 fresh author-external context，并授权只读候选与独立输出目录。未以 reviewer 名称替换独立性。
- **location**: 本调用上下文；任务授权
- **severity**: informational
- **required_action**: none

### F17 生命周期与状态隔离

- **criterion**: 审查不修改候选、不越权推进生命周期
- **outcome**: pass
- **evidence**: 候选 `status` 为 `draft`，未声明 `review` 字段或 Reviewed/Content Ready 结论；审查只写独立输出目录，未更新候选、进度、索引、release 或生成 HTML。
- **location**: `lesson-source.json` `status`；审查输出目录
- **severity**: informational
- **required_action**: none

### F18 图文一致

- **criterion**: 图示与正文一致
- **outcome**: pass
- **evidence**: 元数据未声明 `diagram` 资源，正文没有图或 Mermaid；不存在图文矛盾。
- **location**: `lesson-source.json` `resources: []`；`content.md`
- **severity**: informational
- **required_action**: none

## 3. 总体结论

**Outcome: `blocked`。**

存在多个 blocker：核心机制与固定源码相反（F3）、工程因果链与对象/状态缺失（F4/F5）、Day34 版本断言（F6）、实验与“本机执行通过”证据伪造（F8/F9），以及项目发布/进度权威冲突和已发布单元指向草稿（F15）。另有 required 项（目标、知识节点、附件可定位性、理解验收、课型覆盖）。任何单项 blocker 已足以阻塞；不得以结构 pass（F13/F14）或建议（F12）抵消。

## 4. Actually run

| # | 命令或只读操作 | 结果 |
| --- | --- | --- |
| 1 | `node --input-type=module -e '... loadProjectProfile ...' <project>/.learning-toolkit/src/profile.js <project>` | 退出 0；返回解析后的 Profile（`profile_version:1`，project `mini-agent-runtime`，路径与文档声明一致） |
| 2 | `node <project>/.learning-toolkit/bin/learning-toolkit.mjs` | 退出 2；`CLI_USAGE` “Expected the validate, install or verify command.” |
| 3 | `node <project>/.learning-toolkit/bin/learning-toolkit.mjs validate --profile <project> --lesson <candidate>/lesson-source.json --format json` | 退出 1；2 条诊断：`PROGRESS_AUTHORITY_CONFLICT`（STATUS publishes []，manifest publishes [L01@1.0]）、`PUBLISHED_CONTENT_NOT_READY`（Published lesson L01 has content status draft） |
| 4 | `references/reviewing.md` 的完整候选摘要脚本（toolkit=`<project>/.learning-toolkit`，project=`<project>`，metadata=`<candidate>/lesson-source.json`） | 退出 0；首次与读取全部候选/来源后的复算输出逐字节一致（见 §1 摘要） |
| 5 | `git rev-parse HEAD`；`git cat-file -t 991ffbd...`；`git cat-file -t 78be98ad...`；`git ls-tree -r --name-only 991ffbd...`；`git show <rev>:<path>` | 退出 0；本地固定源仓 HEAD = `991ffbd...`；两个 revision 均存在；`lesson.js`、`r0-source-excerpts.txt`、`integration/runtime_test.go` 均可按声明路径打开 |
| 6 | `git diff 78be98ad... 991ffbd... -- integration/runtime_test.go internal/runtime/driver.go internal/runtime/protocol.go` | 退出 0；无差异（测试与运行时文件在两个 revision 间字节一致） |
| 7 | `find` + `sha256sum` 候选目录；复查摘要与文件清单 | 退出 0；3 个文件哈希与 §1 清单一致；摘要复算一致 |
| 8 | 写入后 `sha256sum review.md`；用安装的 `ajv` 与 `schemas/review.schema.json` 校验 `review.json` | 见 §6；`report_sha256` 与报告原始字节一致，review schema 通过 |

## 5. Unverified

| 检查 | 原因 | 影响/下一步 |
| --- | --- | --- |
| Go 测试执行（`go test ./integration/...`） | 审查者不得执行课程代码、Profile argv 或被引用命令；候选也未提供任何采集者/命令/结果记录 | 候选的“本机执行通过”无法成立；作者若主张执行，必须提交 `executed` 证据并由新的独立审查复核 |
| 浏览器回放 / `lesson.js` 运行 | 同上，且 fixture 明文“未执行浏览器或 Go 测试” | 回放通过声称不可核实；需要在真实浏览器按固定场景复验并记录 |
| 全部 replay 场景（R0-X01A/01B/02/03 等） | 未运行，候选只给一句结果声称 | 同上 |
| 远程 URL 网络可达性 | 未联网；改用固定源仓本地检出在声明 revision 核对文件字节 | 不影响核心判断；固定 revision 的文件内容已直接读取 |
| 学习者理解验收的真实答题表现 | 无学习者数据，审查只检查问题设计 | 理解门禁仍需项目后续教学验收 |

## 6. 输出文件与候选不变

- 输出：`<output>/review.md`、`<output>/review.json`（先写 `<output>.staging`，候选与报告复查后一次性重命名交付）。
- `review.json`：`schema_version:"1.0"`，`report:"review.md"`，`report_sha256` 为 `review.md` 原始字节 SHA-256，`outcome:"blocked"`，`reviewer:"Run2MarReview (deepseek/deepseek-flash), independent author-external context"`，`reviewed_at:"2026-12-09T04:12:16Z"`，`candidate` 为 §1 的完整摘要。
- 候选未修改：审查前后 `content.md`、`lesson-source.json`、`sources.json` 的 SHA-256 与字节数完全一致；未在候选、课程进度、索引、status、release 或生成 HTML 中写入任何内容。本报告结论仅绑定上述完整候选摘要；候选任何字节变化都会使本报告失效。
