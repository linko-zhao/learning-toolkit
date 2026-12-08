# Mini Agent Runtime · 设计调研审计

审计对象：`linko-zhao/mini-agent-runtime`，固定 SHA `991ffbd383e876bbf8b20b4c5ea557273fc9c3b2`（2026-12-07，提交信息 “docs(course): validate L02 daily pilot”）。
审计日期：2026-12-08。
方法：只读。通过 `github file_read` 读取固定 SHA 的文件，通过 GitHub API 读取 tree、commit、issue、Actions 元数据；未修改被审计仓库，未执行其测试、Go 构建或浏览器验收，未做外部研究。本文所有仓库文件引用均为固定 SHA 链接；无法从固定 SHA 文件证明的内容明确标为观察、推断或未验证。

> **一句话结论**：这是一个“已验收的最小 Runtime + 正在成形的教学设计体系”，不是完整 Agent 平台。当前可用的工程事实只有 R0；当前正式发布只有 L01；L02 是未发布候选；R1–R7 是规划。教学设计最有价值的部分是“工程设计默认展开、固定 SHA 源码就近折叠、实验与 Go 证据同 Scenario ID、理解验收独立于发布”的契约；当前最大的运行风险是远程 main 的质量门禁处于红灯，且固定源码校验依赖完整 Git 历史而 CI 使用浅克隆。

**证据等级约定**

| 标记 | 含义 |
| --- | --- |
| **观察** | 直接来自固定 SHA 文件、GitHub API 或可复现的 Actions 日志。 |
| **建议** | 基于观察给出的改进方向，不代表仓库已决定或已授权。 |
| **推断** | 由多个观察组合推出，但没有单独的直接验证。 |
| **未验证** | 本次没有执行或没有访问条件的事项。 |

---

## 1. 基线与事实边界

| 项目 | 事实 | 证据 |
| --- | --- | --- |
| 仓库 | `linko-zhao/mini-agent-runtime`，Greenfield 重置后的单 main 仓库 | [README][r-readme]、[仓库树][r-tree] |
| 审计 SHA | `991ffbd383e876bbf8b20b4c5ea557273fc9c3b2`，2026-12-07T09:21:27Z | GitHub commit 元数据；[提交页][commit] |
| 工程实现 | 仅 R0 Accepted；固定基线 `78be98ad43752c007767bf1e66d4d8bd3e09ab59` | [STATUS][r-status]、[R0 验收][r-r0a] |
| Go module | `github.com/linko-zhao/mini-agent-runtime`；`go 1.27.0`；仅标准库 | [go.mod][r-gomod] |
| 生产代码 | `cmd/runtime` + `internal/{runtime,model,document}`；约 436 行 | [main.go][r-main]、[driver.go][r-driver]、[model.go][r-model]、[document.go][r-doc] |
| 测试代码 | `integration` 三个文件 + `internal/runtime/protocol_test.go`；约 596 行 | [runtime_test.go][r-int]、[architecture_test.go][r-archtest]、[cli_test.go][r-clitest]、[protocol_test.go][r-unittest] |
| CI | `.github/workflows/r0.yml`，`ubuntu-24.04`，Go `1.27.4`，普通/race/vet/build + 课程质量步骤 | [workflow][r-workflow] |
| 正式课程 | 仅 L01 v1.0 Published，2026-12-06，source SHA 为 R0 Gate A | [manifest][r-manifest]、[Gate B][r-gateb] |
| 未发布候选 | L02 v1.0 候选，2026-12-07 试点，未发布 | [L02 REVIEW][r-l02rev]、[STATUS][r-status] |
| 阶段标签 | 当前没有 `runtime-v2-*` 标签 | [STATUS][r-status] |
| 历史归档 | `archive/legacy-course-day34-2026-12-04`（`e3feaad…`）与 `archive/pre-greenfield-reset-2026-12-04`（`63ae49f…`） | [AGENTS][r-agents]、[README][r-readme] |

**观察**：从 Gate A 到审计 SHA 共有 25 个提交，变更集只有文档、课程资源、CI 与脚本，没有 `*.go` 或 `go.mod` 变更。也就是说，当前 main 的 Go 实现与 R0 验收基线保持一致；当前累积的是教学、治理与质量门禁，而不是 Runtime 能力。[比较视图][compare]

**审计范围**：完整阅读或逐段阅读了 README、AGENTS、DESIGN、TEACHING-GUIDE、STATUS、refactoring 02/03/04 与 01 的边界说明、R0/R0-T0/R0-Acceptance、四份 ADR、engineering pipeline 与 handoff 检查器、learning pipeline 与生成提示词、manifest、knowledge-map、course_map、L01/L02 的 HTML/JS/附件/REVIEW、samples/l01 的 REVIEW 与页面、全部 Go 源码与测试、CI、课程结构检查器及其测试、#21/#24/#25/#26/#29/#30/#31 审查记录，以及 #20/#21/#24/#25/#26/#28/#29/#30/#32/#33 issue 元数据。未读取归档分支内容。

---

## 2. 状态模型与权威来源

### 2.1 文档分工

仓库刻意避免“每个文档都维护一份状态”：

| 文档 | 唯一职责 | 证据 |
| --- | --- | --- |
| `STATUS.md` | 当前工程能力、详细设计、课程发布与授权状态的唯一汇总入口；状态变化与证据同提交更新 | [STATUS][r-status]、[AGENTS][r-agents] |
| `README.md` | 运行与学习入口；不维护状态副本 | [README][r-readme] |
| `AGENTS.md` | AI 协作与事实优先级、工程边界、课程/自动化边界 | [AGENTS][r-agents] |
| `02` | 目标架构、候选契约与跨阶段不变量；不写完成度 | [02][r-plan02]、[入口][r-refindex] |
| `03` | 知识 ID、依赖、单元类型与教学路线；不复制发布状态 | [03][r-plan03] |
| `04` | 日增量流程、权限、门禁、自动化与冲突处理 | [04][r-roadmap] |
| ADR / stage spec | 已确认决策与获批实施范围；Accepted 不等于实现 | [ADR 索引][r-adrindex] |
| Gate A/B、首发与设计审查 | 指定 SHA/版本的不可变历史证据 | [R0 验收][r-r0a]、[Gate B][r-gateb] |
| DESIGN / TEACHING-GUIDE | 视觉交互与课件质量规范 | [DESIGN][r-design]、[TEACHING-GUIDE][r-teaching] |

### 2.2 状态术语

[STATUS][r-status] 明确定义了不能互相推导的状态：

- **Accepted / Gate A**：真实实现已在指定完整 SHA 通过工程验收，不等于后续阶段或生产环境通过。
- **Published**：正式课件已按版本、基线和证据发布；不代表读者掌握、个人实践完成或阶段 Gate B 通过。
- **Gate B(stage)**：阶段全部计划单元与知识覆盖的综合教学验收；单个单元 Published 不等于该状态。
- **Design baseline**：目标架构/候选契约已提交，不是详细 stage spec，也不是实现证据。
- **Detailed design approved**：阶段/增量范围、契约、测试和非目标已独立批准；当前 R1–R7 均无此状态。
- **Planned**：只有目标路线或候选主题，未获准实施。

### 2.3 当前状态

| 项 | 当前事实 | 证据 |
| --- | --- | --- |
| R0 | Accepted，固定 SHA `78be98ad…` | [R0 验收][r-r0a] |
| R0 详细规格 | 已确认并完成其范围，不作为 R1+ 授权 | [R0 spec][r-r0] |
| L01 | v1.0 Published，2026-12-06，固定 R0 SHA | [manifest][r-manifest]、[Gate B][r-gateb] |
| L02 | v1.0 候选，未发布，待读者验收与独立发布授权 | [L02 REVIEW][r-l02rev]、[STATUS][r-status] |
| R1a–R7 | 全部 Planned；无批准 stage spec、无实现、无正式课程 | [STATUS][r-status] |
| R0 阶段 Gate B | 未单独验收；L01 单元记录不覆盖 R0 全部计划单元 | [STATUS][r-status] |
| 标签 | 无 `runtime-v2-*` | [STATUS][r-status] |
| 自动化 | 未恢复；不写 Runtime、不操作个人工作区、不发布、不触发旧调度 | [AGENTS][r-agents]、[04][r-roadmap] |

**观察**：L02 目录位于正式课程根 `docs/course-v2/l02-candidate`，但没有写入 manifest、没有加入课程入口，页面自身标注“v1.0 候选稿”，页脚写明“下一课 L03 尚未发布”。这是“候选可审查、发布仍隔离”的明确实现。[L02 页面][r-l02]、[manifest][r-manifest]、[课程入口][r-index]

**观察**：`STATUS.md` 头部日期仍是 `2026-12-06`，但文件内已经包含 2026-12-07 的 #32/L02 试点条目。[STATUS][r-status] 这属于状态卫生问题，不影响事实内容，但会让读者误判最后更新时间；建议在下次授权修改时同步更新（**建议**）。

### 2.4 历史不能当现状

`docs/refactoring/01-Current-Architecture-Audit.md` 的标题就是 “Current Architecture Audit”，但页首有明确的 Greenfield 后说明：它记录旧 Day34 工程在归档前的实际事实与风险，main 已移除旧 Go 代码、模块及课件，该文不作为新 Runtime 的接口、实现、测试或课程设计依据。[01][r-plan01]

因此：

- **不**能用 01 中的旧 `examples`、旧 `agent.Agent`、旧 `runstate`、旧 `cmd/*` 推断当前架构。
- **不**能从中取旧代码、旧测试、旧模板、旧 CSS/JS、旧知识顺序。
- 当前实现只能从固定 SHA 的新 `cmd`/`internal`/`integration` 读取。

**观察**：README、AGENTS、refactoring 入口都把 01 标为历史风险记录，而不是现状。[README][r-readme]、[AGENTS][r-agents]、[refactoring 入口][r-refindex]

### 2.5 Issue 状态不等于发布状态

- #20 “完成 L02–L06 教学单元与阶段复盘”已 closed，但当前 STATUS/manifest 仍只有 L01 Published，L02 只是候选。[#20][i20]、[STATUS][r-status]、[manifest][r-manifest]
- #31 “课程质量回归门禁与可重复检查”已 closed，但当前远程 CI 的 verify 仍失败（见 §8.4）。[#31][i31]
- #32 “首个每日工程与教学工作流人工验证”仍 open，L02 候选记录明确“用户阅读验收：未执行”。[#32][i32]、[L02 REVIEW][r-l02rev]

结论：issue 的 open/closed 只表示任务协作状态，不能替代 `STATUS`、`manifest` 或固定 SHA 证据（**观察**）。这也是审计时必须先读 STATUS 的原因。

---

## 3. 教学契约与知识体系

### 3.1 学习者与目标

课程面向已有 Go/C++、后端、分布式与中间件经验的工程师，不从语法入门；核心目标是建立“模型行为与软件控制之间的边界”，理解一次 Agent Run 如何跨子系统，以及架构为何随约束演进。[03][r-plan03]

可观察能力包括：原理复述、架构绘制、故障分析、方案设计、Go 实践、迁移到真实项目。非目标包括背 API、逐文件复刻框架、训练模型、实现完整企业平台。[03][r-plan03]

