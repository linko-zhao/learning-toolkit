# 独立审查报告：02A（Source v1 · Review Report v1.0）

## 1. 身份与绑定

### 1.1 目标与路径

- Project：`modern-backend-infrastructure`；lesson：`02A`；type `A`；title `CPU 还没满，为什么 p99 先失控？`。
- 候选包：`/tmp/learning-toolkit-t08/content/02A/`，含 `lesson-source.json`、`content.md`、`sources.json`。
- 模型资源：`samples/v2/week-02/02a-source/model.js`，资源 ID `l1-model-02a`。
- 输出：`/tmp/learning-toolkit-t08/review/`（本报告与 `review.json` 先写入 `review.staging/`，复核后一次重命名交付）。

### 1.2 Profile、项目规范与固定来源版本

- `learning.yaml`：`profile_version: 1`；`project: modern-backend-infrastructure`；`generation.mode: markdown-only`；`publishing.enabled: false`；progress authority `index.html`；content root `content`；metadata `lesson-source.json`；lesson types `A/B/C`；resources roots `content/labs/samples`；validation command `[node, scripts/validate.mjs]`。
- Profile 文档：`AGENT.md`、`curriculum-spec.md`（另读，任务指定）、`curriculum-roadmap.md`、`knowledge-map.md`、`lesson-spec.md`、`research-sources.md`。
- 固定规范：`.learning-toolkit/spec/review-report-v1.md`、`.learning-toolkit/spec/lesson-source-v1.md`、`.learning-toolkit/schemas/review.schema.json`、`lesson-source.schema.json`、`sources.schema.json`；`.agents/skills/lesson-review/SKILL.md` 与 `references/reviewing.md`；`extensions/mbi.schema.json`。
- Toolkit：`/tmp/learning-toolkit-t08/.learning-toolkit/`（package.json 无 version 字段；依赖含 `json-canonicalize@1.0.6`、`ajv@8.20.0`、`remark-parse@11.0.0`）。审查环境 Node `v26.8.1`，Linux x86_64。
- 候选固定上游版本（来自 `sources.json` 与本地 `docs/v2/02a/source-evidence.md`）：Envoy v1.40.2 `b2d89e0ae53916f28770771fbdd49c5c99c5c5a2`、v1.39.6 `aacd0340210b536e99ec44ebe59ab9d16b259552`；Redis 8.12.1 `ee35d3c2accbd98d304b2720cca576ea4ec88f9f`、8.10.0 `5279a8d44818a5ca51e9abb91a9b8ce481d3c88b`；Valkey 9.2.1 `d1a551720f5feb1a2ff5b9a7b5e22520ae77eeef`、8.1.0 `67c8683792fc9ab7e295f833478eca180c5e4691`。本地仓库 HEAD 为 `bc403147fa220c83cad0f17c06513fe6385241708aad60d938216007b9145b43`（`bc40314`），`docs/`、`samples/`、`labs/`、`scripts/` 无本地修改；因此本地研究记录与候选声明的 MBI 固定 revision 对齐。

### 1.3 审查者、独立性与时间

- 实际独立 reviewer：`OfflineReview02A`，omp 独立子上下文，模型 `deepseek/deepseek-flash`。
- 独立性：调用方明确确认本上下文与作者分离，未读取作者会话；不把角色改名当作独立证据。
- UTC 审查时间：`2026-12-09T08:07:28Z`。
- 网络边界：本次审查未使用任何网络工具、web search、GitHub API、`git ls-remote`/`fetch` 或外部来源检索；全部判断来自本地固定文件、本地 git 对象与本地证据归档。远程源码字节、远程 CI 状态与发布状态因此只按本地记录评估，并在第 6 节标为未验证。

### 1.4 Source v1 候选摘要

按 `references/reviewing.md` 的固定命令计算（元数据移除 `status/review` 后 canonicalize；正文、来源、资源取原始字节）：

```json
{
  "metadata_sha256": "54dec1750c91dbc29988dae6fdd160ca93279dd38c33a7016316bd61704fb8d2",
  "body_sha256": "83baa3aa121b18a91466bc7f0f4dd6d08736ebb07b050083ca0fe5ce88b4da08",
  "sources_sha256": "4c362a09a5a0c676005608ab38b509a27ec0fd247b225decedc8f429ef40dd08",
  "resources": {
    "l1-model-02a": "5fdb278b1ce7ad6b0723a0b096f58c3c4e870676d4a564feadde5bb09a19d705"
  }
}
```

### 1.5 实际读取的候选、Profile、来源与资源

