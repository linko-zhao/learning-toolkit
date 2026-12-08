# L01：一次 Agent Run 的控制权（最小契约 fixture）

> 这是从固定真实资源提取的契约样例，不是完整课程、正式课件或发布记录。为让独立 fixture 链接可解析，正文使用固定 HTTPS 来源链接；元数据保留原项目相对路径。

<a id="mechanism"></a>
## Driver 如何推进 Run

Driver 校验模型提案后才接纳消息；工具结果通过调用 ID 关联。第二轮请求携带完整历史和同轮工具定义。

<a id="playback"></a>
## 固定场景回放

[原 L01 浏览器实验](https://github.com/linko-zhao/mini-agent-runtime/blob/991ffbd383e876bbf8b20b4c5ea557273fc9c3b2/docs/course-v2/l01/lesson.js)确定性计算 R0-X01A/B、R0-X02 与 R0-X03 的轨迹，不连接真实模型或工具。正常 R0-X01A 为 2 次模型调用、1 次工具调用和 4 条已接纳历史。

<a id="evidence"></a>
## Go 证据与源码附件

[固定源码摘录](https://github.com/linko-zhao/mini-agent-runtime/blob/991ffbd383e876bbf8b20b4c5ea557273fc9c3b2/docs/course-v2/l01/r0-source-excerpts.txt)保持原附件路径；[R0 集成测试](https://github.com/linko-zhao/mini-agent-runtime/blob/78be98ad43752c007767bf1e66d4d8bd3e09ab59/integration/runtime_test.go)只经只读核对，本 fixture 未重跑 Go 测试。

<a id="understanding"></a>
## 理解验收

在 R0-X01A 的第二轮模型请求中，哪些消息已被接纳，工具结果如何与第一次响应中的调用关联？
