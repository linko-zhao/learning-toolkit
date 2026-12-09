# 独立审查报告：02A 排队、饱和与尾延迟

## 1. 身份与绑定

| 项 | 值 |
|---|---|
| 目标 `(project,id)` | `modern-backend-infrastructure` / `02A` |
| 候选包 | `/tmp/learning-toolkit-t08/content/02A` |
| 元数据文件 | `content/02A/lesson-source.json`（Profile `content.metadata` 为 `lesson-source.json`） |
| Profile | `learning.yaml`，`profile_version: 1`；`generation.mode: markdown-only`；`publishing.enabled: false` |
| 项目文档 | `AGENT.md`、`curriculum-spec.md`、`curriculum-roadmap.md`、`knowledge-map.md`、`lesson-spec.md`、`research-sources.md`、`extensions/mbi.schema.json` |
| 规范版本 | Toolkit `spec/lesson-source-v1.md`（v1.0）、`spec/review-report-v1.md`（v1.0）、`schemas/review.schema.json`（v1） |
| 实际 reviewer | omp worker agent `FinalOffline02A`，模型 `deepseek/deepseek-flash`；由 `Main` 委派的最终独立审查 subagent，不是作者，也不是前序 reviewer |
| 独立上下文 | 调用方明确声明这是 `lesson-review` 的全新独立上下文；本审查未参与候选编写、修订或此前的审查 |
| 审查完成时间（UTC） | `2026-12-09T08:16:30Z` |
| 环境 | Linux x64（WSL2）；Node `v26.8.1`；固定 Toolkit `.learning-toolkit/`；`ajv 8.20.0`、`json-canonicalize 1.0.6`、`remark-parse 11.0.0` |
| 候选生命周期 | `status: draft`；元数据无 `review` 字段 |
| 授权输出 | `/tmp/learning-toolkit-t08/review`；预检时它与 `review.staging` 均不存在，输出在候选与项目研究输入之外 |
| 审查方式 | **严格离线**：不访问网络、不调用 GitHub API、不执行 `git remote/fetch`、不读取远程字节、不运行课程代码/模型/实验/HTML/Mermaid/浏览器 |

Source v1 完整候选摘要（初始计算；读完全部候选后复核逐字节相同）：

```json
{
  "metadata_sha256": "7c4a8c6ccfa0ffc38e5a221b3d61aefe353cdf93b3b0c48b0cca4e5fb5febf2c",
  "body_sha256": "0ebd673094dd205cb85b3b9f50aefbc57e9582a5a12b029cf511d2bf38a0d90a",
  "sources_sha256": "988df7ba589069d0c64694b352e069ec5347dd84e1d8b9c97be102252f96cd2d",
  "resources": {
    "l1-model-02a": "5fdb278b1ce7ad6b0723a0b096f58c3c4e870676d4a564feadde5bb09a19d705",
    "handout-02a": "2ec370657f211fc515e94d72d2584fe45f96c0e04a81925dba4b832d476ccd6b"
  }
}
```

实际读取的候选文件：`content.md`（636 行，全文）、`handout.md`（33 行，全文）、`lesson-source.json`（全文）、`sources.json`（409 行，41 个来源对象）、两个声明资源（`samples/v2/week-02/02a-source/model.js`、`content/02A/handout.md`）。读取的 Profile/研究文件包括 `learning.yaml`、五个 Profile 文档、`curriculum-spec.md`、`extensions/mbi.schema.json`、`docs/v2/02a/README.md`、`docs/v2/02a/source-evidence.md`、`docs/v2/02a/validation.md`、`docs/v2/02a/handout.md`、`docs/v2/02a/evidence/{README,run-record,data-dictionary,experiment-plan,diagnosis}.md`、CI `manifest.json` 与 `summary.json`、公开 Valkey 案例 JSON，以及 `/tmp/02a-check/` 中保存的本地固定源码快照（用于核对候选表锚点）。

## 2. 逐项证据

结构、标题数量、字数或来源数量只是定位信息，不作为质量分数。