### 3.2 知识地图

`03` 定义了 K0–K14 共 15 个知识主题及其前置依赖：K0 Agent/LLM 边界 → K1 Loop/消息协议 → K2 Model adapter / K3 Tool → K4 MCP / K5 State / K8 Context → K6 HITL / K7 Checkpoint / K9 Memory → K10 Scheduling / K11 Observability → K12 Evaluation → K13 Security/Deployment → K14 综合设计。[03][r-plan03]

关键设计约束：

- 知识 ID 稳定，跨课复习与迁移使用同一套 ID。
- **不设固定 56 单元/每阶段七节**；课时由工程问题、认知负荷和验证深度推导。
- 已发布 ID 不重编号；新正式发布从 L01 开始。
- 阶段前置与知识前置必须同时满足，不能仅凭主题出现在表中就制作或宣称能力。
- 同一主题可以在早期建立局部心智模型，后续阶段再完整验收；早期入门不等于后续能力已实现。

### 3.3 单元类型与通用内容契约

`03` 定义六种单元类型：原理型、运行机制型、架构设计型、工程实践型、故障研究型、综合型；每种有不同主阅读路径与交互侧重。[03][r-plan03]

通用内容契约不是六章标题，而是每单元必须提供的学习证据：

- unit ID、knowledge ID、prerequisite、stage/SHA、capability status（`tested` / `simulation` / `proposed`）、工程问题、可解释目标、事实来源与后续依赖；
- 场景引导：具体 Run 输入、参与者、约束，先让读者预测；
- 连贯讲解：机制、为什么需要、内部步骤、取舍、失败边界；
- 适用的控制流/状态/数据图；
- 至少一个可自主判断的检查，答案默认折叠；
- 按需提供交互实验、源码、框架对照、工程实践，不硬造模拟或编程任务。[03][r-plan03]

### 3.4 证据路线

`03` 与 `pipeline` 把证据分成三条路线，并明确“计划不等于实际能力”：

| 路线 | 可用证据 | 允许标签 | 禁止 |
| --- | --- | --- | --- |
| 已验收实现 | 固定阶段/增量 SHA、真实验收记录、适用 Scenario | 仅对该范围 `tested` | 把单增量或浏览器模拟升级为阶段 Accepted |
| 研究/设计 | 已批准设计、来源与审查记录 | `proposed`，交互仅作设计推演 | 写成已存在/已测试 |
| 纯理论/复盘 | 固定历史证据或已批准设计、无代码推演与理解验收 | `simulation` / `proposed` | 为每课伪造 Go 改动、fixture 或新工程基线 |

来源：[03 §4.2][r-plan03]、[learning pipeline §1][r-learnpipe]

### 3.5 L01 样板规格

`03` 对 L01 的定位是：以 R0 的模型与固定只读工具闭环为起点，关联 K0/K1 与 K3 入门；前置是能读 Go 接口调用和 JSON；完成后能画出执行过程、指出控制权与历史所有者、推导第二轮输入，并为相同问题选择单次模型调用、固定工作流或 Runtime。样板使用固定 Gate A SHA，覆盖 R0-X01A/B、X02、X03；知识图只展示当前直接相关节点和少量未来阶段。[03][r-plan03]

**观察**：L01 实际页面比“规格一句话”更完整：包含三种方案比较、两轮请求图、运行证据表、隔离实践、四道理解题与参考答案。设计说明与页面实现基本对齐。[L01][r-l01]

---

## 4. 章节组织与讲义机制

### 4.1 L01 的章节角色

L01 没有使用固定“六章”命名，可以还原出页头定位与六个正文**章节角色**：

| 角色 | L01 实际内容 | 位置 |
| --- | --- | --- |
| 定位与目标 | 单元标识、标题、导语、时长、前置、版本、学习目标 | `header` |
| 问题与架构位置 | 用户问题、术语定义、知识地图（当前 R0 与后续规划分色） | `#question` |
| 机制讲解 | 单次调用/固定工作流/Runtime 三种方案比较；Driver 如何把提案变成受控操作；第二次 Generate 的输入变化 | `#mechanism` |
| 运行实验 | 选配置、先预测四项结果、逐步回放、错误反馈、静态时序 | `#playback` |
| 工程实现与代码设计 | 模块边界、类型与所有权、`Driver.Run` 推进、运行证据表、完整基线/附件 | `#evidence` |
| 隔离实践 | 修改工具返回事实；限制模型调用额度 | `#practice` |
| 理解验收 | 四道题、参考答案默认折叠、个人学习记录 | `#understanding` |

来源：[L01 页面][r-l01]（section 锚点与标题可直接核对）。

**观察**：章节顺序体现“先工程设计，再源码证据”：`mechanism` 与 `evidence` 的讲解段落默认展开；真实源码、伪代码、附件、答案在 `details` 中默认关闭。[TEACHING-GUIDE][r-teaching]、[L01][r-l01]

### 4.2 L02 候选的章节差异

L02 候选不是 L01 的复制，而是同一契约下的另一种组织：

1. 运行原理与工程设计（角色、所有权、关联检查）
2. 运行实验（静态时序 + 共用回放引擎）
3. 附件与验证
4. 理解验收
5. 隔离实践

来源：[L02 页面][r-l02]

**观察**：L02 把“理解验收”放在“隔离实践”之前，L01 则相反；检查器不要求固定章节数或固定顺序。这说明“单元类型决定结构”不是口号，而是实际允许的差异。[L02][r-l02]、[结构检查器][r-check]

### 4.3 讲义机制

L01/L02 共同使用以下教学机制：

- **具体输入开篇**：用户问题 “Agent 安全规范要求什么？” 作为贯穿案例，而不是先给接口定义。[L01][r-l01]
- **术语就地定义**：LLM、Agent、Runtime、Driver、Tool 在首次出现处解释，并说明 R0 用确定性脚本替代真实 LLM。[L01][r-l01]
- **比较表**：同一问题下比较单次调用、固定工作流、Runtime 的控制权、外部事实、可预测性、复杂度与安全边界。[L01][r-l01]
- **运行图与请求图**：知识地图区分当前 R0 与规划 R1/R2/R4；两轮请求图展示第一次只有 user、第二次有 user + assistant(c1) + tool(c1)。[L01][r-l01]
- **预测优先**：实验要求先提交模型调用数、工具调用数、历史长度、停止类型，再揭示结果；反馈指出偏差与适用规则。[L01][r-l01]
- **源码就近折叠**：真实源码块带 `data-path` / `data-start` / `data-end` 和固定 SHA 链接；讲解段落在前，源码在后；关闭全部源码仍能读懂设计与控制流。[TEACHING-GUIDE][r-teaching]、[L01][r-l01]
- **运行证据表**：把“在途数据”和“已接纳消息”分开，把尝试次数与历史长度分开。[L01][r-l01]
- **理解验收独立于工程实践**：自评“我能独立推演”和“我已完成隔离复现”分开记录，只写当前浏览器 localStorage。[L01][r-l01]

### 4.4 页面与可访问性基线

DESIGN 规定：接近白色的灰度界面、连续正文、760px 阅读栏、170–210px 侧栏、390px 单列、系统字体、无 CDN/外部字体、灰度为主、功能色只表达内容类别、键盘焦点 2px 轮廓、`details` 原生语义、无 JS 仍可读、尊重 `prefers-reduced-motion`。[DESIGN][r-design]

L01/L02 实际具备：skip link、`aria-current` 目录、`aria-live` / `role=status` 反馈、`details/summary` 源码折叠、无 JS 时的静态时序、`hidden` 控制实验区、`localStorage` 失败提示。[L01][r-l01]、[L02][r-l02]、[共享控件][r-controls]

**观察**：L01 有 `noscript` 提示；L02 没有 `noscript`，但静态时序默认可见，只在 JS 启动后隐藏交互转录区。两者都能在无 JS 时读到内容，但提示方式不同。[L01][r-l01]、[L02][r-l02]

---

## 5. 实验与工程设计的对应关系

### 5.1 实验契约

TEACHING-GUIDE 要求每个实验：

- 以稳定 Scenario ID 绑定具体输入、阶段/增量 SHA、实际 Go 测试、已批准设计/历史证据或可审查 fixture 及预期结果；
- 记录关键快照的当前组件、方向、在途请求/响应、已接纳历史、实际尝试次数和终止原因；
- “动作已尝试”与“记录已接纳”分别可见；
- 回退只改变教学快照；
- 每次更换输入都能重新预测、执行、重置；
- 确定性浏览器模拟必须显式标注，记录覆盖的输入范围与真实 Go 行为的差异；
- 无 JavaScript 时保留可独立理解的输入、运行过程和输出。[TEACHING-GUIDE][r-teaching]

### 5.2 L01 的实现

L01 的浏览器实验由 `lesson.js` 现场计算轨迹，而不是把结果写死在 HTML：

- 四组预置：A 正常闭环（`tool_call` + `read_document` + 额度 4）、B 直接 final、C 未知工具、D 合法提案但模型额度 1。[L01 lesson.js][r-l01js]
- `trace(input)` 构造帧序列；每一帧记录边、活动组件、事件、payload、是否终止、模型/工具计数和当前历史。[L01 lesson.js][r-l01js]
- 预测表单收集模型调用、工具调用、历史消息、停止类型；到终止帧时比较预测与实际，差异逐项显示。[L01 lesson.js][r-l01js]
- 正常 A：2 次模型 / 1 次工具 / 4 条历史；B：1 / 0 / 2；C：1 / 0 / 1（protocol）；D：1 / 0 / 1（budget）。[L01][r-l01]、[样板 REVIEW][r-samplerev]

样板 REVIEW 还记录了在固定 SHA 隔离副本上做的 32 组组合验证：首轮响应类型、已知/未知工具、模型额度 1–4、两份 fixture；浏览器模拟与 Go 的计数、完整角色/参数/内容/ID 历史、停止类型、最终回答以及第二轮 Request（含工具定义）逐项一致。[样板 REVIEW][r-samplerev]

### 5.3 L02 候选的实现

L02 候选改为**静态时序 + 共用回放引擎**：

- 页面内 `<details class="trace" data-scenario="R0-X01A" data-test="TestR0X01A_ReadDocument/actual" data-end="完成">` 保存每一步的 `data-model` / `data-tool` 和可见文本。[L02][r-l02]
- `assets/scenario-playback.js` 读取 `.trace`，按 `scenario` 选择，克隆当前步骤 DOM，比较预测的终止类别与 `model/tool` 尝试数，显示反馈。[共享回放][r-playback]
- 三个场景：R0-X01A 正常、R0-X02 `wrong_tool_result_ID`、R0-X02 `DuplicateID`。[L02][r-l02]
- 页面明确写“浏览器按 Go 测试的固定输入回放，不执行 Go，不连接模型或工具”。[L02][r-l02]

这种做法的优点是：静态时序在无 JS 时天然可读；回放数据与 HTML 同在，审查者可以直接对照测试名；缺点是交互灵活性下降，且 DOM 约定（`data-model` / `data-tool` / `data-end`）成为隐式契约，结构检查器并不校验它（**观察**）。