- 候选：`content.md` 全 634 行；`lesson-source.json` 全 116 行；`sources.json` 全 399 行（40 个 source 条目）。
- 资源：`samples/v2/week-02/02a-source/model.js` 全 238 行（含 `simulate` 口径与常量；只读，不执行）。
- 项目研究与契约：`docs/v2/02a/README.md`、`docs/v2/02a/content.md`（旧版对照）、`docs/v2/02a/handout.md`、`docs/v2/02a/source-evidence.md`、`docs/v2/02a/validation.md`、`docs/v2/02a/evidence/run-record.md`、`data-dictionary.md`、`experiment-plan.md`、`diagnosis.md`、`docs/v2/02a/evidence/runs/47611386275/manifest.json`、`summary.json`；`docs/v2/audit/baseline-audit.md` §6（R01–R09、U01–U06、§6.2 场景值）；`docs/v2/02a/evidence/README.md`；`docs/v2/02a/diagram-design.md`（目录存在，本轮按需未逐行引用）。
- 40 个 source ID：`envoy-threading-model`、`envoy-connection-pooling`、`envoy-cluster-manager-h`、`envoy-cluster-manager-cc`、`envoy-conn-pool-h`、`envoy-conn-pool-cc`、`envoy-http-conn-pool-h`、`envoy-http-conn-pool-cc`、`envoy-http1-conn-pool`、`envoy-http2-conn-pool`、`envoy-circuit-breaking`、`envoy-cluster-stats`、`envoy-router`、`envoy-conn-pool-test`、`envoy-139-conn-pool`、`redis-server-h`、`redis-networking`、`redis-iothread`、`redis-server-c`、`redis-t-list`、`redis-blocked`、`redis-slowlog-test`、`redis-config`、`redis-conf`、`redis-810-config`、`valkey-server-h`、`valkey-io-threads`、`valkey-networking`、`valkey-server-c`、`valkey-io-threads-test`、`valkey-810-config`、`mbi-model-02a`、`mbi-run-record`、`mbi-data-dictionary`、`mbi-experiment-plan`、`mbi-ci-run`、`mbi-probe-workflow`、`mbi-public-valkey`、`mbi-source-evidence`、`mbi-validation`。
- 26 个证据 ID（E01–E09、RE01–RE09、V01–V08）逐项与 `docs/v2/02a/source-evidence.md` 的同一 revision 记录对照；候选正文 387–452 行的表格、477–528 行的 L2/L3 卡与本地记录数值一致。

### 1.6 结论摘要

- 候选正文的三条机制链、七段结构、K02 知识位置、144 组 L1 模型口径、九组场景与 B→B/慢 反例、L1/L2/L3 分层及完整订单读链路待复现说明均可核查，且与本地固定记录一致。
- 唯一的硬门禁非通过项是 T10：候选包没有独立讲义路径；项目现有的唯一独立讲义 `docs/v2/02a/handout.md` 第 27 行仍沿用修订前的 A→B 归因（“这样只有槽数变了”），与候选正文第 368 行的“这同时改变了到达率与槽数；应先比较 A@200→B”矛盾。该讲义是项目 README 指定的独立阅读入口，属于本课 T10 契约，故本报告总体为 `changes-required`，而不是 `pass`。
- 远程源码字节、远程 CI 状态、上游测试执行、L1 模型重跑、HTML/浏览器和完整订单读链路 L3 均未在本轮执行或获取；这些列为未验证，不写成通过或失败。

## 2. 逐项证据

