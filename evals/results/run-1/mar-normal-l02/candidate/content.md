# L02：一条工具回执的身份由谁决定？

> 本稿是 Markdown-only Draft。研究只读固定 SHA 的源码、测试与 2026-12-07 试点记录；本机没有执行 Go、没有运行浏览器回放，也没有独立审查。

<a id="question"></a>
## 问题：两段相同的回执，为什么只有一段能接上？

同一个只读工具、同一份文档、同一段正文。两次 Run 都把正文放进了 `tool` 消息，但第二轮的请求只有其中一次能通过校验。正文相同，肉眼无法区分哪段回执属于哪次提议；能让历史接上的不是文字，而是回执里的调用 ID。

更棘手的是另一条边界：如果模型在 `assistant` 消息里自己填一个 `ToolCallID`，运行时应该把它当成一次合法回执，还是在读取文档之前就拒绝？这个选择决定了“谁拥有回执身份”的答案。

本课只讨论 R0 已验收的固定只读工具与消息关联，不扩展 Provider wire 格式、并发工具、跨 Run 身份、持久化或 R1 能力。前置是已发布的 L01；发布事实以 [项目状态](../../../STATUS.md) 和 [发布记录](../manifest.json) 为准。[知识地图](../knowledge-map.json) 当前登记的是 K0（Agent 与 LLM 边界）：模型可以建议什么，谁拥有真实执行权。本课把消息关联作为这条边界的第一个具体检查点。

<a id="mechanism"></a>
## 机制：模型提议，Driver 构造回执

R0 的消息协议只有三种角色：`user`、`assistant`、`tool`。`assistant` 的提议用 `Call{ID, Name, Arguments}` 表示一次尚未执行的调用；`tool` 的回执用 `ToolCallID` 指回同一次调用，`Content` 才是读到的正文。文档 ID 只选择资源，不标识执行：同一份文档可以被调用两次，正文相同而调用 ID 不同。

| 对象 | 由谁写入 | 承载什么 |
| --- | --- | --- |
| `user` 消息 | Driver 从 Run 输入建立 | 原始问题 |
| `assistant` 提议 | 模型返回，Driver 校验后接纳 | `Call.ID`、工具名、参数 |
| `tool` 回执 | Driver 构造 | 提案的 `Call.ID` 与读取正文 |
| `Request.Tools` | Driver 每轮重建 | 当前可提议的完整工具组 |

模型通过 `Generate` 收到 `Request{Messages, Tools}`，返回 `Response{Finish, Message}`。`Finish` 区分最终答复与工具提案。Driver 先做形态校验：响应必须是 `assistant`，且 `ToolCallID` 必须为空；`final` 不能带 `Call` 且正文不能为空；`tool_call` 必须有非空 ID、工具名必须匹配固定工具、正文必须为空。`length` 与未知结束类型都在这里被拒绝。

```mermaid
sequenceDiagram
  participant U as User
  participant D as Driver
  participant M as Model
  participant R as document.Read
  U->>D: question
  D->>M: Request(user)
  M-->>D: Response(tool_call, Call c1)
  D->>R: document_id=security-policy
  R-->>D: 正文
  D->>D: 接纳 assistant(c1) + tool(c1)
  D->>M: Request(user, assistant(c1), tool(c1))
  M-->>D: Response(final)
  Note over D: 回执的 ToolCallID 来自提案的 Call.ID
```

一次工具提案的正常路径是：

1. Run 以 `history=[user]` 和空的已见调用 ID 集合开始。
2. 每轮都用 `newRequest(history)` 重建请求：消息按历史复制，工具定义始终是完整的一份。模型看到的不是 Run 内部切片的引用。
3. `ModelAttempts` 先加一，再调用 `Generate`；响应通过形态校验后，Driver 复制一份消息，避免模型继续持有可修改的别名。
4. 若结束类型是 `final`，消息进入历史，Run 返回。
5. 若是 `tool_call`，Driver 先查已见 ID，再解析 `document_id`、检查两项预算，然后 `ToolAttempts` 加一，执行读取。
6. 读取错误、结果超限或正文不是合法 UTF-8 都会终止 Run；此时历史仍是上一份完整记录。
7. 读取成功后，Driver 把 `assistant` 提案与 `tool` 回执作为一组追加：回执的 `ToolCallID` 正是提案的 `Call.ID`。下一轮请求的大小检查通过后，历史才提交，ID 才进入已见集合。

