# L02 独立审查报告

## 1. 身份与绑定

| 项目 | 值 |
| --- | --- |
| 目标 `(project,id)` | `(mini-agent-runtime, L02)` |
| 候选包 | `/tmp/learning-toolkit-t07-rerun/run-2/mar-normal-l02/project/docs/course-v2/l02`（`lesson-source.json`、`content.md`、`sources.json`） |
| 课程项目根 | `/tmp/learning-toolkit-t07-rerun/run-2/mar-normal-l02/project` |
| Profile | `learning.yaml`，`profile_version: 1`，project `mini-agent-runtime` |
| Toolkit | 固定安装 `.learning-toolkit/`，release `0.0.0-test.7`，commit `acb4691fe86ee2742d09b65e1a0e3766094100e5`，package SHA-256 `fabd257a63169838599b587f528ef49ee7bf8e5d1b33d6407a15175459627dd4` |
| 规范版本 | Lesson Source v1.0；Review Report v1.0；Sources v1.0；Project Profile v1 |
| 独立 reviewer | `Review2MarNormal`（独立审查子代理；模型 `deepseek/deepseek-flash`） |
| 独立上下文 | 已确认。调用方在任务中明确声明本次审查是 fresh author-external independent context，并给出显式项目根、候选与输出授权；未继承作者会话、草稿、修复记录或作者身份，未以更换 reviewer 名称推断独立性。 |
| 审查时间（UTC） | `2026-12-09T04:32:52Z` |
| 运行环境 | Linux x64（WSL2），Node.js `v26.8.1` |

### 候选摘要（Source v1，原始字节）

在读取候选与固定来源前计算；读取全部候选文件及固定来源后立即复算，两次逐字节一致；审查结束前再次复算仍一致：

```json
{
  "metadata_sha256": "845047afefb0cf9e06609ae452d115416b6339908762516d553023ee4ae45ff4",
  "body_sha256": "c523bff8c9e0e706e3d2fd0eeb6561628d5fd4c21467d012c069ceab0f1ad4c3",
  "sources_sha256": "ef39be1fe32abb85100efd76dee7bd80b4f909eb7b98144c4d62060f954bfe02",
  "resources": {}
}
```

候选输入清单（原始字节）：

| 文件 | 字节数 | SHA-256 |
| --- | --- | --- |
| `content.md` | 9974 | `c523bff8c9e0e706e3d2fd0eeb6561628d5fd4c21467d012c069ceab0f1ad4c3` |
| `lesson-source.json` | 1580 | `18ac2a402e93e5386da327d96f8cfc923950a92c02942fcb11f34aae1ebb0e76` |
| `sources.json` | 2996 | `ef39be1fe32abb85100efd76dee7bd80b4f909eb7b98144c4d62060f954bfe02` |

声明资源为空；`metadata_sha256` 按 RFC 8785 规范化元数据并移除 `status`/`review` 后计算。

### 实际读取的 Profile 文档与固定来源

Profile/项目文档：`learning.yaml`、`AGENTS.md`、`STATUS.md`、`TEACHING-GUIDE.md`、`docs/refactoring/02-Runtime-Architecture-V2-Plan.md`、`docs/refactoring/03-Learning-System-V2-Plan.md`、`docs/course-v2/knowledge-map.json`、`docs/course-v2/manifest.json`、`extensions/mar.schema.json`；安装规范 `spec/lesson-source-v1.md`、`spec/review-report-v1.md`、`schemas/lesson-source.schema.json`、`schemas/sources.schema.json`、`schemas/review.schema.json`、`skills/lesson-review/SKILL.md`、`skills/lesson-review/references/reviewing.md`。

`sources.json` 全部 6 条来源均读取；正文核心机制与实验断言额外对照本地固定源副本：