| criterion | outcome | evidence | location | severity | required_action |
|---|---|---|---|---|---|
| T01 工程问题、受众、目标、课型、预计用时、产出 | pass | 唯一工程问题为“一次正常命中的订单读请求，CPU 总量有余量，为什么端到端 p99 先失控”；3 个目标分别落在定位、异常预测、证据选择；A 型“认识问题”；核心 35–45 分钟、全路径 50–65 分钟（估计非实测）；产出为三段因果链、三组模型对照、一个生产指标与反证。 | `content/02A/content.md:1-18`、`:42-51`；`content/02A/lesson-source.json:4-10`；`docs/v2/02a/README.md:3-5` | informational | none |
| T02 七段语义与章节锚点 | pass | 元数据 7 个 section 与正文 7 个二级标题逐字相等，顺序为 orientation、system、mechanism、workbench、implementation、evidence、acceptance；每个标题前有唯一 `<a id>` 锚点；导读/定位先于工作台，实现解剖与验证分列；validate 退出 0。 | `content/02A/lesson-source.json:16-51`；`content/02A/content.md:1-2`、`:53-54`、`:99-100`、`:318-319`、`:386-387`、`:454-455`、`:542-543` | informational | none |
| T03 统一订单系统定位、参与边界、读写/同步异步/权威派生 | pass | D1 含客户端、Envoy、Go 订单 API、Redis/Valkey、MySQL 订单真值、Outbox、Kafka、Go 投影 Worker；实线同步、虚线异步；明确 C/E/G/R 为本次参与节点，M/O/K/W 为背景；命中路径与未命中/受控回源分开；MySQL 权威、缓存派生；表 88–95 列出参与/观察/边界；Kafka lag 不冒充同步池等待。 | `content/02A/content.md:53-71`、`:86-97` | informational | none |
| T03 跨层因果链、前置与回访 | pass | “Redis 普通命令 40 ms → Go cache RTT 与连接占用变长 → Envoy upstream stream 与本地池槽更晚释放 → 后续请求在池/stream 等待 → 客户端超时”四步具体；反向“超时当 miss → 回源 → MySQL 连接/锁 → 入口积压”；K01 前置、K02 当前、K03/K04 下一站、W03/W04/W19/W21/W30 回访；元数据 K02；前置 01C 在 index.html 有定义。 | `content/02A/content.md:73-84`、`:97`；`content/02A/lesson-source.json:12-14`、`:112`；`index.html:382-386` | informational | none |
| T04 机制一：连接池的约束→推导→对象→正常/异常→取舍→证据 | pass | 约束为跨 worker 全局状态与 stream 容量（H1 一槽、H2 多 stream、SETTINGS、active breaker）；对象表给出 `ThreadLocalClusterManagerImpl`、`host_http_conn_pool_map_`、`ConnPoolImplBase` 的 ready/busy/connecting 与 pending 所有权、`ActiveClient` 的 `remaining_streams_`；正常路径 `newStreamImpl`→ready attach→active breaker→`onPoolReady`，无 ready 时 pending breaker/建连，`onUpstreamReady`/`onStreamClosed` 释放；异常含 pending/active overflow、建连失败/load shed、SETTINGS 容量债务；取舍给出“槽数÷占用”并把 H1/H2 成本转移到下游；E01–E09 支撑。 | `content/02A/content.md:108-181`、`:404-416`；`docs/v2/02a/source-evidence.md` E01–E09 | informational | none |
| T04 机制二：Redis/Valkey 网络并行与普通命令串行 | pass | 先给“完全并行需冲突/原子/同步；只抽网络读写保留主线程执行”的设计推导；Redis 用 `client.tid`/`running_tid`/`io_flags` 与 `IOThread` 列表、`CLIENT_IO_PENDING_COMMAND`→`enqueuePendingClientsToMainThread`→主线程 `processClientsFromIOThread`→`processPendingCommandAndInputBuffer`→`call`；Valkey 用 `io_read_state`/`io_write_state`、SPMC inbox/MPSC outbox、`trySendReadToIOThreads`、`ioThreadReadQueryFromClient`、`handleReadJobs`/`processClientIOReadsDone`，普通命令仍在主线程 `call`；异常区分慢命令、BLPOP 让出、脚本/后台任务、`blocked_clients` 非队列、SLOWLOG 不含执行前等待；固定版本差异与静态 A/B 取舍明确。 | `content/02A/content.md:183-273`、`:418-443`；`docs/v2/02a/source-evidence.md` RE01–RE09、V01–V08 | informational | none |
| T04 机制三：排队、局部余量与尾分位 | pass | 由 4 ms/道=250/s、2 ms/命令=500/s 推导 500/s 到达时单 I/O 道积压、4 道后执行道无长期余量、第 12 条 +38 ms 的后续等待；D6 表达池/网络/执行/返回与释放；8 逻辑核单核满=12.5% 的理想例明确“不能反推真实 CPU”；Little 定律限定为稳定长期平均；三类反证含“p99 降但失败增”。 | `content/02A/content.md:275-316` | informational | none |
| T05 六张图的唯一研究问题、图例与抽象边界 | pass | D1、D2、D3、D4、D5、D6 均有前置研究问题与图后解释；D1 区分同步/异步与背景节点；D2 明确实线本地池、虚线共享 breaker、“不画借槽”；D3 标注不画 preconnect/early data/取消等；D4/D5 标注虚线交接、实线同线程调用及 worker 完成≠命令完成；D6 说明各阶段等待/服务对象；源码确认、文档确认、读测试、教学抽象在 445–452 行分开。 | `content/02A/content.md:58-71`、`:116-131`、`:146-167`、`:199-215`、`:227-244`、`:289-300`、`:445-452` | informational | none |
| T06 实现解剖：对象职责、所有权、方法、正常/异常、观测 | pass | 正文给出 Envoy 三个对象层级与 cluster resource manager 的共享/本地边界、Redis client/IOThread/主线程职责、Valkey client/共享队列/主线程职责；正常路径与异常路径（overflow、建连失败、SETTINGS、残缺协议、错误/关闭、阻塞/pubsub 留主线程、inbox/outbox 满）均可定位；观测信号与“gauge 非等待时长、SLOWLOG 非整体 RTT、blocked_clients 非命令队列”边界明确。 | `content/02A/content.md:133-181`、`:189-257`、`:387-452` | informational | none |
| T06 固定版本、证据 ID、来源状态与不可伪造边 | pass | 六个版本 tag、commit、UTC 日期与本地 source-evidence 一致；26 个 E/RE/V ID 的锚点、主张、状态（文档确认/源码确认/读测试）可在本地记录中逐项对应；候选明确“读测试≠执行通过”“文档确认≠现场生效”“源码行号不是跨版本承诺”；未发现与本地记录相反的符号或调用边。远程源码字节本身未获取，见第 6 节。 | `content/02A/content.md:391-452`；`docs/v2/02a/source-evidence.md` 全文 | informational | none |
| T07 引导：预测→步进/对照→观察→解释→验证 | pass | 工作台先给模型口径与假设，再给可作答预测（C 1→4 与 D 4→2 哪个更可能改善、首个等待与结果），九组场景表、四步引导（A@200→B、C→C/io4、D→D/无慢、B→B/慢 反例）、观察与解释；单变量归因、失败分母、p99 无样本语义明确；本 Draft 明确不执行模型、不渲染工作台。 | `content/02A/content.md:319-378` | informational | none |
| T07 复位、页面隐藏、预测清除、暂存保留 | pass | 明确“场景或参数变更复位当前运行并清除预测，但保留已暂存的对照；普通复位保留参数、预测与暂存状态；页面隐藏时停止计时器”；多参数同时变化不能单独归因；与 baseline-audit U01/U02/U04 及 validation 的“切场景保留暂存、页面隐藏暂停”一致。 | `content/02A/content.md:380-382`；`docs/v2/audit/baseline-audit.md:161-165`；`docs/v2/02a/validation.md` U01/U02/U04 | informational | none |
| T08 L1/L2/L3 分层、指标、分母、缺失与模拟边界 | pass | L1 只回答定义模型内的首个等待/峰值/分母/p99，不回答真实吞吐、Envoy 分布、Go 调度、TLS、MySQL、生产 p99；L2 两卡均标来源、环境、版本、样本、失败、p95/p99/max、缺失；L3 区分 CI 已执行的局部探针与“学员本机待复现”；完整订单读链路明确未执行并给出接口、固定负载、预热/测量/排空、重复、容量阶梯、四组对照、MySQL 对账、null/分母规则；未把模型/归档冒充实测。 | `content/02A/content.md:455-528`；`docs/v2/02a/evidence/run-record.md`；`data-dictionary.md`；`experiment-plan.md` | informational | none |
| T08 L1 144 组模型口径与场景值 | pass | 每轮 100 条、100/200/250/500/s（10/5/4/2 ms）、槽 1/2/8/32、I/O 1/2/4×4 ms、单执行道 2 ms 或 #12 40 ms 或全 6 ms、返回 1 ms、deadline 60 ms、FIFO 上限 24、nearest-rank p99；九组场景值与 validation.md §1 及 baseline-audit §6.2、归档 summary 的模型口径一致；B→B/慢 的 27→11、73→89、59→27 ms 反例准确；144=4×4×3×3。 | `content/02A/content.md:323-371`；`docs/v2/02a/validation.md` §1；`docs/v2/audit/baseline-audit.md` §6.2；`content/02A/lesson-source.json:62-99` | informational | none |
| T08 L2 CI 证据卡数值与统计细节 | pass | CI 运行 ID、attempt、触发 SHA、run_id、环境、4 逻辑核/EPYC 9V45、容器 2 CPU/512 MiB/pids 128、Redis 8.12.1/epoll/linux-amd64、repo digest 与 image ID、配置、起止 UTC 均与本地 `manifest.json` 一致；六窗口 3544 次 PING 成功、0 timeout/0 other_error、p95/p99/max、EVAL RTT/SLOWLOG、overlap 1 与本地 `summary.json` 一致；明确 p99 只取 590 个成功样本第 585 位、max 不等同 p99、第二轮 recovery p99 高于 slow 的反例。 | `content/02A/content.md:475-500`；`docs/v2/02a/evidence/runs/47611386275/manifest.json`；`summary.json` | informational | none |
| T08 L2 公开 Valkey 案例与边界 | pass | 来源、日期、CM4 环境、时钟、Raspbian/Compose、`valkey/valkey:latest` 无具体版本、SET/GET 1000 万、pipeline 16、5 线程、5 与 2 线程的 req/s/p50 表均与本地 `runs/valkey-public-cm4.json`/run-record 一致；明确无逐请求记录、run ID、完成样本、p99、失败/超时、窗口、重复、digest，不作严格单变量或 9.2.1 外推。 | `content/02A/content.md:502-513`；`docs/v2/02a/evidence/run-record.md` §2 | informational | none |
| T08 L3 实际执行、清理与待复现 | pass | 明确 CI 探针真实执行两轮、清理确认（容器不存在、空 keyspace 前后 0、PING 均 PONG），但只是单缓存闭环 PING/EVAL，不是订单读链路；学员本机 L3 待复现；当前 W01 只有 MySQL/Go API/Envoy 与写订单路径，无 GET/cache 接口；完整链路需求与 experiment-plan 一致。 | `content/02A/content.md:515-528`；`docs/v2/02a/evidence/experiment-plan.md` §1–§4 | informational | none |
| T09 实验设计、备选、取舍与反证 | pass | 三个可证伪假设各给首选真实证据、能推翻/限制的观察、单变量改动；设计取舍表给 H1/H2、缓存 I/O 线程、超时当 miss 回源、拆大命令、只看成功 p99 五项的收益/代价/条件/回退/验证；至少一个反例（B→B/慢）与“成功 p99 降但失败增不判改善”；完整链路未跑时只验设计并保留待复现。 | `content/02A/content.md:457-465`、`:530-540`、`:589-596` | informational | none |
| T10 独立完整讲义路径与两路径一致性 | required | 候选包 `lesson-source.json` 只声明 7 个正文 section 与 1 个 experiment resource，没有讲义 section/资源；项目 README 把 `docs/v2/02a/handout.md` 定义为“连续自然中文独立讲义、#8 默认折叠的独立阅读入口”。该讲义第 27 行仍写“把 A 调到每秒二百个请求，再把八个槽改成一个，就得到 B；这样只有槽数变了”，而候选正文第 368 行明确“这同时改变了到达率与槽数，不能直接把差异全部归因于槽；正确做法是先比较 A@200 → B：只改槽数”。两路径对同一 A/B 对照的归因相反；T10 的“关键事实/假设一致、独立可读”硬门禁未通过。 | `docs/v2/02a/README.md:13`；`docs/v2/02a/handout.md:27`；`content/02A/content.md:368`；`content/02A/lesson-source.json:15-51` | required | 将 handout.md:27 改成 A@200→B 的单变量表述（先把 A 调到 200/s 得 A@200，确认 8 槽无等待；再只把 8 槽改成 1 槽得 B），并在候选/课程交付中明确声明该讲义为独立路径（或作为 #8 交付件记录）；修改后对讲义与候选重新做独立审查并绑定新摘要。 |
| T11 理解验收：机制、异常、迁移、答案与产出 | pass | 四类题：机制复述（ready→attach vs pending→ready、跨 worker 空位、breaker 两道约束）；异常预测与反证（C 1→4 vs D 2→4；p99 59→27 但超时/拒绝增加）；证据选择（pending 上升、CPU 25%、cache RTT 上升、SLOWLOG 正常；blocked_clients 能否证明积压）；迁移与设计（超时回源+H2 上限、Kafka lag）；答案在 618–630 行、题面在前、有理由/反例/条件；课后产出与自检明确；前置 K01 回忆有作答空间。 | `content/02A/content.md:543-630` | informational | none |
| T12 HTML、file://、浏览器、键盘、窄屏、字体缩放、减少动效 | unverified | 候选为 Markdown-only Draft，正文末明确“正式发布、索引与 HTML 渲染不在本 Draft 的范围”；本轮未运行 HTML、Mermaid 渲染、浏览器、`validate-lesson.py`、`test-02a.mjs`、smoke 或页面检查。 | `content/02A/content.md:632-634`；`learning.yaml` generation.mode | informational | 在 #8/#9 的渲染产物上执行项目 T12/D01–D10 的实际浏览器、离线、键盘、窄屏、字体缩放、减少动效检查；不能用本报告替代。 |
| T13 A 型课完成度 | pass | A 型“认识问题”：能解释三机制、定位首个等待、完成引导预测与反证、选择真实证据；产出与 T01 目标对应；实际学习者的三组模型对照/口述/指标选择属于学习活动，未在本轮执行。 | `content/02A/content.md:42-51`、`:543-596`；`content/02A/lesson-source.json:5` | informational | none |
| T14 范围、路径、发布与回归 | pass | 候选 `status: draft`，未设置 reviewed/content-ready，未改 index/manifest、正式 02A、labs、路线或发布记录；`content/02A` 只有 3 个候选文件；未执行发布；旧课回归在 validation.md 有 R01–R09/U01–U06 记录，本轮不把内容审查当作浏览器回归。 | `content/02A/lesson-source.json:109`；`content/02A/content.md:632-634`；`docs/v2/02a/validation.md` §2–§4 | informational | none |
| 项目专用：K02、前置 01C、K03/K04、回访周 | pass | 元数据 `extensions.mbi.knowledge_nodes: ["K02"]`；正文前置 K01、当前 K02、下一站 K03/K04；W03/W04/W19/W21/W30 回访；前置课程 01C 在 index.html 有正式条目；与 knowledge-map K02 的 W02→W04/W19/W21/W30 一致。 | `content/02A/lesson-source.json:12-14`、`:110-114`；`content/02A/content.md:20-28`、`:97`；`knowledge-map.md` K02；`index.html:382-386` | informational | none |
| 项目专用：144 组模型与反例 | pass | 参数 4×4×3×3=144；九组场景含 A/B/C/D、A@200、C/io4、D/无慢、D/io2、B/慢；B/慢 反例明确成功样本 27→11、失败 73→89、p99 59→27 ms，不判改善；L1 数值与 validation §1 及 baseline-audit §6.2 完全一致。 | `content/02A/content.md:323-371`；`content/02A/lesson-source.json:62-99`；`docs/v2/02a/validation.md` §1；`docs/v2/audit/baseline-audit.md` §6.2 | informational | none |
| 项目专用：一槽 100/s 占用假设（4 ms I/O+命令+1 ms 返回） | pass | 正文明确 100/s、1 槽、全 6 ms 时槽占用约 11 ms=4+6+1，大于 10 ms 到达间隔，第 2 条先在池；同配置全 2 ms 时 7 ms=4+2+1，第 2 条到达前槽已释放，无池等待；模型常量与 `admit`/`replyEnd`/`active--` 语义支持该算术；并明确“首个等待位置由下游占用与到达间隔共同决定，不能笼统说首个等待不是池”。 | `content/02A/content.md:338`；`content/02A/content.md:327`；`samples/v2/week-02/02a-source/model.js:23-80` | informational | none |
| 项目专用：D4 发送方/接收方顺序与 running_tid 所有权 | pass | D4 与正文明确 I/O 线程先禁用 client 读写、从本地 list 摘除，再批量/通知移交；主线程在 `processClientsFromIOThread` 接收、校验、设置 `running_tid = main`，再进入 `processPendingCommandAndInputBuffer`→`processCommand`→`call`；响应可交回 I/O；两者不能同时读写同一 client；与 RE02/RE03 本地记录一致。 | `content/02A/content.md:189-215`；`docs/v2/02a/source-evidence.md` RE02、RE03 | informational | none |
| 项目专用：场景/参数变更清预测、保留暂存；普通复位保留参数/预测/暂存 | pass | 第 382 行明确场景或参数变更复位当前运行并清除预测，但保留已暂存对照；普通复位保留参数、预测与暂存；页面隐藏停止计时器；与 U01/U02/U04 一致。 | `content/02A/content.md:380-382`；`docs/v2/audit/baseline-audit.md:161-165` | informational | none |
| 元数据 experiment.parameters 完整性 | suggestion | `parameters` 声明 requests、rates、slots、io_lanes、command patterns、reply_ms、pending_limit、deadline、percentile、combinations、presets，但没有固定 `io_ms: 4`、单执行道 `exec_lanes: 1`、到达模式；正文第 327 行与模型常量有这些值。机器读取资源参数时会缺少一槽 100/s 假设所需的 4 ms I/O 与单执行道。 | `content/02A/lesson-source.json:62-83`；`content/02A/content.md:327`；`model.js` `simulate` | advisory | 在 `parameters` 增加 `io_ms: 4`、`exec_lanes: 1`（以及 `arrival: open-loop, interval derived from rate`），使资源参数与正文/模型一致；不影响正文结论。 |
| 图 D6 / D1 与正文的局部一致性 | suggestion | D6 只画到达→池→I/O→执行→返回→释放槽；正文同段还讲“池满时从独立出口拒绝”和“客户端 deadline 是覆盖全链的观测轴”，图未画拒绝出口或 deadline 轴。D1 把“事件发布器”作为 Outbox→Kafka 的边标签，没有独立节点；课总规格的统一系统图含事件发布器节点。 | `content/02A/content.md:289-300`、`:58-71`；`curriculum-spec.md` 统一业务实验图 | advisory | D6 增补拒绝出口/deadline 注释或明说图刻意省略；D1 增补“事件发布器”节点（可标背景）或明确它是边上的进程标签，以保持图文/统一系统一致。 |
| T07/T11 预测揭晓与 UI 契约完整性 | suggestion | 预测在第 340–348 行，紧接第 350–362 行九组结果表，静态源中读者可直接看到 C/io4 与 D/io2 的答案；自由探索契约第 382 行未写“初始暂停、自动播放遵循 reduced-motion、未完成不可暂存、无 p99 不可比较”。baseline-audit U02/U04 要求这些行为，lesson-spec §7 要求预测答案默认隐藏、初始不自动推进。 | `content/02A/content.md:340-362`、`:380-382`；`lesson-spec.md` §7；`docs/v2/audit/baseline-audit.md:163-165` | advisory | 在渲染行为契约中明确：初始暂停；预测提交/揭晓前不显示九组结果与答案；自动播放遵循 reduced-motion；未完成轮不可暂存；无成功样本的 p99 不可比较；补入自由探索段并由 #8 检查。 |
| 来源、版本、摘要、validate 与独立性 | pass | `sources.json` 40 条，schema 通过；六个版本与本地 source-evidence 一致；候选摘要计算成功；validate 退出 0、diagnostics 空；本轮为独立上下文且未联网。远程字节/CI 状态/上游测试见第 6 节。 | `content/02A/sources.json`；`docs/v2/02a/source-evidence.md`；第 5 节命令记录 | informational | none |
| 远程源码字节、远程 CI 状态、上游测试执行 | unverified | 六个固定 SHA 的 Envoy/Redis/Valkey 原始文件、release/prerelease 状态与 Actions run 47611386275 的 live 状态未获取；本地 `docs/v2/02a/source-evidence.md` 与归档 `manifest.json`/`summary.json` 在 HEAD `bc40314` 支持候选主张。上游测试仅 test-read，未编译/运行。 | `content/02A/content.md:391-452`、`:475-500`；`docs/v2/02a/evidence/runs/47611386275/manifest.json`；`summary.json` | informational | 若需最终字节级来源认证，在授权网络环境按固定 SHA 重新获取源码/发布状态与 CI artifact；本轮不把本地记录升格为远程字节验证。 |
| L1 模型执行与 Mermaid/HTML 渲染 | unverified | 本轮未运行 `model.js`/`verify-models.cjs`、未渲染 6 张 Mermaid、未执行 HTML/浏览器；validation.md 记录 2026-12-05 的 144 组合回归，但本轮未重跑；候选正文明确“本 Draft 未重新执行模型”。 | `content/02A/content.md:334`、`:632-634`；`docs/v2/02a/validation.md` §5 | informational | 在 #8/#9 或授权验证任务中运行 144 组回归、渲染检查与浏览器验收；本报告不把模型回归或视觉渲染当作已通过。 |
| 完整订单读链路 L3 与学习者本机执行 | unverified | 候选明确 CI 探针仅局部、学员本机 L3 待复现；完整 Envoy→Go→cache→MySQL 链路未执行；当前 W01 无 GET/cache 接口；本轮未执行任何实验。 | `content/02A/content.md:515-528`；`docs/v2/02a/evidence/experiment-plan.md` §1 | informational | 由 W02B 建立只读接口、固定发压/采集/MySQL 对账后再执行；保留“未复现”，不填 run_id。 |