关键所有权只有一句：模型可以提出 ID，但只有 Driver 能把它写进 `tool` 回执。模型在 `assistant` 消息里填 `ToolCallID` 会被形态校验直接拒绝，不会进入读取。

这个设计比“按消息位置推断回执”多一次显式检查，换来两个能力：同一个工具可以被不同调用区分；半组消息不会进入历史。代价是状态更多：尝试计数在失败时不会回滚，历史只保留最后一个完整组，已见集合只在成功接纳后登记。

<a id="experiment"></a>
## 实验：三种固定条件的预测与回放

先写预测，再对照固定结果。实验是教学模拟：它使用固定输入与固定脚本模型，不执行 Go，也不连接真实模型或工具。

**假设。** 如果回执身份来自提案 ID，那么只要提议 ID 合法，正文内容就不影响接纳；一旦模型自己填回执字段，或同一 Run 重复使用同一个 ID，失败会发生在读取之前，尝试计数因此不同。

**固定参数。** 文档 ID 为 `security-policy`；固定正文为“发布前必须由人工审核；工具建议不是执行授权。”；使用默认预算：4 次模型调用、2 次工具调用、32 KiB 请求、8 KiB 响应、4 KiB 工具结果、5 秒超时。

**三种条件。**

| 条件 | 模型行为 | 你的预测：终止类别 | 你的预测：Model／Tool | 你的预测：历史长度 |
| --- | --- | --- | --- | --- |
| R0-X01A | 第一轮提议 `c1`，第二轮回 final |  |  |  |
| R0-X02 非法响应 | 提议 `c1`，但 `assistant` 消息带 `ToolCallID=wrong` |  |  |  |
| R0-X02 重复 ID | 每一轮都提议 `c1` |  |  |  |

**步骤。**

1. 先只读条件描述，填完预测表；不要先看“观察”一段。
2. 从初态开始，逐个状态点写出 `history`、`ModelAttempts`、`ToolAttempts` 与已见 ID 集合。
3. 特别标出三处检查的顺序：响应形态校验、重复 ID 检查、预算与读取。
4. 对照固定测试的断言，定位预测偏差发生在哪一个状态点。
5. 用一句话解释：为什么三个条件的工具尝试数不是同一个值。

**观察（不是本机执行）。** 固定测试源码给出的断言是：R0-X01A 以 2 次模型调用、1 次工具调用、4 条历史结束于完成；非法响应以 1／0、1 条历史结束于协议错误；重复 ID 以 2／1、3 条历史结束于协议错误。2026-12-07 的试点记录另记有一次真实 `go test` 通过（Linux amd64、Go 1.27.0），那是历史观察，不是本稿的执行证据。

**解释。** 模型尝试数在每次 `Generate` 前增加，所以三次条件分别是 2、1、2。工具尝试数只在真正进入读取前增加：非法响应没走到读取，重复 ID 在读取前被拦下，因此是 0 和 1。历史只接纳完整组：非法响应没有任何一组，重复 ID 保留第一组三条。

<a id="evidence"></a>
## 证据：固定源码、Go 场景与边界

| 来源 | 固定修订 | 验证状态 | 支持的结论 |
| --- | --- | --- | --- |
| R0 验收记录 | `78be98ad` | document-confirmed | R0-X01A／X02 的预期行为与错误类别 |
| `internal/model/model.go` | `78be98ad` | source-confirmed | 角色、`Call`、`Message` 字段 |
| `internal/runtime/protocol.go` | `78be98ad` | source-confirmed | 响应形态校验、复制与请求构造 |
| `internal/runtime/driver.go` | `78be98ad` | source-confirmed | 重复检查、预算、读取与整组接纳 |
| `internal/model/scripted.go` | `78be98ad` | source-confirmed | 固定脚本模型对第二轮消息的检查 |
| `integration/runtime_test.go` | `78be98ad` | test-read | 三个条件的断言与计数 |
| L02 候选讲义 | `991ffbd` | document-confirmed | 既有教学组织与场景选择 |
| L02 试点记录 | `991ffbd` | document-confirmed | 2026-12-07 的固定 Go 运行记录 |
| 源码摘录附件 | `991ffbd` | document-confirmed | 摘录行号与原文 |