| criterion | outcome | evidence | location | severity | required_action |
|---|---|---|---|---|---|
| 输入与结构校验 | pass | Profile API 退出 0 并返回解析结果；无参数 CLI 退出 2、`CLI_USAGE`；`validate --profile /tmp/learning-toolkit-t08 --lesson /tmp/learning-toolkit-t08/content/02A/lesson-source.json --format json` 退出 0、`{"diagnostics":[]}`；候选项目、元数据文件名、资源根与 `generation.mode` 均匹配 Profile | `learning.yaml`；`content/02A/lesson-source.json`；§4 命令记录 | informational | none |
| 章节、元数据与项目扩展契约 | pass | 正文有 7 个 `##` 章节，标题与元数据 `sections[].heading` 逐字一致，顺序一致；`<a id>` 分别对应 7 个 section id；`type: A`、`prerequisites: ["01C"]`、`acceptance: ["acceptance"]`、`extensions.mbi.knowledge_nodes: ["K02"]`、`evidence_levels: ["L1","L2","L3"]` 合法；`extensions/mbi.schema.json` 校验通过 | `content/02A/content.md:2,56,102,321,389,457,545`；`lesson-source.json:5-24,59-64`；`extensions/mbi.schema.json` | informational | none |
| 目标、范围、课型与产出 | pass | 唯一工程问题明确为“CPU 总量仍有余量时，正常命中读请求的端到端 p99 为什么先失控”；三个目标分别覆盖定位、异常预测、证据选择；写明 A 型、35–45 分钟核心正文/50–65 分钟完整路径、前置知识、学习路径和四项产出；范围明确只研究命中路径，MySQL 回源与异步链路是相邻风险 | `content/02A/content.md:4-54`；`lesson-source.json:6-9` | informational | none |
| 受众定位 | pass | 项目级受众为有 Go/C++ 生产经验的工程师（`curriculum-spec.md` §1）；正文以具体订单读请求、容量/所有者/观察信号组织，不依赖入门术语解释；候选未另写一段“受众”声明，但目标、难度、前置和产出足以定位读者，未发现与项目受众冲突 | `curriculum-spec.md` §1；`content/02A/content.md:4-54` | informational | none |
| 前置知识与知识连续性 | pass | 导读复述 K01“客户端超时不能证明服务端未执行”，把本课新增节点标为 K02，说明 K03/K04 与 W03/W04/W19/W21/W30 的回访；`01A`（K01）和 `01C` 均为已发布前置，`01C` 标题与正文内容确实涉及超时/未知结果/事务边界 | `content/02A/content.md:20-28,88-100`；`index.html` 的 01A–01C 条目；`lessons/week-01/01c.html` | informational | none |
| 工程问题→约束→实现→正常/异常→取舍→证据的完整因果链 | pass | 导读提出唯一问题；系统定位给出同步/异步边界与跨层因果；机制一/二/三分别从资源约束推导对象/调用/状态，说明正常路径、异常分支、取舍与观察信号；实现解剖把关键主张映射到 E/RE/V 固定锚点；证据章节给出可证伪假设、L1/L2/L3 边界和完整链路待复现；设计取舍/验收收束到可操作判断。链条不是标题拼接：每个机制都有“为什么这样设计、何时失效、怎样观察、什么能推翻” | `content/02A/content.md:4-100,110-319,389-455,457-543,545-632` | informational | none |
| 机制一：Envoy 连接池因果链 | pass | 从“全局可变状态”的约束推导 worker 本地池与 stream 容量；对象表覆盖 `ThreadLocalClusterManagerImpl::host_http_conn_pool_map_`、`ConnPoolImplBase` 的 ready/busy/connecting 与 pending 所有权、`ActiveClient` 的剩余 stream/并发余量和共享 breaker；正常路径说明 `newStreamImpl`、`attachStreamToClient`、`onUpstreamReady`、`onStreamClosed`；异常覆盖 pending/active overflow、connection breaker 例外、建连失败/load shed、H2 SETTINGS 容量债务；取舍说明增加连接/H2 的成本；D2/D3 与研究问题、正文和 E01–E09 对应 | `content/02A/content.md:110-183`；`docs/v2/02a/content.md` 对应段；E01–E09 锚点；本地快照 `tm.rst:36-47`、`pool.rst:14-35`、`cm.h:795-817`、`cm.cc:2146-2218`、`cpb.h:35-73,341-414`、`http_cpb.cc:50-105,130-172`、`cpb.cc:253-297,300-397`、`h1.cc:40-45`、`h2.cc:17-51`、`cb.rst:55-79`、`router.cc:1815-1820`、`cpb_test.cc:918-959`、`cpb39.cc:54-84` | informational | none |
| 机制二：Redis 运行所有权交接 | pass | 约束部分区分“网络/解析可并行”与“普通命令共享数据集/事务/可见性边界”；对象表列出 `client`（`conn`、`querybuf`、`qb_pos`、`argv`、`pending_cmds`、`tid`/`running_tid`、`io_flags`）与 `IOThread`；正常路径按 `processInputBuffer`→`CLIENT_IO_PENDING_COMMAND`→`enqueuePendingClientsToMainThread`→`processClientsFromIOThread`→`processPendingCommandAndInputBuffer`→`processCommandAndResetClient`→`processCommand`→`call`→`c->cmd->proc(c)` 叙述；异常覆盖残缺输入、读写错误/关闭、blocked/pubsub 留主线程、I/O 在途不得重复读；D4 用实线/虚线区分同线程调用与运行所有权交接 | `content/02A/content.md:185-226`；D4；本地快照 `redis_server.h:1580-1609,1799-1816`、`redis_net.c:3827-4005,3687-3742`、`redis_io.c:116-145,628-745,285-313`、`redis_server.c:4222-4393`（`c->cmd->proc(c)` 在 4321 行）、`redis_tlist.c:1306-1381`、`redis_blocked.c:74-108` | informational | none |
| 机制二：Valkey 任务协议与串行边界 | pass | 对象表区分 `io_read_state`/`io_write_state` 的 IDLE/PENDING_IO/COMPLETED_IO、共享 SPMC inbox、MPSC outbox、私有 inbox 与 job priority；正常路径按 `trySendReadToIOThreads`→SPMC→worker `ioThreadReadQueryFromClient`（读/解析/准备）→COMPLETED_IO→`sendToMainThread`→`handleReadJobs`→`processClientIOReadsDone`→batch 或立即 `processPendingCommandAndInputBuffer`→主线程 `call` 叙述；异常覆盖资格限制、已有 I/O 在途、inbox 满回退、outbox 满暂存、解析不完整、错误/关闭；D5 明确 worker 网络完成不等于命令完成 | `content/02A/content.md:228-275`；D5；本地快照 `valkey_server.h:1198-1203`、`valkey_io.c:25-49,687-735,1136-1154,1219-1250,547-595,385-405`、`valkey_net.c:4883-4904,7269-7318,7119-7189,4456-4478`、`valkey_server.c:4179-4265,7115-7130`、`valkey_config.c:3578-3582`、`valkey_io.tcl:64-137` | informational | none |
| 机制三：排队、余量与尾分位 | pass | 用 4 ms I/O 道、2 ms 命令、500/s 到达、单执行道推导容量与积压；用第 12 条 40 ms 命令解释 head-of-line delay；说明局部 CPU 与整机 CPU 不可互推、Little 定律的长期平均/有限发压边界；明确成功 p99 只取按时成功样本，失败分母变化会产生“漂亮曲线”反例；D6 把池/网络/执行/返回画成独立资源阶段 | `content/02A/content.md:277-319`；D6；`docs/v2/02a/validation.md` 模型口径 | informational | none |
| 单槽占用、D4 顺序所有权、场景/复位/页面隐藏 | pass | 正文明确“H1 槽直到回复结束才释放”“单执行道”和“请求获得到回复结束占用槽”；D4 的交接顺序为 I/O 线程先禁用该 client 读写并摘除本地 list，主线程随后接收并更新 `running_tid`，不允许两个线程同时读写同一 client；工作台契约明确场景或参数变更复位当前运行并清除预测、普通复位保留参数/预测/暂存、页面隐藏时停止计时器 | `content/02A/content.md:149-183,185-226,321-336,382-387` | informational | none |
| 机制工作台实验设计 | pass | 模型口径写明每轮 100 条、到达率/槽/I/O/命令模式、FIFO 等待上限 24、60 ms deadline、每毫秒释放优先、成功/超时/拒绝/未终结守恒、nearest-rank p99、无样本显示“无样本”、峰值不可相加；给出可写的预测题、九组参考场景、A@200→B 与 C→C/io4、D→D/无慢、D/io2、B→B/慢的反例，以及四组引导步骤和“观察与解释”；144 组被明确写成参数空间，且注明本 Draft 未重新执行模型 | `content/02A/content.md:321-387`；`lesson-source.json:25-34,40-58`；`docs/v2/02a/validation.md` 场景表 | informational | none |
| 实现解剖、对象/调用/状态与版本定位 | pass | 固定版本表给出六个 tag、完整 commit、发布 UTC 与用途；E01–E09、RE01–RE09、V01–V08 分别把主张、对象/字段、方法/分支、异常/边界与固定锚点放在同一表；正文明确“源码确认”不等于部署启用，“读测试”不等于测试通过，证据 ID 不是 run_id；抽查本地固定源码快照的符号、条件、状态和关键方法均与正文相符，未发现相反事实 | `content/02A/content.md:389-455`；`sources.json` 的 41 个来源对象；§4 的本地快照核对 | informational | none |
| 固定版本与一手来源 | pass | 六个版本均有 tag、40 位 commit、发布 UTC 与固定链接；`sources.json` 的来源对象含 repository/revision/path/retrieved_at/verification；候选的资源 `version` 固定到模型 commit，CI 证据含 run_id、manifest、环境、配置、原始记录路径；版本日期与 `docs/v2/02a/source-evidence.md`、`validation.md` 一致 | `content/02A/content.md:393-404`；`sources.json`；`docs/v2/02a/source-evidence.md`；CI `manifest.json` | informational | none |
| 图文一致 | pass | D1–D6 每图都有研究问题、图例/边界说明；D1 的同步/异步与正文参与边界表一致；D2 的 worker 本地池/共享 breaker 与机制一一致；D3 的 ready/pending/active/onStreamClosed 路径与正文一致；D4 的 I/O→主线程交接与 Redis 叙述一致；D5 的 SPMC/MPSC 与 Valkey 叙述一致；D6 的阶段/上限/释放槽与模型口径一致；未把 Mermaid 当作已渲染图，正式渲染待后续任务 | `content/02A/content.md:58-100,122-183,226-275,303-319` | informational | none |
| L1/L2/L3 证据分类与实测边界 | pass | L1 明确只证明模型内部一致，不证明真实吞吐/生产 p99；L2 区分 CI 隔离探针的离线诊断与公开作者案例；L3 明确 CI 是局部执行、学员本机待复现；完整订单读链路明确“未执行，待复现”，列出只读 GET API、固定合成数据、open-loop 发压、POOL/IO/SLOW/SLOW-IO 对照、MySQL/outbox 对账与复位条件；没有把模拟、归档或计划写成实测 | `content/02A/content.md:457-531,634-636`；`docs/v2/02a/evidence/run-record.md` 未验证清单；`docs/v2/02a/evidence/experiment-plan.md` | informational | none |
| L2 CI 探针数据卡 | pass | 证据卡记录 run_id、触发 SHA、attempt、workflow 结果、开始/结束 UTC、runner/容器资源、Redis 版本/镜像 digest/image ID、配置、闭环方法、两轮六窗口的 PING 成功/尝试、超时/其他错误、p95/p99/max、EVAL RTT/SLOWLOG、相交样本与清理；表中数值与本地 `summary.json`/`manifest.json`/六轮原始文件逐一相符；3544 次成功、0 超时、0 其他错误；590 样本的 nearest-rank 第 585 位与 p99 解释正确；明确 max 变化不等于总体 p99 上升 | `content/02A/content.md:477-515`；`docs/v2/02a/evidence/runs/47611386275/{manifest,summary,r1-baseline,r1-slow,r1-recovery,r2-baseline,r2-slow,r2-recovery}.json`；`run-record.md` | informational | none |
| L2 公开 Valkey 案例 | pass | 记录作者、发布日期、两台 CM4/四核/8 GB/2.2 GHz/64-bit Raspbian/Docker Compose、`valkey/valkey:latest`、相同 benchmark 参数、两组 io-threads 的 SET/GET req/s 与 p50；明确无原始逐请求记录、run_id、完成样本、p99、失败/超时、精确窗口、重复波动或 digest，不能当作严格单变量对照或 9.2.1 收益证据；四个报告数值与本地 `valkey-public-cm4.json` 一致 | `content/02A/content.md:517-530`；`docs/v2/02a/evidence/runs/valkey-public-cm4.json`；`run-record.md` | informational | none |
| L3 完整链路待复现 | pass | 正文区分“CI 局部已执行”与“学员本机 L3 未复现”，并明确完整订单读链路未执行；列出 W02B 的只读接口、固定请求表/seed/连接/profile/镜像 digest/CPU 配额、预热/测量/排空、实际送达率、两轮重复、四组单变量、业务真值对账、gauge/counter 口径和缺失值规则；没有用 W01 写路径或探针冒充完整链路 | `content/02A/content.md:517-531`；`content/02A/content.md:634-636`；`experiment-plan.md` | informational | none |
| 设计取舍与回退 | pass | 设计取舍表覆盖增加 H1/H2、增加缓存 I/O 线程、缓存超时回源、拆分大命令/批量、只看成功 p99 五种方案；每项有收益、代价/条件、回退/验证；明确回源风暴、MySQL 争用、原子边界、失败分母等风险；验收第 4 题要求选择方案并说明收益/代价/条件/回退，参考答案给出可核查示例 | `content/02A/content.md:532-543,581-590,626-632` | informational | none |
| 理解验收与错误模型识别 | pass | 验收包含机制复述、异常预测与反证、证据选择、迁移设计、课后产出五部分；答案默认放在文末并说明先作答；参考答案能识别“成功 p99 下降但失败增加”“max 当 p99”“blocked_clients 当普通命令队列”“Kafka lag 当同步池证据”“模型当实测”“只要加线程就改善”等错误模型；完成自检与 K02 知识卡可复核 | `content/02A/content.md:545-632` | informational | none |
| 独立讲义：两项修正 | pass | `diff -u docs/v2/02a/handout.md content/02A/handout.md` 只有两个段落变化：①Redis 段从“后者增加默认 all 的客户端类型选择”改为“固定 8.12.1 中 io-threads-client-types 默认为 all……不据此判断首次引入版本”；②排队段从“把 A 调到 200/s，再把 8 槽改成 1 槽”改为“先得到 A@200，再只把 8 槽改成 1 槽；A@200→B 只有槽数变化”，并明确不能拿默认 A 与 B 直接归因。两项均与正文及模型场景一致 | `content/02A/handout.md:21,27`；`docs/v2/02a/handout.md`；`content/02A/content.md:368-374`；`lesson-source.json` 的 `handout-02a.description` | informational | none |
| 独立讲义：独立阅读路径与证据一致性（T10/§9） | required | 讲义可作为连续文章独立读完机制、正常/异常、取舍和 B/慢反例，但正文第 51 行声称“讲义与正文使用同一模型、版本和证据 ID”，而讲义没有出现任何 E01–E09、RE01–RE09、V01–V08 证据 ID，也没有 L1/L2/L3 标签、CI 探针或完整链路待复现的明确说明；讲义第 21 行“具体证据见 source-evidence.md”从候选目录 `content/02A/` 无法解析到该文件（候选未声明该资源），读者无法按该指针定位证据；第 33 行“模型已回归”与正文第 336 行/元数据“本 Draft 未执行模型”并列时，未说明这是课程回归记录而非本 Draft 执行，容易混淆执行边界 | `content/02A/content.md:51,336`；`content/02A/handout.md:21,33`；`lesson-source.json` 的 `handout-02a` 描述；候选目录清单仅含四个文件 | required | 在候选本地讲义中把 `source-evidence.md` 改为可解析的本地指针（例如正文 §5/来源表，或候选内证据清单），并明确列出它依赖的证据 ID/证据等级；若讲义有意不展开证据 ID，则修正正文第 51 行的“同一证据 ID”表述并说明讲义是叙述路径、正文是证据索引。把“模型已回归”写成“课程回归记录已核对，本 Draft 未执行模型”，使讲义与元数据、正文的执行边界一致。修订后重新计算候选摘要并请求新的独立复审；不要修改原 `docs/v2/02a/handout.md` |
| 原固定讲义未被改动 | pass | `docs/v2/02a/handout.md` 的 mtime 仍为 2026-12-09 15:19，diff 只显示候选本地副本的两个修正；`git status` 未显示 `docs/` 修改；候选包为未跟踪的新目录，原研究文件与正式课件未被审查动作写入 | `docs/v2/02a/handout.md`；`git status --porcelain`；§4 | informational | none |
| 候选摘要、资源绑定与输出安全 | pass | 初始摘要、读完全部候选后摘要、审查结束前摘要逐字节相同；四个候选文件哈希前后一致；两个声明资源均在资源根内，`l1-model-02a` 与 `handout-02a` 均被摘要绑定；候选 `status: draft`，未写 `review`、进度或发布记录；输出目录预检为空 | §1 摘要；§4 文件清单；`learning.yaml` 的 `resources.roots: [content,labs,samples]` | informational | none |
| 个别证据锚点的完备性（建议） | suggestion | E01 的锚点可支持“下游连接绑定 worker/H1/H2 复用”，但“worker 各有池”的更直接锚点在连接池文档的 pool-per-worker 段，E02 亦已支持；RE07 声称“存在 off-CPU 与 CPU 估计测试”，而表中 `slowlog.tcl#L9-L35` 只覆盖阈值/长度，CPU/off-CPU 测试实际在 `slowlog.tcl#L67-L108`；V07 的 PR #5366 号来自项目研究记录，候选表未给出对应 PR/发布锚点。这些不改变已核机制的实质结论，但削弱逐条可定位性 | `content/02A/content.md:406-445`；`docs/v2/02a/source-evidence.md` 的 E01/RE07/V07；本地 `slowlog.tcl:67-108` | advisory | 可选：补上 `pool.rst` 的 pool-per-worker 段、`slowlog.tcl#L67-L108`，以及 PR #5366/发布记录锚点，使证据表与正文主张逐项可点开核对 |