## 3. 总体结论

| 总体 outcome | 依据 |
|---|---|
| `changes-required` | 无 blocker；候选正文的核心技术/教学门禁（T01–T09、T11、T13、T14 与项目专用 K02/144/一槽假设/D4/复位/暂存）均通过。T10 存在一个 `required`：独立讲义 `docs/v2/02a/handout.md:27` 与候选正文 `content.md:368` 对 A→B 的单变量归因矛盾；候选包也没有声明/包含讲义路径。按 Review Report v1.0，有 required 即不能为 pass。 |

- 不计算总分，不用其他通过项抵消 T10。
- 无核心未验证：远程源码字节、远程 CI、上游测试、L1 重跑、HTML/浏览器、完整 L3 均已明确披露，不影响本报告对候选正文事实与教学结构的判断；但它们不能写成通过。
- 若项目决定讲义不属于本 Source 包，应把该决定记录为显式交付边界，并在 #8 前修正 `handout.md:27`；否则 T10 仍为未关闭的 required。

## 4. Findings（非 pass）

### F1 · required · T10 独立讲义与正文矛盾

- 证据：`docs/v2/02a/README.md:13` 指定 `handout.md` 为“连续自然中文独立讲义、#8 默认折叠的独立阅读入口”；`docs/v2/02a/handout.md:27` 写“把 A 调到每秒二百个请求，再把八个槽改成一个，就得到 B；这样只有槽数变了”；`content/02A/content.md:368` 写“A 调到 200/s，再只把 8 槽改成 1 槽得到 B。这同时改变了到达率与槽数，不能直接把差异全部归因于槽。正确做法是先比较 A@200 → B：只改槽数”.
- 影响：T10 要求两条路径的关键事实、假设与结论一致；讲义仍保留修订前的 A→B 归因，读者可能把两个参数变化误读为只改槽数。候选包没有讲义 section/资源，项目讲义是唯一独立路径。
- required_action：改写 `handout.md:27` 为 A@200→B 的单变量表述；在候选或交付记录中明确讲义路径；修改后重新独立审查并绑定新摘要。

