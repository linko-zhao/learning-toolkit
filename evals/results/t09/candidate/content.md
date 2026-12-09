# 模型不会读文档，Agent 为什么能回答？

**L01 · R0 模型与固定只读工具闭环 · 运行机制型**

约 35–45 分钟｜前置：能读 Go 接口调用与 JSON｜候选 Draft（Markdown 源）

本文件是 L01 的 Markdown 候选稿，不是发布记录，也不改变正式 STATUS、manifest、课程入口或原 L01 v1.0。工程事实固定在 R0 Gate A 的完整 SHA `78be98ad43752c007767bf1e66d4d8bd3e09ab59`；本 Draft 只读取该 SHA 的源码与测试，没有执行 Go、浏览器 JavaScript 或任何课件命令。正式发布状态仍以 [STATUS.md](../../STATUS.md) 与 [manifest](../../docs/course-v2/manifest.json) 为准。

<a id="question"></a>
## 导读与架构位置

> Agent 安全规范要求什么？

团队将安全规范放在应用能读取的本地文档里。文档可能更新，用户问题却不会随每次发布改写。我们要做的是给出当前规范中的事实，并且能解释程序为什么有权读取它、读取何时发生、读取失败后如何结束。

R0 先解决一次请求内的最小闭环。这里的 **LLM** 指在输入上生成输出的模型；**Agent** 指响应用户任务、能借助工具推进任务的应用行为；**Runtime** 是托管这次执行的软件层，负责准备输入、接纳响应、调用工具和停止。R0 用确定性脚本替代真实 LLM 来验证后两者的工程契约。切换真实模型会改变提案质量，执行边界仍由程序维护。