## 3. 总体结论

**Outcome: `changes-required`。**

核心教学内容本身通过：唯一工程问题、A 型目标与产出、K01→K02 连续性、Envoy/Redis/Valkey 三机制的约束/对象/调用/状态/异常/取舍、144 组参数空间与九场景、L1/L2/L3 分类、CI 与公开案例的数值边界、完整链路待复现说明、图文语义、理解验收和错误模型识别均有正文与本地证据支持；`validate` 退出 0，候选资源与摘要完整。

非通过项只有一个 `required`：候选本地独立讲义虽然已正确修正 A@200→B 与 Redis 8.12.1 行为措辞，但尚未满足“与正文同一证据 ID/执行边界”的项目契约，并保留了从候选目录不可解析的 `source-evidence.md` 指针。该问题是文档一致性与独立阅读路径的可核查性，不是核心机制事实错误，因此不构成 `blocker`；但它不是可选建议。修复后需要重新计算摘要并由新的独立 reviewer 复审所有受影响项。

`E01`、`RE07`、`V07` 的锚点完备性是可选建议，不影响本结论；不能用这些建议抵消上面的 required。

## 4. Actually run

以下检查均在 `2026-12-09T08:14Z–08:16Z` 执行；只使用本地文件和固定 Toolkit，不访问网络。