### F2 · suggestion · 元数据 experiment.parameters 缺少固定 I/O 4 ms 与单执行道

- 证据：`lesson-source.json:62-83` 有 `io_lanes`、`reply_ms`、命令模式、deadline、pending_limit，但没有 `io_ms: 4`、`exec_lanes: 1`；正文 `content.md:327` 与 `model.js` 有这些值。
- 影响：机器读取 experiment 参数时无法从元数据重建一槽 100/s 的 7/11 ms 占用假设；正文与模型仍一致。
- required_action：补 `io_ms: 4`、`exec_lanes: 1`（可加 `arrival: open-loop`）；不影响结论。

### F3 · suggestion · 图 D6/D1 与正文的局部差异

- 证据：D6（`content.md:289-300`）未画池满拒绝出口与客户端 deadline 轴，正文同段明确提到；D1（`content.md:58-71`）把“事件发布器”作为边标签，未画独立节点，而课程统一系统图含该节点。
- 影响：不影响三机制理解；T05/T03 的图文一致性可再收紧。
- required_action：D6 增加拒绝出口/deadline 注释或明说省略；D1 增加事件发布器节点或明确其边标签语义。

### F4 · suggestion · T07/T11 预测揭晓与 UI 行为契约

- 证据：预测在 `content.md:340-348`，紧接 `350-362` 的九组结果表；第 382 行的自由探索契约未写“初始暂停、reduced-motion、未完成不可暂存、无 p99 不可比较”，而这些是 baseline-audit U02/U04 与 lesson-spec §7 的行为。
- 影响：静态源中预测答案可直接看到；渲染实现可能丢失原课 U02/U04 能力。
- required_action：在渲染契约中写清初始暂停、揭晓前隐藏答案/结果、reduced-motion、完成才可暂存、无样本 p99 不可比较；由 #8 验证。