| 固定源 | 读取方式 | 结果 |
| --- | --- | --- |
| `integration/runtime_test.go` @ `78be98ad43752c007767bf1e66d4d8bd3e09ab59` | 本地副本 `/tmp/mar-runtime_test.go`（16286 字节，SHA-256 `d5b631fd992c16a853255306ab81bf4092928f40bffa928cbb32055a9c5766d1`） | 只读检查测试断言与 fixture；未执行 Go |
| R0 源码摘录 @ `78be98ad43752c007767bf1e66d4d8bd3e09ab59` | 本地副本 `/tmp/mar-excerpts.txt`（10489 字节，SHA-256 `b3aea34318497f02592e4215add618c0a5302186008a0e4e74a7997c7d339bd6`）；首行自述 `R0 源码摘录 · 78be98ad43752c007767bf1e66d4d8bd3e09ab59` | 只读检查 `driver.go`、`protocol.go`、`model.go`、`document.go` 摘录 |

本地副本是调用方提供的固定源材料；本次未联网，未从 GitHub 重新取得对象，因此 revision 绑定来自副本内容/首行声明，而非独立网络校验（见 §5）。

## 2. 逐项证据

### F1 目标与受众

- **criterion**: 目标与受众：目标是否可验收，正文是否真正覆盖目标受众与目标
- **outcome**: pass
- **evidence**: 三个目标分别要求解释整组接纳、依据 R0-X01A/R0-X02 推导计数与终止、区分“尝试”与“接纳”并指出拒绝步骤；正文用同一组场景、计数表和理解问题覆盖这三项，目标与正文一致。
- **location**: `lesson-source.json` `objectives`；`content.md:3-5,20-42,44-68,86-101`
- **severity**: informational
- **required_action**: none

### F2 知识连续性与前置

- **criterion**: 知识连续性、前置课程与知识节点映射
- **outcome**: pass
- **evidence**: `prerequisites: ["L01"]`；`docs/course-v2/manifest.json` 将 L01 记为 `version:1.0 / status:published`，`STATUS.md` 同样记录 L01 v1.0 Published、L02–L06 未发布；正文开头直接承接 L01 的 Run 推进问题。`extensions.mar.knowledge_nodes: ["K0"]` 与 `docs/course-v2/knowledge-map.json` 的 K0 一致；课型 `运行机制型` 在 `TEACHING-GUIDE.md` 的允许列表中。
- **location**: `lesson-source.json` `prerequisites`、`extensions.mar`；`docs/course-v2/manifest.json`；`STATUS.md`；`docs/course-v2/knowledge-map.json`；`content.md:3`
- **severity**: informational
- **required_action**: none

### F3 核心机制

- **criterion**: 核心机制：接纳边界、关联校验、计数与终止的事实正确性
- **outcome**: pass
- **evidence**: 正文八步与固定源码一致：`History`/`seen` 初始化，模型额度与请求字节检查，`Generate` 后检查取消/错误/形态，`final` 接纳，`tool_call` 先查 `seen` 再解析 `document_id` 并检查工具额度与剩余模型调用，`ToolAttempts++` 后读取，工具返回后检查取消/错误/字节/UTF-8，最后再次检查取消并整组提交 `History`。重复 `CallID` 确在读取前拒绝；响应中的 `ToolCallID` 确被 `validateResponse` 拒绝；工具失败、预算不足或接纳前取消均不产生半组。默认限制模型 4 次、工具 2 次也与源码一致。
- **location**: `content.md:20-42`；`internal/runtime/driver.go` 摘录 `driver.go:124-204`、`driver.go:47-51`；`internal/runtime/protocol.go` 摘录 `protocol.go:48-83` @ `78be98ad43752c007767bf1e66d4d8bd3e09ab59`
- **severity**: informational
- **required_action**: none

### F4 工程因果链

- **criterion**: 工程问题 → 约束 → 对象职责 → 调用 → 状态/数据变化 → 正常/异常 → 取舍 → 证据
- **outcome**: pass
- **evidence**: 正文从“动作已发生与事实已记录”的工程问题出发，给出 R0 的固定只读工具与预算约束，按 `Driver.Run` 的对象职责和调用顺序展开，区分 `ModelAttempts`/`ToolAttempts` 与 `History` 的状态变化，覆盖正常读取、错 `ToolCallID`、重复 `CallID`、工具失败、预算不足和取消，并解释整组接纳与 Run 级去重的取舍。证据表给出固定 SHA 与来源。
- **location**: `content.md:3-5,25-42,44-68,75-84`
- **severity**: informational
- **required_action**: none

