# L02：工具结果的接纳与关联校验

L01 已经回答“一次 Agent Run 由谁推进”。本单元把镜头收窄到工具调用的边界：模型提出调用后，Driver 在什么条件下才允许把工具结果写进已接纳历史？这不是接口记忆题，而是判断“动作已经发生”与“事实已被记录”之间的差别。

R0 是当前唯一 Accepted 的实现。教学回放不连接真实模型或工具；本 Draft 也不执行 Go、浏览器或任何课程代码。

<a id="orientation"></a>
## 先看一次被拒绝的工具结果

设想第一轮模型返回合法的 `read_document` 提案 `c1`，Driver 读取固定文档成功，但在接纳结果前取消了 Run。直觉容易说“工具已经读过，历史里应该有结果”；R0 的答案是：**没有**。`ToolAttempts` 会增加，`History` 不增加，终止类别是 `cancelled`。

这一单元只用三个词区分状态：

- **提案**：assistant 消息携带一个 `Call`，表示“想调用某个工具”。
- **尝试**：Driver 实际发起了一次模型或工具动作；失败、取消或后续校验失败都已发生。
- **接纳**：一组完整消息通过校验并进入 `Result.History`；只有接纳后它才成为下一次请求的输入。

先记住这条边界，后面的异常场景都只是它在不同步骤上的表现。

<a id="mechanism"></a>
## Driver 的接纳边界

R0 的消息是中立协议，只有三种角色：`user`、`assistant`、`tool`。`Message` 的 `Call` 只出现在 assistant 提案上；`ToolCallID` 只出现在 tool 结果上，用来关联提案。模型响应不是“返回即事实”，Driver 校验通过后才接纳。

一次正常读取的控制流可以写成八步：

1. 校验输入、上下文和限制参数，初始化 `History = [user]`。
2. 检查模型额度与请求字节，构造携带完整历史和同一份工具定义的请求。
3. 调用 `Generate`；返回后先检查取消，再检查错误、响应大小、UTF-8 与形态。
4. 若为合法 `final`：追加消息，设置 `Result.Final`，结束。
5. 若为合法 `tool_call`：先检查 `seen` 中是否已有该 `Call.ID`，再严格解析 `document_id`，并检查工具额度和“之后至少还有一次模型调用”。
6. 通过检查后 `ToolAttempts++`，执行固定的只读 `read_document`。
7. 工具返回后检查取消、错误、结果字节与 UTF-8；构造 assistant 提案与 tool 结果，预检下一请求字节。
8. 再次检查取消，然后把两条消息**一起**追加进历史并记录 `Call.ID`，回到第 2 步。

三个关键判断：

- **重复 CallID 在工具执行前拒绝。** 否则同一个调用可能产生第二次读取，历史里出现无法区分的两组结果。
- **模型响应里出现 `ToolCallID` 是非法的。** tool 结果由 Driver 在工具返回后构造；模型不能自己声明“这是某次工具的结果”。
- **提案与结果成组追加。** 工具失败、预算不足或在接纳前取消时，历史不会留下只有提案、没有结果的半组；下一次请求始终能重放完整消息组。

因此“尝试次数”和“历史长度”不能互相推导：`ModelAttempts` 与 `ToolAttempts` 记录实际发起的动作，`History` 只记录已接纳事实。取消优先于结果接纳，是这条规则最容易被忽略的一处。

<a id="experiment"></a>
## 固定场景回放：正常、错 ID 与重复 ID

**假设。** 如果关联字段或 `Call.ID` 不合法，错误应在工具执行前或结果接纳前终止，且历史不增加半组。

**参数。** R0 默认限制：模型 4 次、工具 2 次；模型是确定性的 Scripted；工具是固定的只读 `read_document`，文档 ID 为 `security-policy`。回放只改变教学快照，不连接真实模型或工具。

**先预测，再看结果。** 下表是运行前应写下的四项：模型尝试、工具尝试、已接纳历史条数、终止类别。

| 场景 | 输入要点 | 模型尝试 | 工具尝试 | 已接纳历史 | 终止 |
| --- | --- | --- | --- | --- | --- |
| R0-X01A | 第一轮 `read_document` 提案 `c1`，第二轮 final | 2 | 1 | 4 | final |
| R0-X02・wrong_tool_result_ID | 提案形态里出现不该出现的 `ToolCallID` | 1 | 0 | 1 | protocol |
| R0-X02・DuplicateID | 第二轮再次提案 `c1` | 2 | 1 | 3 | protocol |

**步骤（设计）。**

1. 清零计数，载入场景固定输入，记录初始请求。
2. 每推进一步记录：在途请求、已接纳 `History`、`ModelAttempts`、`ToolAttempts`。
3. 到达终止后，把实际四项与预测逐项比较，差异写回运行证据表。
4. 重置后切换下一个场景，禁止把上一个场景的历史带入。

**观察（未在本机执行）。** 本次没有运行 Go 测试或浏览器回放。上表依据 R0 Gate A 的固定测试矩阵记录：`TestR0X01A_ReadDocument` 断言 2 次模型、1 次工具、历史顺序 `user → assistant(c1) → tool(c1) → assistant(final)`；`TestR0X02_InvalidProposal` 中包括错误 `ToolCallID` 在内的非法提案均为 `protocol`、1/0、历史仅 `user`；`TestR0X02_DuplicateID` 为 2/1、历史仅第一组，第二次提案在读取前被拒绝。这些是**来源确认的历史观察**，不是本机执行结果；测试源码在本 fixture 中未读取，本地复跑仍为 pending。