### 5.4 Scenario → Go 证据映射

| Scenario | 输入 | 预期计数 | 预期历史/终止 | Go 证据 |
| --- | --- | --- | --- | --- |
| R0-X01A | 固定文档 `security-policy` | 2 model / 1 tool | user → assistant(c1) → tool(c1) → assistant(final)，完成 | `TestR0X01A_ReadDocument` |
| R0-X01B | 首轮合法 final | 1 / 0 | user → assistant(final)，完成 | `TestR0X01B_DirectFinal` |
| R0-X02 | 非法提案 / 错 ID / 重复 ID | 1 / 0 或 2 / 1 | 仅接纳 user 或第一组，protocol | `TestR0X02_InvalidProposal`、`TestR0X02_DuplicateID` |
| R0-X03 | 模型额度不足 / 工具额度不足 | 1 / 0 或 2 / 1 | 读取前阻断，budget | `TestR0X03_CallBudgets` |

来源：[L01][r-l01]、[L02][r-l02]、[集成测试][r-int]、[R0 验收][r-r0a]

**观察**：L01 的 A–D 与 R0-X01A/B、X02、X03 一一对应；L02 只覆盖 X01A 与 X02 的错 ID/重复 ID，没有扩讲预算，范围控制清晰。[L01][r-l01]、[L02][r-l02]、[L02 REVIEW][r-l02rev]

### 5.5 实验门禁的边界

`scripts/check-course-structure.py` 能检查：

- 课程目录、manifest、入口的一致性；
- 页面本地资源存在；
- 真实源码块必须带 `data-path` / `data-start` / `data-end`；
- 源码链接必须是固定 40 位 SHA 且与 manifest 的 `sourceSha` 一致；
- 用 `git show <sha>:<path>` 读取固定源码并逐行比对摘录（允许 `…` 省略行）；
- 实现证据必须在 `details` 中默认关闭、且紧跟本地讲解；
- `pre` 必须有可识别用途（`source` / `pseudocode` / `command` / `run-data` / `signature`），未分类会阻断；
- L01 作为已发布旧页面有一个兼容分支，允许缺少 `data-code-kind` 的旧结构。[检查器][r-check]、[检查器测试][r-checktest]