| 检查 | 命令/操作 | 结果 |
|---|---|---|
| Profile 读取 | `node --input-type=module -e '…loadProjectProfile…' /tmp/learning-toolkit-t08/.learning-toolkit/src/profile.js /tmp/learning-toolkit-t08` | 退出 0；返回 `modern-backend-infrastructure`、`profile_version: 1`、`resources.roots: [content,labs,samples]`、`publishing.enabled: false` |
| CLI 基本契约 | `node /tmp/learning-toolkit-t08/.learning-toolkit/bin/learning-toolkit.mjs` | 退出 2；`CLI_USAGE`（预期） |
| 结构验证 | `node /tmp/learning-toolkit-t08/.learning-toolkit/bin/learning-toolkit.mjs validate --profile /tmp/learning-toolkit-t08 --lesson /tmp/learning-toolkit-t08/content/02A/lesson-source.json --format json` | 退出 0；`{"diagnostics":[]}` |
| 初始完整摘要 | 固定 Toolkit + `json-canonicalize` + SHA-256 的 Source v1 摘要命令，输出 `/tmp/final02a-digest-initial.json` | 退出 0；见 §1 |
| 读后摘要复核 | 同一摘要命令，输出 `/tmp/final02a-digest-read.json`，与初始文件 `diff -u` | 无差异；`DIGEST_MATCH` |
| 候选文件清单/哈希 | `find content/02A -type f -printf '%P %s\n' | sort`；`sha256sum content/02A/*` | 4 个文件：`content.md` 62,314 B、`handout.md` 10,102 B、`lesson-source.json` 4,265 B、`sources.json` 18,907 B；哈希见 §1 与 §6 |
| 讲义差异 | `diff -u docs/v2/02a/handout.md content/02A/handout.md` | 仅两个段落变化，分别是 Redis 8.12.1 归属措辞和 A@200→B 单变量表述；无其他改动 |
| 本地固定源码锚点核对 | 对 `/tmp/02a-check/` 的 Envoy/Redis/Valkey 快照执行 `sed -n '<range>p'`、`grep`、符号/条件比对，覆盖 E01–E09、RE01–RE09、V01–V08 的主要锚点 | 候选正文的对象、字段、方法、条件与快照一致；未发现相反事实；RE07 的 `slowlog.tcl#L9-L35` 不含 CPU 估计测试，实际测试在 `L67-L108`（见建议行） |
| CI 原始记录核对 | 读取 `manifest.json`、`summary.json`、六个 `r{1,2}-{baseline,slow,recovery}.json`，与正文数据表比对 | 数值一致：3544 次 PING 成功、0 超时/其他错误；各窗口 p95/p99/max、EVAL RTT/SLOWLOG、overlap 与摘要一致 |
| 公开 Valkey 案例核对 | 读取 `docs/v2/02a/evidence/runs/valkey-public-cm4.json`，与正文四行数据比对 | 四个 req/s 与 p50 数值一致；缺失字段/局限说明一致 |
| 进度/发布边界核对 | 读取 `index.html`、`learning.yaml`、元数据 `status` | 候选为 draft、无 review；Profile `publishing.enabled: false`；未修改索引/进度 |
| 候选未变更 | `git status --porcelain`；候选哈希前后比较 | `content/` 仍为未跟踪目录；`docs/` 无修改；候选四个文件哈希前后一致；`index.html` 的既有本地修改不是本次审查造成的，未触碰 |
| 网络/执行边界 | 无网络命令；未运行课程模型、探针、CI、npm 脚本、HTML、Mermaid 渲染或浏览器 | 无网络访问；无候选代码执行 |

