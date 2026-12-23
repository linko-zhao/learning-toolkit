# 订单状态

## 处理请求

> [!NOTE]
> 重试前先查询。

~~~go
// 查询订单
func read() { println("订单") }
~~~

~~~mermaid
flowchart LR
  A[提交] --> B[查询]
~~~

### 观察响应

~~~mermaid
sequenceDiagram
  客户->>服务: 查询
  服务-->>客户: 已提交
~~~

~~~mermaid
stateDiagram-v2
  [*] --> Pending
  Pending --> Done
~~~

[下载记录](记录.txt)

## 参考答案

以提交记录为准。