## 5. Actually run（实际执行）

以下均为本地只读命令；未执行课程代码、模型、实验、测试、HTML、Mermaid 或浏览器。

1. Profile API（固定 Toolkit 代码）：
   `node --input-type=module -e 'import { pathToFileURL } from "node:url"; const { loadProjectProfile } = await import(pathToFileURL(process.argv[1]).href); console.log(JSON.stringify(await loadProjectProfile(process.argv[2])));' /tmp/learning-toolkit-t08/.learning-toolkit/src/profile.js /tmp/learning-toolkit-t08`
   结果：exit 0；返回 `project: modern-backend-infrastructure`、`profile_version: 1`、`generation.mode: markdown-only`、`publishing.enabled: false`。
2. CLI 用法：
   `node /tmp/learning-toolkit-t08/.learning-toolkit/bin/learning-toolkit.mjs`
   结果：exit 2；`CLI_USAGE`，提示 validate/install/verify 命令。
3. Toolkit 结构校验：
   `node .learning-toolkit/bin/learning-toolkit.mjs validate --profile /tmp/learning-toolkit-t08 --lesson /tmp/learning-toolkit-t08/content/02A/lesson-source.json --format json`
   结果：exit 0；`{"diagnostics": []}`。结构通过不等于教学通过。
4. Source v1 摘要（`references/reviewing.md` 固定命令，参数 `.learning-toolkit`、项目根、`content/02A/lesson-source.json`）：
   结果：exit 0；`metadata_sha256 54dec175...`、`body_sha256 83baa3aa...`、`sources_sha256 4c362a09...`、`resources.l1-model-02a 5fdb278b...`。读完正文后立即重算，byte-for-byte 相同。