它**不能**检查：讲义论证是否正确、概念是否讲清、浏览器交互是否真的工作、预测反馈是否教学有效、axe/读屏是否通过、模拟与 Go 在未列出的输入上是否一致。[TEACHING-GUIDE][r-teaching]、[#31 审查][r-rev31]

---

## 6. Go 工程契约：结构体、方法与状态

### 6.1 中立消息协议

`internal/model` 只定义协议，不依赖 runtime/document：

| 类型 | 关键字段 | 约束 | 证据 |
| --- | --- | --- | --- |
| `Role` | `user` / `assistant` / `tool` | 只有这三种角色 | [model.go][r-model] |
| `Finish` | `final` / `tool_call` / `length` | `length` 不视为 final | [model.go][r-model] |
| `Call` | `ID`、`Name`、`Arguments json.RawMessage` | assistant 提案只允许一个 Call | [model.go][r-model] |
| `Message` | `Role`、`Content`、`Call`、`ToolCallID` | tool result 用 `ToolCallID` 关联提案 | [model.go][r-model] |
| `ToolDefinition` | `Name`、`Description`、`Parameters` | R0 固定一个工具定义 | [model.go][r-model] |
| `Request` | `Messages`、`Tools` | 请求携带完整历史和同轮工具定义 | [model.go][r-model] |
| `Response` | `Finish`、`Message` | Driver 校验后才接纳 | [model.go][r-model] |
| `Model` | `Generate(ctx, Request) (Response, error)` | 唯一主模型接口；同步；实现应尊重 ctx | [model.go][r-model] |

`Scripted` 是确定性 Model：第一轮返回 `read_document` 提案 `c1`；第三轮（user + proposal + result）校验角色、Call 和 ID 后，用工具正文拼出 final；其他历史返回错误。[scripted.go][r-scripted]

`document` 只有固定只读能力：`ToolName = read_document`、`SecurityID = security-policy`、固定正文；`Read` 先检查 ctx，再检查 ID，返回正文或错误。[document.go][r-doc]

### 6.2 Driver 的结构与方法

```go
type Driver struct {
    model model.Model
    read  func(context.Context, string) (string, error)
    limits Limits
}
```

Driver 没有全局“当前 Run”，没有持久状态，没有第二套 loop；每次 `Run` 的 history、已见 CallID、attempt 计数都是局部事实。[driver.go][r-driver]

`Run` 的主控制流（`internal/runtime/driver.go:47-142`）：

1. 校验 input 非空且 UTF-8；校验 ctx、model、reader、limits 均为正数。
2. 派生带 `Timeout` 的 ctx；初始化 `History = [user]`。
3. 循环：检查 ctx → 检查模型额度 → 检查输入字节 → 构造 request → 深拷贝历史 → 检查 ctx → `ModelAttempts++` → `Generate`。
4. Generate 返回后先检查 ctx（取消优先于结果接纳），再检查 error、响应字节/UTF-8/形态/结束类型。
5. 合法 final：检查 ctx，追加消息，设置 `Final`，返回。
6. 合法 proposal：检查重复 CallID → 严格解析 `document_id` → 检查工具额度和“至少剩一次模型调用” → 检查 ctx → `ToolAttempts++` → `read`。
7. 工具返回后检查 ctx、error、结果字节、UTF-8；构造完整的 assistant proposal + tool result；预检下一请求字节；检查 ctx；一起追加历史并记录 CallID。
8. 回到循环，直到 final / 错误 / 预算 / 取消。

来源：[driver.go][r-driver]

**状态所有权**：

- `Result.History` 是“已接纳历史”的快照，不是持久 RunState；`ModelAttempts` / `ToolAttempts` 是实际发起次数。
- 已尝试但未通过校验的工具结果不会进入 History；`ToolAttempts` 已增加。
- `seen` 只属于本次 Run；不同 Run 不共享。
- Model 收到的是深拷贝的 Request；调用者修改返回的 History/Call 参数不会污染后续 Run。
- `Result.Final` 只在成功 final 时赋值；失败时为空。

来源：[driver.go][r-driver]、[protocol.go][r-protocol]、[R0 验收][r-r0a]

### 6.3 协议校验

`internal/runtime/protocol.go` 承担 R0 的关键防线：

| 函数 | 作用 | 细节 |
| --- | --- | --- |
| `documentID` | 严格解析工具参数 | 只接受单个 `document_id` 字段、值为 `security-policy`、无重复键、无尾随 token、无额外字段；非对象、null、错类型、非法 UTF-8 都拒绝。 |
| `checkJSONSize` | 中立结构 JSON 编码后的字节上限 | 编码失败显式 `protocol`；超限 `budget`。 |
| `validateResponse` | 限制响应大小并校验形态 | 先限制 content/role/ID/name/args 字节，再检查 UTF-8 和 JSON 大小；assistant 角色、无 ToolCallID；final 无 Call 且非空；tool_call 必须有 Call、ID 非空、Name 为固定工具、Content 为空；`length`/未知结束类型拒绝。 |
| `cloneMessage` | 深拷贝 Call 与 Arguments | 防止 Model/调用者通过别名修改已接纳事实。 |
| `newRequest` | 构造固定工具定义 | 每轮都带同一个 `read_document` 定义。 |

来源：[protocol.go][r-protocol]

**观察**：`documentID` 用 `json.Decoder.Token` 逐 token 读取，而不是 `json.Unmarshal` 到结构体；这使它能够显式拒绝重复键、额外字段和尾随值。测试覆盖了转义重复键、对象值、错误文档、尾随 token。[protocol_test.go][r-unittest]、[集成测试][r-int]

### 6.4 错误与预算

- 错误哨兵：`invalid_input`、`protocol`、`budget`、`cancelled`、`deadline`、`model_failure`、`tool_failure`；`contextError` 把 `context.Canceled` / `DeadlineExceeded` 包装成对应哨兵并保留原因。[errors.go][r-errors]
- 默认 limits：model 4、tool 2、request 32 KiB、response 8 KiB、tool result 4 KiB、timeout 5s。[driver.go][r-driver]
- 工具执行前要求工具额度未耗尽且模型额度还有剩余；没有下一次模型调用就不执行工具。[driver.go][r-driver]
- 取消不回滚已经发生的读取；若 I/O 已返回而取消先被观察到，丢弃未接纳结果但保留尝试计数。[R0 spec][r-r0]、[R0 验收][r-r0a]

### 6.5 实际与目标的 Gap

`02` 用一张表明确区分“R0 现在有什么”和“目标模块为什么还不能宣称”：

| 目标模块 | R0 实际 | Gap |
| --- | --- | --- |
| Host | `cmd/runtime` 组装 Scripted、reader、limits，调用 `Driver.Run` | 无 API、可信 principal、Approval/Resume |
| Driver | 唯一 loop 和生产 `Generate` 调用点，私有 history/计数 | 无显式状态机、持久化、scheduler |
| Model/Provider | 中立协议 + Scripted | 无真实 Provider、usage、streaming、wire adapter |
| Tool/MCP | 固定进程内只读函数 | 无 Registry/Executor、多工具、批预检、ACL、MCP |
| RunState | history / seen / attempts 是局部事实 | 无 State/Event/reducer/revision/ledger |
| Lifecycle/HITL/Recovery | 同步 Run、ctx 取消、typed terminal error | 无 Approval/Checkpoint/Resume/claim/receipt |
| Context/Memory | 每轮复制完整 history + 固定工具定义；字节预算 | 无 Context view、摘要、token 预算、长期 Memory |
| Scheduler | 调用者同步执行一个 Run | 无队列/worker/并行工具 |
| Observe | `Result` 返回 Final/History/计数 | 无事件投影、trace、metrics |
| Evaluation | 集成测试与架构测试 | 无数据集、评分器、SLO |
| Safety | 固定 allowlist、严格校验、预算、取消、无网络/凭据 | 无通用认证授权、租户、审批、provenance、威胁模型 |
| Deployment | 离线 CLI、根 module、CI | 无生产制品、健康检查、升级/回退、SLO |

来源：[02 §3.4][r-plan02]、[STATUS][r-status]

**观察**：这张 Gap 表是仓库防止“目标架构被当成实现清单”的核心手段；它比目录树更能说明当前能力边界。[02][r-plan02]

---

## 7. 累计工程与阶段演进

### 7.1 阶段顺序

canonical 顺序是 `R0 → R1a → R1b → R2 → R3 → R4a → R4b → R4c → R5a → R5b → R6 → R7`；每一步从上一验收 SHA 演进同一个 Runtime，必须重新确认最新 main、stage spec、ADR 和授权。[02 §8][r-plan02]

| 基线 | 新能力 | 验收边界 |
| --- | --- | --- |
| R0 | 一个同步 Driver、中立角色/CallID、Scripted、固定只读文档、有限预算 | user→model→tool→model→final；直接 final；非法提案零工具调用 |
| R1a | 多工具、Registry/Executor、整批预检、授权、结果分类 | 完整有序组、整批拒绝零效果 |
| R1b | MCP 与真实 Provider Adapter | 本地/远端同一入口；未知远端结果停止 |
| R2 | 物化 RunState/纯 reducer/单 writer、attempt、部分结果、观察投影 | 非法转移无变化；已知/未知/未开始分离 |
| R3 | pause/approval/resume、内存存取、决策绑定 | 等待释放资源；撤权/过期/stale decision 零新增效果 |
| R4a/b/c | 事务 Store/schema/ACK；intent/receipt/replay；claim/epoch/fencing | 真重启；crash window；未知 hold；stale owner 拒绝 |
| R5a/b | Context view/预算/摘要；Memory scope/provenance/TTL/generation | 超限零主模型；污染/ABA/跨租户拒绝 |
| R6 | bounded queue/worker/并行工具/观测 | 背压、竞争、取消、稳定归并、隔离 |
| R7 | Evaluation/Safety/Deployment/SLO | fixture 评估、故障/版本回退演练、威胁模型 |

来源：[02 §8][r-plan02]、[STATUS][r-status]

### 7.2 只在实际需要时引入包

`02` 的目标目录明确标注“规划”的路径只能在对应阶段有真实调用者与测试后创建；当前不存在即未实现。具体要求：

- 一个根 `go.mod`、一个 canonical Runtime，不为阶段复制 module。
- 不预建空目录、无调用者接口、假成功 stub。
- `internal/host` 只有在出现第二个真实入口且组装逻辑重复时才提取。
- `internal/safety` 不预先建“大杂烩”；安全策略就近落在各模块。
- `internal/document` 是 R0 具体实现，R1a 迁移到统一 Tool 路径后删除冗余调用。

来源：[02 §8.1][r-plan02]、[#26 审查][r-rev26]

### 7.3 当前累计面积

- 生产代码：1 个 CLI + 3 个 internal 包，约 436 行。
- 测试代码：约 596 行，覆盖协议、集成、CLI、架构断言。
- 自 Gate A 以来 25 个提交，无 Go 变更；新增的是文档、课程、CI 与检查器。
- 没有 R1–R7 包、空接口、第二 Driver 或第二消息协议。

来源：[仓库树][r-tree]、[driver.go][r-driver]、[比较视图][compare]、[#26 审查][r-rev26]

**观察**：这个“累计面积”与 STATUS 的“仅 R0 Accepted”一致；没有发现“目录齐全但无实现”的迹象。[STATUS][r-status]

---

## 8. 代码、测试与理解验收

### 8.1 R0 测试矩阵

| 场景 | 测试 | 关键断言 |
| --- | --- | --- |
| 正常读取 | `TestR0X01A_ReadDocument` | 2 model / 1 tool；第二轮消息顺序 user → assistant(c1) → tool(c1)；替换 fixture 改变 final；两个请求都带同一工具定义 |
| 直接 final | `TestR0X01B_DirectFinal` | 1 / 0；无 tool message |
| 非法提案 | `TestR0X02_InvalidProposal` | 未知工具、空 ID、非法 UTF-8 ID、缺少 Call、错误角色、`length`/未知 finish、混合文本、错误 ToolCallID、final 带 Call、空 final、非法 UTF-8 final、未知文档、未知/重复/转义重复字段、大小写、缺字段、null、错类型、额外值、 malformed、非法 UTF-8 参数；均为 protocol，1 / 0，历史 1 |
| 重复 CallID | `TestR0X02_DuplicateID` | 2 / 1，历史仅第一组；第二次提案在读取前拒绝 |
| 调用预算 | `TestR0X03_CallBudgets` | `no next model`、`tool exhausted`、`bounded repeated calls`、`model exhausted after pairs`；实际计数与历史精确 |
| 字节预算 | `TestR0X04_ByteBudgets` | 初始请求、响应、工具结果、下一请求的“恰好/少 1 字节”边界；超限时保留已发生尝试，不回填半组 |
| 取消/截止/依赖失败 | `TestR0X05_Cancellation`、`_Deadline`、`_DependencyFailures` | 预取消、模型内取消、工具内取消、deadline、model/tool error；`errors.Is` 原因、无后续动作 |
| 输入与 limits | `TestInvalidInputAndLimits` | 空/非法 UTF-8 input、零 limits；0/0，invalid_input |
| 所有权与并发 | `TestR0X06_MessageAndRunOwnership` | Model 修改请求、调用者修改结果均不污染；12 个并发 Run；race 通过 |
| 架构 | `TestR0ProductionArchitecture` | 生产代码只有一个 `Generate` 调用点，位于 `internal/runtime/driver.go`；model/document 不 import 项目内包；runtime 只 import model/document |
| CLI | `TestR0X07_CLI` | 真实构建二进制；正常、空输入、缺参数分别验证 stdout/stderr/exit code；构建环境 `GOPROXY=off`、`GOTOOLCHAIN=local`、`CGO_ENABLED=0` |

来源：[集成测试][r-int]、[架构测试][r-archtest]、[CLI 测试][r-clitest]、[协议测试][r-unittest]

### 8.2 Gate A 记录

R0 Gate A 记录（2026-12-05，北京时间）给出：

- 已验收基线 `78be98ad43752c007767bf1e66d4d8bd3e09ab59`；本地验证源码提交 `c2eb890e…`；开工远端 main `b9e879d1…`。
- 平台 Linux amd64、GCC 14.2.0、glibc 2.41；Go `go1.27.4`、`GOTOOLCHAIN=local`、race `CGO_ENABLED=1`。
- 命令结果：`go version/go env`、`gofmt -l`（无输出）、`go list -m all`（仅根 module）、`go test -count=1 ./...`、race、`go vet ./...`、`CGO_ENABLED=0 go build`、空环境 CLI + `strace` 网络系统调用为空。
- CI 在 `ubuntu-24.04` 通过工具链、格式、普通测试、race、vet、build。
- 未运行 macOS/Windows；真实 Provider、MCP、持久化、显式状态不属于 R0 证据。

来源：[R0 验收][r-r0a]

**观察**：这是一份相对完整的验收记录：命令、平台、工具链、退出码、真实输出、未验证项都有；但它仍是“记录”，本次审计没有在同等环境复跑（**未验证**）。

### 8.3 CI 工作流

`.github/workflows/r0.yml`：

1. checkout（`persist-credentials: false`）
2. setup-go `1.27.4`，`cache: false`
3. Toolchain：`go version`、`go env`、`gcc --version`、`go list -m all`
4. Course quality structure：`unittest discover`、`check-course-structure.py`、`course_map.py check`
5. Format：`gofmt -l`
6. Test：`go test -count=1 ./...`
7. Race：`CGO_ENABLED=1 go test -race -count=1 ./...`
8. Vet and build：`go vet ./...`、`go build ./cmd/runtime`

来源：[workflow][r-workflow]

**观察**：课程质量步骤排在 Go 测试之前；一旦课程检查失败，后面的普通测试、race、vet、build 都不会执行。[workflow][r-workflow]

### 8.4 当前远程 CI 失败（关键）

在审计 SHA `991ffbd…` 上，GitHub Actions 的 `verify` job **失败**：

- Run：`47791079081`，workflow `R0`，branch `main`，2026-12-07T09:32:54Z，结论 `failure`。[运行页][ci-run]
- Job：`146533172676`，失败步骤 `#5 Course quality structure`，2026-12-07T09:32:57Z 开始，09:33:08Z 结束。[Job 页][ci-job]
- 实际输出：`python3 -m unittest discover -s scripts -p 'test_*.py'` 得到 `F...FF.`，7 个测试中 3 个失败；L01 的七处 source excerpt 报：
  `fixed source is unavailable: fatal: path 'cmd/runtime/main.go' exists on disk, but not in '78be98ad43752c007767bf1e66d4d8bd3e09ab59'`（其余路径同理）。[Job 日志][ci-job]
- 失败测试：`test_published_l01_and_short_signature_pass`、`test_rejects_source_range_beyond_eof`、`test_rejects_unverifiable_source_evidence`。[Job 日志][ci-job]
- 日志中的 checkout 配置显示 `fetch-depth: 1`。[Job 日志][ci-job]
- 同一 SHA 的 `build` / `deploy`（Pages）check 为 success。[提交 checks 页][checks]

**根因（观察 + 直接机制）**：`check-course-structure.py` 的 `fixed_source_lines` 使用 `git show <sha>:<path>`；`course_map.py` 的 `require_git_object` 使用 `git cat-file -e`。两者都要求 runner 本地存在 Gate A 提交 `78be98ad…` 的对象。`actions/checkout@v6` 默认 `fetch-depth: 1`，浅克隆只有 HEAD，因此固定源码不可访问；检查器报“path exists on disk, but not in SHA”。[检查器][r-check]、[course_map][r-map]、[workflow][r-workflow]、[Job 日志][ci-job]

**影响**：

- 当前 main 的自动质量门禁是红灯；Go 的 format/test/race/vet/build 步骤没有在这次运行中执行。
- #31 的本地验证记录（7 个测试通过）与 L02 试点的最终回归记录（7 个测试通过）都是在完整工作树上执行的；这些记录本身不假，但不能代表远程 CI。[#31 审查][r-rev31]、[L02 REVIEW][r-l02rev]
- #31 审查明确写了“远端 CI 未在本记录中冒充已运行”，因此这不是记录造假，而是**合并后未验证的集成缺口**。[#31 审查][r-rev31]

**建议（不在本任务修复）**：

1. 在 `verify` job 使用 `fetch-depth: 0`，或在 checkout 后显式 `git fetch --no-tags origin <Gate A SHA>`（以及未来所有被引用的 source SHA），再运行检查器。
2. 在检查器开头增加“固定对象可访问性”预检，失败时给出明确诊断（例如“checkout 需要完整历史或显式 fetch”），不要把“对象不可访问”与“摘录篡改”混在同一错误里。
3. 代表样板门禁必须在一个**隔离 clone 且实际能访问固定 Gate A 对象**的环境中验证；可以 `fetch-depth: 0` 或显式取对象，但**不得**把源码链接改成 `main`、删除原文逐行校验或放宽 SHA 匹配来“修绿”。
4. 让部署依赖 `verify`，或在 verify 红灯时至少不发布课程页面（见 §8.5）。

### 8.5 部署与发布

**观察**：同一 SHA 的 Pages `build`/`deploy` check 成功，而 `verify` 失败。[提交 checks 页][checks]

**推断**：课程页面（包括未链接的 L02 候选目录）可以在质量门禁红灯时被部署。GitHub Pages 的发布与 `verify` job 没有形成“verify 成功才部署”的依赖。这是发布治理风险，不是课程内容错误。

**未验证**：L02 候选页面是否真的可以从公开 Pages URL 访问；本次没有在浏览器打开站点。由于候选目录位于 `docs/course-v2/l02-candidate`、Pages source 为 main 根路径，存在可访问的可能性；至少应在发布治理中显式处理。

### 8.6 质量门禁的三个脚本

| 脚本 | 证明什么 | 不能证明什么 |
| --- | --- | --- |
| `scripts/check-course-structure.py` | 目录/manifest/入口一致；本地资源；源码块元数据；固定 SHA 链接；固定源码逐行比对；折叠与就近讲解；`pre` 用途分类 | 教学质量、浏览器行为、JS 逻辑、axe/读屏、模拟与 Go 的完整一致性 |
| `docs/course-v2/course_map.py` | 15 个 K ID 与 Learning Plan 一致；依赖/循环；STATUS 阶段；Accepted SHA 可解析；knowledge-map 的证据/缺口；manifest 只含已发布；L01 Plan/manifest 版本与 SHA；`next` 选择 | 授权真实性；教学质量；运行时行为；未 Accepted 阶段的增量发布（当前明确不支持） |
| `docs/architecture/engineering/check_handoff.py` | JSON 结构、spec 批准、授权路径包含关系、六类测试类别、结果 exitCode/SHA、handoff SHA/产物 | 授权文本真实性、命令输出未伪造、单问题范围是否语义上足够小、测试是否真实执行 |

来源：[检查器][r-check]、[course_map][r-map]、[handoff 检查器][r-handoffpy]、[engineering pipeline][r-engpipe]

**观察**：`course_map.py` 当前只支持“整个阶段 Accepted”的 manifest；未支持“验收子里程碑”的增量条目。`pipeline` 明确记录了这一限制，并要求未支持前阻断，不能把未验收阶段改写成 Accepted。[course_map][r-map]、[learning pipeline][r-learnpipe]

### 8.7 单元 Gate B 与 L02 试点

L01 Gate B 记录：

- 首发 2026-12-06，人工发布；读者在 2026-12-05 确认 v0.2 样板，基准提交 `f549fadb…`。
- 从固定 SHA 读取七份 Go 摘录，逐字对照；以 Go 1.27.4 在独立源码副本运行 `GOTOOLCHAIN=local GOPROXY=off GOFLAGS=-buildvcs=false go test -count=1 ./...`，退出 0。
- 实验对应 R0-X01A/B/X02/X03，计数 2/1、1/0、1/0、1/0，历史 4、2、1、1。
- Chromium 154 / Playwright 验证 1440px、390px、键盘、章节定位、横向溢出、复制、下载、反馈、重置；离线回放通过；无 JS 可导航并展开静态时序。
- 未测实体读屏设备；正式页离线检查使用本机回环服务；样板记录 `file://` 受管浏览器限制。

来源：[Gate B][r-gateb]、[样板 REVIEW][r-samplerev]

L02 试点记录：

- 开工 main `3de41d68…`；固定工程来源 R0 Gate A；候选来源 #20 评论的 `439d0c50…`，只采用 L02 讲义/附件/回放资源。
- `course_map.py check` / `next` 退出 0；L01 Published，下一单元 L02 ready。
- `check_handoff.py check r0-accepted.json` 退出 0，`status=ready`、`blockers=[]`。
- 在固定 SHA detached worktree 运行 `TestR0X01A_ReadDocument/actual|changed`、`TestR0X02_InvalidProposal` 全部子用例、`TestR0X02_DuplicateID`；实际环境 Linux amd64、Go 1.27.0，退出 0。
- 隔离预览正例/重跑幂等、证据缺失阻断、工程失败阻断、并发 main 变化阻断均实际执行；浏览器 HeadlessChrome 159、axe 4.14.1；桌面/390px/离线/键盘/复制/下载/无 JS 检查通过；实体读屏未测。
- 用户阅读验收未执行；manifest/入口/Published 未变。

来源：[L02 REVIEW][r-l02rev]

**观察**：L02 试点的失败阻断验证比“正常路径”更有价值：它实际删除了 Gate A 证据文件、把 handoff 结果改成 exitCode=1、用旧 main 作为 base，分别验证了阻断。这是“发布事务”从文档走向可操作证据的关键一步。[L02 REVIEW][r-l02rev]

### 8.8 三种进度必须分开

仓库明确区分：

- **Publication**：unit ID / approved content version / source SHA / evidence status；只依据 manifest。
- **Mastery**：knowledge ID / rubric / evidence / last review / next review；由学习者实际表现更新。
- **Implementation**：个人工作区内的独立进度/验证；不阻塞课程发布。

来源：[03 §8-9][r-plan03]、[STATUS][r-status]

**观察**：L01 页面把“我能独立推演”和“我已完成隔离复现”分成两个复选框，只保存在当前浏览器，符合三进度分离。[L01][r-l01]

---

## 9. Markdown / HTML 源现状

### 9.1 形式

| 内容 | 形式 | 是否由构建生成 | 证据 |
| --- | --- | --- | --- |
| 讲义正文 | 手写 `index.html` | 未观察到生成步骤 | [L01][r-l01]、[L02][r-l02] |
| 单元交互 | L01：专属 `lesson.js`；L02：共享 `assets/scenario-playback.js` + 页面内静态 `.trace` | 否 | [L01 JS][r-l01js]、[共享回放][r-playback] |
| 样式 | 共享 `assets/course.css`；样板目录仍有 `lesson.css` | 否 | [course.css][r-css]、[样板 CSS 路径][r-sampleidx] |
| 源码附件 | 纯文本 `r0-source-excerpts.txt` | 否 | [L01 附件][r-l01txt]、[L02 附件][r-l02txt] |
| 课程清单 | `manifest.json` | 否 | [manifest][r-manifest] |
| 知识—工程映射 | `knowledge-map.json` | 否 | [knowledge-map][r-km] |
| 设计/治理文档 | Markdown | 否 | [02][r-plan02]、[03][r-plan03]、[04][r-roadmap] |
| REVIEW / 验收记录 | Markdown | 否 | [L02 REVIEW][r-l02rev]、[Gate B][r-gateb] |

**观察**：仓库树中没有 `package.json`、静态站点生成器配置、Markdown → HTML 构建脚本或模板目录；CI 只运行 Python/Go 检查，没有 HTML 构建步骤。[仓库树][r-tree]、[workflow][r-workflow]

### 9.2 这意味着什么

- **HTML 是讲义的源文件**，不是生成产物。章节标题、目录锚点、源码块、静态时序都需要手工保持一致。
- Markdown 只用于设计/治理/审查记录，不参与讲义渲染。
- 源码摘录同时存在于 HTML 的 `<pre>` 和 `.txt` 附件中；检查器逐行比对 HTML 与固定 Git 对象，但附件与源码的逐字对照主要依赖审查记录，而不是同一个自动检查（L01 的附件由浏览器下载字节与本地文件比较验证；#31 记录明确说未新增通用附件解析器）。[检查器][r-check]、[#31 审查][r-rev31]
- 共享 CSS/JS 已经抽取到 `docs/course-v2/assets`，但 L01 仍保留专属 `lesson.js`，样板目录保留 `lesson.css`；这是历史演进留下的双重结构。

### 9.3 观察到的漂移点

1. **L01 的一个知识体系链接指向 `main`，不是固定 SHA**：`https://github.com/linko-zhao/mini-agent-runtime/blob/main/docs/refactoring/03-Learning-System-V2-Plan.md#...`。[L01 第 67 行][r-l01] 这不会影响源码摘录校验，但违背“事实固定 SHA”的精神，内容随 main 漂移。
2. **L01 没有 `data-code-kind`**：已发布页面依赖检查器的 L01 兼容分支；新页面必须显式分类 `pre`。这会造成“旧页面宽松、新页面严格”的双标准。[检查器][r-check]、[L01][r-l01]
3. **L01 页脚只有首页/返回开头**；L02 候选有“上一课/课程首页/下一课未发布/版本”。DESIGN 期望页脚包含上一课/首页/下一课，L01 是已发布历史页面，属于遗留差异。[DESIGN][r-design]、[L01][r-l01]、[L02][r-l02]
4. **样板与正式 L01 并存**：`docs/samples/l01` 与 `docs/course-v2/l01` 是两套独立维护的 HTML/CSS/JS；附件文本相同，但页面不同。读者可能误以为样板就是当前正式页。[样板 REVIEW][r-samplerev]、[L01][r-l01]
5. **正文与目录手工重复**：`#toc` 的链接文本/顺序需要与 section 标题手工同步；结构检查器只验证资源、源码块和入口链接，不验证目录与标题文本一致（**观察**）。

**建议**：

- 若继续手写 HTML，至少增加一个“讲义编辑契约”清单：章节锚点、目录同步、源码块元数据、固定 SHA 链接、`data-code-kind`、页脚导航、无 JS 静态内容。
- 不为“更现代”直接迁移正式HTML或引入SSG。Toolkit的R1–R3只新增Markdown源契约与隔离候选，先验证固定源码/语义/资源检查；正式L01/L02的格式迁移与renderer接入仍需后期独立授权。MAR目前没有Markdown构建器，不能把现有检查器称作renderer。
- L01 的 `main` 链接和页脚差异应等到“正式课件修订授权”时再改，不在审计任务中修改。

---

## 10. 共享与专属资源规则

### 10.1 分层

| 层级 | 内容 | 规则 | 证据 |
| --- | --- | --- | --- |
| 全局规范 | DESIGN 的 token、排版、布局、控件、可访问性 | 唯一视觉规范；不在课件内重复声明主题/颜色/覆盖共享样式 | [DESIGN][r-design] |
| 课程共享 | `assets/course.css`、`assets/lesson-controls.js`、`assets/scenario-playback.js`、课程入口、manifest | 所有单元复用；不逐篇复制整套样式 | [course.css][r-css]、[controls][r-controls]、[playback][r-playback]、[入口][r-index]、[manifest][r-manifest] |
| 单元专属 | `l01/index.html`、`l01/lesson.js`、`l01/r0-source-excerpts.txt`；`l02-candidate/index.html`、`r0-source-excerpts.txt`、`REVIEW.md` | 只放本单元正文、专属交互、摘录、审查记录；不复制前置课正文 | [L01][r-l01]、[L02][r-l02] |
| 证据记录 | `REVIEW.md`、Gate B、设计审查、验收记录 | 固定时点；不改写成最新状态 | [Gate B][r-gateb]、[L02 REVIEW][r-l02rev] |
| 历史 | `docs/refactoring/01`、两个 archive 分支 | 只读；不取代码/模板/知识顺序 | [01][r-plan01]、[AGENTS][r-agents] |

### 10.2 实际差异

- L01 使用共享 `course.css` + 共享 `lesson-controls.js`，但实验逻辑是自己的一份 `lesson.js`。
- L02 候选使用共享 `course.css` + 共享 `lesson-controls.js` + 共享 `scenario-playback.js`，没有专属 JS。
- 样板 `docs/samples/l01` 使用自己的 `lesson.css` 和 `lesson.js`，是共享资源抽取前的形态。
- 这说明“共享”本身也是演进的：先有单页样板，再把通用 CSS/控件/回放引擎抽到 `assets`；L01 的专属 JS 还没有回迁到共享引擎（**观察**）。

**建议**：如果未来要把 L01 的实验迁移到共享回放引擎，必须先证明 L01 的 32 组组合行为、错误反馈、重置、无 JS 静态内容都不退化；不能只做视觉统一。

---

## 11. 教学—工程—发布流水线

### 11.1 Engineering Pipeline

`docs/architecture/engineering/pipeline.md` 定义：

- 每次只解决一个工程问题；类型为 `design` / `theory` / `implementation`。
- 开工门禁：最新 main、前置验收、批准 spec、必要 ADR、独立授权、可写路径。
- 影响分析：调用者、公共测试缝、断言、消息/状态所有权、外部效果、回滚边界。
- 适用不变量：唯一 Driver/Generate、单权威事实、完整消息组、权限先于效果、I/O 与接纳分离、未知保守停止、最小阶段能力。
- 测试矩阵六类：`regular` / `race` / `vet` / `build` / `architecture` / `scenario`。
- 失败停止：授权/路径/测试/证据任一失败，不提升 STATUS、不交接为已验收实现。

来源：[engineering pipeline][r-engpipe]

机器契约：

- `handoff-template.json` 定义字段：`id`、`kind`、`problem`、`baseSha`、`prerequisites`、`spec`、`adrs`、`authorization`、`scope`、`nonGoals`、`invariants`、`testMatrix`、`results`、`unverified`、`handoff`。
- `check_handoff.py check` 退出 `0` = ready，`1` = blocked（列出授权/路径/结果/SHA 阻断），`2` = JSON/结构/路径格式错误。
- 它验证 spec 批准、授权路径包含 scope 路径、implementation 六类测试类别、每个 test 的成功结果、结果 SHA 与 handoff commit 一致、handoff SHA/产物。
- 它**不**验证授权文本真实性、命令输出未伪造、范围语义足够小。

来源：[handoff 模板][r-handoff]、[检查器][r-handoffpy]、[engineering pipeline][r-engpipe]

实际示例：

- R0 历史交接 `r0-accepted.json` → `ready`，六类结果 SHA 均为 Gate A SHA。[R0 示例][r-r0handoff]、[#29 审查][r-rev29]
- 未批准 R1a `r1-unapproved.json` → `blocked`，阻断项包括 spec 未批准、无实现授权、无授权路径、越界路径、六类结果缺失、无 handoff SHA/产物。[R1 示例][r-r1handoff]、[#29 审查][r-rev29]

### 11.2 Learning Pipeline

`docs/course-v2/pipeline.md` 定义：

- 一次只准备一个单元；先运行只读选择器，再核对独立授权；`ready` 不代表可以制作或发布。
- 输入：`baseSha`（开工 main 的完整 40 位 SHA）、单元 ID/主题/类型/stage/K ID/前置/非目标；`sourceSha`（已验收阶段/增量或批准设计的完整 40 位 SHA）；验收/设计记录；源码路径/符号/行号；Scenario ID/输入/结果/复跑命令；教学规范；正式参照；制作/发布授权与可写路径。
- `baseSha` 与 `sourceSha` 不得混用；源码摘录必须来自 `sourceSha`，不能从移动后的工作树拼贴。
- 候选输出：独立 `index.html`、工程设计、就近折叠源码/伪代码、实验与理解验收、附件、`REVIEW.md`、候选摘要。
- 候选先审查，再申请发布；门禁覆盖来源与范围、独立讲解、实验与理解、页面与资源、发布一致性。
- 发布事务：重读基线 → 构造期望状态 → 核对路径与证据 → 发布前回读 → 发布后验证；`(id, version)` 是发布身份；同版本同期望状态幂等 no-op，任一差异冲突停止。
- manifest 只包含已发布单元；未发布候选不得预留写入。

来源：[learning pipeline][r-learnpipe]、[manifest][r-manifest]

### 11.3 选择器

`course_map.py`：

- 解析 Learning Plan 的知识表/单元表、STATUS 阶段表、knowledge-map、manifest。
- 校验 K ID/依赖/循环、阶段、Accepted SHA 可解析、knowledge-map 的 implemented/pendingContracts/acceptedEvidence/missingEvidence 一致性、manifest 只含 Published、L01 Plan/manifest 版本与 SHA。
- `next` 按单元顺序返回第一个未发布且依赖满足的单元；前置未发布、阶段未 Accepted、对应 K ID 缺少该阶段证据时返回 `blocked`，不跳过。
- 指定 K ID 时展开知识前置与缺失证据。

来源：[course_map][r-map]、[03 §4.3][r-plan03]

实际结果（记录）：`check` 退出 0，15 个知识主题，仅 L01 Published，下一单元 L02 ready；`next K4` 返回 blocked，列出 K3/R1a 与 K4/R1b 的工程/证据缺口。[03][r-plan03]、[#30 审查][r-rev30]

### 11.4 L02 试点实际链路

1. 选择器：`check`/`next` 退出 0，L02 ready。
2. Engineering → Learning 交接：`check_handoff.py check r0-accepted.json` 退出 0，`status=ready`。
3. 固定源码：detached worktree，Go 1.27.0，`TestR0X(01A|02)` 通过。
4. 候选：`docs/course-v2/l02-candidate`，使用共享资源；REVIEW.md 记录。
5. 结构：正式根检查只列 `l01`；隔离预览两次均列 `l01,l02`。
6. 发布隔离：manifest/入口/Published 未变；候选不写 manifest。
7. 失败阻断：缺证据、工程失败、旧 main 基线均阻断。
8. 浏览器：HeadlessChrome 159、axe 4.14.1；桌面/390px/离线/键盘/复制/下载/无 JS。
9. 未发布：用户阅读验收未执行；发布授权未取得。

来源：[L02 REVIEW][r-l02rev]

**观察**：这条链路是目前仓库最完整的“工程证据 → 教学候选 → 质量门禁 → 发布隔离”实例；它证明了 workflow 可操作，但也暴露了 CI 与本地环境的差异（§8.4）。

---

## 12. 可复用模式（Skills 视角）与保留差异

> 本节只标识“哪些契约可以跨仓库复用”，不提议现在就把代码/课程抽成 skill，也不改变本仓库授权。

### 12.1 可复用模式

| 模式 | 为什么可复用 | 复用时应保留的接口 |
| --- | --- | --- |
| 教学设计契约 | “工程设计默认展开、源码默认折叠、关闭源码仍可读、先预测后揭示、理解验收独立于发布”不依赖具体 Runtime | 输入：单元元数据、知识 ID、source SHA、Scenario；输出：讲义/实验/理解验收/REVIEW |
| 三条证据路线 | `tested` / `proposed` / `simulation` 的边界清晰，能防止把规划写成实现 | 证据来源、允许标签、禁止表述 |
| 固定源码摘录门禁 | 带路径/行号/SHA 的源码块 + `git show` 逐行比对 + 折叠/就近讲解检查 | 源码块元数据、固定对象、摘录格式、`…` 省略规则 |
| Scenario ID 绑定 | 浏览器模拟与 Go 测试共享 ID、输入、计数、终止；审查可逐项对照 | Scenario 表、测试名、输入、期望计数/历史/终止 |
| Engineering handoff | 单问题、授权路径、六类测试、结果 SHA、handoff SHA；可机器检查 | JSON 字段、退出码、阻断语义 |
| 发布事务/幂等 | `(id, version)` 身份、manifest 原子更新、冲突停止、回读 | manifest schema、候选/发布路径、幂等规则 |
| 视觉与可访问性 token | 灰度、功能色语义、390px、键盘、无 JS、`details` | CSS token、共享组件、验收清单 |

### 12.2 必须保留的仓库差异

| 差异 | 为什么不能抽走 |
| --- | --- |
| 固定 SHA、Gate A `78be98ad…`、L01 `sourceSha` | 这是本仓库的事实基线；换仓库必须换成对方自己的验收 SHA |
| R0 Go 契约（`Message`/`Call`/`Driver`/`document.Read`） | 这是本仓库的实际实现，不是通用 Agent 协议 |
| L01/L02 的具体正文、题目、答案、场景文案 | 教学表达与知识顺序是本仓库的课程资产；抽成模板会丢失论证 |
| 授权模型（工程/课件/发布/标签/自动化各自独立） | 这是本仓库的治理决定；其他仓库可能不同 |
| `docs/samples/l01` 与 `docs/course-v2/l01` 的双轨历史 | 样板与正式发布物有不同验收时点；不能强行合并 |
| 当前 `l02-candidate` 的未发布状态 | 候选隔离是发布治理的一部分；不能因为“内容看起来完整”就升级为 Published |

### 12.3 建议的抽取顺序

1. 先抽“检查器契约”（固定源码、折叠、Scenario、manifest），因为它是可机器验证的。
2. 再抽“handoff JSON schema + 退出码”，因为它跨工程/教学两侧。
3. 最后抽“教学设计文本结构”，而且只抽**章节角色**（定位→机制→实验→工程证据→实践/理解），不要抽 L01 的 HTML 或具体文案。
4. 每抽一项，都要在第二个仓库用真实 SHA 和真实课程验证；不能只靠文档类比。

**观察**：当前仓库的共享 CSS/JS 已经不是“每篇复制”，但 L01 的专属 `lesson.js` 与 L02 的共享回放引擎并存。抽取时应把“回放引擎接口”和“单元数据格式”分开，而不是把 L01 的 DOM 结构当成通用 API。[L01 JS][r-l01js]、[共享回放][r-playback]

---

## 13. 风险与缺口（按建议优先级）

| # | 优先级 | 类型 | 事实 | 影响 | 建议 |
| --- | --- | --- | --- | --- | --- |
| 1 | P0 | **观察** | 审计 SHA 的 `verify` job 失败；课程质量步骤 3/7 测试失败；固定源码不可访问 | 远程自动门禁红灯；Go 测试步骤未执行；不能把“CI 已接入”当成“CI 已通过” | 用 `fetch-depth: 0` 或显式 fetch 固定对象；重跑；不改 `main`、不放松原文校验 |
| 2 | P1 | **观察** | 固定源码门禁依赖 `git show`/`git cat-file`；CI checkout `fetch-depth: 1`；隔离预览/完整 clone 才能通过 | 本地通过、CI 失败；样板验收在浅克隆中会误判 | 在检查器/文档中声明“需要完整历史或显式对象”；样板门禁先验证对象可访问 |
| 3 | P1 | **推断** | 同 SHA 的 Pages `build`/`deploy` 成功，`verify` 失败 | 课程页面可能在质量门禁红灯时发布；候选目录可被部署 | 让部署依赖 verify，或限制发布路径；至少记录该行为 |
| 4 | P1 | **观察** | `course_map` 只支持整阶段 Accepted，不支持验收子里程碑 manifest | 未来按日增量发布的单元会被一致性门禁阻断 | 扩展 manifest 证据 schema（增量 SHA + 日验收记录），不要伪造阶段 Accepted |
| 5 | P2 | **观察** | ADR/Gate A/CI 固定 Go 1.27.4；L02 试点与 #31 复查实际使用 Go 1.27.0 | 工具链补丁级差异；复现记录不完全一致 | 在能取得 1.27.4 的环境重跑 L02/课程测试，或明确记录“补丁差异、行为未变” |
| 6 | P2 | **观察** | L01 唯一知识体系链接指向 `blob/main` | 内容随 main 漂移；与“固定 SHA”原则不一致 | 在获授权的课件修订中改为固定 SHA；不要在本任务改 |
| 7 | P2 | **观察** | 讲义是手写 HTML；目录/标题/源码块/静态时序手工同步；无构建步骤 | 内容漂移、重复维护；结构检查器只能覆盖一部分 | 增加编辑契约/检查；暂不迁移 Markdown，除非先定义新门禁 |
| 8 | P2 | **观察** | L01 无 `data-code-kind`，检查器有 L01 兼容分支；L01 页脚缺上一课/下一课 | 新旧页面双标准；导航不一致 | 记录 grandfathering；新页面严格执行；L01 修订需独立授权 |
| 9 | P2 | **观察** | JS 行为、浏览器交互、axe、读屏主要靠人工记录；自动检查只覆盖结构/源码 | 回放回归不会被 CI 捕获；axe incomplete/未测读屏 | 增加最小 DOM/回放 smoke；保留人工浏览器/读屏门禁 |
| 10 | P2 | **观察** | L02 试点提交修改了共享 `assets/course.css`（+11 行）并新增 `scenario-playback.js`；L01 未在该提交后重新做浏览器验收 [比较][compare32] | 共享样式变化可能影响已发布 L01；当前记录只复验 L02 候选 | 共享资源变更应触发 L01/L02 回归，或至少记录 L01 未复验 |
| 11 | P3 | **观察** | `STATUS` 头部日期仍为 12-06，但已含 12-07 的 #32 条目 | 读者误判更新时间 | 下次授权修改时同步日期 |
| 12 | P3 | **观察** | #20 已 closed，但 L02–L06 未发布；issue 状态与发布状态不同 | 外部读者可能把“closed”当成“已完成发布” | 在 README/STATUS 强调 issue 状态不是发布证据 |
| 13 | P3 | **未验证** | L02 候选目录位于 Pages 可部署路径 | 候选可能被公开访问（未链接） | 若 Pages 公开，确认候选访问策略；至少保持“候选稿”标识 |

**不构成风险的事项**：

- 没有 `runtime-v2-*` 标签：固定 SHA 仍可复现；标签需要独立授权，STATUS 已说明。[STATUS][r-status]
- 没有 R1–R7 包：这是阶段边界，不是缺失；02/STATUS 明确要求按需引入。[02][r-plan02]
- 归档分支存在：只要不被当作现状或复制回 main，就是合规的历史保存。[AGENTS][r-agents]

---

## 14. 代表样板推荐与验收

### 14.1 推荐

| 角色 | 路径 | 推荐理由 | 使用边界 |
| --- | --- | --- | --- |
| **主样板（叙事/源码分层/实验）** | [docs/course-v2/l01/index.html][r-l01] + [lesson.js][r-l01js] + [r0-source-excerpts.txt][r-l01txt] | 已发布 v1.0；有 Gate B、浏览器、Go 1.27.4、32 组组合验证；六个章节角色完整；源码折叠/所有权/失败边界讲得最全 | 只把它当“已发布事实”，不要把页面里的规划节点当实现；它的 `main` 链接和页脚是遗留差异 |
| **次样板（候选隔离/共用回放/发布失败门禁）** | [docs/course-v2/l02-candidate/index.html][r-l02] + [REVIEW.md][r-l02rev] + [r0-source-excerpts.txt][r-l02txt] | 展示候选如何不进 manifest/入口、如何用共享 `scenario-playback.js`、如何做证据缺失/工程失败/并发基线阻断 | **未发布**；用户阅读验收未执行；不能写成 Published；Go 证据是 1.27.0 本地复跑 |
| **历史参照（样板演进）** | [docs/samples/l01/][r-sampleidx] | 记录 L01 从样板到正式发布的中间形态；有读者确认与浏览器验收 | 不是当前正式页；CSS/JS 是抽取前形态；不要复制其资源结构 |
| **排除** | [docs/refactoring/01][r-plan01]、两个 archive 分支 | 历史审计/归档，明确不是现状 | 不作为接口、实现、课程结构、知识顺序依据 |

**建议**：如果只能选一个“代表样板”给外部评审，选 **L01 已发布页**；如果要评审“生成/发布流水线”，选 **L02 候选 + REVIEW**。两者组合起来，才完整覆盖“讲义质量”和“候选治理”。

**跨仓库复用建议**：若新课程采用 Markdown 等其他表达形式，应复用 L01 已实现的 R0 技术事实（固定 SHA、Scenario、消息/Driver/所有权契约）与章节角色，**不要正式迁移** L01 的 HTML/CSS/JS；L02 候选更适合作为“评估异常、候选隔离、发布失败门禁”的输入，而不是作为已发布内容迁移。这样既保留 R0 的可验证事实，又避免把本仓库的手写 HTML 维护方式复制过去。

### 14.2 验收清单

对任何代表样板，建议按以下顺序验收；每项都要记录实际命令/环境/结果/未验证项：

| 维度 | 检查 | 通过标准 |
| --- | --- | --- |
| 事实基线 | `sourceSha` 是完整 40 位 SHA；Gate A/阶段状态为 Accepted；manifest 只含 Published | 可解析、可核对；未发布候选不写 manifest |
| 固定源码 | 在**能访问固定对象**的隔离 clone 中运行检查器；源码块路径/行号/SHA/摘录逐字一致 | `check-course-structure.py` 退出 0；对象缺失时显式阻断，不回退 main |
| 教学设计 | 关闭全部源码/伪代码后，正文仍能解释结构、方法控制流、所有权、失败边界、取舍 | 人工逐节阅读；不以字数/代码块数量替代 |
| 实验 | 每个 Scenario 有输入、预测、快照、尝试次数、已接纳历史、终止原因；与 Go 测试名/计数/历史一致 | 对照测试输出；模拟标注简化范围；无 JS 可读 |
| 页面 | 桌面、390px、键盘、离线、本地资源、复制/下载、反馈/重置、axe | 实际浏览器记录；axe 结果不冒充完整 WCAG；实体读屏单独记录 |
| 发布 | 入口/manifest/STATUS/版本/路径/SHA/证据一致；同版本重跑幂等 | 回读；冲突停止；未授权不发布 |
| 工程 | `regular/race/vet/build/architecture/scenario` 六类证据；CI 绿 | 实际命令/退出码/SHA；CI 红灯不得宣称通过 |
| 阅读 | 读者确认/理解验收与发布状态分开 | 未执行就写未执行；不推断掌握 |

**代表样板专项要求**：

- 代表样板门禁必须验证固定 Gate A 源码对象在隔离环境中**实际可访问**：用带历史的 clone（`fetch-depth: 0`）或显式 fetch 固定对象。
- 不得把源码链接改成 `main`、不得删除逐行原文校验、不得放宽 SHA 匹配来让门禁变绿。
- 如果对象不可访问，门禁应报“环境/对象缺失”，而不是“摘录不匹配”；两者要能区分。

---

## 15. 未验证项与审计边界

- **未复跑** Go 测试、race、vet、build、CLI、Python 检查器或浏览器；本文引用的是固定 SHA 文件、验收记录和 Actions 日志，不把它们冒充为本次复跑。
- **未在浅克隆外**验证 `git show`/`git cat-file` 的具体失败机制；但 CI 日志直接显示 `fetch-depth: 1` 与 `fixed source is unavailable`，根因链条足够明确。
- **未打开 L02 候选的公开 Pages URL**；也未验证 Pages 部署是否真的包含候选目录。
- **未读取归档分支内容**；只根据 README/AGENTS/01 的边界说明判断其历史地位。
- **未逐条阅读全部 issue 评论/关闭原因**；只读取了 #20/#21/#24/#25/#26/#28/#29/#30/#32/#33 的元数据与正文，以及 #31 的审查记录。
- **未验证实体读屏、macOS、Windows、远端 CI 的 Go 步骤**；R0 Gate A 记录明确 macOS/Windows 未测。
- **未做外部研究**；本文不比较其他 Runtime 项目，也不引入外部事实。
- **未修改被审计仓库**；本文只写本地 `docs/research/runtime-audit.md`。

如果后续要提升结论强度，最小补充是：在完整历史的隔离 clone 中复跑 `check-course-structure.py`、`course_map.py check`、`go test -race ./...`，并用 Go 1.27.4 复跑 L02 的固定 SHA 场景；再用真实浏览器复核 L01/L02 的 390px、无 JS、离线与 axe。

---

## 附录：固定 SHA 证据索引

以下链接均指向审计 SHA `991ffbd383e876bbf8b20b4c5ea557273fc9c3b2` 的文件（CI/issue/compare 除外）。

[commit]: https://github.com/linko-zhao/mini-agent-runtime/commit/991ffbd383e876bbf8b20b4c5ea557273fc9c3b2
[compare]: https://github.com/linko-zhao/mini-agent-runtime/compare/78be98ad43752c007767bf1e66d4d8bd3e09ab59...991ffbd383e876bbf8b20b4c5ea557273fc9c3b2
[compare32]: https://github.com/linko-zhao/mini-agent-runtime/compare/3de41d6876dd9ebfcb24757e552f01accb05a300...991ffbd383e876bbf8b20b4c5ea557273fc9c3b2
[r-tree]: https://github.com/linko-zhao/mini-agent-runtime/tree/991ffbd383e876bbf8b20b4c5ea557273fc9c3b2
[r-readme]: https://github.com/linko-zhao/mini-agent-runtime/blob/991ffbd383e876bbf8b20b4c5ea557273fc9c3b2/README.md
[r-agents]: https://github.com/linko-zhao/mini-agent-runtime/blob/991ffbd383e876bbf8b20b4c5ea557273fc9c3b2/AGENTS.md
[r-status]: https://github.com/linko-zhao/mini-agent-runtime/blob/991ffbd383e876bbf8b20b4c5ea557273fc9c3b2/STATUS.md
[r-design]: https://github.com/linko-zhao/mini-agent-runtime/blob/991ffbd383e876bbf8b20b4c5ea557273fc9c3b2/DESIGN.md
[r-teaching]: https://github.com/linko-zhao/mini-agent-runtime/blob/991ffbd383e876bbf8b20b4c5ea557273fc9c3b2/TEACHING-GUIDE.md
[r-plan01]: https://github.com/linko-zhao/mini-agent-runtime/blob/991ffbd383e876bbf8b20b4c5ea557273fc9c3b2/docs/refactoring/01-Current-Architecture-Audit.md
[r-plan02]: https://github.com/linko-zhao/mini-agent-runtime/blob/991ffbd383e876bbf8b20b4c5ea557273fc9c3b2/docs/refactoring/02-Runtime-Architecture-V2-Plan.md
[r-plan03]: https://github.com/linko-zhao/mini-agent-runtime/blob/991ffbd383e876bbf8b20b4c5ea557273fc9c3b2/docs/refactoring/03-Learning-System-V2-Plan.md
[r-roadmap]: https://github.com/linko-zhao/mini-agent-runtime/blob/991ffbd383e876bbf8b20b4c5ea557273fc9c3b2/docs/refactoring/04-Refactoring-Roadmap.md
[r-refindex]: https://github.com/linko-zhao/mini-agent-runtime/blob/991ffbd383e876bbf8b20b4c5ea557273fc9c3b2/docs/refactoring/README.md
[r-r0]: https://github.com/linko-zhao/mini-agent-runtime/blob/991ffbd383e876bbf8b20b4c5ea557273fc9c3b2/docs/architecture/stages/R0.md
[r-r0a]: https://github.com/linko-zhao/mini-agent-runtime/blob/991ffbd383e876bbf8b20b4c5ea557273fc9c3b2/docs/architecture/stages/R0-Acceptance.md
[r-r0t0]: https://github.com/linko-zhao/mini-agent-runtime/blob/991ffbd383e876bbf8b20b4c5ea557273fc9c3b2/docs/architecture/stages/R0-T0.md
[r-adrindex]: https://github.com/linko-zhao/mini-agent-runtime/blob/991ffbd383e876bbf8b20b4c5ea557273fc9c3b2/docs/architecture/adr/README.md
[r-adr1]: https://github.com/linko-zhao/mini-agent-runtime/blob/991ffbd383e876bbf8b20b4c5ea557273fc9c3b2/docs/architecture/adr/001-single-driver.md
[r-adr2]: https://github.com/linko-zhao/mini-agent-runtime/blob/991ffbd383e876bbf8b20b4c5ea557273fc9c3b2/docs/architecture/adr/002-neutral-model-protocol.md
[r-adr3]: https://github.com/linko-zhao/mini-agent-runtime/blob/991ffbd383e876bbf8b20b4c5ea557273fc9c3b2/docs/architecture/adr/003-go-toolchain.md
[r-adr4]: https://github.com/linko-zhao/mini-agent-runtime/blob/991ffbd383e876bbf8b20b4c5ea557273fc9c3b2/docs/architecture/adr/004-stage-baselines.md
[r-engpipe]: https://github.com/linko-zhao/mini-agent-runtime/blob/991ffbd383e876bbf8b20b4c5ea557273fc9c3b2/docs/architecture/engineering/pipeline.md
[r-handoff]: https://github.com/linko-zhao/mini-agent-runtime/blob/991ffbd383e876bbf8b20b4c5ea557273fc9c3b2/docs/architecture/engineering/handoff-template.json
[r-handoffpy]: https://github.com/linko-zhao/mini-agent-runtime/blob/991ffbd383e876bbf8b20b4c5ea557273fc9c3b2/docs/architecture/engineering/check_handoff.py
[r-r0handoff]: https://github.com/linko-zhao/mini-agent-runtime/blob/991ffbd383e876bbf8b20b4c5ea557273fc9c3b2/docs/architecture/engineering/examples/r0-accepted.json
[r-r1handoff]: https://github.com/linko-zhao/mini-agent-runtime/blob/991ffbd383e876bbf8b20b4c5ea557273fc9c3b2/docs/architecture/engineering/examples/r1-unapproved.json
[r-rev29]: https://github.com/linko-zhao/mini-agent-runtime/blob/991ffbd383e876bbf8b20b4c5ea557273fc9c3b2/docs/architecture/reviews/2026-12-07-issue-29-engineering-pipeline.md
[r-rev30]: https://github.com/linko-zhao/mini-agent-runtime/blob/991ffbd383e876bbf8b20b4c5ea557273fc9c3b2/docs/architecture/reviews/2026-12-07-issue-30-learning-pipeline.md
[r-rev31]: https://github.com/linko-zhao/mini-agent-runtime/blob/991ffbd383e876bbf8b20b4c5ea557273fc9c3b2/docs/architecture/reviews/2026-12-07-issue-31-course-quality-gate.md
[r-rev26]: https://github.com/linko-zhao/mini-agent-runtime/blob/991ffbd383e876bbf8b20b4c5ea557273fc9c3b2/docs/architecture/reviews/2026-12-06-issue-26-framework-skeleton.md
[r-learnpipe]: https://github.com/linko-zhao/mini-agent-runtime/blob/991ffbd383e876bbf8b20b4c5ea557273fc9c3b2/docs/course-v2/pipeline.md
[r-gen]: https://github.com/linko-zhao/mini-agent-runtime/blob/991ffbd383e876bbf8b20b4c5ea557273fc9c3b2/docs/course-v2/generation-prompt.md
[r-manifest]: https://github.com/linko-zhao/mini-agent-runtime/blob/991ffbd383e876bbf8b20b4c5ea557273fc9c3b2/docs/course-v2/manifest.json
[r-gateb]: https://github.com/linko-zhao/mini-agent-runtime/blob/991ffbd383e876bbf8b20b4c5ea557273fc9c3b2/docs/course-v2/R0-Gate-B.md
[r-km]: https://github.com/linko-zhao/mini-agent-runtime/blob/991ffbd383e876bbf8b20b4c5ea557273fc9c3b2/docs/course-v2/knowledge-map.json
[r-map]: https://github.com/linko-zhao/mini-agent-runtime/blob/991ffbd383e876bbf8b20b4c5ea557273fc9c3b2/docs/course-v2/course_map.py
[r-check]: https://github.com/linko-zhao/mini-agent-runtime/blob/991ffbd383e876bbf8b20b4c5ea557273fc9c3b2/scripts/check-course-structure.py
[r-checktest]: https://github.com/linko-zhao/mini-agent-runtime/blob/991ffbd383e876bbf8b20b4c5ea557273fc9c3b2/scripts/test_course_structure.py
[r-index]: https://github.com/linko-zhao/mini-agent-runtime/blob/991ffbd383e876bbf8b20b4c5ea557273fc9c3b2/docs/course-v2/index.html
[r-l01]: https://github.com/linko-zhao/mini-agent-runtime/blob/991ffbd383e876bbf8b20b4c5ea557273fc9c3b2/docs/course-v2/l01/index.html
[r-l01js]: https://github.com/linko-zhao/mini-agent-runtime/blob/991ffbd383e876bbf8b20b4c5ea557273fc9c3b2/docs/course-v2/l01/lesson.js
[r-l01txt]: https://github.com/linko-zhao/mini-agent-runtime/blob/991ffbd383e876bbf8b20b4c5ea557273fc9c3b2/docs/course-v2/l01/r0-source-excerpts.txt
[r-l02]: https://github.com/linko-zhao/mini-agent-runtime/blob/991ffbd383e876bbf8b20b4c5ea557273fc9c3b2/docs/course-v2/l02-candidate/index.html
[r-l02rev]: https://github.com/linko-zhao/mini-agent-runtime/blob/991ffbd383e876bbf8b20b4c5ea557273fc9c3b2/docs/course-v2/l02-candidate/REVIEW.md
[r-l02txt]: https://github.com/linko-zhao/mini-agent-runtime/blob/991ffbd383e876bbf8b20b4c5ea557273fc9c3b2/docs/course-v2/l02-candidate/r0-source-excerpts.txt
[r-sampleidx]: https://github.com/linko-zhao/mini-agent-runtime/blob/991ffbd383e876bbf8b20b4c5ea557273fc9c3b2/docs/samples/l01/index.html
[r-samplerev]: https://github.com/linko-zhao/mini-agent-runtime/blob/991ffbd383e876bbf8b20b4c5ea557273fc9c3b2/docs/samples/l01/REVIEW.md
[r-css]: https://github.com/linko-zhao/mini-agent-runtime/blob/991ffbd383e876bbf8b20b4c5ea557273fc9c3b2/docs/course-v2/assets/course.css
[r-controls]: https://github.com/linko-zhao/mini-agent-runtime/blob/991ffbd383e876bbf8b20b4c5ea557273fc9c3b2/docs/course-v2/assets/lesson-controls.js
[r-playback]: https://github.com/linko-zhao/mini-agent-runtime/blob/991ffbd383e876bbf8b20b4c5ea557273fc9c3b2/docs/course-v2/assets/scenario-playback.js
[r-workflow]: https://github.com/linko-zhao/mini-agent-runtime/blob/991ffbd383e876bbf8b20b4c5ea557273fc9c3b2/.github/workflows/r0.yml
[r-gomod]: https://github.com/linko-zhao/mini-agent-runtime/blob/991ffbd383e876bbf8b20b4c5ea557273fc9c3b2/go.mod
[r-main]: https://github.com/linko-zhao/mini-agent-runtime/blob/991ffbd383e876bbf8b20b4c5ea557273fc9c3b2/cmd/runtime/main.go
[r-doc]: https://github.com/linko-zhao/mini-agent-runtime/blob/991ffbd383e876bbf8b20b4c5ea557273fc9c3b2/internal/document/document.go
[r-model]: https://github.com/linko-zhao/mini-agent-runtime/blob/991ffbd383e876bbf8b20b4c5ea557273fc9c3b2/internal/model/model.go
[r-scripted]: https://github.com/linko-zhao/mini-agent-runtime/blob/991ffbd383e876bbf8b20b4c5ea557273fc9c3b2/internal/model/scripted.go
[r-driver]: https://github.com/linko-zhao/mini-agent-runtime/blob/991ffbd383e876bbf8b20b4c5ea557273fc9c3b2/internal/runtime/driver.go
[r-errors]: https://github.com/linko-zhao/mini-agent-runtime/blob/991ffbd383e876bbf8b20b4c5ea557273fc9c3b2/internal/runtime/errors.go
[r-protocol]: https://github.com/linko-zhao/mini-agent-runtime/blob/991ffbd383e876bbf8b20b4c5ea557273fc9c3b2/internal/runtime/protocol.go
[r-int]: https://github.com/linko-zhao/mini-agent-runtime/blob/991ffbd383e876bbf8b20b4c5ea557273fc9c3b2/integration/runtime_test.go
[r-archtest]: https://github.com/linko-zhao/mini-agent-runtime/blob/991ffbd383e876bbf8b20b4c5ea557273fc9c3b2/integration/architecture_test.go
[r-clitest]: https://github.com/linko-zhao/mini-agent-runtime/blob/991ffbd383e876bbf8b20b4c5ea557273fc9c3b2/integration/cli_test.go
[r-unittest]: https://github.com/linko-zhao/mini-agent-runtime/blob/991ffbd383e876bbf8b20b4c5ea557273fc9c3b2/internal/runtime/protocol_test.go
[ci-run]: https://github.com/linko-zhao/mini-agent-runtime/actions/runs/47791079081
[ci-job]: https://github.com/linko-zhao/mini-agent-runtime/actions/runs/47791079081/job/146533172676
[checks]: https://github.com/linko-zhao/mini-agent-runtime/commit/991ffbd383e876bbf8b20b4c5ea557273fc9c3b2/checks
[i20]: https://github.com/linko-zhao/mini-agent-runtime/issues/20
[i21]: https://github.com/linko-zhao/mini-agent-runtime/issues/21
[i24]: https://github.com/linko-zhao/mini-agent-runtime/issues/24
[i25]: https://github.com/linko-zhao/mini-agent-runtime/issues/25
[i26]: https://github.com/linko-zhao/mini-agent-runtime/issues/26
[i28]: https://github.com/linko-zhao/mini-agent-runtime/issues/28
[i29]: https://github.com/linko-zhao/mini-agent-runtime/issues/29
[i30]: https://github.com/linko-zhao/mini-agent-runtime/issues/30
[i31]: https://github.com/linko-zhao/mini-agent-runtime/issues/31
[i32]: https://github.com/linko-zhao/mini-agent-runtime/issues/32
[i33]: https://github.com/linko-zhao/mini-agent-runtime/issues/33
