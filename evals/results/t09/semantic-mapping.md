# L01 源语义映射

课程来源为 [正式 L01 v1.0](https://github.com/linko-zhao/mini-agent-runtime/blob/991ffbd383e876bbf8b20b4c5ea557273fc9c3b2/docs/course-v2/l01/index.html)，工程来源为 [R0 Gate A](https://github.com/linko-zhao/mini-agent-runtime/tree/78be98ad43752c007767bf1e66d4d8bd3e09ab59)，两者版本不互换。

| 原入口 | Markdown 位置 | 保留的语义 |
|---|---|---|
| 页头、`#question` | [导读](candidate/content.md#question) | 同一文档问答，Go/JSON 前置，K0/K1/K3 入门与后续规划边界。 |
| `#mechanism` | [闭环](candidate/content.md#mechanism) | 单次模型／固定工作流／Runtime 取舍、两次请求与只读工具、谁验证及何时成组接纳。图未渲染，正文可独立推演。 |
| `#playback` | [机制实验](candidate/content.md#playback) | A/B/C/D、两份原文 fixture、32 个底层参数组合、模型分支优先级、预测和四组文字轨迹。原 `lesson.js` 作为固定资源，静态验收不替代播放器、复位或浏览器实跑。 |
| `#evidence` | [工程设计](candidate/content.md#evidence) | Go 模块职责、方法、状态和预算，响应/读取/提交边界。源码附件仍是原字节，路径和行号与七个固定源码片段对应。 |
| `#practice` | [隔离实践](candidate/content.md#practice) | 修改正文验证第二轮所用事实，改变模型额度验证读取前停止，两项均保留读者预测、复跑命令及预期。 |
| `#understanding` | [理解验收](candidate/content.md#understanding) | 原四题与参考答案、理解和个人复现分栏。Markdown 先展示问题、答案另列，不复制原 HTML 折叠和本地存储。 |

| Scenario | 原 Go 证据（只读） | 模型/工具、接纳历史、结束 |
|---|---|---|
| R0-X01A | [`TestR0X01A_ReadDocument/actual` 与 `/changed`](https://github.com/linko-zhao/mini-agent-runtime/blob/78be98ad43752c007767bf1e66d4d8bd3e09ab59/integration/runtime_test.go#L52-L99)；基线正文由 `document.SecurityText` 提供，替换正文由测试 reader 返回。 | 2/1，user → assistant(c1) → tool(c1) → assistant(final)，结束文本取对应正文。 |
| R0-X01B | [`TestR0X01B_DirectFinal`](https://github.com/linko-zhao/mini-agent-runtime/blob/78be98ad43752c007767bf1e66d4d8bd3e09ab59/integration/runtime_test.go#L101-L110) 注入首轮合法 final。 | 1/0，user → assistant(final)。工具名与 fixture 不参与。 |
| R0-X02 | [`TestR0X02_InvalidProposal/unknown_tool`](https://github.com/linko-zhao/mini-agent-runtime/blob/78be98ad43752c007767bf1e66d4d8bd3e09ab59/integration/runtime_test.go#L120-L174)；重复 ID 是不同子场景，原浏览器 C 不覆盖它。 | 原 C：1/0，仅 user，`protocol`。 |
| R0-X03 | [`TestR0X03_CallBudgets/no_next_model`](https://github.com/linko-zhao/mini-agent-runtime/blob/78be98ad43752c007767bf1e66d4d8bd3e09ab59/integration/runtime_test.go#L187-L218)。 | 原 D：1/0，仅 user，`budget`。 |

资源文件按 MAR 项目相对路径归档在 `resources/` 下。`internal/document/document.go` 与 `integration/runtime_test.go` 均取 Gate A；`docs/course-v2/l01/lesson.js` 和 `r0-source-excerpts.txt` 取固定课程提交，正式附件的源内容仍索引 Gate A。区别：源文件/测试检查是本次只读验证，执行结果来自历史记录；原 Go 或 JS 不由 Markdown 链接触发。