5. 候选文件清单：
   `find content/02A -type f -printf '%P %s %T@\n' | sort`；`sha256sum content/02A/*`；`realpath content/02A content/02A/content.md content/02A/sources.json samples/v2/week-02/02a-source/model.js`。
   结果：3 文件（content.md 62192 bytes、lesson-source.json 3901、sources.json 18360）；sha256 为 `83baa3aa...`、`0a45f88e...`、`4c362a09...`；realpath 均在 `/tmp/learning-toolkit-t08` 内；资源 `samples/v2/week-02/02a-source/model.js` 在项目内。
6. 本地证据 revision：
   `git cat-file -t bc403147fa220c83cad0f17c06513fe6385241708aad60d938216007b9145b43` → `commit`；`git rev-parse HEAD` → `bc40314`；`git status --porcelain docs samples labs scripts` → 空；`git diff --stat` 仅 `index.html`（用户已有改动，不在候选）。说明本地 `docs/v2/02a` 与 `samples/v2/week-02/02a-source/model.js` 在候选声明的固定 revision 上。
7. 章节/来源数量只读检查：
   `node -e` 比较 `lesson-source.json` 的 7 个 heading 与正文 7 个 `##` 标题 → 逐字相等；`jq '.sources | length' content/02A/sources.json` → 40。
