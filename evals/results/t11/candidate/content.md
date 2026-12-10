<a id="orientation"></a>
## 导读：CPU 没满，为什么 p99 先失控

订单查询接口平时很快。负载上来后，一部分请求开始变慢，监控上全机 CPU 却只有二三成。第一反应通常是加机器、提高连接数，或者让缓存开启更多 I/O 线程。但这些动作都在回答同一个尚未被验证的问题：**请求究竟卡在哪一道资源边界上？**

本课的唯一工程问题是：

> 一次正常命中的订单读请求，CPU 总量还有余量，为什么端到端 p99 会先失控？

这个问题值得研究，因为端到端请求不是“整体”经过系统，而是依次取得连接槽、网络 I/O、命令执行和返回容量。每一段都有自己的所有者、容量和排队规则。**只要必经的某个局部资源没有余量，整机 CPU 再空闲也不能直接把它变成这条请求的余量。** 反过来，如果只看到 CPU 不高就加机器，可能只是把等待换了一个位置。

### 本课目标

学完本课，你应当能够：

1. **解释并定位**：沿一次 cache hit 的订单读路径，指出 Envoy worker 本地连接池、缓存网络 I/O、普通命令执行三处资源分别由谁持有，并判断首个等待发生在哪一段。
2. **预测异常**：解释 Redis 8.12.1 与 Valkey 9.2.1 为什么“网络可以并行、普通命令仍要串行”，预测慢命令、阻塞型命令和增加 I/O 线程的正常与异常结果。
3. **选择证据**：用固定到达率、成功分母、超时/拒绝计数和尾分位设计单变量对照，说明什么信号能推翻自己的解释，并区分 L1 模型、L2 真实记录与 L3 本地复现。

### 前置知识与范围

课程顺序上本课紧接 01C；知识前置是 **K01 截止时间、取消与未知结果**，由 01A 引入：客户端超时只表示截止时间前没有收到可接受响应，不能证明服务端没有执行。今天不讨论写入、事务提交和重试算法，只追踪正常 cache hit 的读路径，引入 **K02 排队、饱和与尾延迟**。

范围边界如下：

- MySQL 是订单真值，Redis / Valkey 只是读加速投影；本课只研究命中路径，未命中与受控回源作为相邻风险讨论，不作为模型执行路径。
- 不把缓存超时无条件当成 miss，也不把 Kafka 消费滞后当成同步请求正在等待同一个连接池。
- 后续 W03 / K03 研究 Go 与数据库资源争用，W04 / K04 研究超时与背压；W19、W21、W30 会再次使用本课的等待定位方法。

### 主动回忆：先写下答案

不看资料，用一句话回答：

> 01A 中，客户端收到 504 后，能否据此判断订单事务没有提交？如果不能，至少还需要哪两类信号？

> 我的回答（先写，不查资料）：
>
> …

本课最后一节给出核对要点。你也可以先跳过，不阻塞阅读。

### 学习路径与产出

本课是 A 型“认识问题”课。只读核心正文约 35–45 分钟；把机制工作台、真实证据和验收题走完，约 50–65 分钟（估计，不是实测学习时间）。建议顺序：

1. 读系统定位与三个核心机制，先能不看图讲出因果链；
2. 在机制工作台先预测、再对照九组场景，完成至少三组单变量比较；
3. 读固定版本证据与 L1/L2/L3 边界，选一条真实观测和一条反证；
4. 完成理解验收，留下可复查的笔记。