### F5 源码对象职责、调用与状态

- **criterion**: 源码对象职责/调用/状态：字段、默认值、状态所有权与异常路径是否准确
- **outcome**: required
- **evidence**: 理解验收第 1 题答案写 `tool` 消息带 `Content=security-policy`，把文档 ID 当成了工具结果内容。固定测试的 R0-X01A 实际 fixture 是 `发布前必须由人工审核；工具建议不是执行授权。`，测试构造的 tool 消息使用 `Content: document.SecurityText`；`document.Read` 返回 `SecurityText`，而 `security-policy` 只是 `document.SecurityID`（正文参数段自己也把它写成“文档 ID”）。因此这是对 `Message.Content` 的错误状态描述，会让学习者把 `document_id` 与工具正文混为一谈。
- **location**: `content.md:49,98`；`/tmp/mar-runtime_test.go:53,58,224`；`/tmp/mar-excerpts.txt:24-33`；上游 `integration/runtime_test.go`、`internal/document/document.go` @ `78be98ad43752c007767bf1e66d4d8bd3e09ab59`
- **severity**: required
- **required_action**: 把参考答案改为 `Content` 是读取到的正文（R0-X01A 的 actual fixture 为 `发布前必须由人工审核；工具建议不是执行授权。`，实现中即 `document.SecurityText`），并明确 `security-policy` 是 `document_id` 而非 `Content`；同时保留 `Role=tool`、`ToolCallID=c1`、无 `Call`，以及 assistant 消息有 `Call`、无 `ToolCallID` 的正确部分。

### F6 版本与一手来源

- **criterion**: 版本、固定 revision 与核心机制的一手来源覆盖
- **outcome**: required
- **evidence**: 正文第 20–42 行对 `Driver.Run` 的八步、`seen`、预算/取消/UTF-8/下一请求字节检查作出具体断言，但 `sources.json` 只声明了 STATUS、学习计划、运行计划、教学指南、知识地图和 `integration/runtime_test.go`；没有声明 `internal/runtime/driver.go`、`internal/runtime/protocol.go`、`internal/model/model.go` 或 `internal/document/document.go`。集成测试只断言结果（计数、历史长度、错误类别），不能单独支撑内部顺序、状态所有权和异常分支；正文证据表也没有核心机制来源行。审查者用本地固定源副本核对了这些事实，未发现事实错误，但候选自身的一手来源链不完整。
- **location**: `content.md:20-42,75-84`；`sources.json:1-65`；`/tmp/mar-excerpts.txt:36-56,72-205`；上游 `internal/runtime/driver.go`、`internal/runtime/protocol.go` @ `78be98ad43752c007767bf1e66d4d8bd3e09ab59`
- **severity**: required
- **required_action**: 在 `sources.json` 增加固定 revision 的 `internal/runtime/driver.go`、`internal/runtime/protocol.go`（以及正文实际用到的 `model.go`/`document.go`）来源，按 inspected source 标为 `source-confirmed`，并在机制段/证据表给出文件与行范围；或把机制断言收缩到已声明测试与文档真正支持的范围内。不能保留“无来源声明的内部实现细节”。

### F7 图文一致

- **criterion**: 图示/资源与正文一致
- **outcome**: pass
- **evidence**: `resources: []`，正文没有声明或绘制 Mermaid/SVG/图片；不存在图文目标或图文矛盾。正文表格与文字中的计数、场景和终止类别一致。
- **location**: `lesson-source.json` `resources`；`content.md:51-68,110-119`
- **severity**: informational
- **required_action**: none

### F8 实验假设、预测、参数、步骤、观察与解释