8. 证据归档核对：读取 `manifest.json`、`summary.json`，与候选 L2 卡数值逐项比对（3544 PING、0 timeout/other_error、p95/p99/max、EVAL RTT/SLOWLOG、overlap 1）。未打开每个 `r*.json` 原始逐请求文件；未运行 `verify-probe.py`。
9. 审查结束后再次重算 Source v1 摘要并重看候选清单：与初始值 byte-for-byte 相同；候选目录无新增/修改。

## 6. Unverified（未验证）

| 项 | 原因 | 影响与下一步 |
|---|---|---|
| 六个固定 SHA 的远程源码字节、release/prerelease 状态 | 本轮禁止网络；未 `git ls-remote`/fetch、未 GitHub API | 用本地 `docs/v2/02a/source-evidence.md`（HEAD bc40314）评估；若需字节级认证，在授权网络环境按 SHA 重新获取。不把本地记录写成远程字节已验证。 |
| GitHub Actions 47611386275 的 live 状态与 artifact | 本轮禁止网络；只读本地归档 | 本地 manifest/summary 与候选数值一致；若需独立认证，在授权环境重取 artifact 并核对哈希/运行状态。 |
| 上游 Envoy/Redis/Valkey 测试执行 | 只读 test-read；未编译/运行 | 候选明确“未运行上游测试套件”；不写成测试通过。 |
| L1 模型 144 组合重跑 | 本轮不执行模型/实验；只读 model.js 与 validation 记录 | validation.md 记录 2026-12-05 的 `verify-models.cjs` 通过；本轮未重跑。若需复算，在授权验证任务中运行并保留输出。 |
| 6 张 Mermaid 渲染 | 本轮不渲染 Mermaid | 只检查围栏语法与图文/图例文字；实际渲染由 #8/#9 浏览器验收。 |
| HTML、file://、键盘、窄屏、字体缩放、减少动效、模板校验、smoke | 候选为 Markdown-only Draft；本轮不执行 HTML/浏览器 | #8/#9 执行 T12/D01–D10；本报告不用静态检查替代。 |
| 学习者本机 L3、完整 Envoy→Go→cache→MySQL 链路 | 候选明确待复现；W01 无 GET/cache 接口；本轮不执行实验 | 由 W02B 建立只读接口、固定发压、采集与 MySQL 对账；保留“未复现”。 |
| 讲义渲染与 T10 的两路径实际阅读 | 候选包不含讲义；项目讲义在 docs/v2/02a，未渲染 | F1 已把讲义矛盾列为 required；渲染后需重新独立审查。 |
| 发布/index/manifest | 本轮不发布；候选 status draft | 后续授权任务单独检查；不能把审查记录当发布许可。 |

## 7. Candidate digest、清单与未变更证据

- `metadata_sha256`：`54dec1750c91dbc29988dae6fdd160ca93279dd38c33a7016316bd61704fb8d2`
- `body_sha256`：`83baa3aa121b18a91466bc7f0f4dd6d08736ebb07b050083ca0fe5ce88b4da08`
- `sources_sha256`：`4c362a09a5a0c676005608ab38b509a27ec0fd247b225decedc8f429ef40dd08`
- `resources.l1-model-02a`：`5fdb278b1ce7ad6b0723a0b096f58c3c4e870676d4a564feadde5bb09a19d705`
- 候选文件清单（初始/最终相同）：`content.md` 62192 bytes `83baa3aa...`；`lesson-source.json` 3901 bytes `0a45f88e...`；`sources.json` 18360 bytes `4c362a09...`。
- 候选未变更：审查前后 Source v1 摘要 byte-for-byte 相同；`find` 的 mtime/size 相同；未向 `content/02A` 写入任何文件；未编辑候选、未改 `status`、未附加 review、未改 index/进度/发布。
- 本报告只适用于上述摘要；讲义 `docs/v2/02a/handout.md` 不在候选摘要内，但 F1 的 required 需要在其修改后重新审查讲义与候选。

## 8. 输出与生命周期

- 输出文件：`review.md`（本文件）与 `review.json`（Source v1 审查记录）；先写 `review.staging/`，复核后一次重命名为 `review/`。
- `review.json` 的 `report` 为 `review.md`，`report_sha256` 为本报告原始字节 SHA-256，`reviewer` 为 `OfflineReview02A`（独立 omp 子上下文，模型 `deepseek/deepseek-flash`），`reviewed_at` 为 `2026-12-09T08:07:28Z`，`outcome` 为 `changes-required`，`candidate` 为上述摘要。
- 不把候选提升为 `reviewed`/`content-ready`，不把它附加到候选，不更新进度或发布；后续项目任务只有在摘要仍匹配且自身门禁通过时才能附加记录或推进生命周期。

## 9. 失效与复审

- 本报告结论仅适用于第 7 节的候选摘要与第 1.4 节完整摘要。元数据除 `status/review` 外任何字段、正文、来源或 `model.js` 任一字节变化后，报告立即失效。
- 报告不得静默改写；`review.md` 字节变化会使 `review.json.report_sha256` 校验失败；结论/记录变化必须记录新的实际 UTC 时间并重新独立审查。
- F1 修复 `handout.md` 后，需重新审查讲义与候选的一致性；不能复制旧 pass。F2–F4 为 advisory，作者可选择修复，但不能用其抵消 T10。
- 远程字节、CI、上游测试、L1 重跑与 HTML/浏览器验收未完成前，本报告不构成 Content Ready 或发布许可。