完整连续阅读路径见 [本课独立讲义](handout.md)；讲义与正文使用同一模型、版本，并保持事实与 L1/L2/L3 证据边界一致。具体证据 ID 与固定版本锚点保留在正文的[实现解剖与固定版本证据](#implementation)与[工程验证、真实证据与设计取舍](#evidence)。

产出是一份三段因果链口述或笔记、三组模型对照、一个生产指标选择及其反证说明。模型数字只证明模型内部一致，不证明真实吞吐或生产 p99。

<a id="system"></a>
## 系统定位：等待发生在哪个节点

先回答“在哪里研究”，而不是立刻堆叠内部结构。图 D1 只画与一次订单读请求有关的系统节点和两条因果方向：同步读路径，以及写入后的异步投影链路。

```mermaid
flowchart TD
  C["客户端"] -->|"同步请求 / deadline"| E["Envoy"]
  E -->|"上游 stream"| G["Go 订单 API"]
  G -->|"缓存读"| R["Redis / Valkey"]
  R -->|"命中返回"| G
  G -->|"未命中或受控回源（非本次模型）"| M["MySQL 订单真值"]
  M -->|"同事务写入"| O["Outbox"]
  O -.->|"事件发布器"| K["Kafka"]
  K -.->|"异步消费"| W["Go 投影 Worker"]
  W -.->|"维护投影"| R
```

图 D1 的研究问题是：一次 cache hit 的同步读请求经过哪些节点，等待又可能从哪里传播？实线表示同步请求/响应；虚线表示异步事件。C、E、G、R 是本次参与节点；M、O、K、W 保留为系统背景，其中 MySQL 只在未命中或受控回源时进入读路径，Outbox、Kafka 与投影 Worker 属于写入后的异步链路。图中没有任何一条虚线被当作本次同步请求的等待原因。

### 一条具体的跨层因果链

假设 Redis 中某个普通命令执行了 40 ms，同一实例的其他缓存请求先在主执行路径前排队：

1. Go API 的一次缓存调用迟迟不返回，goroutine 和连接占用时间变长；
2. Envoy 对应的上游 stream 因此更晚结束，worker 本地池里的槽位也更晚释放；
3. 后到的请求即使 CPU 空闲，也可能先等在池或 stream 上；
4. 等待累计到客户端 deadline 之后，客户端看到超时，但服务端工作未必已经停止。

观察这条链时，第一条信号可能是 Envoy 的 `upstream_rq_pending_active` 上升，也可能是 Go 侧 cache RTT 上升，或缓存实例的 SLOWLOG 出现执行耗时。**单个信号只是定位线索，不能单独证明根因。** 例如 pending 上升也可能来自下游整体变慢，而不是池容量本身不足。

反向的跨层影响同样存在：如果缓存超时被无条件当作 miss，回源流量会推高 MySQL 连接与锁等待，进一步延长 Go 请求占用，再反过来放大 Envoy 入口积压。Kafka lag 只能说明异步消费进度落后，可能影响投影新鲜度，不能替代同步连接池的证据。

### 参与边界与知识位置

| 节点 | 本课是否参与同步读 | 观察位置 | 说明 |
|---|---|---|---|
| 客户端 | 是 | deadline、成功/超时、响应耗时 | 只观测，不传播取消 |
| Envoy | 是 | worker 本地池、pending/active、overflow | 连接与 stream 容量 |
| Go 订单 API | 是 | cache RTT、fallback、goroutine/连接占用 | 本课不建模其内部调度 |
| Redis / Valkey | 是 | RTT、SLOWLOG、线程活动、命令统计 | 网络并行与命令执行边界 |
| MySQL 订单真值 | 否（仅回源风险） | 连接等待、业务真值 | 不在 L1 模型执行路径 |
| Outbox / Kafka / Worker | 否（异步） | lag、投影版本 | 不证明同步池等待 |

知识位置上，K01 是前置，K02 是本课新增，K03（锁、调度与连接争用）和 K04（背压、限额与丢弃）是下一站。一个可带回访的问题是：**如果提高入口槽后缓存 RTT 仍高、失败没有减少，瓶颈可能已经转移到了哪一层？** 这个问题在 W03、W04、W19、W21、W30 会反复出现。

<a id="mechanism"></a>
## 核心机制：连接池、执行边界与排队

本课只引入三个机制，但它们必须连成一条完整的因果链：

1. Envoy 的连接池是**带所有权的有限资源**，不是一张全局连接表；
2. 缓存的网络读写可以并行，但普通命令仍共享一条**串行执行边界**；
3. 排队与尾分位把前两者连接起来：**局部没有余量，端到端 p99 就可以先失控。**

### 机制一：连接池是带所有权的有限资源

#### 约束

如果所有网络连接共享一份全局可变状态，每个事件处理都可能需要跨 worker 协调。Envoy 的选择是把下游连接绑定到一个 worker，并让上游连接池在该 worker 内按目标 host、协议、优先级和连接选项等键匹配。这样正常 request/response 处理留在本线程，减少锁与跨线程交接；代价是**空闲资源不一定能在 worker 之间互换**。

请求需要的不是任意一条 TCP 连接，而是能分配这次请求的 **stream 容量**。HTTP/1.1 不使用 pipelining，一条上游连接同一时刻只承载一个活动请求；HTTP/2 可以复用一条连接，但同时受并发 stream、连接生命周期内总 stream 数、对端 SETTINGS 和 active request breaker 限制。若没有可用容量，请求要么等待，要么新建连接；等待队列还必须有上限，否则延迟、内存和超时都会增长。

图 D2 的研究问题是：为什么别的 worker 有空闲连接，当前请求仍可能分配不到？

```mermaid
flowchart TD
  A["下游连接 A"] -->|"生命周期绑定"| W1["worker 1"]
  B["下游连接 B"] -->|"生命周期绑定"| W2["worker 2"]
  W1 --> P1["host + pool key 的本地池"]
  W2 --> P2["同一 host/key 的另一份本地池"]
  P1 --> H1["HTTP/1.1 连接 x：1 槽，已占"]
  P1 --> H2["HTTP/2 连接 y：stream 余量 0"]
  P2 --> IDLE["另一连接：有余量"]
  P1 -.->|"检查"| CB["cluster / priority 共用 breaker"]
  P2 -.->|"检查"| CB
```

图 D2 的图例：实线是本地池的归属与容量；虚线是跨 worker 共享的 breaker 检查。H1 与 H2 是并排对照，不表示每个普通池同时拥有两种协议。worker 之间没有“借槽”箭头；池归属不等于 breaker 也是每 worker 一份。共享 breaker 是第二道独立约束，本地池有空位也不代表全局允许活动请求。

#### 对象与数据

| 对象（Envoy v1.40.2） | 所有者与重要数据 | 为什么这样设计 |
|---|---|---|
| `ClusterManagerImpl::ThreadLocalClusterManagerImpl` | worker 本地；`host_http_conn_pool_map_` 及每 host 的池容器与键 | 避免每请求竞争全局池；不同 worker 或不同 pool key 的空闲资源不互换 |
| `ConnPoolImplBase` | 本地池；`ready_clients_`、`busy_clients_`（含 draining）、`connecting_clients_`；pending 所有权列表与非 owning policy queue | 按连接可用性组织对象，避免每次扫描全部连接；排队所有权与选择策略分开 |
| `ActiveClient` / HTTP `ActiveClient` | 池管理连接对象；HTTP 层持有 `codec_client_`；`remaining_streams_`、并发限制、活动 stream 数 | 同时约束连接生命周期与同刻复用；可用槽取二者的较小值 |
| cluster resource manager | 同 cluster/priority 跨线程共享的资源统计与限额 | 本地池有空槽不代表全局还允许活动请求；并发计数最终一致，近边界可能有竞态 |

#### 正常执行

`HttpConnPoolImplBase::newStream` 进入 `newStreamImpl`。若 ready 列表非空，选择连接并调用 `attachStreamToClient`；只有 active request breaker 允许时，才扣可用容量、增加活动计数并回调 `onPoolReady`。池可以顺带预连接。没有 ready client 时，先检查 pending breaker，允许才创建 pending stream 并尝试建立连接。已有连接释放 stream 或新连接 ready 时，`onUpstreamReady` 按 pending policy 取候选，再尝试 attach；`onStreamClosed` 释放活动请求资源，按当前容量恢复 Ready 或结束 Draining。H1 响应完成后由 stream wrapper 推迟 attach，避免“响应结束”和“连接关闭”的竞态。

图 D3 的研究问题是：一次请求在什么条件下进入 ready、pending 或 overflow？

```mermaid
flowchart TD
  N["newStreamImpl"] --> Q{"有 ready client？"}
  Q -->|"是"| A["attachStreamToClient"]
  Q -->|"否"| P{"pending breaker 允许？"}
  P -->|"否"| F["Overflow / pending"]
  P -->|"是"| W["创建 pending stream / 尝试建连"]
  W -->|"建连失败或 load shed"| X["取消 pending / failure"]
  W -->|"连接建立或 stream 释放"| O["onUpstreamReady"]
  O --> A
  A --> B{"active breaker 允许？"}
  B -->|"否"| J["Overflow / active"]
  B -->|"是"| R["扣容量 / onPoolReady / active request"]
  R --> S["onStreamClosed"]
  S -->|"可再用且有 pending"| O
  S -->|"可再用且无 pending"| ID["保留 Ready"]
  S -->|"draining 且无活动"| Z["关闭连接"]
```

右侧状态语义：Connecting → Ready → Busy → Ready；Busy/Ready 都可进入 Draining。H2 对端下调 SETTINGS 时，余量会变化；H1 在响应完成后延迟复用。图未画 preconnect、early data、取消以及其他协议的全部路径，不是完整 Envoy 状态机。

#### 异常与传播

- pending breaker 拒绝时立即走 pending overflow；
- 即使已有 ready client，也可能被 active request breaker 拒绝，产生 active overflow；
- 连接创建受 connection breaker 限制；实现中存在“没有连接时避免 pending 永远卡住”的例外，因此**连接上限事件不必然等于请求拒绝**；
- 建连失败或 load shed 会取消 pending 并回调失败；
- H2 对端下调 SETTINGS 时，不取消已经存在的 stream 来硬凑新上限，而是记录容量债务、限制随后的分配；活动数下降后恢复余量。

#### 取舍与验证

H1 的理想槽容量约为“连接槽数 ÷ 占用时长”。增加连接或使用 H2 能减少入口池等待，却可能更早把负载压到 Go、缓存或数据库。可查的同 cluster/priority/host/worker 信号包括 `upstream_rq_pending_active`、`upstream_rq_active`、`upstream_cx_active`；active/pending overflow 是计数器增量，access log 的响应 flags（如 UO）、响应码和耗时需要配合判断。

一个 pending gauge 不直接等于等待时长；统计聚合可能掩盖局部 worker 的不均衡。v1.40.2 所读测试的断言说明：active overflow 默认不再混记到 pending overflow（E08）；旧版 v1.39.6 也有同名 runtime flag（E09）。**不能把版本号当运行配置，也不能只凭同名指标比较两个部署。**

### 机制二：并行网络读写，不等于并行修改数据库状态

#### 约束与设计推导

普通命令共享数据集、事务和命令可见性边界。完全并行执行需要明确冲突、原子性和同步策略；只把网络读、解析与回写抽离，可以提高 I/O 容量，同时保留普通命令在主线程上的执行语义。Redis 与 Valkey 都采用这种分离，但用不同的任务与所有权协议实现，不能用同一组符号代替。

#### Redis 8.12.1：客户端的运行所有权在 I/O 线程和主线程间交接

| 对象 | 职责与状态 |
|---|---|
| `client` | `conn`、`querybuf`、`qb_pos`、`argv`、`pending_cmds`、`current_pending_cmd` 保存连接、输入和解析进度；`tid` 是分配线程，`running_tid` 是当前处理者；`io_flags` 标记读写与 pending 状态 |
| `IOThread` | `el`、本线程 clients、等待交接列表与 processing list；通知器、mutex 协调批量交接 |
| 主线程 | 普通命令执行与业务数据集；既处理不适合移交的客户端，也处理 worker 返回的客户端 |

I/O 线程读数据，`processInputBuffer` 可以提前解析若干命令；遇到可执行命令时设置 `CLIENT_IO_PENDING_COMMAND`，调用 `enqueuePendingClientsToMainThread`：先禁用该客户端的 I/O 读写、从本地客户端列表移除，再追加到待返回列表。批量发送通过锁、list join 和通知器移交。主线程在 `processClientsFromIOThread` 接收、校验禁用状态、更新 `running_tid`，把命令待执行标志转入主线程语义，调用 `processPendingCommandAndInputBuffer` → `processCommandAndResetClient` → `processCommand`，最终普通命令主体由 `call` 调用 `c->cmd->proc(c)`。之后响应可交回 I/O 线程处理；按客户端类型/状态，一些客户端必须留在主线程。

图 D4 的研究问题是：Redis 中一个客户端从被 I/O 线程读取，到普通命令被执行，运行权限在何时发生交接？

```mermaid
flowchart TD
  I["IOThread：读 / processInputBuffer"] -->|"完整待执行命令"| P["CLIENT_IO_PENDING_COMMAND"]
  P -.->|"禁用读写 / 摘除本地 list"| H["enqueuePendingClientsToMainThread"]
  H -.->|"mutex + list join + notifier"| M["主线程 processClientsFromIOThread"]
  M -.->|"running_tid = main"| C["processPendingCommandAndInputBuffer"]
  C --> R["processCommandAndResetClient / call"]
  R --> E["普通命令 / 数据集"]
  E -.->|"响应交接，资格判断"| I
  M -->|"错误或必须留 main"| F["主线程处理或清理"]
```

图 D4 中，虚线表示运行所有权与处理线程的交接（含 `running_tid` 变化和响应返回）；实线表示同一执行线程内的调用。交接按发送方/接收方顺序发生：I/O 线程先禁用该 client 的读写并把它移出本地列表，主线程随后在 `processClientsFromIOThread` 中设置 `running_tid = main`。client 的解析队列不是整个数据库的统一命令队列；残缺命令继续接收，错误与关闭走清理路径。两者不能同时在两个线程读写同一个 client。

异常路径包括：协议不完整时需要等待输入；读取/解析错误或关闭走清理；阻塞、pubsub 等客户端类型按实际筛选逻辑保留在主线程；已有 I/O 在途时不能重复读取。

#### Valkey 9.2.1：共享 I/O 任务队列与完成队列

| 对象 | 职责与状态 |
|---|---|
| `client` | 连接、查询缓冲、命令状态；`io_read_state` / `io_write_state`（IDLE、PENDING_IO、COMPLETED_IO）区分访问阶段 |
| `io_shared_inbox`、`io_shared_outbox` | 按 job priority 的 SPMC 任务队列与 MPSC 结果队列；`io_private_inbox` 用于指定线程任务 |
| 主线程 | 选择 offload、消费完成消息、调度普通命令与继续传输；回调和 batch 都不是普通命令多线程执行 |

`trySendReadToIOThreads` 检查 active I/O threads、client eligibility 与读写状态，设置 PENDING_IO，延迟 transport 状态更新，将读 job 投递给共享 inbox。worker 的 `ioThreadReadQueryFromClient` 读、按标志解析并准备命令，设置 COMPLETED_IO，经 `sendToMainThread` 发回结果。主线程 `handleReadJobs` → `processClientIOReadsDone` 转回 IDLE，处理读取/解析结果，把完整命令交入 batch（或立即调用 `processPendingCommandAndInputBuffer`）；`processClientsCommandsBatch` 以及其后待处理输入都在主线程路径推进。普通命令在 `call` 内执行 `c->cmd->proc(c)`。

图 D5 的研究问题是：Valkey 的 I/O offload 为什么没有把普通命令变成多线程执行？

```mermaid
flowchart TD
  M["main: trySendReadToIOThreads"] -->|"资格 / PENDING_IO"| Q["SPMC inbox"]
  Q --> W1["worker A：read / parse"]
  Q --> W2["worker B：read / parse"]
  W1 -->|"COMPLETED_IO"| O["MPSC outbox"]
  W2 -->|"COMPLETED_IO"| O
  O --> H["main: handleReadJobs"]
  H -->|"processClientIOReadsDone / IDLE"| B["batch 或立即处理"]
  B --> C["main：普通命令 call"]
  C --> T["数据集 / 回写调度"]
  M -->|"不适用或 inbox 满"| F["main 直接读"]
  H -->|"读取/解析错误或未完整"| X["清理或继续等待"]
```

图 D5 的图例：worker 完成网络读取与解析，不等于命令执行完成；主线程收回结果后才进入普通命令执行。已有 I/O 在途时不能重复读；inbox 满会回退主线程读取；outbox 满时 worker 可暂存结果再发送。私有 inbox 与 priority 队列是补充路径，不改变“执行仍在主线程”的结论。

#### 异常与反例

一个耗时较长的普通命令形成主执行路径的 head-of-line delay。其他客户端的命令即使已经完成解析，也要等前面的命令结束；随后 Go 请求与 Envoy stream 更久才释放。这才是“网络线程再多也可能不改善尾延迟”的具体机制。

但不要把这条结论扩大成“任何命令从进入到返回都完全禁止处理其他事件”：

- `BLPOP` 等命令在没有可用元素时注册阻塞条件并让出主线程，等待时间不能等价于占用主线程执行时间；
- 脚本存在超时保护/让出事件处理等特殊路径；
- 后台任务、复制、持久化不能被“普通命令串行模型”概括。

因此，慢命令、等待型阻塞、网络 RTT、主线程外调度延迟必须分别识别。SLOWLOG 没有记录也不能排除等待；`blocked_clients` 统计的是等待条件的客户端，不是普通命令队列。

#### 固定版本差异

- Redis 8.10.0 / 8.12.1 的 `io-threads` 默认都是 1，启动时固定；固定 8.12.1 中 `io-threads-client-types` 默认为 all，但需要 I/O workers 真正存在，且还受客户端资格约束（这是 8.12.1 的行为，不据此判断首次引入版本）；[8.12.1 发布记录](https://github.com/redis/redis/releases/tag/8.12.1)所述 TLS 且超过 1024 连接的握手修复是特定条件，不推导普遍吞吐收益。
- Valkey 8.1.0 默认 1 且不可动态修改；9.2.1 默认仍为 1，但提供可配置更新与 `updateIOThreads` 路径；[9.2.1 发布记录](https://github.com/valkey-io/valkey/releases/tag/9.2.1)与 [PR #5366](https://github.com/valkey-io/valkey/pull/5366) 记录缩减线程时的重复 unlock 修复；[9.1.0 RC1](https://github.com/valkey-io/valkey/releases/tag/9.1.0-rc1) 记录 active I/O thread usage 指标，[9.1.0](https://github.com/valkey-io/valkey/releases/tag/9.1.0) 是该系列首个稳定版。
- 做线程数 A/B 时优先静态启动两个条件，避免动态缩减/唤醒本身成为额外变量。

#### 取舍与验证

增加 I/O 线程只改善 I/O 等待所在的瓶颈。交接、锁/队列、唤醒、cache line 竞争都有成本，还可能把压力移到串行执行端。可观察的信号包括端到端 cache RTT、每线程 CPU、`INFO CPU` / `COMMANDSTATS` 的区间增量、SLOWLOG、Valkey active time。

指标口径必须说清：

- SLOWLOG 计量命令执行范围内的耗时，不是从客户端发出到收到回复，也不是纯 CPU 时间；命令可能还没进入计时区间就已经等了很久。
- 普通命令队列不能用 `blocked_clients` 替代。
- Valkey active time 不是 CPU busy-wait 时间，也不是普通命令队列长度。
- 若 SLOWLOG 未增加，不能据此排除排队等待。

### 机制三：排队、余量与尾分位

#### 从服务率推导排队

请求必须先获得槽，再完成 I/O，再执行普通命令，最后返回；每一层的到达率与释放率决定积压。

先看理想均匀到达的单变量例子：

- 单条 I/O 道服务一次需要 4 ms，容量是 250/s；
- 执行道每个命令 2 ms，容量是 500/s；
- 若请求以 500/s 到达，在一个 I/O 道上平均每 2 ms 到一个、每 4 ms 才走一个，积压不断上升；
- 若四条 I/O 道释放了该限制，执行道在 500/s 恰好没有长期余量；
- 第 12 个命令花 40 ms，比正常多 38 ms，此后即使每条命令恢复 2 ms，后续命令也要等前面尚未清掉的工作。

图 D6 的研究问题是：为什么增加槽或 I/O 并行度之后，瓶颈会转移而不是消失？

```mermaid
flowchart LR
  A["均匀到达"] --> P["池等候 / 上限 24"]
  P -->|"取得槽"| I["网络等候 / I/O 道 4 ms"]
  I --> X["执行等候 / 单道 2 ms 或慢命令"]
  X --> R["返回 1 ms"]
  R -->|"释放槽"| P
```

图 D6 中每个阶段都有“等待队列”和“正在服务”两个对象；池满时从独立出口拒绝；客户端 deadline 是覆盖全链的观测轴，不是回收槽的动作。返回释放的是池槽，不是请求循环重试。D 场景中 #12 增加 38 ms，#13 执行等待 38 ms，端到端 45 ms。

#### 为什么 CPU 没满也会排队

假设机器有八个逻辑核，只有一个核 100% 忙、其他核空闲，按总逻辑核归一的理想 CPU 是 12.5%。现实中 worker 偏斜、CPU affinity、容器 quota/throttling、调度、锁和网络等待会使局部服务率继续下降。**不能从模型的毫秒和槽数反推真实 CPU 使用率。**

稳定、同一边界、口径一致的系统可以用 Little 定律 `L = λW` 分析长期平均在途数与平均等待；本课是有限发压、有拒绝和超时，不能从瞬时峰值或长期均值反推 p99。

#### 反证：漂亮曲线不等于改善

至少有三类反例：

1. 提高连接数后第一道等待消失，但缓存变慢、成功率没有恢复，说明瓶颈可能已经转移；
2. 增加 I/O 道后执行峰值和尾延迟不变，说明串行慢命令没有被解决；
3. 成功 p99 下降，失败数反而增加，因为更慢的请求被排除出了成功样本的分母。

第三种最容易被误读。后端应以业务成功、超时、拒绝、吞吐和延迟联合判定，不能为一条漂亮曲线牺牲实际结果。

<a id="workbench"></a>
## 机制工作台：144 组确定性对照

本节使用课程冻结的 L1 模型。模型文件在 [02A 冻结模型](../../samples/v2/week-02/02a-source/model.js)。预测、步进、播放、复位、暂存对照和复习卡导出由逐字节固定的 [02A 原交互课件](../../samples/v2/week-02/02a.html) 保留；课件依赖与摘要见 [交互课件说明](interactive-dependencies.md) 和 [SHA256SUMS](SHA256SUMS)。Markdown 正文保留可读说明，不内嵌或重建控件。

### 模型口径

- 每轮 100 条请求，从 `t=0` 按 100 / 200 / 250 / 500 条每秒均匀到达（间隔 10 / 5 / 4 / 2 ms）。
- cache hit；抽象 H1 池槽 1 / 2 / 8 / 32；FIFO 等待最多 24 条，满即拒绝。
- 请求获得槽后，直到回复结束才释放；I/O 并行 1 / 2 / 4 道，各 4 ms；单执行道，普通命令 2 ms，仅第 12 条 40 ms，或全部 6 ms；返回 1 ms。
- 每毫秒先释放已完成工作，再处理到达/分配；出现同刻首次等待时上游优先。
- 客户端 deadline 60 ms；完成且耗时不超过 60 ms 记为成功；到截止尚未完成或之后才收到都记超时。无取消传播、提前释放和重试。
- 每步满足：已到达 = 成功 + 超时 + 拒绝 + 未终结（尚未截止的在途）；最终 100 条全部终结。响应完成数包含迟到响应，与成功数不同；超时后模型内部工作仍可能在途。
- p99 只取按时成功样本，nearest rank，升序第 `ceil(n × 0.99)` 项；无样本显示“无样本”而不是 0；拒绝、超时不参与分位数。
- 各队列峰值取各自历史最大，**不能相加**；request-13 的等待按阶段记录，未观察到的阶段或拒绝显示 `—`，只显示当前步之前已知值。

参数空间是 4 种到达率 × 4 种槽数 × 3 种 I/O 道数 × 3 种命令耗时模式 = **144 组**。依据课程的[模型口径与回归记录](../../docs/v2/02a/validation.md)，这些组合覆盖计数守恒、资源容量、排空和独立 p99 重算；T11 在隔离 Chromium 中逐组执行了原课件的 144 组 UI 参数组合。这是 L1 教学模型验收，不等于执行真实组件或取得生产性能证据。

### 假设

在本模型中，池槽从请求获得到回复结束都被占用，因此下游占用时间会反过来决定上游池是否排队。100/s、1 槽、全 6 ms 命令时，单请求约占用 11 ms（4 ms I/O + 6 ms 命令 + 1 ms 返回），超过 10 ms 到达间隔，所以第 2 条请求先等在池；同一配置改成全 2 ms 命令时占用约 7 ms（4+2+1），第 2 条到达时槽已释放，不出现池等待。首个等待位置由下游占用与到达间隔共同决定，不能笼统断言“首个等待不是池”。只改变真正限制该场景服务率的阶段，才移动首个等待并改善尾延迟；若慢命令占住执行道，增加上游 I/O 道不应改变结果。

### 预测

在继续读之前，先写下一个预测：

> 同样 500/s、32 槽，C 场景只有 1 道 I/O，D 场景有 4 道 I/O 且第 12 条为 40 ms。把 C 的 I/O 改为 4，与把 D 的 I/O 从 4 改为 2，哪一个更可能改善尾延迟？先写下“首个等待位置”和“改动后的结果”。

> 我的预测：
>
> …

### 九组参考场景

| 条件 | 到达率·槽·I/O·命令 | 首个等待 | 成功/超时/拒绝 | 成功 p99（ms） | 峰值 pool/io/exec（条） | #13 各阶段等待/总耗时（ms） | 排空 t（ms） |
|---|---|---|---:|---:|---|---|---:|
| A | 100/s · 8 · 1 · 全 2 ms | 无 | 100/0/0 | 7 | 0/0/0 | 0/0/0/7 | 997 |
| B | 200/s · 1 · 1 · 全 2 ms | 池 | 27/68/5 | 59 | 24/0/0 | 24/0/0/31 | 665 |
| C | 500/s · 32 · 1 · 全 2 ms | I/O | 27/73/0 | 59 | 20/31/0 | 0/24/0/31 | 403 |
| D | 500/s · 32 · 4 · #12 40 ms | 执行 | 100/0/0 | 45 | 0/0/19 | 0/0/38/45 | 243 |
| A@200 | 200/s · 8 · 1 · 全 2 ms | 无 | 100/0/0 | 7 | 0/0/0 | 0/0/0/7 | 502 |
| C/io4 | 500/s · 32 · 4 · 全 2 ms | 无 | 100/0/0 | 7 | 0/0/0 | 0/0/0/7 | 205 |
| D/无慢 | 500/s · 32 · 4 · 全 2 ms | 无 | 100/0/0 | 7 | 0/0/0 | 0/0/0/7 | 205 |
| D/io2 | 500/s · 32 · 2 · #12 40 ms | 执行 | 100/0/0 | 45 | 0/0/19 | 0/0/38/45 | 243 |
| B/慢 | 200/s · 1 · 1 · #12 40 ms | 池 | 11/79/10 | 27 | 24/0/0 | 62/0/0/69 | 668 |

所有数值均为 L1 确定性教学模拟，不是实测。

### 引导步骤

1. **A 调到 200/s，再只把 8 槽改成 1 槽得到 B。** 这同时改变了到达率与槽数，不能直接把差异全部归因于槽。正确做法是先比较 A@200 → B：只改槽数。B 的首个等待在池，池峰值 24，最终 5 条拒绝、68 条超时、27 条成功，成功 p99 59 ms，排空 665 ms。
2. **C 只把 I/O 从 1 改成 4。** C 的首个等待在 I/O，I/O 峰值 31，#13 在 I/O 前等 24 ms；改为 4 道后，100 条全部按时成功，p99 7 ms，排空 205 ms。这个对照只改 I/O 道数，能支持“I/O 是此场景的首个限制”。
3. **D 先比较有慢命令与无慢命令。** D 的 #12 执行 40 ms，#13 在执行前等 38 ms，端到端 45 ms，执行峰值 19；D/无慢的 p99 7 ms。再把 I/O 从 4 降到 2，结果仍与 D 相同（p99 45 ms、执行峰值 19、#13 38/45）。在这组条件下，增加或减少 I/O 道没有改变串行执行瓶颈。
4. **反例 B → B/慢。** 成功样本从 27 降到 11，超时从 68 升到 79，拒绝从 5 升到 10，失败总数从 73 升到 89；成功 p99 却从 59 ms 降到 27 ms。原因是更慢或失败的请求不再进入成功样本。**这不是优化。**

### 观察与解释

- 为什么 B 的池等待会满：H1 槽直到回复结束才释放，下游越慢，占用越久；等待上限 24 条，满即拒绝。
- 为什么 C 增加 I/O 有效：C 的首个限制是单道 I/O 的 4 ms 服务率，4 道把该限制移开。
- 为什么 D 加 I/O 无效：慢命令占住单执行道，后续命令即使已完成 I/O 也只能等执行位。
- 为什么 p99 会“变好”：p99 只统计按时成功样本。失败分母变化时，单看 p99 会误导。

### 自由探索与复位

原交互课件保留四个基础预设、五个额外对照场景（共九组）、全部 144 组参数、逐步/播放/停止/复位、暂存与多变量比较、全请求表和 request-13 账簿。场景或参数变更复位当前运行并清除预测，但保留已暂存的对照；普通复位保留参数、预测与暂存状态。页面隐藏时停止计时器。比较多个同时变化的参数时，不能单独归因。T11 已在固定原页实测这些行为；Markdown 不另提供一套可能分叉的控件实现。

模型不能证明真实 CPU、网络抖动、TLS、建连、线程调度、磁盘、脚本中断或生产 p99；它只证明在定义的离散模型里，单变量变化与排队结果的关系。

<a id="implementation"></a>
## 实现解剖与固定版本证据

上一节解释了机制，这一节回答“真实项目里由谁实现、凭什么相信”。所有源码主张固定到 tag 与 commit；下表的状态是研究索引，不是实验 run_id。

### 固定版本

| 组件 | tag | 精确 commit | 发布 UTC | 本课用途 |
|---|---|---|---|---|
| Envoy | [v1.40.2](https://github.com/envoyproxy/envoy/releases/tag/v1.40.2) | `b2d89e0ae53916f28770771fbdd49c5c99c5c5a2` | 2026-10-27 | 主实现 |
| Envoy（旧版对照） | [v1.39.6](https://github.com/envoyproxy/envoy/releases/tag/v1.39.6) | `aacd0340210b536e99ec44ebe59ab9d16b259552` | 2026-10-27 | runtime flag 对照 |
| Redis | [8.12.1](https://github.com/redis/redis/releases/tag/8.12.1) | `ee35d3c2accbd98d304b2720cca576ea4ec88f9f` | 2026-12-04 | 主实现 |
| Redis（旧版对照） | [8.10.0](https://github.com/redis/redis/releases/tag/8.10.0) | `5279a8d44818a5ca51e9abb91a9b8ce481d3c88b` | 2026-07-29 | 默认值对照 |
| Valkey | [9.2.1](https://github.com/valkey-io/valkey/releases/tag/9.2.1) | `d1a551720f5feb1a2ff5b9a7b5e22520ae77eeef` | 2026-11-26 | 主实现 |
| Valkey（旧版对照） | [8.1.0](https://github.com/valkey-io/valkey/releases/tag/8.1.0) | `67c8683792fc9ab7e295f833478eca180c5e4691` | 2025-03-31 | 不可动态改线程数对照 |

版本研究日 2026-12-05（北京时间）。tag 解析与 GitHub 提交 API 双重核对 SHA；固定 SHA 的原始文件、所列行和测试断言均已阅读。发布 API 确认这六个版本都不是 draft/prerelease。日期是发布 UTC 日期，不声称它们是当前全线最新版本。

### Envoy：对象、分支与证据

| ID | 主张与适用条件 | 固定锚点 | 状态与边界 |
|---|---|---|---|
| E01 | 下游连接绑定 worker；worker 各有池；H1/H2 复用差异 | [线程模型 L36–47](https://github.com/envoyproxy/envoy/blob/b2d89e0ae53916f28770771fbdd49c5c99c5c5a2/docs/root/intro/arch_overview/intro/threading_model.rst#L36-L47)；[连接池 L14–35](https://github.com/envoyproxy/envoy/blob/b2d89e0ae53916f28770771fbdd49c5c99c5c5a2/docs/root/intro/arch_overview/upstream/connection_pooling.rst#L14-L35)；[worker 本地池 L142–143](https://github.com/envoyproxy/envoy/blob/b2d89e0ae53916f28770771fbdd49c5c99c5c5a2/docs/root/intro/arch_overview/upstream/connection_pooling.rst#L142-L143) | 文档确认；每 worker 容量，非全局均分 |
| E02 | `ThreadLocalClusterManagerImpl` 持有 `host_http_conn_pool_map_`；池按 host、priority、协议、socket options 等键分组 | [池容器 L795–817](https://github.com/envoyproxy/envoy/blob/b2d89e0ae53916f28770771fbdd49c5c99c5c5a2/source/common/upstream/cluster_manager_impl.h#L795-L817)；[键与创建 L2146–2218](https://github.com/envoyproxy/envoy/blob/b2d89e0ae53916f28770771fbdd49c5c99c5c5a2/source/common/upstream/cluster_manager_impl.cc#L2146-L2218) | 源码确认；图 D2 不画借槽 |
| E03 | `ActiveClient` 可用容量；池的 ready/busy/connecting 与 pending 所有权、非 owning policy queue | [可用容量 L35–73](https://github.com/envoyproxy/envoy/blob/b2d89e0ae53916f28770771fbdd49c5c99c5c5a2/source/common/conn_pool/conn_pool_base.h#L35-L73)；[列表与策略 L341–414](https://github.com/envoyproxy/envoy/blob/b2d89e0ae53916f28770771fbdd49c5c99c5c5a2/source/common/conn_pool/conn_pool_base.h#L341-L414) | 源码确认；活动 stream 与 TCP 数分开 |
| E04 | `newStreamImpl`：ready 直接 attach；无 ready 检查 pending、尝试建连；失败或 load shed 取消；connection breaker 有例外 | [HTTP 入口 L50–105](https://github.com/envoyproxy/envoy/blob/b2d89e0ae53916f28770771fbdd49c5c99c5c5a2/source/common/http/conn_pool_base.cc#L50-L105)；[建连 L253–297](https://github.com/envoyproxy/envoy/blob/b2d89e0ae53916f28770771fbdd49c5c99c5c5a2/source/common/conn_pool/conn_pool_base.cc#L253-L297)；[newStreamImpl L399–462](https://github.com/envoyproxy/envoy/blob/b2d89e0ae53916f28770771fbdd49c5c99c5c5a2/source/common/conn_pool/conn_pool_base.cc#L399-L462) | 源码确认；连接限制不必然拒绝请求 |
| E05 | `attachStreamToClient` 检查 active breaker 并扣容量；`onStreamClosed` 释放；`onUpstreamReady` 消费队首策略 | [attach L300–348](https://github.com/envoyproxy/envoy/blob/b2d89e0ae53916f28770771fbdd49c5c99c5c5a2/source/common/conn_pool/conn_pool_base.cc#L300-L348)；[关闭/恢复 L350–397](https://github.com/envoyproxy/envoy/blob/b2d89e0ae53916f28770771fbdd49c5c99c5c5a2/source/common/conn_pool/conn_pool_base.cc#L350-L397)；[onUpstreamReady L474–495](https://github.com/envoyproxy/envoy/blob/b2d89e0ae53916f28770771fbdd49c5c99c5c5a2/source/common/conn_pool/conn_pool_base.cc#L474-L495) | 源码确认；已 ready 不等于已准入 |
| E06 | H1 一槽且延迟复用；H2 初始并发与最大请求数；SETTINGS 更新容量与债务 | [H1 L40–45](https://github.com/envoyproxy/envoy/blob/b2d89e0ae53916f28770771fbdd49c5c99c5c5a2/source/common/http/http1/conn_pool.cc#L40-L45)；[H1 limit 1 L82–86](https://github.com/envoyproxy/envoy/blob/b2d89e0ae53916f28770771fbdd49c5c99c5c5a2/source/common/http/http1/conn_pool.cc#L82-L86)；[H2 容量 L17–51](https://github.com/envoyproxy/envoy/blob/b2d89e0ae53916f28770771fbdd49c5c99c5c5a2/source/common/http/http2/conn_pool.cc#L17-L51)；[SETTINGS L130–155](https://github.com/envoyproxy/envoy/blob/b2d89e0ae53916f28770771fbdd49c5c99c5c5a2/source/common/http/conn_pool_base.cc#L130-L155) | 源码确认；H2 stream 余量不能由 cx_active 推出 |
| E07 | breaker 按 cluster/priority 跨线程最终一致；overflow 转 reset；router Overflow 设置 UO | [共享限额 L60–79](https://github.com/envoyproxy/envoy/blob/b2d89e0ae53916f28770771fbdd49c5c99c5c5a2/docs/root/intro/arch_overview/upstream/circuit_breaking.rst#L60-L79)；[overflow 转 reset L626–649](https://github.com/envoyproxy/envoy/blob/b2d89e0ae53916f28770771fbdd49c5c99c5c5a2/source/common/router/upstream_request.cc#L626-L649)；[UO L1815–1820](https://github.com/envoyproxy/envoy/blob/b2d89e0ae53916f28770771fbdd49c5c99c5c5a2/source/common/router/router.cc#L1815-L1820) | 文档/源码确认；gauge 是瞬时值，counter 看增量 |
| E08 | active overflow 默认不再混记到 pending overflow；legacy 与 default 断言并存 | [测试 L918–959](https://github.com/envoyproxy/envoy/blob/b2d89e0ae53916f28770771fbdd49c5c99c5c5a2/test/common/conn_pool/conn_pool_base_test.cc#L918-L959) | 读测试；未运行上游测试，部署 flag 需现场核实 |
| E09 | v1.39.6 也缓存同名 runtime flag；1.40.2 依 flag 分流 | [旧 flag L54–70](https://github.com/envoyproxy/envoy/blob/aacd0340210b536e99ec44ebe59ab9d16b259552/source/common/conn_pool/conn_pool_base.cc#L54-L70)；[新 flag L72–84](https://github.com/envoyproxy/envoy/blob/b2d89e0ae53916f28770771fbdd49c5c99c5c5a2/source/common/conn_pool/conn_pool_base.cc#L72-L84) | 源码确认；不以版本号推断运行配置 |

### Redis：对象、交接与证据

| ID | 主张与适用条件 | 固定锚点 | 状态与边界 |
|---|---|---|---|
| RE01 | `client` 的 `tid` / `running_tid`、`io_flags`、解析缓存；`IOThread` 的列表与事件循环 | [client L1580–1609](https://github.com/redis/redis/blob/ee35d3c2accbd98d304b2720cca576ea4ec88f9f/src/server.h#L1580-L1609)；[IOThread L1799–1816](https://github.com/redis/redis/blob/ee35d3c2accbd98d304b2720cca576ea4ec88f9f/src/server.h#L1799-L1816) | 源码确认；运行权限交接 |
| RE02 | `processInputBuffer` 设置 `CLIENT_IO_PENDING_COMMAND`；`enqueuePendingClientsToMainThread` 禁用读写、摘除 list、批量转移 | [解析 L3827–4005](https://github.com/redis/redis/blob/ee35d3c2accbd98d304b2720cca576ea4ec88f9f/src/networking.c#L3827-L4005)；[移交 L116–145](https://github.com/redis/redis/blob/ee35d3c2accbd98d304b2720cca576ea4ec88f9f/src/iothread.c#L116-L145) | 源码确认；I/O 已读取不等于已执行 |
| RE03 | 主线程接收、校验、`running_tid` 更新、错误/关闭；响应返回 I/O 线程 | [接收/返回 L628–745](https://github.com/redis/redis/blob/ee35d3c2accbd98d304b2720cca576ea4ec88f9f/src/iothread.c#L628-L745) | 源码确认；观察 RTT/线程活动，不是直接队列 gauge |
| RE04 | `processPendingCommandAndInputBuffer` → `processCommandAndResetClient` → `processCommand`；`call` 执行 `proc` | [处理入口 L3687–3742](https://github.com/redis/redis/blob/ee35d3c2accbd98d304b2720cca576ea4ec88f9f/src/networking.c#L3687-L3742)；[call L4222–4393](https://github.com/redis/redis/blob/ee35d3c2accbd98d304b2720cca576ea4ec88f9f/src/server.c#L4222-L4393) | 源码确认；执行时长不等于整体 RTT |
| RE05 | 客户端类型及 blocked/pubsub 等资格限制，部分客户端保留主线程 | [资格 L285–313](https://github.com/redis/redis/blob/ee35d3c2accbd98d304b2720cca576ea4ec88f9f/src/iothread.c#L285-L313)；[返回控制 L700–737](https://github.com/redis/redis/blob/ee35d3c2accbd98d304b2720cca576ea4ec88f9f/src/iothread.c#L700-L737) | 源码确认；不可假定所有连接都 offload |
| RE06 | `BLPOP` 无元素时 `blockForKeys` 注册等待，`blockClient` / `unblockClient`；不是一直占用执行 | [BLPOP L1306–1381](https://github.com/redis/redis/blob/ee35d3c2accbd98d304b2720cca576ea4ec88f9f/src/t_list.c#L1306-L1381)；[block L74–108](https://github.com/redis/redis/blob/ee35d3c2accbd98d304b2720cca576ea4ec88f9f/src/blocked.c#L74-L108)；[blockForKeys L400–450](https://github.com/redis/redis/blob/ee35d3c2accbd98d304b2720cca576ea4ec88f9f/src/blocked.c#L400-L450)；[unblockClient L185–218](https://github.com/redis/redis/blob/ee35d3c2accbd98d304b2720cca576ea4ec88f9f/src/blocked.c#L185-L218) | 源码确认；`blocked_clients` 不是普通命令积压 |
| RE07 | SLOWLOG 阈值、长度与执行计时；存在 off-CPU 与 CPU 估计测试 | [call 计时 L4321–4393](https://github.com/redis/redis/blob/ee35d3c2accbd98d304b2720cca576ea4ec88f9f/src/server.c#L4321-L4393)；[阈值/长度 L9–35](https://github.com/redis/redis/blob/ee35d3c2accbd98d304b2720cca576ea4ec88f9f/tests/unit/slowlog.tcl#L9-L35)；[off-CPU/CPU 估计 L67–108](https://github.com/redis/redis/blob/ee35d3c2accbd98d304b2720cca576ea4ec88f9f/tests/unit/slowlog.tcl#L67-L108) | 源码/读测试；未运行测试；不含执行前等待与客户端 I/O |
| RE08 | 普通命令模型边界：命令主体、blocked 特殊计时与阻塞状态；不概括后台工作与全部脚本路径 | [call L4222–4393](https://github.com/redis/redis/blob/ee35d3c2accbd98d304b2720cca576ea4ec88f9f/src/server.c#L4222-L4393)；[block L74–108](https://github.com/redis/redis/blob/ee35d3c2accbd98d304b2720cca576ea4ec88f9f/src/blocked.c#L74-L108) | 源码确认；L1 不模拟完整脚本/后台任务 |
| RE09 | 两版 `io-threads` 默认 1、启动固定；8.12.1 `io-threads-client-types` 默认 all；TLS 修复有特定条件 | [旧默认 L3393–3399](https://github.com/redis/redis/blob/5279a8d44818a5ca51e9abb91a9b8ce481d3c88b/src/config.c#L3393-L3399)；[新配置 L4302–4315](https://github.com/redis/redis/blob/ee35d3c2accbd98d304b2720cca576ea4ec88f9f/src/config.c#L4302-L4315) | 源码/发布确认；不声称 TLS 修复适用于无 TLS |

### Valkey：对象、任务协议与证据

| ID | 主张与适用条件 | 固定锚点 | 状态与边界 |
|---|---|---|---|
| V01 | `io_read_state` / `io_write_state` 枚举；SPMC 共享 inbox、MPSC outbox、私有 inbox、job priority | [枚举 L1198–1203](https://github.com/valkey-io/valkey/blob/d1a551720f5feb1a2ff5b9a7b5e22520ae77eeef/src/server.h#L1198-L1203)；[队列 L25–49](https://github.com/valkey-io/valkey/blob/d1a551720f5feb1a2ff5b9a7b5e22520ae77eeef/src/io_threads.c#L25-L49) | 源码确认；不沿用 Redis 的 client-list 协议 |
| V02 | `trySendReadToIOThreads` 资格、在途、状态变换与队列满回退 | [提交 L687–735](https://github.com/valkey-io/valkey/blob/d1a551720f5feb1a2ff5b9a7b5e22520ae77eeef/src/io_threads.c#L687-L735)；[读取入口 L4883–4904](https://github.com/valkey-io/valkey/blob/d1a551720f5feb1a2ff5b9a7b5e22520ae77eeef/src/networking.c#L4883-L4904) | 源码确认；inbox full 不等于业务拒绝 |
| V03 | worker 读、解析、准备命令；设置 `COMPLETED_IO`；outbox 满可暂存结果 | [worker L7269–7318](https://github.com/valkey-io/valkey/blob/d1a551720f5feb1a2ff5b9a7b5e22520ae77eeef/src/networking.c#L7269-L7318)；[回传 L1136–1154](https://github.com/valkey-io/valkey/blob/d1a551720f5feb1a2ff5b9a7b5e22520ae77eeef/src/io_threads.c#L1136-L1154) | 源码确认；worker 完成网络不等于命令完成 |
| V04 | 主线程收回并批量处理；`processClientIOReadsDone` 转回 IDLE、错误/未完整/batch | [batch L1219–1250](https://github.com/valkey-io/valkey/blob/d1a551720f5feb1a2ff5b9a7b5e22520ae77eeef/src/io_threads.c#L1219-L1250)；[交接/错误 L7119–7189](https://github.com/valkey-io/valkey/blob/d1a551720f5feb1a2ff5b9a7b5e22520ae77eeef/src/networking.c#L7119-L7189) | 源码确认；多个客户端就绪仍进入主线程 |
| V05 | `processPendingCommandAndInputBuffer` 与 `call` 的普通命令入口 | [处理输入 L4456–4478](https://github.com/valkey-io/valkey/blob/d1a551720f5feb1a2ff5b9a7b5e22520ae77eeef/src/networking.c#L4456-L4478)；[call L4179–4265](https://github.com/valkey-io/valkey/blob/d1a551720f5feb1a2ff5b9a7b5e22520ae77eeef/src/server.c#L4179-L4265) | 源码确认；普通命令执行不是 worker 数 |
| V06 | 已在途、replica/primary link、blocked/protected/close、解析错误等限制；读写状态独立 | [资格/入队 L692–735](https://github.com/valkey-io/valkey/blob/d1a551720f5feb1a2ff5b9a7b5e22520ae77eeef/src/io_threads.c#L692-L735)；[校验 L7120–7189](https://github.com/valkey-io/valkey/blob/d1a551720f5feb1a2ff5b9a7b5e22520ae77eeef/src/networking.c#L7120-L7189) | 源码确认；避免并发访问与重复读 |
| V07 | 8.1.0 immutable → 9.2.1 modifiable，默认 1；`updateIOThreads` 可拒绝更新，先 drain 再停线程 | [旧配置 L3255–3259](https://github.com/valkey-io/valkey/blob/67c8683792fc9ab7e295f833478eca180c5e4691/src/config.c#L3255-L3259)；[9.2.1 MODIFIABLE_CONFIG/default 1 L3578–3582](https://github.com/valkey-io/valkey/blob/d1a551720f5feb1a2ff5b9a7b5e22520ae77eeef/src/config.c#L3578-L3582)；[shutdownIOThread unlock L488–507](https://github.com/valkey-io/valkey/blob/d1a551720f5feb1a2ff5b9a7b5e22520ae77eeef/src/io_threads.c#L488-L507)；[更新 L547–595](https://github.com/valkey-io/valkey/blob/d1a551720f5feb1a2ff5b9a7b5e22520ae77eeef/src/io_threads.c#L547-L595) | 源码/发布确认；静态 A/B，不是动态缩线程性能承诺 |
| V08 | active time 累计与 INFO 输出；测试检查活跃、缩减与空闲不归因 | [累计 L385–405](https://github.com/valkey-io/valkey/blob/d1a551720f5feb1a2ff5b9a7b5e22520ae77eeef/src/io_threads.c#L385-L405)；[INFO L7115–7130](https://github.com/valkey-io/valkey/blob/d1a551720f5feb1a2ff5b9a7b5e22520ae77eeef/src/server.c#L7115-L7130)；[active/shrink/idle L64–137](https://github.com/valkey-io/valkey/blob/d1a551720f5feb1a2ff5b9a7b5e22520ae77eeef/tests/unit/io-threads.tcl#L64-L137) | 源码/读测试；未运行测试；不等于 CPU busy-wait 或队列长度 |

### 这些证据能证明什么

- **源码确认**能证明固定 tag 下存在该对象、字段、分支与条件，不能证明现场部署启用了同样的 flag/config。
- **读测试**确认测试所写预期，不等于测试已通过；本课没有编译或运行上游测试套件。
- **文档确认**确认公开语义与配置说明，不自动证明某条内部调用边或现场行为。
- 观测列是待验证信号，不是已测结果。没有一条证据支持“当前生产 p99 一定由某个 worker 导致”。

源码行号是固定 SHA 下的定位锚点，不是跨版本承诺。六个版本的 tag/SHA 与发布状态已核对，但源码研究不能替代运行数据。

<a id="evidence"></a>
## 工程验证、真实证据与设计取舍

### 三个可证伪假设

| 假设 | 首选真实证据（完整链路待复现） | 能推翻或限制它的观察 | 单变量改动 |
|---|---|---|---|
| 本地连接池/stream 先限流 | Envoy pending gauge/overflow，配 upstream active、cx、响应 flags 与 Go/cache RTT | 下游 RTT 未变而降低池等待后仍无改善；ready 很多但 active breaker 满；连接上限只影响建连 | 同负载只改 max_connections/H2 上限，监控下游在途 |
| I/O 接收/处理饱和 | 同窗口 RTT、I/O worker CPU/Valkey active time、命令耗时 | 命令耗时与执行等待主导；线程未启用；发压端先饱和 | 静态重启只改 io-threads，复位 |
| 普通命令主线程受阻 | SLOWLOG、命令类别统计增量、主线程 CPU/调度、隔离 PING/GET 对照 | 移除受控慢命令后尾延迟不恢复；观测错过注入窗口；网络异常 | 同条件加入/移除有限慢命令，其余不变 |

这三条不是互斥标签，而是需要联合证据排除的竞争解释。一个 pending 上升不能自动选中第一条；一次 SLOWLOG 也不能自动选中第三条。

### L1：模型能回答与不能回答什么

L1 回答的是：在明确定义的离散模型中，改变一个参数会怎样改变首个等待、队列峰值、成功/失败分母和 p99。它能训练因果推理和反证设计。

它不能回答：真实 Redis/Valkey 的吞吐上限、真实 Envoy worker 分布、Go 调度、TLS/网络抖动、MySQL 回源、生产 p99，或“把槽从 8 改成 1”在真实系统里等价于哪个配置。模型的毫秒数不是容量规划输入。

### L2：真实记录的离线诊断

#### 证据卡：隔离 Redis 慢命令探针

**证据 ID：L2-CI-REDIS-SLOW / L3-CI-REDIS-SLOW。** 同一真实运行，L3 是执行活动，L2 是随后离线诊断，不重复计作两次实验。来源是 [GitHub Actions 运行 47611386275](https://github.com/linko-zhao/modern-backend-infrastructure/actions/runs/47611386275)，workflow 结果 success，attempt 1，触发 SHA `c4235e2285126036fcba0ec16b65d25a1de0eafaf3bb6b459f82529afcd453d0`，run_id `mbi-02a-d3599daed45b025a`。这是 CI 隔离 Linux 实例，不是学员本机，也不是生产。

环境与版本（来自原始 manifest）：开始/结束 UTC 05:06:05.222263 / 05:06:49.770540；Ubuntu runner Linux x86_64，4 个逻辑核，AMD EPYC 9V45，16,367,500 KiB 主机内存；容器 2 CPU quota / 512 MiB / pids-limit 128。实际 Redis 8.12.1、epoll、linux/amd64；repo digest `redis@sha256:0bcd6f821eb9c2f05eb90b2442f3dde12785a76d006f57b1c524a2ced486ff96`；本地 image ID `sha256:e59656e23f07f7d1326902626a6851094b10283e2e4235dd4e93fdc11588d3c9`。Redis 报告的 git SHA 是 `00000000`，不能证明镜像从本课研究的源码 commit 构建。实际配置：`io-threads=1`、`save=""`、`appendonly=no`、SLOWLOG 阈值 1000 μs、max len 128。

探针方法：6 s 闭环 PING，每次回包后间隔 10 ms，3 s socket timeout；slow 阶段在约 1 s 后从独立连接发送有限 EVAL。基线/故障/恢复是两组独立观察窗口、同一空实例；不是六台机器或六次重新部署，也不是恒定到达率。脚本回包必须是 `12500002500000`。无业务 API/订单数据库。

| 重复 / 窗口 | PING 成功/尝试 | 超时/其他错误 | 成功 p95（ms） | 成功 p99（ms） | 成功 max（ms） | EVAL 客户端 RTT（ms） | EVAL SLOWLOG（μs） | 相交 PING 数 / max（ms） |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| 1 baseline | 591/591 | 0/0 | 0.107 | 0.131 | 0.412 | — | — | — |
| 1 slow | 590/590 | 0/0 | 0.113 | 0.138 | 8.467 | 15.116 | 14929 | 1 / 8.467 |
| 1 recovery | 591/591 | 0/0 | 0.101 | 0.115 | 0.129 | — | — | — |
| 2 baseline | 591/591 | 0/0 | 0.102 | 0.115 | 0.157 | — | — | — |
| 2 slow | 590/590 | 0/0 | 0.101 | 0.117 | 9.866 | 15.068 | 14878 | 1 / 9.866 |
| 2 recovery | 591/591 | 0/0 | 0.104 | 0.133 | 0.160 | — | — | — |

两轮共 3544 次 PING 成功，0 timeout、0 other_error。基线 max 波动 0.157–0.412 ms；注入 max 8.467–9.866 ms；恢复 max 0.129–0.160 ms。EVAL SLOWLOG 执行范围为 14.878–14.929 ms。两轮各只有 1 次 PING 与 EVAL 客户端区间相交，且该样本就是该轮最大 RTT。

**能证明**：在隔离环境中，相同固定探针观测到一次慢脚本附近另一路 PING RTT 升高，撤去注入后样本最大值下降；这与固定源码中的主执行路径相符。两次重复支持这个局部假设。EVAL 执行时间与 PING RTT 是不同指标，区间相交只提供时间关联，不是微秒级因果证明。

**不能证明**：固定到达率下的吞吐上限、完整订单 API p99、Envoy/Go 池或 I/O 队列长度、CPU 局部饱和的因果、其他 Redis/Valkey 版本或多 io-threads 对照、独立主机波动、生产 SLO。没有采每线程时序、Envoy、Go 或 MySQL 数据。

一个关键的统计细节：p99 只从 590 个成功样本中取第 `ceil(590 × 0.99) = 585` 位。单条 8–10 ms 的最大延迟不会直接出现在 p99；第二轮 recovery 的 p99 甚至比 slow 高。因此，即使 max 明显变化，也不能宣称总体 p99 显著上升。**max、p99、成功样本数和失败计数必须并列展示。**

原始文件与独立复算见 [运行记录](../../docs/v2/02a/evidence/run-record.md) 和 [数据字典](../../docs/v2/02a/evidence/data-dictionary.md)；本 Draft 没有重新运行探针。

#### 证据卡：Valkey 公开 I/O 线程案例

**证据 ID：L2-PUBLIC-VALKEY-CM4。** 来源是 David Tippett 于 2024-11-21 在 Valkey 官方博客发布的 [Pushing the limits of Valkey on a Raspberry Pi](https://valkey.io/blog/testing-the-limits/)。环境为两台独立 CM4（server/client），服务端四核、8 GB RAM，文中前一步把时钟从 1.5 GHz 调到 2.2 GHz；64-bit Raspbian，Docker Compose；配置显示 `valkey/valkey:latest`，未公布具体版本、commit 或 digest。相同 benchmark 参数：SET/GET 各计划 1000 万次、pipeline depth 16、benchmark 生成线程 5；下方只列作者报告的 I/O 线程配置和结果。

| 配置 io-threads | 命令 | 作者报告 req/s | 作者报告 p50（ms） |
|---:|---|---:|---:|
| 5 | SET | 345494.75 | 0.911 |
| 5 | GET | 327858.09 | 0.879 |
| 2 | SET | 609050.44 | 0.831 |
| 2 | GET | 521186.22 | 0.719 |

该案例提醒学员：更多线程不保证更高吞吐；四核上 5→2 的报告结果与作者关于过量线程竞争 CPU 的解释一致。但它不是严格复现实验：没有原始逐请求记录、运行 ID、实际完成样本、p99、失败/超时数、精确时间窗口、重复波动或 digest；作者前一个单线程结果使用 100 万次，也不能当作严格单变量对照。不要推断 Valkey 9.2.1 下同样收益，更不能把它当作本课 p99 或本机实测。

### L3：实际执行与待复现

**已执行（CI，局部）**：上面的隔离 Redis 探针在 CI 中真实执行了两轮，清理已确认（随机名称容器不存在，空 keyspace 前后为 0，PING 均 PONG），但它是单缓存闭环 PING/EVAL，不是订单读链路。**学员本机 L3 仍待复现**：不能把 CI 结果说成学习者亲手执行。

**完整订单读链路：未执行，待复现。** 当前 W01 labs 只有 MySQL、Go API、Envoy 与写订单路径，没有 GET/cache 接口，也没有固定发压与采集，不能把 W01 容器当作本课实验环境。完整链路至少需要：

- 新的只读 `GET /orders/{order_id}`，带唯一 request_id/run_id，返回 order_id、aggregate_version、cache hit/miss；cache timeout 是明确错误或受控降级，禁止无条件回源；主实验固定 100% 命中，不产生业务写入。
- 预置固定合成订单与 payload，固定 seed、连接、缓存 profile、Envoy H1 worker/breaker、Go pool/timeout、Redis 8.12.1 或 Valkey 9.2.1 的版本与镜像 digest、CPU quota/cpuset、内存与网络。
- open-loop 计划请求表；预热 10 s、测量 30 s、停止到达并排空；实际送达率与计划率分别记录；每条件至少 2 轮独立重复；按实测容量 C 做 50/80/100/120% 阶梯，而不是把模型 250/s 或 500/s 当容量。
- POOL、IO、SLOW、SLOW-IO 四组单变量对照与恢复：只改连接上限、静态重启改 io-threads、同负载加入/移除有限慢命令、慢命令下比较 io-threads=2/4。
- 业务对账：实验前后独立 MySQL 快照对比 orders/outbox 计数、被读订单内容与版本 hash；确认无误写、无重复；探针只能检查空 keyspace，不能冒充订单对账。
- 观测按数据字典：pending/active 是 gauge，overflow 是 counter 增量；成功 p99 只取按时成功样本，失败率分母是实际发送数；缺字段记 null，不以 0 代替；窗口、样本数、重置和迟到响应全部保留。

在上述条件满足前，三个假设都只有源码/模型支持和局部真实证据，**没有一条完整链路的 L3 结论**。

### 设计取舍

| 方案 | 收益 | 代价与条件 | 回退/验证 |
|---|---|---|---|
| 增加 H1 连接或改用 H2 | 降低入口池/stream 等待 | 更早把并发压到 Go/cache/MySQL；H2 还受对端 SETTINGS 与 breaker 限制 | 单变量改上限，观察下游在途与业务失败；异常时恢复原上限 |
| 增加缓存 I/O 线程 | 缓解网络读写等待 | 交接/锁/唤醒竞争；不改善串行命令；动态缩减本身是变量 | 静态重启 A/B，复位到原线程数，核对实际配置 |
| 缓存超时视为 miss 并直接回源 | 看似提高可用性 | 可能形成回源风暴，推高 MySQL 争用并放大入口积压 | 受控降级、限制回源并发、保留错误分类；K04 再研究背压 |
| 拆分大命令/批量 | 降低单次占用 | 重新定义原子边界、热点与业务语义 | 先确认事务/一致性，再做单变量对照 |
| 只看成功 p99 判定优化 | 曲线好看 | 失败请求被移出分母 | 同时报告成功/超时/拒绝/吞吐/样本数 |

选择方案时，先说清适用条件、收益转移到了哪里、哪条信号能推翻判断，以及如何回退。真实系统里“加资源”不是错误答案，但它必须由证据指向的资源边界支持。

<a id="acceptance"></a>
## 理解验收与完成条件

先作答，再看本节末尾的参考答案。答案不是唯一标准；有依据的不同解释同样可以接受，但必须说明条件、证据和反例。

### 1. 机制复述

不看图和源码，说明：

- H1 与 H2 请求从 ready → attach、或从 pending → ready 的差别；
- 为什么全机还有空闲连接，当前请求仍可能等待；
- active request breaker 与本地池空位为什么是两道约束。

> 我的回答：
>
> …

### 2. 异常预测与反证

C 场景把 I/O 从 1 加到 4，D 场景把 I/O 从 2 加到 4，哪一种更可能改善尾延迟？为什么？

如果某个改动让成功 p99 从 59 ms 降到 27 ms，但超时从 68 升到 79、拒绝从 5 升到 10，能否判为改善？还需要哪些分母和业务信号？

> 我的回答：
>
> …

### 3. 证据选择

生产信号同时显示：Envoy `upstream_rq_pending_active` 上升、全机 CPU 25%、Go cache RTT 上升、Redis SLOWLOG 正常。你会先查什么？`blocked_clients` 能否证明普通命令积压？

请给出至少一条能推翻“入口池是根因”的观察，以及下一步单变量动作。

> 我的回答：
>
> …

### 4. 迁移与设计选择

如果缓存超时后允许直接回源，同时把 H2 stream 上限调高，可能发生什么？Kafka lag 能证明同步请求正在等待同一个连接池吗？

请选择一个方案，说明它的收益、代价、适用条件和回退/验证方式。

> 我的回答：
>
> …

### 5. 课后产出

在 [02A 原交互课件](../../samples/v2/week-02/02a.html) 的「理解验收与复习卡」中填写、勾选并导出 Markdown 复习卡；导出的运行引用只是手填信息，不会自动认证真实执行。

留下以下四项，才算完成本课的可核查部分：

1. 一段 60–90 秒的三段因果链口述或笔记：池/stream → 缓存 I/O → 普通命令执行，并指出各自的所有者。
2. 三组单变量对照：A@200→B、C→C/io4、D→D/无慢；另加一个反证：B→B/慢。
3. 一个生产指标选择及其反证：你最先看哪个信号，什么观察会让你改变结论。
4. 证据状态：L1 模型结论、L2 真实记录、L3 是否亲手复现；若未复现，写“未复现”并给出下一步命令/环境条件，不要填造 run_id。

### 完成自检

- [ ] 能定位首个瓶颈与资源所有权，而不只是复述组件名。
- [ ] 能完成三组单变量比较，并解释成功样本分母为何会改变 p99。
- [ ] 能提出真实观测与至少一条能推翻自己结论的对照。
- [ ] 能区分 L1 模型、L2 离线诊断和 L3 本地复现；未执行的项目明确写“未复现”。
- [ ] 能说出 K02 与 K01、K03、K04 的衔接，以及一个回访问题。

### 可复用知识卡

```text
K02 排队、饱和与尾延迟
问题：延迟长在等待还是执行？
对象：Envoy worker 本地池/stream、缓存 I/O 道、普通命令执行道、返回容量。
信号：pending/active 与 overflow 增量、cache RTT、SLOWLOG/命令统计、
      每线程 CPU、成功样本 n 与失败计数。
反例：成功 p99 下降但失败增加；加 I/O 线程不改变执行瓶颈。
回访：W03/K03、W04/K04、W19、W21、W30。
```

### 参考答案（先完成上面的作答再读）

Source v1 的直接阅读正文按共享内容契约以普通段落保留答案，不为折叠引入新语法。需要默认隐藏答案的主动回忆时，应使用 [02A 原交互课件](../../samples/v2/week-02/02a.html) 的理解验收：题面先出现，由学习者主动揭晓；该行为已由 T11 浏览器门禁验证。以下段落同时服务于可读正文与独立讲义，不冒充交互揭晓路径。

**前置回忆（K01）。** 客户端超时只证明截止时间前没有收到可接受响应，不能证明服务端没有执行。至少还需要：按同一 request_id 关联的入口/事务终态信号，以及独立读取的 MySQL 订单与 outbox 真值；还需区分响应丢失、提交前失败和提交后未知结果。01A 的结论不是“超时等于失败”，而是“客户端观测不等于业务终态”。

**1. 机制复述。** H1 有 ready client 时直接 attach；没有 ready 时创建 pending stream 并尝试建连，连接建立或 stream 释放后由 `onUpstreamReady` 再分配。H1 一条连接同时只有一个活动请求，响应完成后还延迟复用；H2 一条连接可承载多个 stream，但可用容量取生命周期剩余与并发余量的较小值，且受对端 SETTINGS 与 active breaker 限制。全机有空闲连接仍可能等待，因为池按 worker、host、协议、priority、连接选项分组，别的 worker 或别的 pool key 的空闲槽不能直接借给当前请求。ready 只表示有连接对象，attach 前还要 active breaker 允许；本地池空位与跨 worker 共享 breaker 是两道独立约束。证据 E01–E09。

**2. 异常预测。** C 的 I/O=1 是首个限制，增加到 4 会消除 I/O 等待（C/io4：100 成功，p99 7 ms）。D 的首个限制是单执行道上的 40 ms 慢命令，I/O 从 2 加到 4 不改变执行等待（D 与 D/io2 都是 p99 45 ms、#13 执行等待 38 ms）。B→B/慢 是反例：成功样本 27→11，失败 73→89，成功 p99 59→27 ms；p99 只统计按时成功样本，慢请求被排除出分母，不能判为改善。需要同时看成功/超时/拒绝、成功率、失败率、吞吐、样本数和业务真值。

**3. 证据选择。** 先把请求、时间窗口和实例对齐，再按 worker/cluster/priority 拆分 pending/active 与 overflow 增量；然后看 Go cache RTT 的读/等待/回源分段、缓存主线程与 I/O 线程指标、SLOWLOG 和命令统计。SLOWLOG 正常不能排除执行前等待，因为它只覆盖命令执行区间；`blocked_clients` 是等待条件的客户端，不是普通命令队列。能推翻“入口池是根因”的观察例如：降低池上限/等待后 cache RTT 仍高且成功率不恢复；或 pending 很低而缓存执行等待与 RTT 同步上升。下一步做单变量：只改连接上限或只改 io-threads，固定到达率与负载，观察下游在途和失败分母。

**4. 迁移与设计选择。** 缓存超时不是 miss（K01）；无条件回源会把更多 Go goroutine 同时压向 MySQL，推高连接/锁争用（K03），并延长入口占用。提高 H2 stream 上限会允许更多并发回源，可能放大这一正反馈；需要受控降级、限制回源并发（K04），并核对 MySQL 真值。Kafka lag 是异步消费进度，可能影响投影新鲜度，不能证明同步连接池正在等待。方案示例：保留缓存错误分类，设置回源并发上限与短路/降级；收益是避免风暴，代价是部分请求返回降级结果；适用条件是缓存故障可分类且业务允许短暂陈旧；回退是恢复原上限并观察 MySQL 在途与业务错误，验证是固定负载下只改一个开关。

**5. 产出判定。** 因果链必须包含“谁持有资源、何时释放、等待如何传播”；三组对照必须只有一项参数变化；反证必须能说明何时不能归因。L1 模型通过不等于真实实验完成；CI 探针是局部 L3，学员本机与完整订单读链路仍待复现。

### 课程边界与下一步

本课完成的是 A 型“认识问题”：能解释机制、做出预测、选择证据。完整的订单读链路 L3 需要 W02B 的只读接口、固定发压与 MySQL 对账；B 课再把这些信号做成可证伪的诊断卡。正式发布、索引与 HTML 渲染不在本 Draft 的范围。