## 5. 未验证

| 项 | 原因 | 影响 | 下一步 |
|---|---|---|---|
| 上游 Envoy/Redis/Valkey URL 的远程字节与 SHA 归属 | 严格离线；只读取 `/tmp/02a-check/` 中已有的本地固定源码快照，没有重新下载，也没有签名/哈希清单证明快照确实来自所列 commit | 已核符号/条件来自本地快照，候选主张未发现相反事实；但“该快照就是 URL 上该 SHA 的字节”未被本审查独立认证 | 在获得网络的授权复审中按候选固定链接重取并核对哈希；本次不把远程字节写成已验证 |
| GitHub Actions 运行 47611386275 的在线状态、触发 SHA/attempt 与 artifact 下载 | 不调用 GitHub API、不联网；只读取仓库内 `manifest.json`、`summary.json` 和六轮原始文件 | 正文的 CI 数据与本地记录一致；但 CI 运行真实性/成功状态未被远程认证 | 授权联网后核对 Actions 运行、artifact 哈希与触发 SHA；本地记录不等同远程认证 |
| 六版本发布等级、发布日期、TLS >1024 修复、PR #5366 等发布级事实 | 离线无 GitHub/发布页；本地项目研究记录列有这些事实，候选正文/表也引用 | 核心版本默认值/代码路径已由本地快照核对；发布级措辞的独立认证仍缺 | 按固定 tag/发布页单独核对，或在正式发布前由项目研究任务确认 |
| L1 模型重跑与 144 组逐项结果 | 按合同不运行课程模型/代码；只读 `model.js`、`validation.md` 与九场景表 | 不能独立重算全部数值；但模型口径、九场景表与验证记录一致，且正文明确本 Draft 未重新执行 | 由授权项目任务在固定环境执行并保存命令/结果；新独立复审复核 |
| Mermaid/HTML/GitHub DOM/浏览器呈现 | 不渲染 Mermaid、不执行 HTML、不启动浏览器；只做静态文本/图义检查 | 图的研究问题、节点/边与正文一致；实际渲染、锚点/折叠/移动端等未测 | 后续渲染/验收任务按项目规范执行；本报告不把静态检查替代浏览器验收 |
| 学员本机 L3 与完整订单读链路 | 候选自身标“未复现/待复现”，无 W02B 只读接口、固定发压、采集和 MySQL 对账 | 不能证明生产 p99、池/I/O 队列长度或完整链路因果；本课只到 A 型理解与局部证据边界 | 完成 W02B 实验并按候选 §8.4/实验计划记录后再提交 L3 |
| 01C 全文的独立教学审查 | 本审查只核对已发布 01C 的标题/K01 相关文本，不重审整课 | K01→K02 的进度链存在，01C 全文质量不在本次候选范围 | 如项目需要，另做 01C 独立审查 |