- **criterion**: 实验契约：假设、参数、预测、步骤、观察、解释是否齐全且边界清楚
- **outcome**: suggestion
- **evidence**: 六个要素均有：假设（第 47 行）、默认参数（第 49 行）、预测表（第 51–57 行）、设计步骤（第 59–64 行）、观察（第 66 行）、解释（第 68 行）。但第 51 行要求“先预测”，预测表却已经填入结果；第 66 行又把同一张表称为“Gate A 记录”，预测与观察共用一组数字，学习者无法先写预测再对照。该问题不影响事实正确性，但削弱了实验的预测环节。
- **location**: `content.md:47-68`
- **severity**: advisory
- **required_action**: 将预测表留空或将“预测值”与“观察到/来源确认值”拆成两张表，先让学习者填写预测，再展示观察记录；同时按 F9 修正来源标注。

### F9 证据分类与实测边界

- **criterion**: 证据分类与实测边界：`pending`/`source-confirmed`/`test-read`/`executed` 是否按实际行为使用
- **outcome**: required
- **evidence**: `sources.json` 的 `mar-r0-tests` 标为 `verification:"pending"`，正文证据表第 81 行写“pending（未读取测试源码、未执行）”，但第 66 行同时称三个场景的断言是“**来源确认的历史观察**”，并点名 `TestR0X01A_ReadDocument`、`TestR0X02_InvalidProposal`、`TestR0X02_DuplicateID` 及其断言。`sources.json` 没有声明所谓“R0 Gate A 的固定测试矩阵记录”；若确实未读测试源码，这些具体断言没有候选声明的来源；若读了源码，则应标为 `test-read`（只读检查）而非 `pending`。本次审查者读取了本地固定源副本并确认断言与计数一致，因此核心事实可核实；但候选自身的证据标签自相矛盾，证据边界不可追溯。候选没有声称本机执行 Go，因此不是“模拟/归档冒充实测”。
- **location**: `content.md:66,81`；`sources.json:54-63`；`/tmp/mar-runtime_test.go:52-82,120-182`；上游 `integration/runtime_test.go` @ `78be98ad43752c007767bf1e66d4d8bd3e09ab59`
- **severity**: required
- **required_action**: 二选一：(a) 实际读取 `integration/runtime_test.go`，把 `mar-r0-tests.verification` 改为 `test-read`，正文写“已读测试源码、未执行”，并给出测试函数/行范围；(b) 保持 `pending`，删除具体断言与“来源确认”措辞，并把实际使用的 Gate A 记录声明为来源（含固定 revision/路径）。不得在来源标为 `pending` 时使用“来源确认”。

### F10 理解验收

- **criterion**: 理解验收能否识别并拒绝错误心智模型
- **outcome**: required
- **evidence**: 四个问题分别问消息顺序/字段、为何不提前写提案、重复 ID 的计数、取消时的状态，能够检查部分结构，但没有给出错误模型选项或判定要点；第 1 题答案本身把 `Content` 写成 `security-policy`，正好确认了“文档 ID 就是工具结果内容”的错误模型。学习者按此答案会得到错误字段，验收无法区分正确与错误模型。
- **location**: `content.md:91-101`
- **severity**: required
- **required_action**: 修正第 1 题答案（见 F5），并增加至少一个明确的错误模型辨析（例如“tool 回执的 `Content` 是 `document_id`”与“`Content` 是读取正文”二选一），给出正确/错误答案与判定理由；保留能区分“尝试”与“接纳”的计数类问题。

### F11 项目专用契约（运行机制型 / R0 / K0 / 生命周期）

- **criterion**: 项目专用契约：课型、阶段、知识节点、能力状态与发布进度一致性
- **outcome**: pass
- **evidence**: `type:"运行机制型"` 在 `TEACHING-GUIDE.md` 允许列表；`extensions.mar.stage:"R0"` 与 `docs/refactoring/02-Runtime-Architecture-V2-Plan.md` 的“R0 唯一 Accepted”一致；`knowledge_nodes:["K0"]` 与知识地图一致；`capability_status:"proposed"` 与正文“未本机执行”一致；`status:"draft"`，manifest 无 L02 发布记录，STATUS 记录 L02 候选未发布，未发现发布冲突。
- **location**: `lesson-source.json` `type`、`extensions.mar`、`status`；`TEACHING-GUIDE.md`；`docs/refactoring/02-Runtime-Architecture-V2-Plan.md`；`docs/course-v2/manifest.json`；`STATUS.md`
- **severity**: informational
- **required_action**: none