“source-confirmed”表示本稿核对了固定修订的源码；“test-read”表示只读了测试源码，没有运行；“document-confirmed”表示只核对了记录文本。本稿没有任何 `executed` 证据。以下事项保持 pending：

- 在本机对固定 SHA 重跑过滤后的 Go 测试；
- 浏览器回放与无障碍检查；
- 跨 Run 的调用身份、持久化与恢复；
- 独立教学审查。

<a id="practice"></a>
## 隔离实践：从历史反推一次 Run

不写代码，也不运行 Runtime。用纸笔或纯文本完成：

1. 对“重复 ID”条件画出五个状态点：初态、首次提案后、读取后、整组接纳后、第二次提案后。每个点都写出 `history`、`ModelAttempts`、`ToolAttempts`、已见集合。
2. 假设把第二轮工具回执的 `ToolCallID` 从 `c1` 改成 `c2`，判断失败发生在模型侧还是 Driver 侧、错误类别是什么。提示：固定脚本模型在第二轮会检查提案与回执的 ID 是否相等。
3. 说明为什么这段回放不能证明跨 Run 的调用身份，也不能证明持久化或外部效果的幂等。

自检规则：

- 只写“报错”不算通过；终止类别与两个尝试数必须同时正确。
- 如果你认为第二次提案还会读取文档，回看重复检查位于读取之前还是之后。
- 如果你认为错误的 `ToolCallID` 在读取后才被发现，回看 `assistant` 消息的形态约束。
- 如果你认为回执 ID 来自文档 ID 或正文，回看“同一文档可以被调用两次”这一事实。

<a id="acceptance"></a>
## 理解验收

**1. 第二轮请求有哪三条消息，各自由谁写入？**

参考答案：`user` 来自 Run 输入并由 Driver 建立初态；`assistant(c1)` 由模型提议、Driver 校验并复制后接纳；`tool(c1)` 由 Driver 依据提案 ID 与读取正文构造。错误心智模型是认为回执由模型生成，或认为回执 ID 来自文档内容。

**2. 为什么“模型提案带回执字段”的条件是 1／0，而不是先读取再失败？**

参考答案：`assistant` 消息携带 `ToolCallID` 违反响应形态约束；校验在读取前完成，`ModelAttempts` 已增加一次，`ToolAttempts` 尚未增加。错误心智模型是认为错配要等历史进入第二轮才被发现。

**3. 重复 `c1` 为什么停在第二次提案，历史仍是 3 条？**

参考答案：已见集合只在整组接纳后登记；第二次提案通过形态校验后，重复检查在读取前命中，`ModelAttempts` 为 2、`ToolAttempts` 为 1，历史保留第一组三条。错误心智模型是认为第二次读取会先发生再回滚。

**4. 为什么两次读取同一文档不能靠正文区分？**

参考答案：正文是资源内容，调用 ID 才标识一次执行；同一文档可以被读取多次，正文可能相同而 ID 不同。错误心智模型是把 `document_id` 当成调用身份。

**5. 第二轮请求为什么仍要携带工具定义？**

参考答案：请求每轮都重建完整工具组，模型在后续轮仍可能提议工具；R0 只有一个固定只读工具，但定义不因轮次丢失。错误心智模型是认为工具定义只在第一轮需要。

**6. 这个去重与关联的范围到哪里？**

参考答案：仅限单个 Run 的局部已见集合；跨 Run 追踪、持久化和恢复不在 R0 证据内。错误心智模型是把 Run 级去重当成全局幂等或外部效果去重。

**7. 把第二轮回执的 ID 改成 `c2` 后，错误由谁报告？**

参考答案：固定脚本模型在第二轮检查提案与回执 ID 是否相等，不相等时 `Generate` 返回错误，Driver 将其归为模型失败，而不是响应形态的协议错误。错误心智模型是认为 Driver 会在读取后自动修正错配的回执 ID。