**R0 当前范围（canonical minimal scope）。** 一次同步 Run，一个用户输入，一个固定只读本地工具 `read_document`，读取进程内固定 fixture；一个确定性 scripted Model；无网络、凭据、真实 Provider 或文件系统要求。单个 Driver、单一主模型 `Generate` 调用点；一次响应只允许一个工具调用；允许有限轮串行调用，支持直接 final 和 tool→final；无并行批、无自动重试、无持久化或跨运行恢复。模型只提出下一步，Driver 校验并决定是否执行，固定工具返回正文，Driver 只在完整消息组通过检查后接纳。范围与边界以 [R0 规格](https://github.com/linko-zhao/mini-agent-runtime/blob/991ffbd383e876bbf8b20b4c5ea557273fc9c3b2/docs/architecture/stages/R0.md) 为准。

**明确非目标。** R0 不引入 Registry、MCP、Provider SDK、显式 RunState/Reducer、attempt ledger、Checkpoint/Store、Approval、Context pipeline、Memory、scheduler、streaming、token 计费、通用工具接口或插件；不承诺恢复和 exactly-once。更复杂的选择、授权与状态所有权，要等实际需求引出后续阶段。

本课关联知识节点：

| 节点 | 当前状态 | 本课覆盖 |
| --- | --- | --- |
| K0 Agent 与 LLM 边界 | R0 已验收 | 模型能建议什么，谁拥有真实执行权 |
| K1 Loop、终止与消息协议 | R0 已验收 | 一轮与两轮历史、CallID、完整消息组、停止原因 |
| K3 工具定义、执行与安全 | R0 固定只读工具入门 | 能力可见不等于授权；参数、文档 ID、预算与结果检查 |
| K2 Model adapter 与 usage | R0 中立协议入门；R1b 规划 | 真实 Provider 的 wire、usage、streaming 与错误映射尚未实现 |
| K5 State 与控制所有权 | R2 规划 | R0 只有 Driver 私有局部事实，没有显式状态机 |
| K7 恢复 | R3/R4 规划 | R0 同步执行，没有暂停、checkpoint 或恢复 |

**完成后，你可以：**

1. 画出最小闭环，指出 Model、Driver 和 Tool 各自能决定什么。
2. 比较单次模型调用、固定工作流与 Runtime，推导第二轮模型输入。
3. 给出合法提案仍不执行的条件，并用历史和计数解释停止原因。

**证据身份。** R0 的 Gate A 验收记录、L01 v1.0 发布记录与 L02 候选记录都是记录文档；它们说明当时实际做到了什么，不表示本 Draft 重新执行过。L02 仍是候选、未发布；后续 R1–R7 能力均为规划。正式 STATUS 与 manifest 是发布事实的权威来源，原 L01 的发布状态不被本 Draft 覆盖。

<a id="mechanism"></a>
## 从固定流程到闭环

### 三种方案如何处理同一个问题

把问题发给模型，得到的是基于已有输入生成的文本。单次调用适合原文已在输入里的摘要或问答。若原文留在应用里，模型即使能生成一个可信的答案，也无法凭这次调用证明答案来自当前文档。重复传递相同问题也不会增加外部事实。

如果所有请求都只针对同一份规范，普通函数先读文件，再把正文交给模型就能解决问题。读取顺序由程序规定，是否读取无需由模型判断。固定工作流可以在统一的读取点校验权限，成本和故障路径都更易预估。即使没有模型，直接返回原文有时也已经足够。

当同一入口既要回答不需要外部数据的问题，也要按请求决定是否查阅，程序可以让模型提出下一步所需的能力，再由 Driver 检查可执行条件。这样编排方式更灵活，同时多出协议、往返、状态所有权和停止规则。R0 用一项只读能力验证这种选择，场景中的脚本是可控的测试替代。

| 比较维度 | A · 单次调用 | B · 固定工作流 | C · Agent Runtime |
| --- | --- | --- | --- |
| 控制权与决策 | 应用发起调用，模型生成回答 | 程序固定先读再生成 | 模型提议下一步，Driver 决定执行 |
| 外部事实 | 仅使用请求已经携带的内容 | 预定的读取步骤获取正文 | 提案通过检查后读取，结果进入下一轮 |
| 灵活性与可预测性 | 步骤最少，外部数据需预先准备 | 路径固定，编排与成本容易预估 | 路径随提案变化，轮次与动作受限额约束 |
| 复杂度与安全边界 | 接口少，仍需验证输出用途 | 固定读取入口校验身份和目标 | 每个提案校验协议、许可范围与预算，维护历史 |

### Driver 把提案变成受控操作

工具定义随请求发给模型，说明能提议的能力及参数形状。模型的 `tool_call` 响应带有工具名、参数和调用 ID；即使响应看起来像一个函数调用，它仍由应用接收。让 Driver 成为唯一执行点，可以用同一套规则判断模型输出，并在调用前检查取消、允许的工具和文档、剩余预算。仅靠提示词约定工具权限，会把执行条件留给无法承诺守约的输出。

R0 的固定工具定义只有一项：

| 字段 | 值 |
| --- | --- |
| 工具名 | `read_document` |
| 描述 | `Read the security policy document.` |
| 参数约束 | JSON object，唯一字段 `document_id`，常量 `security-policy`，无额外字段 |
| 文档 ID | `security-policy` |
| 工具额度 | `DefaultLimits()` 默认为 2，调用方可配置；原 L01 模拟固定用默认值，覆盖的输入最多启动一次读取 |

模型看到的是能力定义，不是执行结果。`newRequest` 公布 `document.Parameters`；Driver 不执行通用 JSON Schema 校验，而是借助 `validateResponse` 和 `documentID` 检查固定工具名、唯一字段和文档 ID。工具名、调用 ID 和参数都不自动获得执行权。

### 两轮请求与一次读取

下图是同一问题在 R0 中的正常路径。它回答的是“谁在什么时候看到什么、谁在什么时候接纳什么”，不是未来阶段的目标架构。

```mermaid
sequenceDiagram
  participant U as User
  participant D as Driver
  participant M as Model
  participant T as Tool
  U->>D: 用户问题
  D->>M: 第 1 次 Generate：user 消息 + 固定工具定义
  M-->>D: tool_call c1，document_id=security-policy
  Note over D: 校验协议、ID、参数、预算
  D->>T: read_document("security-policy")
  T-->>D: 正文候选结果
  Note over D: 检查结果与下一请求，再成组接纳
  D->>M: 第 2 次 Generate：user、assistant c1、tool c1
  M-->>D: final
  D-->>U: Final
```

**文字替代。** User 把问题交给 Driver；Driver 初始化只有 user 消息的历史，然后带着同一工具定义第一次调用 Model。Model 返回候选 `tool_call`，带工具名、调用 ID `c1` 和 JSON 参数；此时它还没有被接纳。Driver 校验响应形状、调用 ID、文档 ID、工具额度和是否还剩至少一次模型调用；通过后才把读取尝试计数加一，并调用固定 Tool。Tool 返回正文候选；Driver 检查取消、读取错误、结果字节数和 UTF-8，再构造“assistant 提案 + tool 结果”的候选消息组，并检查下一份完整请求。两项都通过后，两条消息按顺序进入历史，调用 ID 登记为已见。最后 Driver 用完整历史第二次调用同一个 Model；合法 final 被追加、写入 Final 并返回。失败分支在对应检查处提前返回当前 Result 和 typed error，不派发未授权工具。

第一次模型调用拿到的是：

1. `user`：用户的问题。
2. `tools`：唯一的 `read_document` 定义。

第二次模型调用拿到的是：

1. `user`：同一个问题。
2. `assistant`：提案 `c1`。
3. `tool`：结果 `c1` 和正文。

工具定义两轮都提供。R0 接纳的工具结果与提案使用同一 ID 关联，消息组完整后才能用于下一轮。

### 接纳时机与失败边界

第一次模型调用拿到问题和工具定义。Driver 验证提案后，固定工具读取正文。读取尝试发生时，历史还只有用户消息。Driver 检查结果以及下一轮请求大小后，才同时接纳提案和工具结果。这样下一轮能知道正文从哪里来，也不会碰到缺少结果的提案。工具正文是输入数据，其中出现的字句无法给程序授予执行能力。

如果模型已经有足够信息，合法 `final` 会被接纳并结束。响应的协议形态不符时返回 `protocol`，响应超字节限制时返回 `budget`。合法提案也可能遇到 `budget`：R0 在读取前要求工具额度和至少一次后续模型调用。取消和依赖错误也可终止当前路径；R0 没有持久化或跨运行恢复。

这里有两个容易混淆的计数：

| 问题 | 答案 |
| --- | --- |
| 读取开始时，工具尝试次数是否已经加一？ | 是。检查全部通过后，`ToolAttempts` 在调用读取函数前递增。 |
| 读取开始时，提案是否已经进入历史？ | 否。历史只有已接纳事实；提案和结果要等结果检查与下一请求检查通过后一起进入。 |
| 读取失败后，工具尝试次数是否回滚？ | 否。尝试已经发生；历史仍不接纳半组，Final 为空。 |
| 最终消息何时进入历史？ | 合法 final 通过取消检查后追加，然后设置 `Final` 并返回。 |

<a id="playback"></a>
## 运行机制实验

本节的模型来自正式 L01 v1.0 的浏览器脚本 [lesson.js](../../docs/course-v2/l01/lesson.js)：它用确定性快照展示同一输入下的方向、在途数据、已接纳历史、模型/工具计数和停止类型。**本 Draft 没有执行该 JavaScript，也没有启动浏览器**；下面按源码转写其参数空间、逐步轨迹和反馈规则，形成完整的无 JavaScript 学习路径。

### 四组原始预设

| 配置 | 首轮结束 | 工具名 | 模型额度 | fixture |
| --- | --- | --- | --- | --- |
| A | `tool_call` | `read_document` | 4 | 基线正文 |
| B | `final` | — | 4 | — |
| C | `tool_call` | `other` | 4 | 基线正文 |
| D | `tool_call` | `read_document` | 1 | 基线正文 |

原页面可调模型额度 1–4、工具名 `read_document`/`other`、fixture 基线/替换。切换预设会恢复其额度、工具名与基线 fixture，并清空预测与轨迹；手动重置只清空预测与轨迹，保留当前条件。首轮为 `final` 时，工具名和 fixture 控件被禁用。

**两份 fixture 正文（逐字）：**

| 名称 | 正文 |
| --- | --- |
| 基线 `actual` | 发布前必须由人工审核；工具建议不是执行授权。 |
| 替换 `changed` | 仅允许从受控环境发布。 |

### 先预测，再读轨迹

对照 A 的两份 fixture，再对照 A 与 D 的模型额度，每次只改一个条件。提出可以用结果推翻的假设：替换正文会改变哪些消息或计数？只改模型额度又会改变什么？先写下四项预测，不要先看结果表。

1. 模型调用次数：1 或 2。
2. 工具调用次数：0 或 1。
3. 历史中的消息数：1、2、3 或 4。
4. 停止类型：`protocol`、`budget` 或 `final`。

预测时写出理由：首轮响应是什么形态？工具名是否被允许？读取前还有没有下一轮？每次按轨迹从第一步读起；回退只重读旧快照，不撤销或重做操作。换条件前清空本轮预测与轨迹再预测；对照终点的四项反馈，说明哪道停止条件先生效。

### 32 个原始组合的同一参数空间

正式 L01 的[样板验收记录](https://github.com/linko-zhao/mini-agent-runtime/blob/991ffbd383e876bbf8b20b4c5ea557273fc9c3b2/docs/samples/l01/REVIEW.md)把首轮响应用真实 Driver 穷举为 **2 种结束类型 × 2 个工具名 × 4 个模型额度（1–4）× 2 份 fixture = 32 个组合**。下表保留同一参数空间。每一行的两列各是一个组合，因此 16 行覆盖全部 32 个组合。原页面在 final 时禁用工具名和 fixture 控件；这里按底层参数空间列出，用于说明 B 优先级，不表示 UI 允许把这些控件与 final 任意组合。停止类型与计数来自 `lesson.js` 的同一分支顺序；X01A–X03 的 Go 测试与样板 REVIEW 的 32 组合历史探针提供对应证据，本 Draft 只读源码，未重跑探针。

| 首轮 finish | 工具名 | 模型额度 | 基线正文（actual） | 替换正文（changed） |
| --- | --- | --- | --- | --- |
| `final` | `read_document` | 1 | R0-X01B：1/0，历史 2，final | R0-X01B：1/0，历史 2，final |
| `final` | `read_document` | 2 | R0-X01B：1/0，历史 2，final | R0-X01B：1/0，历史 2，final |
| `final` | `read_document` | 3 | R0-X01B：1/0，历史 2，final | R0-X01B：1/0，历史 2，final |
| `final` | `read_document` | 4 | R0-X01B：1/0，历史 2，final | R0-X01B：1/0，历史 2，final |
| `final` | `other` | 1 | R0-X01B：1/0，历史 2，final | R0-X01B：1/0，历史 2，final |
| `final` | `other` | 2 | R0-X01B：1/0，历史 2，final | R0-X01B：1/0，历史 2，final |
| `final` | `other` | 3 | R0-X01B：1/0，历史 2，final | R0-X01B：1/0，历史 2，final |
| `final` | `other` | 4 | R0-X01B：1/0，历史 2，final | R0-X01B：1/0，历史 2，final |
| `tool_call` | `other` | 1 | R0-X02：1/0，历史 1，protocol | R0-X02：1/0，历史 1，protocol |
| `tool_call` | `other` | 2 | R0-X02：1/0，历史 1，protocol | R0-X02：1/0，历史 1，protocol |
| `tool_call` | `other` | 3 | R0-X02：1/0，历史 1，protocol | R0-X02：1/0，历史 1，protocol |
| `tool_call` | `other` | 4 | R0-X02：1/0，历史 1，protocol | R0-X02：1/0，历史 1，protocol |
| `tool_call` | `read_document` | 1 | R0-X03：1/0，历史 1，budget | R0-X03：1/0，历史 1，budget |
| `tool_call` | `read_document` | 2 | R0-X01A：2/1，历史 4，final；最终引用基线正文 | R0-X01A 子场景 changed：2/1，历史 4，final；最终引用替换正文 |
| `tool_call` | `read_document` | 3 | R0-X01A：2/1，历史 4，final；最终引用基线正文 | R0-X01A 子场景 changed：2/1，历史 4，final；最终引用替换正文 |
| `tool_call` | `read_document` | 4 | R0-X01A：2/1，历史 4，final；最终引用基线正文 | R0-X01A 子场景 changed：2/1，历史 4，final；最终引用替换正文 |

表中的“1/0”表示模型调用次数/工具调用次数。首轮合法 `final` 在提案校验和工具派发预算门禁前返回，与工具名及 fixture 无关。真实 Driver 仍在调用前检查本轮模型额度和请求字节，收到响应后也要通过响应字节、形态及上下文检查；模拟只呈现表中的有限分支。

### 校验顺序：为什么结果不是另一种

真实 `Driver.Run` 的检查顺序如下；原模拟仅显式演示首轮 final、未知工具和下一轮额度等分支：

1. 校验输入与配置。空输入、非法 UTF-8、缺失 context/model/reader 或非正数 limit 在模型调用前返回 `invalid_input`。
2. 检查取消与模型额度。额度用尽时在发起下一次调用前返回 `budget`。
3. 检查输入与完整请求的字节数，复制请求消息；通过上下文检查后 `ModelAttempts` 加一，调用 `Generate`。
4. 模型返回后先检查上下文，再处理调用错误。随后校验响应的字节、角色、结束类型、调用形状、工具名、内容与 ID。
5. 若是合法 final，再检查上下文后接纳并结束；不进入工具派发门禁。
6. 若是工具提案，检查调用 ID 是否已经出现过；重复则 `protocol`。
7. 严格解析参数，只允许唯一 `document_id` 且值为 `security-policy`；否则 `protocol`。
8. 检查工具额度与至少一次剩余模型调用；不足则 `budget`，此时不启动读取。
9. 通过上下文检查后 `ToolAttempts` 加一，调用读取；返回后依次检查上下文、读取错误、结果字节上限和 UTF-8。
10. 构造提案与结果的候选组，检查下一份请求的字节数和上下文；通过后成组写回历史并登记 ID，再回到第 2 步。

这张顺序表解释了两个容易答错的点：未知工具在协议检查处停止，不会因为模型额度更大而变成成功；额度为 1 的合法提案在读取前停止，不会先读再失败。参数不合法与额度不足同时存在时，严格参数检查先返回 `protocol`，而不是 `budget`。

### 无 JavaScript 逐步轨迹

#### 配置 A 与替换 fixture

基线正文的 A：

1. User → Driver：历史初始化为用户问题，模型/工具计数 0/0。
2. Driver → Model：首轮请求带 user 消息与工具定义，计数 1/0。
3. Model → Driver：返回提案 `c1`（`read_document`，参数 `{"document_id":"security-policy"}`），历史仍只有 user。
4. Driver → Tool：模拟识别合法工具名且还有下一轮模型额度，显示固定读取开始；计数 1/1，历史仍只有 user。
5. Tool → Driver：返回“发布前必须由人工审核；工具建议不是执行授权。”；结果等待检查，尚未接纳。
6. Driver → Model：模拟将固定提案和结果成组加入历史；第二次请求带三条消息，计数 2/1。真实 Driver 在接纳前还要检查结果、下一请求与上下文。
7. Model → Driver → User：返回 final“安全规范要求：发布前必须由人工审核；工具建议不是执行授权。”；最终消息进入历史，共四条，计数 2/1。

替换 fixture 时，第 5 步得到“仅允许从受控环境发布。”；第 6 步的 tool 消息携带同一替换正文，最终回答变为“安全规范要求：仅允许从受控环境发布。”。计数、角色、调用 ID 与消息数保持一致。

#### 配置 B

1. User → Driver：历史只有用户问题，计数 0/0。
2. Driver → Model：第一次调用，计数 1/0。
3. Model → Driver：返回合法 final“direct answer”，无工具提案。
4. Driver：本预设只演示合法 final 的接纳；追加 assistant 消息并展示 Final。历史两条，计数 1/0，停止类型 `final`。

#### 配置 C

1. User → Driver：历史只有用户问题，计数 0/0。
2. Driver → Model：第一次调用，计数 1/0。
3. Model → Driver：返回工具名 `other` 的提案。
4. Driver：响应校验发现工具名不是 `read_document`，返回 `protocol`；工具未启动，历史只有用户问题，计数 1/0。

#### 配置 D

1. User → Driver：历史只有用户问题，计数 0/0。
2. Driver → Model：第一次调用，计数 1/0。
3. Model → Driver：返回合法 `read_document` 提案。
4. Driver：参数合法，但 `ModelAttempts` 已达最大模型额度，且没有剩余模型调用接收工具结果；在读取前返回 `budget`。工具未启动，历史只有用户问题，计数 1/0。

### 预测反馈规则

在轨迹末尾，把四项预测与实际值比较；只列出不一致项：

- 模型调用：预测值对实际值。
- 工具调用：预测值对实际值。
- 历史消息：预测值对实际值。
- 停止类型：预测值对实际值。

四项都一致时，反馈为“四项预测均与实际结果一致。”。不一致时，反馈逐项写出“预测 X，实际 Y”，并补充停止原因：

| 实际停止 | 反馈解释 |
| --- | --- |
| `protocol` | Driver 不允许该工具名。更大的模型额度也无法通过这条协议检查。 |
| `budget` | 剩余模型额度为零。即使读到正文，也没有下一轮可接收它。 |
| `final`，工具为 0 | 首轮已提供有效答案，不需要工具结果。 |
| `final`，工具为 1 | 最终文本引用了工具返回的正文，可以在最后两条消息中对照。 |

例如，若对配置 D 预测“模型 2、工具 1、历史 4、final”，实际是“模型 1、工具 0、历史 1、budget”；反馈应指出四项差异，并解释合法提案在读取前被预算拦截，而不是先读再失败。

### 观察与测试：不要把模拟当成本地执行

| 观察层 | 看到了什么 | 证据分类 |
| --- | --- | --- |
| 原 L01 浏览器模拟 | 四组预设与可调输入生成逐步快照、历史、计数和反馈 | `simulation`。本轮未运行浏览器 JavaScript。 |
| 样板 REVIEW 的 32 组合历史探针 | 在固定 SHA 的临时隔离副本用真实 Driver 穷举首轮响应类型、工具名、额度 1–4、两份 fixture，并与浏览器模拟逐项比对 | `source-confirmed` 的历史执行记录。本轮未重跑探针。 |
| 固定 Go 测试源码 | R0-X01A 的 `actual`/`changed` 子测试断言 2/1、历史 4、两次请求消息与工具定义；R0-X01B 断言 1/0、历史 2；R0-X02 断言非法响应 1/0、历史 1；R0-X03 的 `no next model` 断言 1/0、历史 1 | `test-read`。本轮只读源码，未执行。 |
| R0 Gate A [历史记录](https://github.com/linko-zhao/mini-agent-runtime/blob/991ffbd383e876bbf8b20b4c5ea557273fc9c3b2/docs/architecture/stages/R0-Acceptance.md) | 2026-12-05 在 Linux amd64、Go 1.27.4 下运行普通/race/vet/build 与离线 CLI，记录退出 0 | `source-confirmed` 的历史执行记录。不是本轮执行。 |
| 本 Draft | Go、JS、浏览器与 32 组合探针均未执行 | `pending`，不算本轮实测。 |

模拟固定文档 ID 和工具额度 2，只演示首轮 final/tool_call、已知/未知工具、下一轮模型额度与 fixture。不模拟参数解析、重复 ID、工具额度耗尽、取消、字节超限、读失败、请求修改、并发 Run 或 CLI 退出。这些是 Go 证据及下节工程解释的范围；不会因为模拟结果可推导就记为本次测试通过。

<a id="evidence"></a>
## 工程实现与代码设计

### 固定基线

以下设计与源码均对应 R0 Gate A 的完整 SHA `78be98ad43752c007767bf1e66d4d8bd3e09ab59`。该阶段是历史验收基线；本 Draft 通过 `git show` 读取固定对象，不从移动后的工作树拼贴。正式 L01 v1.0 使用的源码摘录附件仍保存在原路径，本课只引用，不复制改写。

### 模块边界

`cmd/runtime` 是组装入口。它从命令行取出问题，将 `model.Scripted`、`document.Read` 和默认额度交给 `runtime.New`，再把 Run 的结果转成输出或退出状态。CLI 知道具体用哪套依赖；判断能否执行提案则由 `internal/runtime` 统一负责。调用方换成集成测试时，可以换一个模型来复现非法提案，仍会经过同一套检查。

`internal/model` 定义中立消息与模型契约，也实现脚本模型。`internal/document` 保存固定正文、文档 ID 与读取函数。两包都不依赖 Driver；Runtime 依赖固定工具名和文档 ID，自己解析参数，不把发给模型的定义当作准入校验。一条读取函数足以覆盖 R0；新增工具会改变定义、校验和派发的对应关系。

包依赖方向：

```text
cmd/runtime → internal/runtime
cmd/runtime → internal/model、internal/document
internal/runtime → internal/model、internal/document
internal/model、internal/document ↛ internal/runtime
```

箭头表示 Go 包的导入方向。Model 和 document 各自独立，执行时由 Driver 调用已注入的模型和读取函数。生产代码只有一个 `Generate` 调用点，位于 Driver；`model` 与 `document` 不反向 import `runtime`。这一约束由架构测试只读断言。

### 关键 Go 对象与固定行号

| 对象 | 职责 | 固定 SHA 行链接 |
| --- | --- | --- |
| `cmd/runtime.main` / `run` | 组装 Scripted、固定 reader、默认 Limits；把 Result 或错误转成 stdout/stderr 与退出码 | [main.go · run · L22–39](https://github.com/linko-zhao/mini-agent-runtime/blob/78be98ad43752c007767bf1e66d4d8bd3e09ab59/cmd/runtime/main.go#L22-L39) |
| `document.ToolName`、`SecurityID`、`SecurityText`、`Parameters` | 固定工具身份、文档 ID、基线正文与参数约束 | [document.go · 常量 · L9–14](https://github.com/linko-zhao/mini-agent-runtime/blob/78be98ad43752c007767bf1e66d4d8bd3e09ab59/internal/document/document.go#L9-L14) |
| `document.Read` | 检查取消与文档 ID，返回固定正文或错误 | [document.go · Read · L16–24](https://github.com/linko-zhao/mini-agent-runtime/blob/78be98ad43752c007767bf1e66d4d8bd3e09ab59/internal/document/document.go#L16-L24) |
| `model.Role`、`model.Finish` | 角色与结束类型常量：user/assistant/tool、final/tool_call/length | [model.go · Role/Finish · L9–23](https://github.com/linko-zhao/mini-agent-runtime/blob/78be98ad43752c007767bf1e66d4d8bd3e09ab59/internal/model/model.go#L9-L23) |
| `model.Call`、`Message`、`ToolDefinition`、`Request`、`Response`、`Model` | 中立消息与模型契约；`Generate` 同步返回候选响应 | [model.go · L25–58](https://github.com/linko-zhao/mini-agent-runtime/blob/78be98ad43752c007767bf1e66d4d8bd3e09ab59/internal/model/model.go#L25-L58) |
| `model.Scripted.Generate` | 历史长度为 1 时提案读取；长度为 3 且 ID 对齐时返回引用正文的 final | [scripted.go · Generate · L16–42](https://github.com/linko-zhao/mini-agent-runtime/blob/78be98ad43752c007767bf1e66d4d8bd3e09ab59/internal/model/scripted.go#L16-L42) |
| `runtime.Limits`、`DefaultLimits`、`Result`、`Driver`、`New` | 组装不可变限制、返回运行事实、持有模型/读取函数/限制 | [driver.go · L13–45](https://github.com/linko-zhao/mini-agent-runtime/blob/78be98ad43752c007767bf1e66d4d8bd3e09ab59/internal/runtime/driver.go#L13-L45) |
| `runtime.(*Driver).Run` | 唯一主循环：校验、构建请求、调用模型、校验响应、派发、接纳、终止 | [driver.go · Run · L47–142](https://github.com/linko-zhao/mini-agent-runtime/blob/78be98ad43752c007767bf1e66d4d8bd3e09ab59/internal/runtime/driver.go#L47-L142) |
| `runtime.documentID` | 严格解析唯一 `document_id`，拒绝重复/额外字段、错误类型与白名单外 ID | [protocol.go · documentID · L14–35](https://github.com/linko-zhao/mini-agent-runtime/blob/78be98ad43752c007767bf1e66d4d8bd3e09ab59/internal/runtime/protocol.go#L14-L35) |
| `runtime.checkJSONSize` | 对中立结构做确定性 JSON 编码并检查字节上限 | [protocol.go · checkJSONSize · L37–46](https://github.com/linko-zhao/mini-agent-runtime/blob/78be98ad43752c007767bf1e66d4d8bd3e09ab59/internal/runtime/protocol.go#L37-L46) |
| `runtime.validateResponse` | 先限长并检查提案字段 UTF-8，再检查 JSON 总字节，最后检查消息形态和 final 正文的 UTF-8 | [protocol.go · validateResponse · L48–83](https://github.com/linko-zhao/mini-agent-runtime/blob/78be98ad43752c007767bf1e66d4d8bd3e09ab59/internal/runtime/protocol.go#L48-L83) |
| `runtime.cloneMessage`、`newRequest` | 深复制提案参数字节；每轮提供同一工具定义 | [protocol.go · cloneMessage/newRequest · L85–103](https://github.com/linko-zhao/mini-agent-runtime/blob/78be98ad43752c007767bf1e66d4d8bd3e09ab59/internal/runtime/protocol.go#L85-L103) |
| `runtime` typed errors 与 `contextError` | invalid_input/protocol/budget/cancelled/deadline/model_failure/tool_failure；统一包装上下文原因 | [errors.go · L9–27](https://github.com/linko-zhao/mini-agent-runtime/blob/78be98ad43752c007767bf1e66d4d8bd3e09ab59/internal/runtime/errors.go#L9-L27) |
| R0-X01A 测试 | actual/changed 两份 fixture；断言 2/1、历史 4、两次请求与同一工具定义 | [runtime_test.go · L52–99](https://github.com/linko-zhao/mini-agent-runtime/blob/78be98ad43752c007767bf1e66d4d8bd3e09ab59/integration/runtime_test.go#L52-L99) |
| R0-X01B 测试 | direct final；断言 1/0、历史 2、Final 正确 | [runtime_test.go · L101–110](https://github.com/linko-zhao/mini-agent-runtime/blob/78be98ad43752c007767bf1e66d4d8bd3e09ab59/integration/runtime_test.go#L101-L110) |
| R0-X02 非法提案 | `protocol`、1/0、历史 1，未启动读取 | [runtime_test.go · L120–174](https://github.com/linko-zhao/mini-agent-runtime/blob/78be98ad43752c007767bf1e66d4d8bd3e09ab59/integration/runtime_test.go#L120-L174) |
| R0-X02 重复 ID | 第二轮为 `protocol`、2/1、历史 3；保留已接纳第一组且不再读取 | [runtime_test.go · L176–185](https://github.com/linko-zhao/mini-agent-runtime/blob/78be98ad43752c007767bf1e66d4d8bd3e09ab59/integration/runtime_test.go#L176-L185) |
| R0-X03 测试 | 模型/工具预算四种组合；断言精确尝试计数与读取次数 | [runtime_test.go · L187–218](https://github.com/linko-zhao/mini-agent-runtime/blob/78be98ad43752c007767bf1e66d4d8bd3e09ab59/integration/runtime_test.go#L187-L218) |
| R0-X04–X07 | 字节边界、取消/截止/依赖失败、消息与 Run 所有权、CLI | [runtime_test.go · L220 起](https://github.com/linko-zhao/mini-agent-runtime/blob/78be98ad43752c007767bf1e66d4d8bd3e09ab59/integration/runtime_test.go#L220) · [cli_test.go · L16](https://github.com/linko-zhao/mini-agent-runtime/blob/78be98ad43752c007767bf1e66d4d8bd3e09ab59/integration/cli_test.go#L16) |
| 唯一 `Generate` 调用点 | 扫描生产 Go AST，断言生产代码中只有 Driver 一处 `Generate`；model/document 不 import runtime | [architecture_test.go · L14–64](https://github.com/linko-zhao/mini-agent-runtime/blob/78be98ad43752c007767bf1e66d4d8bd3e09ab59/integration/architecture_test.go#L14-L64) |

### 类型与所有权

`Driver` 持有 `Model` 接口、读取函数和 `Limits`。模型接口只承诺一次同步 `Generate(ctx, request)`，传入请求，返回响应或错误。读取函数只接收上下文和文档 ID。两者都没有直接写入 Run 历史的入口。`Limits` 将模型与工具的次数上限、请求与结果的字节上限、运行超时集中在一起；Driver 每次运行使用这份配置，计数则从零开始。

单次运行的 `Result`、已见调用 ID 和上下文都在 `Run` 内创建。两个 Run 可以使用同一个 Driver，各自更新自己的 `History`、`Final` 和 `ModelAttempts`、`ToolAttempts`，不会共用这些运行数据。若注入的模型或读取函数自己保留可变状态，并发安全仍由该依赖负责。`Result` 连同 `error` 返回，出错时也能看到当时已接纳的历史和已经尝试的调用次数。R0 的这些数据随一次 Run 存在，没有持久化或恢复能力。

`Request` 用 `Messages` 传递已接纳历史的副本，用 `Tools` 传递工具定义。模型返回的 `Response` 则由 `Finish` 指示结束类型，`Message` 承载候选消息。`Message.Role` 区分用户、模型和工具。待执行的模型消息使用 `Call`，其中 `ID` 用于关联结果，`Name` 指定工具，`Arguments` 携带待解析的 JSON。工具消息用 `ToolCallID` 引用同一个 ID，并把正文放进 `Content`。这些字段的组合由 Driver 校验，例如合法的 `final` 有文本且没有 `Call`。

默认限制：

| 限制 | 默认值 | 作用 |
| --- | --- | --- |
| `MaxModelCalls` | 4 | 实际发起 `Generate` 的次数上限 |
| `MaxToolCalls` | 2 | 实际启动读取的次数上限 |
| `MaxRequestBytes` | 32 KiB | 初始输入与每份中立请求 JSON 的字节上限 |
| `MaxResponseBytes` | 8 KiB | 候选响应字段与 JSON 的字节上限 |
| `MaxToolResultBytes` | 4 KiB | 工具返回正文的原始 UTF-8 字节上限 |
| `Timeout` | 5 秒 | 派生上下文的总运行时限 |

所有限制必须为正数；无效配置在模型调用前返回 `invalid_input`。字节口径是中立结构的确定性 JSON 编码后的 UTF-8 字节数，包含工具定义，不是 Provider wire 或 token 计数；工具结果按原始 UTF-8 字节数计算。

### `Driver.Run` 的控制流

`Run(ctx, input)` 接收父上下文和问题，用已组装的模型及读取函数同步完成这一轮执行，最后返回 `Result` 和 `error`。它在单个循环中管理进度，正常读取前后的两次 `Generate` 使用同一个调用点。

正常读取路径可以概括为：

1. 初始化。
2. 构建请求并调用模型。
3. 检查提案。
4. 启动读取。
5. 接纳消息组。
6. 回到模型调用点。

收到合法 final 时，Driver 接纳最终消息并退出。失败分支提前返回当前 Result 和错误。

**初始化并构建请求。** Driver 验证输入和配置，从父上下文派生超时上下文，再用用户问题初始化历史。每次调用模型前检查取消和额度，用当前历史和固定工具定义构建请求，并计算其大小。`cloneMessage` 复制消息以及其中的 `Call` 和参数字节，避免模型修改 Run 的历史。只有真正发起调用时，`ModelAttempts` 才增加。

**根据返回内容分流。** 模型返回后，Driver 先处理取消和调用错误，再用 `validateResponse` 检查字节上限和消息形态。收到合法 final 时，Driver 将最终消息追加到 `History`、把正文写入 `Final`，随后返回。对工具提案，它还检查 ID 是否已用过，用 `documentID` 将 JSON 参数解析成允许读取的文档 ID，并确认工具额度充足、还剩至少一次模型调用。通过这些检查与取消检查后，才增加 `ToolAttempts` 并传入文档 ID。工具无需理解模型协议。

**用结果决定是否继续。** 读取返回后，Driver 检查取消、读取错误、结果大小和 UTF-8。它先构造候选历史，加入提案及同 ID 的工具消息，再检查下一份请求是否超限。两条消息只有在检查通过后才写回 `Result.History`，此时 ID 才登记为已见。下一次循环把完整消息组交给模型。这个接纳点确保模型能够把每条工具结果与对应提案一起理解。

### 状态提交与异常路径

`Result.History` 中只有已接纳事实；`Result` 的计数记录真实尝试。二者变化时机不同：

| 场景 | `ModelAttempts` | `ToolAttempts` | 已接纳历史 | `Final` | 停止 |
| --- | --- | --- | --- | --- | --- |
| 空输入/非法配置 | 0 | 0 | 0 条（nil） | 空 | `invalid_input` |
| 进入循环前已取消 | 0 | 0 | 1 条 user | 空 | `cancelled` |
| 模型调用内取消 | 1 | 0 | 1 条 user | 空 | `cancelled` |
| 模型返回错误 | 1 | 0 | 1 条 user | 空 | `model_failure` |
| 响应形态/大小非法 | 1 | 0 | 1 条 user | 空 | `protocol` 或 `budget` |
| 重复 CallID | 2 | 1 | 3 条（第一组已接纳） | 空 | `protocol` |
| `document_id` 非法 | 1 | 0 | 1 条 user | 空 | `protocol` |
| 首次合法提案时后续模型额度不足 | 1 | 0 | 1 条 user | 空 | `budget` |
| 读取错误/结果超限/非法 UTF-8 | 1 | 1 | 1 条 user | 空 | `tool_failure`、`budget` 或 `protocol` |
| 下一请求超限 | 1 | 1 | 1 条 user | 空 | `budget` |
| 读取中取消且未接纳 | 1 | 1 | 1 条 user | 空 | `cancelled` |
| 合法 final（首轮） | 1 | 0 | 2 条 | 已设置 | `final` |
| 合法 final（读取后） | 2 | 1 | 4 条 | 已设置 | `final` |

以下短摘录按 Markdown 缩进排版；[原附件](../../docs/course-v2/l01/r0-source-excerpts.txt) 保留源码原字节。消息组提交见 [`driver.go` L132–140](https://github.com/linko-zhao/mini-agent-runtime/blob/78be98ad43752c007767bf1e66d4d8bd3e09ab59/internal/runtime/driver.go#L132-L140)：

```go
history := append(result.History, message, model.Message{Role: model.Tool, ToolCallID: call.ID, Content: content})
if err := checkJSONSize(newRequest(history), limits.MaxRequestBytes, "next request"); err != nil {
    return result, err
}
if err := contextError(ctx); err != nil {
    return result, err
}
result.History = history
seen[call.ID] = struct{}{}
```

final 提交（[`driver.go` L99–101](https://github.com/linko-zhao/mini-agent-runtime/blob/78be98ad43752c007767bf1e66d4d8bd3e09ab59/internal/runtime/driver.go#L99-L101)）：

```go
result.History = append(result.History, message)
result.Final = message.Content
return result, nil
```

派发预算检查（[`driver.go` L112–114](https://github.com/linko-zhao/mini-agent-runtime/blob/78be98ad43752c007767bf1e66d4d8bd3e09ab59/internal/runtime/driver.go#L112-L114)）：

```go
if result.ToolAttempts >= limits.MaxToolCalls || result.ModelAttempts >= limits.MaxModelCalls {
    return result, fmt.Errorf("%w: tool call requires tool budget and a remaining model call", ErrBudget)
}
```

注意，预算检查位于 `ModelAttempts++` 和 `Generate` 之后，所以模型额度为 1 时，首次合法提案已经消耗了唯一一次模型调用，`ModelAttempts >= limits.MaxModelCalls` 为真，读取不会启动。

### 响应校验与参数解析

`validateResponse` 先限制字段长度并检查提案参数、ID 和名称的 UTF-8，再序列化检查总字节，最后按角色和结束类型检查消息形态：

- `message.Role` 必须是 `assistant`，`ToolCallID` 必须为空。
- `finish == final` 时，`Call` 必须为 nil，`Content` 非空且为合法 UTF-8。
- `finish == tool_call` 时，`Call` 非 nil，`Call.ID` 非空，`Call.Name` 必须是 `read_document`，`Content` 必须为空。
- 其他 finish（包括 `length`）一律 `protocol`，不得当作 final。

`validateResponse` 先拒绝含非法 UTF-8 的参数字节。`documentID` 随后要求 JSON 对象恰好只有一个 `document_id` 字段，值为字符串 `security-policy`，对象结束后只能有空白和 EOF。重复字段、大小写不同字段、额外字段、null、数组、错误类型及尾随 JSON 值均返回 `protocol`。

`Scripted.Generate` 只处理两种历史长度：长度为 1 时返回 `c1` 读取提案；长度为 3 时检查第 2 条是 assistant 提案、第 3 条是 tool 结果且 ID 相同，然后返回“安全规范要求：”加正文的 final。其他长度直接返回错误。direct final 的 R0-X01B 在集成测试中用自定义 `modelFunc` 注入，而不是 `Scripted` 的内置分支；教学模拟同时支持两者，所以模拟的 B 不等于 Scripted 的生产路径。

### 取消、字节与依赖失败

- Driver 在每个可能启动下一步的位置检查派生上下文；返回结果或错误后也会再次检查取消，取消优先于接纳。
- 读取已经开始后发生取消，`ToolAttempts` 保留，历史不接纳半组，`Final` 保持空。
- 依赖必须合作响应 context；R0 不创建脱离 Run 的 goroutine 来伪装强制超时，也不承诺不合作依赖瞬时停止。
- 字节预算覆盖 request、response、tool result 与下一份 request；边界测试断言“恰好允许”和“少一字节失败”。
- 模型返回错误包装为 `model_failure`，读取错误包装为 `tool_failure`，并保留 `errors.Is` 的原始原因。
- CLI 把错误写到 stderr 并返回 1；参数数量不是 1 时返回 2；成功只输出 Final。

### 资源映射与原始附件

本课不复制原模型脚本，而是把物理来源声明为本地只读资源；附件也保持原路径与原字节：

| 物理来源 | 本地声明资源 | 用途 |
| --- | --- | --- |
| [lesson.js](../../docs/course-v2/l01/lesson.js) | `r0-model-experiment` | 四组预设、可调输入、32 组合参数空间与反馈规则 |
| [r0-source-excerpts.txt](../../docs/course-v2/l01/r0-source-excerpts.txt) | `r0-source-attachment` | 固定 SHA 的 Go 源码摘录，供离线逐字核对 |
| [runtime_test.go](../../integration/runtime_test.go) | `r0-go-tests` | R0-X01A/B、X02、X03 及预算断言；只读 |
| [document.go](../../internal/document/document.go) | `r0-document-fixture` | 基线正文、工具名、文档 ID 与参数约束；替换正文由集成测试 fixture 提供 |

**原附件。** 原 L01 的可下载源码摘录位于 [docs/course-v2/l01/r0-source-excerpts.txt](../../docs/course-v2/l01/r0-source-excerpts.txt)，也可从 [固定 SHA 的原路径](https://github.com/linko-zhao/mini-agent-runtime/blob/991ffbd383e876bbf8b20b4c5ea557273fc9c3b2/docs/course-v2/l01/r0-source-excerpts.txt) 下载；SHA-256 为 `b3aea34318497f02592e4215add618c0a5302186008a0e4e74a7997c7d339bd6`。本 Draft 未复制或改写该文件；它仍由正式课程路径提供，内容对应 Gate A 固定 SHA。

**原始命令（只引用，不执行）。** 下列命令来自原 L01 讲义与测试来源，本 Draft 没有运行它们：

> ```sh
> git worktree add -b practice/l01 ../mini-agent-l01 78be98ad43752c007767bf1e66d4d8bd3e09ab59
> cd ../mini-agent-l01
> GOTOOLCHAIN=local GOPROXY=off go test -count=1 -v ./integration -run 'TestR0X(01A|01B|02|03|04|05|06)'
> GOTOOLCHAIN=local GOPROXY=off go run ./cmd/runtime 'Agent 安全规范要求什么？'
> ```

原 Gate A 记录还记录了 Go 1.27.4、Linux amd64、普通/race/vet/build 与离线 CLI 的退出 0；这些是历史执行证据，不是本 Draft 的本地执行结果。

<a id="practice"></a>
## 隔离实践

练习在独立分支、fork 或 worktree 中进行，不修改正式仓库或参考实现。下面的命令和预期观测来自原 L01 与固定测试源码，本 Draft 只引用，未执行。

### A · 修改工具返回的事实

先预测调用次数、最后一条工具消息和最终回答。建立并进入个人 worktree，先记录基线结果，再仅修改 `internal/document/document.go` 中的 `SecurityText` 为“仅允许从受控环境发布。”并重跑 CLI。

- 基线正文：发布前必须由人工审核；工具建议不是执行授权。
- 修改后正文：仅允许从受控环境发布。
- 预期：输出随正文改变；闭环仍是 2 次模型调用、1 次读取，历史仍为 4 条。
- 原样板记录的观测：替换正文后 CLI 回答“安全规范要求：仅允许从受控环境发布。”，这是历史复跑记录，不是本 Draft 的执行结果。
- 测试对应：`TestR0X01A_ReadDocument` 的 `actual` 与 `changed` 子场景替换工具返回值，验证同一因果关系；修改常量后，原测试中针对原始文案的断言会故意显示差异，这是预期的“改动后测试失败”信号。

> ```sh
> GOTOOLCHAIN=local GOPROXY=off go run ./cmd/runtime 'Agent 安全规范要求什么？'
> ```

### B · 限制可继续的模型调用

先预测合法提案是否启动读取以及历史会保留几条消息。在个人 worktree 的 `cmd/runtime/main.go` 为 `runtime.DefaultLimits()` 结果单独定义变量，将 `MaxModelCalls` 改为 `1` 再传给 `runtime.New`。与练习 A 分开，从相同基线开始，重跑同一 CLI。

- 预期 stderr：`budget: tool call requires tool budget and a remaining model call`；CLI 退出 1。
- 预期计数：模型 1、工具 0、历史 1。
- 首次调用已经耗尽额度，因此即使读取会成功，也没有下一轮模型可以消费结果。
- 测试对应：`TestR0X03_CallBudgets/no_next_model` 断言 1/0、历史 1，并确认读取没有启动。

> ```sh
> GOTOOLCHAIN=local GOPROXY=off go test -count=1 -v ./integration -run 'TestR0X03_CallBudgets/no_next_model'
> ```

### 预算的四种测试组合（只读）

`TestR0X03_CallBudgets` 覆盖的不只是“模型额度 1”：

| 子场景 | 配置（模型/工具额度） | 预期模型/工具尝试 | 已接纳历史 |
| --- | --- | --- | --- |
| `no_next_model` | 1 / 2 | 1 / 0 | 1 |
| `tool_exhausted` | 4 / 1 | 2 / 1 | 3 |
| `bounded_repeated_calls` | 4 / 2 | 3 / 2 | 5 |
| `model_exhausted_after_pairs` | 2 / 3 | 2 / 1 | 3 |

四种组合都以 `budget` 终止，并断言“读取次数不超过已允许的工具尝试次数”。这说明预算拦截发生在启动新 I/O 之前，而不是先执行再检查。

<a id="understanding"></a>
## 理解验收

先独立作答，再对照本节末尾的参考答案。回答时尽量引用具体角色、消息、计数和停止点，而不是只写结论。

1. 不看源码，画出两轮请求与一次读取，标注每条消息在什么时候被接纳。删去 Tool Result 后，第二轮还知道什么？
2. 模型生成合法提案之后，哪个组件拥有执行权？分别解释未知工具和额度只剩首轮时的停止点。
3. 如果工具已经启动却返回无效正文，尝试计数和历史是否必须同时变化？为什么？
4. 如果每个请求都必须读同一份文档，你会如何简化设计？当增加第二个允许的工具，Driver 最先遇到哪种新的设计压力？

个人学习记录（正式发布与个人掌握分开）：

- [ ] 我能独立推演闭环、故障和方案取舍。
- [ ] 我已在隔离工作区完成复现（可选）。

### 参考答案

1. 历史从一条 user 消息开始。第一次模型调用产生候选提案；读取开始时历史仍只有 user，但工具尝试计数已为 1。只有结果、下一请求及上下文检查通过，assistant 提案和同 ID 的 tool 结果才一起进入历史。第二次请求看到三条消息；合法 final 再追加一条，共四条。如果去掉 Tool Result，真实 Driver 不会提交半组或发出这里的第二轮请求；假设手工拼出缺结果的请求，模型也拿不到这次读取的正文。
2. Driver 拥有执行权；模型只产生候选。未知工具在响应校验阶段被拦截，因为 `Call.Name` 不是 `read_document`，返回 `protocol`，工具不启动、提案不接纳。合法提案在模型额度只剩首轮时，会在读取前检查“工具额度足够且至少还剩一次模型调用”，条件不满足就返回 `budget`，同样不启动 Tool。两者都保持计数 1/0、历史 1。
3. 不必同时变化，而且通常不同时变化。动作已经开始，所以 `ToolAttempts` 已经加一；但正文无效（超字节、非法 UTF-8 或读取错误）使结果无法通过检查，提案与结果都留在已接纳历史之外，`Final` 仍为空。计数记录尝试，历史记录已接纳事实，两个时间点必须分开。
4. 如果每个请求都必须读同一份文档，可以固定“先读再生成”，在唯一读取入口校验身份和目标，省去动态提案的协议与派发分支，仍保留所需的读取与请求边界。加入第二个工具后，Driver 最先遇到定义、参数校验、许可范围和派发的一致性压力。是否引入 Registry/Executor 或批次机制由后续设计决定，本课不把它们算作 R0 能力。