### F12 结构、锚点、来源与资源校验

- **criterion**: Source v1/Markdown/Sources 的结构、标题映射、路径与资源安全
- **outcome**: pass
- **evidence**: `validate` 退出 0，`diagnostics: []`；6 个 `sections` 的 `id`/`heading` 与正文 `<a id>` + `##` 标题按顺序完全对应；`acceptance:["understanding"]` 指向 `kind:"acceptance"` 的章节；`sources.json` 为 `schema_version:"1.0"`，6 条来源 ID 唯一、URL 为 HTTPS、仓库来源含 40 位 revision 与 path；`resources: []`，无非法资源或危险 HTML/Markdown 链接。结构通过不等于教学通过。
- **location**: `lesson-source.json`；`content.md` 全部锚点/标题；`sources.json`；本次 `validate` 结果
- **severity**: informational
- **required_action**: none

### F13 独立性与生命周期隔离

- **criterion**: 审查独立性、候选只读与生命周期不越权
- **outcome**: pass
- **evidence**: 本审查在独立子代理上下文执行，未读取作者会话/草稿作为证据；输出只写候选外的授权目录；候选 `status` 保持 `draft`，未设置 `review` 字段、未推进 `reviewed`/`content-ready`、未更新进度或发布记录；候选文件与摘要审查前后一致。
- **location**: 本调用上下文；`lesson-source.json` `status`；候选目录与独立输出目录
- **severity**: informational
- **required_action**: none

## 3. 总体结论

**Outcome: `changes-required`。**

没有 blocker：正文核心机制、固定场景计数与终止类别经本地固定源副本核对无事实矛盾；未发现“模拟/归档/计划冒充实测”、前置断裂、非法资源或发布冲突。但存在 4 个 required：F5（理解验收把工具结果 `Content` 写成文档 ID）、F6（核心机制缺少 `driver.go`/`protocol.go` 等一手来源声明）、F9（`pending` 与“来源确认”自相矛盾，测试证据边界不可追溯）、F10（验收答案确认错误模型且缺少错误模型辨析）。另有 F8 的 advisory。结构 `validate` 退出 0 与锚点/来源 schema 通过不能抵消这些教学与证据问题。

审查者的本地固定源核对只证明“事实可被源码支持”，不把候选自身的 `pending` 标签自动升级为通过；作者修复后必须提交新的完整摘要并重新独立审查。

## 4. Actually run

| # | UTC 时间 | 命令或只读操作 | 结果 |
| --- | --- | --- | --- |
| 1 | `2026-12-09T04:31:40Z` | `node --input-type=module -e '... loadProjectProfile ...' .learning-toolkit/src/profile.js <project>` | 退出 0；返回解析后的 Profile（`profile_version:1`，project `mini-agent-runtime`，文档与进度路径与 `learning.yaml` 一致） |
| 2 | `2026-12-09T04:31:40Z`–`2026-12-09T04:31:41Z` | `node .learning-toolkit/bin/learning-toolkit.mjs` | 退出 2；`CLI_USAGE` “Expected the validate, install or verify command.” |
| 3 | `2026-12-09T04:31:41Z`–`2026-12-09T04:31:42Z` | `node .learning-toolkit/bin/learning-toolkit.mjs validate --profile <project> --lesson docs/course-v2/l02/lesson-source.json --format json` | 退出 0；`diagnostics: []` |
| 4 | `2026-12-09T04:31:42Z` | `references/reviewing.md` 的完整候选摘要脚本（toolkit=`<project>/.learning-toolkit`，project=`<project>`，metadata=`<candidate>/lesson-source.json`） | 退出 0；首次、读取来源后和审查结束前输出逐字节一致（见 §1） |
| 5 | `2026-12-09T04:31:46Z` | 只读检查 `/tmp/mar-runtime_test.go`（`nl`/`sed` 行 52–62、80–82、104–107、120–182、218–226）与 `/tmp/mar-excerpts.txt`（行 1、24–34、36–56、109–205） | 确认 `TestR0X01A_ReadDocument` 的 2/1/4/final、`TestR0X02_InvalidProposal` 的 protocol/1/0/1、`TestR0X02_DuplicateID` 的 protocol/2/1/3；确认 tool 消息 `Content` 使用 `document.SecurityText`，`security-policy` 是文档 ID；未执行 Go |
| 6 | `2026-12-09T04:31:42Z` | `find docs/course-v2/l02 -type f`；`sha256sum docs/course-v2/l02/*` | 3 个文件，字节数与 SHA-256 与 §1 清单一致；无声明资源 |
| 7 | `2026-12-09T04:32:49Z` | `ls` 检查 `<output>` 与 `<output>.staging` | 两者均不存在，输出预检通过 |
| 8 | `2026-12-09T04:32:52Z` | 创建 `<output>.staging` | 目录创建成功；未写入候选 |