**解释。** 正常路径的 4 条历史是 `user`、assistant 提案、tool 结果和 final。错 ID 场景没有进入工具步骤，所以工具尝试为 0；重复 ID 场景已经完成第一组读取，所以工具尝试为 1、历史为第一组的 3 条，而第二次模型尝试只增加了计数，没有增加历史。三个场景共同说明：计数记录“发生过什么”，历史记录“被接受过什么”。

<a id="evidence"></a>
## 证据分级与固定来源

本单元把事实分成四层，写正文时不混用：

| 结论 | 依据 | 级别 |
| --- | --- | --- |
| L01 v1.0 已发布，L02–L06 未发布 | [STATUS](https://github.com/linko-zhao/mini-agent-runtime/blob/991ffbd383e876bbf8b20b4c5ea557273fc9c3b2/STATUS.md) | document-confirmed |
| 课程按单元类型组织，L01 先于 L02 | [Learning System V2 Plan](https://github.com/linko-zhao/mini-agent-runtime/blob/991ffbd383e876bbf8b20b4c5ea557273fc9c3b2/docs/refactoring/03-Learning-System-V2-Plan.md) | document-confirmed |
| R0 是唯一 Accepted 的实现 | [Runtime Architecture V2 Plan](https://github.com/linko-zhao/mini-agent-runtime/blob/991ffbd383e876bbf8b20b4c5ea557273fc9c3b2/docs/refactoring/02-Runtime-Architecture-V2-Plan.md) | document-confirmed |
| 本单元关联知识节点 K0 | [knowledge map](https://github.com/linko-zhao/mini-agent-runtime/blob/991ffbd383e876bbf8b20b4c5ea557273fc9c3b2/docs/course-v2/knowledge-map.json) | document-confirmed |
| 三个场景的计数、历史与终止 | [R0 integration tests](https://github.com/linko-zhao/mini-agent-runtime/blob/78be98ad43752c007767bf1e66d4d8bd3e09ab59/integration/runtime_test.go) | pending（未读取测试源码、未执行） |
| 本次 Draft 的断言没有本机执行证据 | 本任务没有运行 Go、浏览器或课程代码 | 未验证 |

固定 SHA 是阅读边界：R0 Gate A 使用 `78be98ad43752c007767bf1e66d4d8bd3e09ab59`；课程文档快照使用 `991ffbd383e876bbf8b20b4c5ea557273fc9c3b2`。不把 `main`、归档或规划接口当作当前实现。`extensions.mar.capability_status` 因而标为 `proposed`：这是尚未在本机执行的教学设计，不是本地测试通过。

<a id="understanding"></a>
## 理解验收

先写下答案，再对照下面的参考答案。

1. 在 R0-X01A 的第二轮模型请求中，消息顺序是什么？tool 消息由哪些字段组成？
2. Driver 为什么不在工具返回前就把 assistant 提案写进历史？
3. 在 R0-X02・DuplicateID 中，为什么模型尝试是 2、工具尝试是 1、历史只有 3 条？
4. 如果工具读取已经成功，但 Driver 在接纳前观察到取消，`History`、`ToolAttempts` 和终止类别分别怎样？

**参考答案。**

1. `user → assistant(c1) → tool(c1)`。tool 消息带 `Role=tool`、`Content=security-policy`、`ToolCallID=c1`，没有 `Call`；assistant 消息带 `Call`，没有 `ToolCallID`。第二轮请求还携带与第一轮相同的工具定义。
2. 因为历史只保存完整消息组。提案与结果成组追加，工具失败、预算不足或接纳前取消时就不会留下孤立提案；下一次请求始终可以重放一组完整的 assistant/tool 消息。
3. 第一次提案 `c1` 被接纳并执行读取；第二次模型返回再次提案 `c1`，Driver 在工具执行前用本次 Run 的 `seen` 拒绝。于是两次模型尝试、一次工具尝试都真实发生，但历史只保留第一组 3 条，终止为 `protocol`。
4. `History` 保持上一次已接纳状态，不追加半组；`ToolAttempts` 已经增加；终止类别是 `cancelled`。读取动作发生过，但结果没有成为已接纳事实。

<a id="practice"></a>
## 隔离实践

以下练习需要在获授权的隔离环境中使用固定 R0 基线完成；本 Draft 没有执行它们，也不把预期写成通过。

在 Scripted 模型中只改一处，先预测四项，再回放并记录差异：

| 变体 | 改动 | 预测模型尝试 | 预测工具尝试 | 预测历史 | 预测终止 |
| --- | --- | --- | --- | --- | --- |
| A | 第一轮直接返回非空 final | 1 | 0 | 2 | final |
| B | 第二轮返回 `length` 而不是 final | 2 | 1 | 3 | protocol |
| C | 第二轮再次提案 `c1` | 2 | 1 | 3 | protocol |

每次回放都填写同一张运行证据表：

| 时点 | 在途请求 | 已接纳 History | ModelAttempts | ToolAttempts | 终止 |
| --- | --- | --- | --- | --- | --- |

最后用一句话回答：哪一个变体最容易被误判为“历史应该更长”？你的理由必须引用“尝试”与“接纳”的区别，而不是只报数字。