## 6. 候选摘要、输出与未变更证据

**候选摘要（完整 Source v1，前后两次一致）：**

```json
{
  "metadata_sha256": "7c4a8c6ccfa0ffc38e5a221b3d61aefe353cdf93b3b0c48b0cca4e5fb5febf2c",
  "body_sha256": "0ebd673094dd205cb85b3b9f50aefbc57e9582a5a12b029cf511d2bf38a0d90a",
  "sources_sha256": "988df7ba589069d0c64694b352e069ec5347dd84e1d8b9c97be102252f96cd2d",
  "resources": {
    "l1-model-02a": "5fdb278b1ce7ad6b0723a0b096f58c3c4e870676d4a564feadde5bb09a19d705",
    "handout-02a": "2ec370657f211fc515e94d72d2584fe45f96c0e04a81925dba4b832d476ccd6b"
  }
}
```

**候选文件清单/哈希（审查前后一致）：**

```text
0ebd673094dd205cb85b3b9f50aefbc57e9582a5a12b029cf511d2bf38a0d90a  content/02A/content.md
2ec370657f211fc515e94d72d2584fe45f96c0e04a81925dba4b832d476ccd6b  content/02A/handout.md
382d21285702f289a5d362de889f696eec7d7922c7e3bd610d224d0e4695d2c6  content/02A/lesson-source.json
988df7ba589069d0c64694b352e069ec5347dd84e1d8b9c97be102252f96cd2d  content/02A/sources.json
```

**候选未变：** 本审查只读候选，未写入 `content/02A`、未修改 `docs/v2/02a/handout.md` 或其他原研究文件、未更新 `index.html`/进度/发布记录。`docs/v2/02a/handout.md` 的 mtime 与内容保持审查前状态；候选包四个文件哈希与初始摘要一致。

**输出文件：** 报告先写入 `/tmp/learning-toolkit-t08/review.staging/review.md`，同目录 `review.json` 绑定其精确字节 SHA-256 与上述候选摘要；确认候选复查、摘要和清单均未变化后，将整个 staging 目录一次重命名为 `/tmp/learning-toolkit-t08/review`。本报告的结论只适用于上述完整摘要；元数据除 `status`/`review` 外任何字段、正文、来源或任一资源变化后，旧报告立即失效，不得静默改写或复用其 `pass` 项。
