# L02｜消息角色、CallID 与完整工具组

**Draft · 运行机制型 · R0 / K1**  
前置：[L01 v1.0](https://github.com/linko-zhao/mini-agent-runtime/blob/b73517648dc0cdcfdf19f0c2617ba2e2bdef3aee/docs/course-v2/l01/index.html) 已发布；是否掌握仍由你自己判断。K1 的知识前置是 K0：模型只能提出建议，Driver 决定是否执行。工程基线是 R0 Gate A `78be98ad43752c007767bf1e66d4d8bd3e09ab59`。本课解释已验收实现中的消息机制，不是新运行或新发布。

学完后，你应能手推第二次模型请求，解释 ID 的来源与消息接纳时机，并用错 ID、读取失败和半组反例判断是否还有下一轮。

<a id="question"></a>
## 从一条未完成的建议出发

用户问「Agent 安全规范要求什么？」第一轮输入只有这条 user 消息和固定工具定义。假设模型建议调用 `read_document`，调用 ID 为 `c1`，参数为 `{"document_id":"security-policy"}`。读取成功之后，第二轮模型究竟看见哪些消息？如果读取已经尝试但失败，能否先把 assistant 的建议放进历史？请先写出顺序和理由，再继续。

L01 说明了为什么需要由程序执行工具；本课追踪这一决定在数据里如何留下可解释的因果关系。这里的历史是一次同步 Run 内 Driver 持有的局部数据，不是持久会话或恢复日志。

<a id="experiment"></a>
## 纸上实验：改变一处响应

原件入口：[R0 集成测试全文](https://github.com/linko-zhao/mini-agent-runtime/blob/78be98ad43752c007767bf1e66d4d8bd3e09ab59/integration/runtime_test.go)；[R0 Gate A 验收全文](https://github.com/linko-zhao/mini-agent-runtime/blob/b73517648dc0cdcfdf19f0c2617ba2e2bdef3aee/docs/architecture/stages/R0-Acceptance.md)。

**实验资源：** [固定集成场景 R0-X01A / R0-X02](https://github.com/linko-zhao/mini-agent-runtime/blob/78be98ad43752c007767bf1e66d4d8bd3e09ab59/integration/runtime_test.go#L52-L99)，[提案测试](https://github.com/linko-zhao/mini-agent-runtime/blob/78be98ad43752c007767bf1e66d4d8bd3e09ab59/integration/runtime_test.go#L120-L185)。这是人工推演，不是执行 Go 或浏览器模拟；先预测，再查阅下方讲解和源码。

**假设：** assistant 消息的结果关联字段和 reader 的返回情况会影响运行轨迹。固定输入是上面的用户问题、`c1`、唯一文档 `security-policy`；每次从新 Run 重置，假定其他参数与额度合法，且无取消。

1. 场景 A：模型返回一条合法 assistant 提案，`ToolCallID` 留空，reader 返回正文「发布前必须由人工审核；工具建议不是执行授权。」；第二轮模型按固定 Scripted 场景无错误地返回合法 final。预测模型/工具尝试次数、第二轮输入和最终历史。
2. 场景 B：保持其他输入不变，只把该 assistant 消息的 `ToolCallID` 设为 `wrong`。预测报错位置、尝试次数和已接纳历史。
3. 场景 C（反事实推演）：合法提案通过检查，但 reader 返回错误。预测是否可见第二轮、尝试次数和历史。此场景检验代码分支，不声称是 X02 的错 ID 测试。
4. 分别写下预测；更换 B/C 时从新 Run 开始，不沿用上一次的历史或计数。作答后阅读下方运行图、推演和预期观察，再按源码从前到后核对。


<a id="design"></a>
## 从约束推导消息组

问题是：下一轮既要知道文档内容，也要知道内容对应哪个动作。只发送结果正文，来源和请求关系会丢失；只追加建议而没有结果，则模型会看到一个未完成的动作，却没有可靠结果可供推理。让模型自己声称工具已返回也不行：建议是模型输出，读取结果必须来自实际调用。

因此 R0 把两条不同职责的消息连起来：assistant 消息携带一个 `Call`，其 `ID` 由模型提议、`Name` 与 `Arguments` 描述想做什么；tool 消息的 `ToolCallID` 由 Driver 根据该 `Call.ID` 写入，`Content` 是读取返回的正文。相同 ID 表示结果对应这条建议，并不证明模型有权限。`user` 是原始问题，`assistant` 可以提出调用或给最终回答，`tool` 才代表 Driver 接收的工具结果。[中立消息类型和 Generate 接口](https://github.com/linko-zhao/mini-agent-runtime/blob/78be98ad43752c007767bf1e66d4d8bd3e09ab59/internal/model/model.go#L9-L57)。

**运行时序图（R0，数据与控制，不是未来架构）**

```text
user 问题 → Driver ──复制历史和工具定义──→ Model.Generate
                              ←── assistant 提案 c1 ──
              校验提案 → 调用固定 reader → 得到正文
              校验结果及下一请求 → 一起接纳 [assistant c1, tool c1]
              ──复制完整历史──→ Model.Generate → final → 接纳并返回
```

箭头向右表示 Driver 发起调用，向左表示依赖返回；方括号是接纳单位，不代表工具调用与外部世界的事务。Driver 单独持有历史、已见 ID 集合和尝试计数；模型得到请求副本，不直接修改历史。复制也覆盖 `Call.Arguments` 的字节，防止依赖修改共享数据。每轮仍带固定工具定义。证据：[Driver.Run](https://github.com/linko-zhao/mini-agent-runtime/blob/78be98ad43752c007767bf1e66d4d8bd3e09ab59/internal/runtime/driver.go#L60-L101)、[复制与构造请求](https://github.com/linko-zhao/mini-agent-runtime/blob/78be98ad43752c007767bf1e66d4d8bd3e09ab59/internal/runtime/protocol.go#L85-L103)。

这比无关联文本多了协议、校验和历史复制的成本，却能让后续请求区分提议与真实结果。R0 一次响应至多一个调用，同一 Run 内拒绝已接纳过的 ID；这不是跨 Run 全局去重，也不提供并发批执行或恢复。

<a id="walkthrough"></a>
## 一次 Run：在途、尝试、接纳

以下是固定场景 R0-X01A 的源码与测试所支持的推演；计数为模型尝试 / 工具尝试。`H` 表示已接纳历史，不包含在途响应。

| 时刻 | 当前动作及在途数据 | 已接纳 H | 尝试 | 后果 |
| --- | --- | --- | --- | --- |
| 初始 | Driver 准备请求 | user(问题) | 0 / 0 | 带一份工具定义 |
| 模型返回 | assistant 建议 `read_document(c1, security-policy)` | user | 1 / 0 | 提议尚未接纳 |
| 读取 | Driver 校验响应、ID、参数及必要条件，调用 reader | user | 1 / 1 | 返回正文前后，已尝试不等于已接纳 |
| 提交组 | 返回正文、通过结果和下一请求检查 | user → assistant(c1) → tool(c1, 正文) | 1 / 1 | 整组进入 H，记录 c1 已见 |
| 再决策 | 第二次 Generate 收到 H 的副本及工具定义 | 同上 | 2 / 1 | 合法 final 才追加为 assistant 并返回 |
| 完成 | 返回结果 | user → assistant(c1) → tool(c1) → assistant(final) | 2 / 1 | 正常终止 |

此处的正文在 `actual` 测试中为「发布前必须由人工审核；工具建议不是执行授权。」第二轮看到的是三条历史，而不是最终四条；final 发生在第二次调用**之后**。`TestR0X01A_ReadDocument` 对两次请求和四条最终历史有明确断言：[测试源码](https://github.com/linko-zhao/mini-agent-runtime/blob/78be98ad43752c007767bf1e66d4d8bd3e09ab59/integration/runtime_test.go#L52-L99)。

Driver 对模型响应先做大小、角色和结束类型等校验；只有 assistant 且 `ToolCallID` 为空，才可能是合法建议或 final。`final` 必须有非空有效文本且没有 Call；`tool_call` 要有非空 ID、固定工具名且没有混合文本。`length` 不作为 final，返回协议错误。接着校验重复 ID 和严格参数，然后才可能读取。见 [validateResponse 和 documentID](https://github.com/linko-zhao/mini-agent-runtime/blob/78be98ad43752c007767bf1e66d4d8bd3e09ab59/internal/runtime/protocol.go#L14-L34)、[响应检查](https://github.com/linko-zhao/mini-agent-runtime/blob/78be98ad43752c007767bf1e66d4d8bd3e09ab59/internal/runtime/protocol.go#L48-L83)。

读取后若依赖报错、取消、结果无效或下一请求超限，Run 返回错误，不接纳半组；读取尝试可能已计数。成功时 Driver 构造候选历史，再检查下一请求和取消，最后才将其赋为正式历史并登记 ID。对比 [实际分支](https://github.com/linko-zhao/mini-agent-runtime/blob/78be98ad43752c007767bf1e66d4d8bd3e09ab59/internal/runtime/driver.go#L104-L140)。没有持久恢复，不能把「没有接纳」推断为「读取没有发生」；R0 只涉及固定只读函数，不据此推广外部写入语义。

**预期观察，而非本次实测：** A 为 2/1，第二轮是 user、assistant(c1)、tool(c1)，正常 final 后四条；B 为 1/0，在 `validateResponse` 因 assistant 的结果字段非空而返回 protocol，历史只有 user，不是先产生一个错配 tool 结果再比较；C 为 1/1，返回 tool failure，仅 user 已接纳，未进入第二轮。错 ID 例子中的 `wrong` 是模型**预先填入结果字段**，不是 reader 返回的 ID，reader 只返回正文/错误。

[Gate A 历史记录](https://github.com/linko-zhao/mini-agent-runtime/blob/b73517648dc0cdcfdf19f0c2617ba2e2bdef3aee/docs/architecture/stages/R0-Acceptance.md#行为证据)记载固定 R0 的测试结果；[#32 历史工程复验](https://github.com/linko-zhao/mini-agent-runtime/blob/b73517648dc0cdcfdf19f0c2617ba2e2bdef3aee/docs/course-v2/l02-candidate/REVIEW.md#固定源码与真实-go-场景)记载 Linux amd64、Go 1.27.0 的场景实跑。它们是历史证据，不是这次在 macOS 上新跑出的结果。场景 C 是对源码的推演，不把历史实跑记录扩展为本次观察。

<a id="acceptance"></a>
## 理解验收：先回答再核对

不打开源码，口述或写下：

1. **因果与职责：** 为什么结果不能只作为 assistant 的一段文本追加？两个 ID 分别由谁产生？
2. **轨迹：** 第一次合法读取成功后，模型第二次又提议同一个 `c1`。返回前模型/工具尝试各是多少？历史是什么？为什么没有再读？
3. **无代码迁移：** 某次 reader 已被调用后返回错误，团队说「历史没有工具消息，所以肯定没做过读取，可以把 proposal 补进去再问模型」。指出其中两处推断错误，并说明 R0 实际停止点。
4. **结束判断：** 模型返回 `length` 并附上文字时，能否把它当 final？为什么？

作答后再看[参考答案](#answers)。标准是能解释状态变化和因果，而不是记住次数；无法解释时重画上面的时序。

<a id="answers"></a>
## 参考答案与证据边界

1. assistant 是建议而非执行结果；tool 由 Driver 接纳真实读取返回，与提案用 ID 对应。模型提供 `Call.ID`，Driver 在构造 tool 消息时复制到 `ToolCallID`。字段相同只表达关联，不授予权限。
2. 第二次 Generate 已发生，所以 2/1；第一次完整组仍在历史中，第二次建议因 Run 内 ID 已见而被拒绝，历史是 user → assistant(c1) → tool(c1)，无第二次读取、无 final。对应 [重复 ID 测试](https://github.com/linko-zhao/mini-agent-runtime/blob/78be98ad43752c007767bf1e66d4d8bd3e09ab59/integration/runtime_test.go#L176-L185)。
3. 尝试计数在调用 reader 前增加，未接纳不等于未尝试；没有结果时追加单独 proposal 违反完整组条件。R0 返回工具错误，保留原已接纳历史，不请求下一轮，也没有恢复机制。
4. 不能。协议只接受合法 `final` 或 `tool_call`；`length` 落在不支持结束类型分支，返回 protocol，文本不能自动升级成最终答案。

本课以固定源码作 source-confirmed、固定测试作 test-read；历史 Gate A 和 #32 的执行由原记录归属其原环境。本次没有执行 Go、验证真实 Provider、持久化或跨 Run 恢复，也没有进行独立教学审查。课程规范与路线见 [§4.1](https://github.com/linko-zhao/mini-agent-runtime/blob/b73517648dc0cdcfdf19f0c2617ba2e2bdef3aee/docs/refactoring/03-Learning-System-V2-Plan.md#41-r0-保留单元与后续安排)、[#30 交接](https://github.com/linko-zhao/mini-agent-runtime/blob/b73517648dc0cdcfdf19f0c2617ba2e2bdef3aee/docs/architecture/reviews/2026-12-11-issue-30-mar-teaching-contract.md#l02从真输入投影-markdown-交接不生成候选)；后续 L03/L04 是规划而非本课的已发布内容。