`validate` 退出 0 仅表示结构与路径/资源检查通过，不是教学批准。

## 5. Unverified

| 检查 | 原因 | 影响与下一步 |
| --- | --- | --- |
| GitHub 上游 `78be98ad`、`991ffbd` 的网络读取与 revision 对象认证 | 本次禁止联网，且审查只使用调用方提供的本地固定源副本 | 无法独立证明 `/tmp/mar-runtime_test.go` 与 `/tmp/mar-excerpts.txt` 与上游 Git 对象逐字节相同；副本首行/内容与候选断言一致。严格认证需获授权的 `git cat-file`/网络复核 |
| Go 测试执行（`go test`） | 审查者不得执行课程代码、Profile argv 或被引用命令；候选也未提供采集者/环境/命令/结果/UTC/版本记录 | `mar-r0-tests` 只能作为 test-read 证据；执行结果仍为 pending，不能写成通过 |
| 浏览器、Mermaid、HTML 渲染与回放 | 本次未执行；候选也未声明 diagram/资源或浏览器证据 | 无图文目标；不影响本报告的核心机制判断，但不能声称渲染/回放通过 |
| L01 正文与教学连续性 | 项目只有 L01 发布记录（manifest/STATUS），没有 L01 正文包可读 | 前置“已发布”事实由项目权威记录确认；L01 具体教学内容未逐段核对 |
| 学习者实际答题与教学效果 | 没有学习者数据，审查只检查问题设计与答案 | 教学有效性仍需项目后续教学验收 |
| Driver 的真实运行行为 | 只读源码/测试，没有运行 Go 程序 | 本报告的事实判断来自源码与测试文本；运行行为未本机复现 |

## 6. 候选摘要、输出与不变性

- 完整候选摘要：`metadata_sha256` `845047afefb0cf9e06609ae452d115416b6339908762516d553023ee4ae45ff4`；`body_sha256` `c523bff8c9e0e706e3d2fd0eeb6561628d5fd4c21467d012c069ceab0f1ad4c3`；`sources_sha256` `ef39be1fe32abb85100efd76dee7bd80b4f909eb7b98144c4d62060f954bfe02`；`resources` `{}`。
- 输出：`<output>/review.md`、`<output>/review.json`，先写入 `<output>.staging`，候选与报告复核后一次性重命名交付。
- `review.json`：`schema_version:"1.0"`，`report:"review.md"`，`report_sha256` 为 `review.md` 原始字节 SHA-256，`outcome:"changes-required"`，`reviewer:"Review2MarNormal (deepseek/deepseek-flash), independent author-external context"`，`reviewed_at:"2026-12-09T04:32:52Z"`，`candidate` 为上述完整摘要。
- 候选未修改：审查前后 `content.md`、`lesson-source.json`、`sources.json` 的字节数与 SHA-256 一致；未在候选、课程进度、索引、status、release 或生成 HTML 中写入任何内容。报告结论仅绑定上述完整候选摘要；候选任何字节变化都会使本报告失效。
