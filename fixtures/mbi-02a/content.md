# 02A：排队与尾延迟（最小契约 fixture）

> 这是从固定真实资源提取的契约样例，不是完整课程、正式课件或发布记录。为让独立 fixture 链接可解析，正文使用固定 HTTPS 来源链接；元数据保留原项目相对路径。

<a id="mechanism"></a>
## 三处等待

订单读取可能在连接池、Redis 命令队列和慢命令之后等待。客户端观测到的延迟不能直接归因于其中某一层。

<a id="experiment"></a>
## 144 组教学模拟

[原确定性模型](https://github.com/linko-zhao/modern-backend-infrastructure/blob/bc403147fa220c83cad0f17c06513fe6385241708aad60d938216007b9145b43/samples/v2/week-02/02a-source/model.js)使用 `rate × slots × io × longcmd` 参数形成 144 组教学组合。它用于推导等待与尾延迟，不提供生产阈值。

<a id="evidence"></a>
## 证据边界

[局部 Redis CI 探针记录](https://github.com/linko-zhao/modern-backend-infrastructure/blob/bc403147fa220c83cad0f17c06513fe6385241708aad60d938216007b9145b43/docs/v2/02a/evidence/run-record.md)只支持慢脚本附近另一个 PING 的观测结论。[完整读链路方案](https://github.com/linko-zhao/modern-backend-infrastructure/blob/bc403147fa220c83cad0f17c06513fe6385241708aad60d938216007b9145b43/docs/v2/02a/experiment-plan.md)中的 POOL/IO/SLOW/MySQL 对账仍待复现。

<a id="understanding"></a>
## 理解验收

为什么“144 组模型完成”和“Redis 局部探针已归档”都不能证明完整订单读链路的生产 p99？
