# 独立审查报告：modern-backend-infrastructure / 02A

审查结论：**changes-required**。未发现 blocker；发现 3 项 required（图 D4 图例与图形不一致、工作台复位/暂存契约与项目契约冲突、Redis 版本归因不准确），另有 suggestion 与明确列出的未验证项。本报告不修改候选，不把结构性校验当作教学通过。

## 1. 身份与绑定

| 项目 | 值 |
|---|---|
| 目标 `(project,id)` | `modern-backend-infrastructure` / `02A`，《CPU 还没满，为什么 p99 先失控？》 |
| 候选路径 | `/tmp/learning-toolkit-t08/content/02A`（`lesson-source.json`、`content.md` 634 行、`sources.json` 38 项来源、1 个资源） |
| 资源 | `samples/v2/week-02/02a-source/model.js`（冻结 L1 模型） |
| Profile | `learning.yaml`，profile_version 1；文档 `AGENT.md`、`curriculum-spec.md`、`curriculum-roadmap.md`、`knowledge-map.md`、`lesson-spec.md`、`research-sources.md`；进度权威 `index.html`（adapter `mbi-published-lessons`）；扩展 `extensions/mbi.schema.json`；`generation.mode: markdown-only`；`publishing.enabled: false` |
| 项目基线 | 仓库 HEAD `bc403147fa220c83cad0f17c06513fe6385241708aad60d938216007b9145b43`；候选声明的 MBI 来源均固定到该 revision 或 `c4235e2…`（CI workflow） |
| Toolkit / Node | Learning Toolkit `0.0.0-test.8`（`release.json`，commit `c6f11eb…`）；Node v26.8.1；Linux x86_64（WSL2） |
| Reviewer | `Review02A (independent fresh context; deepseek/deepseek-flash)`；调用方 `Main` 明确确认本上下文独立于作者 `Author02A`；未使用作者摘要作为证据 |
| 审查 UTC | `2026-12-09T07:40:36Z` |
| 实际独立执行 | 见 §4；未执行候选代码、模型、实验、HTML、Mermaid、浏览器或课程脚本 |

## 2. 候选摘要、清单与不变性

### 2.1 Source v1 完整候选摘要

| 字段 | SHA-256 |
|---|---|
| `metadata_sha256`（移除 `status`/`review` 后的 RFC 8785 规范字节） | `54dec1750c91dbc29988dae6fdd160ca93279dd38c33a7016316bd61704fb8d2` |
| `body_sha256`（`content.md` 原始字节） | `f2493fb29cac770396a4588b9d0bb5d0f74fac1ebb4acb75ccbb3634ad8f5b1d` |
| `sources_sha256`（`sources.json` 原始字节） | `4c362a09a5a0c676005608ab38b509a27ec0fd247b225decedc8f429ef40dd08` |
| resource `l1-model-02a` | `5fdb278b1ce7ad6b0723a0b096f58c3c4e870676d4a564feadde5bb09a19d705` |
| 元数据文件原始字节（附加核对，不替代规范摘要） | `0a45f88e2804845c88f6a517f56f4b216d89d642e4777d42916e24d9eee0b05d` |

摘要由固定 Toolkit 的规范摘要命令计算；初次、读完全部候选后、审查结束前三次逐字节一致。资源 `version` 字段与 model.js 实际 SHA-256 一致。

### 2.2 已读输入

- **Profile/项目规范**：`learning.yaml`、`AGENT.md`、`curriculum-spec.md`、`curriculum-roadmap.md`、`knowledge-map.md`、`lesson-spec.md`（T01–T14）、`research-sources.md`、`extensions/mbi.schema.json`、`index.html` 的 `course-catalog`/`published-lessons` 与当前发布清单。
- **候选**：完整 `content.md`、`lesson-source.json`、`sources.json`；资源 `samples/v2/week-02/02a-source/model.js` 全文。
- **固定来源（只读网络/仓库）**：Envoy v1.40.2/v1.39.6 的 threading model、connection pooling、circuit breaking、cluster stats、`cluster_manager_impl.h/.cc`、`conn_pool_base.h/.cc`、HTTP/H1/H2 pool、`router.cc`、`conn_pool_base_test.cc`；Redis 8.12.1/8.10.0 的 `server.h`、`networking.c`、`iothread.c`、`server.c`、`t_list.c`、`blocked.c`、`slowlog.tcl`、`config.c`、`redis.conf`；Valkey 9.2.1/8.1.0/9.0.0/9.1.0/9.2.0 的 `server.h`、`io_threads.c`、`networking.c`、`server.c`、`io-threads.tcl`、`config.c`；六个发布 tag 与 SHA、发布 API 日期/预发布状态、PR #5366、Valkey 官方博客原文。
- **V2 研究与证据**：`docs/v2/02a/validation.md`、`source-evidence.md`、`evidence/run-record.md`、`evidence/data-dictionary.md`、`evidence/experiment-plan.md`、`manifest.json`、`summary.json`、六份 `r1/r2` 原始记录；`docs/v2/02a/README.md`、`docs/v2/audit/baseline-audit.md`（回归/边界背景）；`templates/lesson/README.md`（工作台/讲义契约）。
- **进度/前置**：`index.html` 当前发布清单（01A、01B、01C）；`lessons/week-01/01c.html` 标题与发布状态；候选 `prerequisites: ["01C"]` 与路线 W02 对齐。
- 未逐行重读列出的每一份上游文件；**26 个证据 ID（E01–E09、RE01–RE09、V01–V08）的全部固定锚点**已打开核对，版本/发布/CI/公开案例的关键事实已独立读取。未读/未运行的项见 §5。

### 2.3 不变性证据

- 初次清单：`content.md` 61325 B、`lesson-source.json` 3901 B、`sources.json` 18360 B；三次摘要完全一致；文件大小与 mtime 未变。
- 审查只写 `review.staging`，最终一次性重命名为 `review`；未在候选内创建、修改或删除任何文件；未修改正式 `lessons/week-02/02a.html`、`index.html`、进度或发布状态。
- 工作树在审查开始时已存在一个与本候选无关的 `index.html` 修改（从 `published-lessons` 移除 02A）；它不是本候选的一部分，本审查未改动它，也未把候选挂到进度或发布清单。

## 3. 逐项证据

| criterion | outcome | evidence | location | severity | required_action |
|---|---|---|---|---|---|
| T01 目标与受众、唯一工程问题、可检验目标、用时与产出 | pass | 全文只有一个工程问题；3 个目标分别对应定位/预测/证据；A 型课；核心正文 35–45 分钟、完整路径 50–65 分钟（标注估计）；产出为因果链笔记、三组对照、指标选择与反证；前置 01C/K01 明确。受众由项目规范定义为有 Go/C++ 生产经验者，正文术语与前置符合该受众。 | `content/02A/content.md:3-51`；`lesson-source.json` 的 `objectives`/`prerequisites`；`lesson-spec.md` §1–2、T01 | informational | none |
| T02 七段语义与阅读顺序 | pass | 七个 `<a id>` 与二级标题和元数据 `sections` 逐一、按序、文字精确匹配；导读/定位/机制先于工作台，工作台先于实现/证据/验收；没有把七段降成标题填空或提前操作。 | `content.md:1-2,53-54,99-100,318-319,386-387,454-455,542-543`；`lesson-source.json` 的 `sections`；T02/§3 | informational | none |
| T03 统一系统定位与知识连续性 | pass | D1 使用统一节点：客户端、Envoy、Go 订单 API、MySQL 真值、Outbox、Redis/Valkey、Kafka、Go 投影 Worker；实线同步、虚线异步；明确 MySQL 仅回源、Outbox/Kafka/Worker 为背景；给出“缓存命令变慢→Go 调用占用→Envoy stream/池更晚释放→后到请求等待”的具体跨层因果与观察信号；K01 前置、K02 当前、K03/K04 后续、W03/W04/W19/W21/W30 回访与 `knowledge-map.md` 一致。 | `content.md:58-97`；`knowledge-map.md` K01/K02 行；`curriculum-roadmap.md` W02–W04/W19/W21/W30；`index.html` 发布清单 | informational | none |
| T03 统一节点命名：事件发布器 | suggestion | D1 以 `O["Outbox"]` 节点加虚线边标签“事件发布器”连到 Kafka，路径与名称可见，但没有独立的 `publisher` 节点；项目统一节点列表包含“事件发布器”。图仍可读，因果未断，故按建议处理。 | `content.md:58-70`（尤其第 66 行）；`lesson-spec.md` §4 统一节点列表 | advisory | 在 D1 增加独立“事件发布器”节点，或在图例明确说明发布器折叠为该边；保持统一命名。可随下一次候选修订完成。 |
| T04/§5.1 机制一：Envoy 连接池是带所有权的有限资源 | pass | 正文具备约束（全局状态/跨 worker 协调）、设计推导（worker 本地池、按 host/priority/协议/socket options 分组）、对象与数据（`ThreadLocalClusterManagerImpl`、`host_http_conn_pool_map_`、`ConnPoolImplBase` 的 ready/busy/connecting、pending owning list/非 owning policy queue、`ActiveClient` 容量）、正常路径（`newStream`→`newStreamImpl`→attach/onPoolReady；无 ready 时 pending/建连）、异常（pending/active/connection breaker、load shed、建连失败、H2 SETTINGS 容量债务）、取舍（增加连接/H2 把压力推向下游）与验证信号（pending/active/cx 与 overflow、UO）。 | `content.md:101-173`；E01–E09 锚点；固定源码 `cluster_manager_impl.h:795-817`、`.cc:2146-2218`、`conn_pool_base.h:35-73/341-414`、`conn_pool_base.cc:253-297/300-397`、`http/conn_pool_base.cc:50-105/130-155`、`http1/conn_pool.cc:40-45`、`http2/conn_pool.cc:17-51`、`conn_pool_base_test.cc:918-959` | informational | none |
| T04/§5.1 机制二：网络并行不等于普通命令并行 | pass | 约束与设计推导明确（数据集/事务/可见性边界；只抽离网络读写）；Redis 8.12.1 的 `client`/`IOThread`/主线程对象、`processInputBuffer` 设置 `CLIENT_IO_PENDING_COMMAND`、`enqueuePendingClientsToMainThread` 禁用读写并移交、`processClientsFromIOThread` 收回并更新 `running_tid`、`processPendingCommandAndInputBuffer`→`processCommandAndResetClient`→`processCommand`→`call`/`proc` 均与固定源码一致；Valkey 9.2.1 的 `io_read_state`/`io_write_state`、SPMC inbox/MPSC outbox/私有 inbox、`trySendReadToIOThreads`、worker 读取解析、`sendToMainThread`、`handleReadJobs`→`processClientIOReadsDone`→batch/`processPendingCommandAndInputBuffer` 也一致；BLPOP 让出、脚本特殊路径、SLOWLOG 只覆盖执行区间、`blocked_clients` 非普通队列等异常边界清楚。 | `content.md:175-269`；RE01–RE09、V01–V08 锚点；`redis/src/server.h:1580-1609/1799-1816`、`iothread.c:116-145/285-313/628-745`、`networking.c:3687-3742/3827-4005`、`server.c:4222-4393`、`t_list.c:1306-1381`、`blocked.c:74-108`、Valkey `server.h:1197-1203`、`io_threads.c:25-49/385-405/547-595/687-735/1136-1154/1219-1250`、`networking.c:4456-4478/4883-4904/7119-7189/7269-7318`、`server.c:4179-4265/7115-7130` | informational | none |
| T04/§5.1 机制三：排队、余量与尾分位 | pass | 从 4 ms/道、2 ms/命令、500/s 到达推导首个等待；说明 8 逻辑核中单核忙时按总核归一仍可能只有 12.5%，但局部服务率、affinity/quota/调度会让等待先发生；给出 Little 定律 `L=λW` 的适用边界；给出三类反例，其中“成功 p99 下降但失败增加”正是分母反例。 | `content.md:271-317`；D6；`lesson-spec.md` §5.1/§8.3 | informational | none |
| §5.1 工程问题→约束→实现→正常/异常→取舍→证据因果链 | pass | 三个机制共享同一条链：请求依次取得池槽、I/O、命令执行、返回；第一个瓶颈决定首个等待；只改该阶段服务率才会移动等待；E01–E09/E/RE/V 证据与正文对象、调用、状态、默认值和异常条件可双向定位；没有把 CPU 总量当成局部余量，也没有把单一 pending/SLOWLOG 信号当根因。 | `content.md:101-317`；E/RE/V 表；§6 三个可证伪假设 | informational | none |
| T05 图 D1/D2/D3/D5/D6 的研究问题、必要对象、图例与抽象边界 | pass | D1 有同步/异步实虚线图例；D2 有本地池/共享 breaker 实虚线图例并明确“不画借槽”；D3 有 newStream 分支与右侧状态语义，明确不是完整 Envoy 状态机；D5 明确 worker 完成网络不等于命令完成、inbox/outbox 回退；D6 明确阶段队列、deadline 是观测轴而非回收槽动作。 | `content.md:58-97`（D1）、`118-136`（D2）、`148-171`（D3）、`229-250`（D5）、`291-300`（D6） | informational | none |
| T05 图 D4 图例与图形一致性 | required | D4 的 mermaid 块只有 `-->` 实线箭头（I→P→H→M→C→R→E→I，及 M→F），没有 `-.->` 虚线；紧接正文却写“图 D4 的**虚线**语义是线程所有权”。图例描述了图中不存在的线型，读者无法按图例映射“禁用读写/owner 变化”的交接边。 | `content/02A/content.md:201-213`，尤其图块 `203-211` 与第 `213` 行；对照 D1/D2 的虚线用法（`66-68`、`127-133`）；T05/§5.2 | required | 把表示线程所有权交接的边改为虚线并在图例说明，或把第 213 行改为“实线交接箭头……”；修复后重新计算摘要并由独立 reviewer 复审 T05。 |
| T06 对象职责、关键方法、正常/异常与外部观测 | pass | 对象表与正文分别回答“谁持有数据/谁创建修改释放/在哪个线程/正常和异常分支”；实现解剖不是逐行翻译：Envoy 池的对象与 breaker、Redis 的运行权限交接、Valkey 的任务协议均落到真实符号和分支；外部观测列明确 gauge/counter/日志/延迟，不把间接信号当结论。 | `content.md:121-173,177-269,388-453`；E/RE/V 表；固定源码锚点同上 | informational | none |
| T06 版本、固定来源与证据状态 | required | 六个版本 tag/SHA/发布 UTC/非预发布均已独立核对：Envoy v1.40.2→`b2d89e0…`、v1.39.6→`aacd034…`；Redis 8.12.1→`ee35d3c…`、8.10.0→`5279a8d…`；Valkey 9.2.1→`d1a5517…`、8.1.0→`67c8683…`。但第 260 行把 `io-threads-client-types`（默认 `all`，`IMMUTABLE_CONFIG`）说成“8.12.1 增加”：Redis `8.12.0` 的 `src/config.c:4306` 已定义该配置且默认 `IO_THREADS_CLIENT_TYPE_ALL`，`8.10.0` 没有；这是 8.12 系列（8.12.0 起）的改动，不是 8.12.1 补丁新增。候选来源只列 8.10.0 与 8.12.1，未列 8.12.0。 | `content.md:260`；`lesson-source.json` sources `redis-config`（8.12.1）与 `redis-810-config`（8.10.0）；外部核对 `redis@8.12.0:src/config.c:4306`；Redis 8.12.1 发布记录（TLS #16307） | required | 把“8.12.1 增加”改为“8.12 系列（8.12.0 起）增加”，或在 `sources.json` 增加 8.12.0 `config.c` 的固定来源/锚点并同步证据；不要把它归为 8.12.1 补丁新增。 |
| T06 证据锚点完整性 | suggestion | E01 主张“worker 各有池”，但只引 `connection_pooling.rst:14-35`；该文档的“Each worker thread maintains its own connection pools”在 `142-148`。E04 主张 `newStreamImpl` 的 ready/pending/失败分支，但只引 `http/conn_pool_base.cc:50-105` 与 `conn_pool_base.cc:253-297`；`newStreamImpl` 主体在 `conn_pool_base.cc:399-462`。E05 主张 `onUpstreamReady` 消费队首策略，但只引 `conn_pool_base.cc:300-348/350-397`；`onUpstreamReady` 在 `474-493`。主张本身为真，属锚点补全。 | `content.md:408`（E01）、`411`（E04）、`412`（E05）；`connection_pooling.rst:142-148`；`conn_pool_base.cc:399-462`；`conn_pool_base.cc:474-493` | advisory | 在 E01 补 `connection_pooling.rst:142-148`，在 E04 补 `conn_pool_base.cc:399-462`，在 E05 补 `conn_pool_base.cc:474-493`；不改事实结论。 |
| T07/§7 预测、步进、观察、解释、单变量验证（内容层） | pass | 工作台先给目标/模型口径/假设/预测，再给九组场景、四步引导、观察解释与自由探索边界；A@200→B 明确只有槽变化，C→C/io4 只有 I/O 道变化，D→D/无慢/ D/io2 对照；B→B/慢 是显式反例；没有把多变量 A→B 直接归因。实际 UI 控制见 §5 未验证项。 | `content.md:318-385`；`lesson-source.json` 的 `resources[0].parameters/scenarios/expected_observations`；T07/§7 | informational | none |
| T07 复位、暂存与初始状态行为契约 | required | 第 382 行写“切换场景与复位必须清空未完成的预测和暂存状态”。项目模板规定“参数或场景变更清预测并保留暂存组，普通复位保留参数/预测/暂存”；项目 02A 验收 U04 规定“暂存一轮、清除，切场景保留暂存”，U02 规定“复位保留参数/预测；切场景和页面隐藏停止 timer”。候选的“复位/切场景清空暂存”会丢弃已保存的对照，和候选自己列的“暂存与多变量比较”及项目行为冲突。 | `content/02A/content.md:382`；`templates/lesson/README.md:101`；`docs/v2/02a/validation.md:48`（U02）与 `50`（U04） | required | 改写为：场景/参数变更清预测但保留已暂存对照；普通复位保留参数/预测/暂存；明确“暂存”的清除只由单独动作触发。按 U02/U04 重写后复审 T07。 |
| T07 初始暂停、上一步、页面隐藏与 reduced-motion | suggestion | 第 382 行列出“逐步/播放/停止/复位、暂存与多变量比较、全请求表、request-13 账簿”，但未写“初始暂停、不自动推进”“上一步/下一步”“切场景/页面隐藏停止 timer”“reduced-motion”；这些是项目 U02 与模板的明确约束。由于本 Draft 不含工作台实现，按建议处理。 | `content.md:382`；`templates/lesson/README.md:94-101`；`docs/v2/02a/validation.md:48` | advisory | 在工作台行为契约中补齐初始暂停、上一步/下一步、页面隐藏/切场景停止播放、reduced-motion；与 T07/U02 保持一致。 |
| T07/模型：144 组合、参数空间与模型语义 | pass | 元数据参数为 4 种到达率×4 槽×3 I/O×3 命令模式=144；模型文件 `N=100`、`DEADLINE=60`、`PENDING_LIMIT=24`，presets `baseline/pool/io/slow` 与元数据一致；`commandCost` 为 2/40/6 ms；`percentile99` 为升序 `ceil(n×0.99)`；模拟先释放再到达/分配，池/ I/O/执行各自 FIFO，超时/拒绝/迟到语义与正文一致；九组表值与 `docs/v2/02a/validation.md` 记录逐项一致。模型未由 reviewer 执行（§5）。 | `samples/v2/week-02/02a-source/model.js:7-19,22-113`；`lesson-source.json` 的 `parameters/presets/scenarios`；`docs/v2/02a/validation.md:7-20` | informational | none |
| T08/§8.1 L1 模型边界 | pass | 全节明确“L1 确定性教学模拟，不是实测”；列出模型不能回答的真实 CPU/网络/TLS/建连/调度/磁盘/脚本中断/生产 p99；模型数字不用于容量规划；本 Draft 声明未执行模型。 | `content.md:318-385,486-493`；`lesson-source.json` 资源描述；T08/§8.1 | informational | none |
| T08/§8.2 L2 真实记录、分母与尾分位 | pass | 证据卡给出 CI run URL、workflow success、attempt 1、触发 SHA、run_id、UTC 窗口、主机/容器/镜像 digest/ID、Redis 8.12.1/epoll、配置、闭环 PING/EVAL 方法、清理；表格给出每轮成功/尝试、超时/错误、p95/p99/max、EVAL RTT/SLOWLOG、相交样本；`590` 样本的 p99 第 `ceil(590×0.99)=585` 位、两轮 recovery p99 高于 slow、max 不直接进入 p99 等说明正确；原始文件 SHA 与 manifest 7/7 一致。 | `content.md:495-541`；`docs/v2/02a/evidence/run-record.md`；`runs/47611386275/manifest.json/summary.json`；GitHub Actions API run 47611386275（success, attempt 1, head SHA `c4235e2…`）；T08/§8.2–8.3 | informational | none |
| T08 L2 公开案例边界 | pass | 博客案例的作者/日期/环境/参数与原文一致：2024-11-21、David Tippett、两台 CM4、服务端四核/8 GB、1.5→2.2 GHz、64-bit Raspbian、Docker Compose、`valkey/valkey:latest`；io-threads 5 的 SET/GET 345494.75/0.911 与 327858.09/0.879，io-threads 2 的 609050.44/0.831 与 521186.22/0.719，均与原文一致；正文明确缺版本/commit/digest、逐请求、p99、失败数、精确窗口、重复波动，不能外推 9.2.1 或生产。 | `content.md:523-533`；Valkey 官方博客原文；`docs/v2/02a/evidence/run-record.md` §2；T08/§8.1 L2 | informational | none |
| T08/T09 L3 本地复现与完整订单读链路 | unverified | 候选明确区分“CI 局部 L3”和“学员本机/完整链路待复现”，并给出 W02B 只读接口、固定发压、预热 10 s/测量 30 s/排空、≥2 轮、50/80/100/120% C 阶梯、POOL/IO/SLOW/SLOW-IO、MySQL 对账、null/分母/迟到样本等设计；但完整链路**未执行**，W01 labs 只有 `GET /healthz` 与 `POST /orders`，无 GET/cache、无固定发压/采集。 | `content.md:535-541,600-620`；`docs/v2/02a/evidence/experiment-plan.md`；`labs/week-01/main.go:36-47`、`compose.yaml`；T09/§8.1 L3 | informational | 在授权的隔离环境按该方案执行完整链路并保存 manifest/run_id/原始观测/MySQL 对账/复位；在此之前保持“未复现”，不得记为通过。 |
| T09 实验设计、业务对账、备选与反证 | pass | 三个可证伪假设各有首选真实证据、能推翻的观察与单变量改动；L3 方案包含固定到达率、成功分母、超时/拒绝/其他错误/未终结、独立 MySQL 快照与 orders/outbox 对账、复位与清理；设计取舍表有 5 个方案、收益/代价/条件/回退/验证；B→B/慢 是显式反例。结果未执行，按“只验设计、不验结果”通过。 | `content.md:455-541`；`docs/v2/02a/evidence/experiment-plan.md`；T09/§8.3–8.4 | informational | none |
| T09/§8.3 失败分母与反例 | pass | B 成功/超时/拒绝 27/68/5，B/慢 11/79/10；失败 73→89，成功 p99 59→27；正文明确不能判为改善，失败率分母是实际发送数，p99 只取按时成功样本；L2 又给出 max 8.467/9.866 ms 而 p99 只到第 585 位，说明 max、p99、n、失败必须并列。 | `content.md:335-345,349-353,531-533`；`docs/v2/02a/validation.md:20-25`；T09/§8.3 | informational | none |
| T11 理解验收：机制、异常/证据、迁移、产出、知识卡 | pass | 四类主动回忆（机制复述、异常预测/反证、证据选择、迁移/设计）均有题干、留白、末尾参考答案；答案含条件、反例、证据 ID 与不能外推的边界；有完成自检、四项产出和 K02 可复用知识卡；前置 K01 回忆有答案。答案“默认隐藏在末尾”的可视化实现见 §5。 | `content.md:542-634`；T11/§10 | informational | none |
| T10 独立完整讲义 | unverified | Authoring 契约要求 Markdown Draft 把核心解释放在单一正文，不复制讲义；本候选没有单独 `handout` 资源或渲染入口，因此无法验证“默认收起、独立入口、单独阅读可理解、展开不改状态”。项目 lesson-spec §9/T10 仍要求最终课件具备该路径。 | `content/02A` 包清单；`.learning-toolkit/skills/lesson-author/SKILL.md` §3.1；`lesson-spec.md` §9/T10；`templates/lesson/README.md` 的 handout 契约 | informational | 在渲染/验收阶段生成或接入默认收起的独立讲义入口，并验证单独阅读、术语/结论一致、展开不改变模型/实测显示；本 Markdown 包本身不作为该 UI 已通过的证据。 |
| T12 HTML、离线、键盘、窄屏、字体缩放、减少动效与旧课回归 | unverified | 本候选是 Markdown-only 包，不含 HTML/CSS/JS；未运行构建、浏览器、file:// 离线、键盘、窄屏、字体缩放、减少动效或正式课件回归。候选明确“正式发布、索引与 HTML 渲染不在本 Draft 范围”。 | `content/02A` 包；`learning.yaml` `generation.mode: markdown-only`；`AGENT.md` S7/T12；§4 执行边界 | informational | 在授权的渲染任务中按 design.md/T12 运行真实浏览器与回归；不得用本审查替代。 |
| T13 A 课型完成 | pass | 本课是 A 型；能解释机制、定位首个瓶颈、做出模型预测与反证、选择真实证据；产出符合 A 课“机制图/一条预测与反例/第一条待验证信号”的要求；B 课才需要完整诊断卡，本课没有冒充。 | `content.md:3-51,542-634`；`lesson-spec.md` §2/T13；`docs/v2/02a/README.md` | informational | none |
| T14 范围、正式课与发布边界 | pass | 候选元数据 `status: draft`，无 `review` 字段；不在 `index.html` 的 `published-lessons` 中；正式 `lessons/week-02/02a.html` 未改；工作台/讲义/HTML 明确标为后续渲染；未把 Draft 计入正式进度。审查开始时工作树已存在的 `index.html` 修改（移除 02A）不是本候选，审查未触碰。 | `lesson-source.json` `status`；`index.html` 当前清单；`lessons/week-02/02a.html`；`git status` 观察 | informational | none |
| Source v1 资源、来源清单、路径、摘要与安全检查 | pass | 固定 Toolkit validate：exit 0，`{"diagnostics":[]}`；38 个来源、1 个 experiment 资源、`source_ids`/参数/scenarios/expected_observations/run_level/version 齐全；资源路径在 `samples` 根内，`version` 与文件 SHA 一致；4 个本地 Markdown 链接全部解析；正文仅 7 个受限 `<a id>` 锚点，无脚本/远程运行依赖；摘要规范与原始字节一致。 | `content/02A/lesson-source.json`；`content/02A/sources.json`；`samples/v2/week-02/02a-source/model.js`；§4 validate 结果 | informational | none |
| 不可信内容、执行边界与伪造实测 | pass | 未执行候选正文中的任何命令、模型、实验、HTML、Mermaid 或浏览器；未把作者摘要/归档/模拟写成实测；CI run 的 success/attempt/SHA 由 GitHub API 独立核对，原始文件按 manifest 哈希核对；L1 明确非实测；L2 公开案例明确缺口；未发现伪造符号、调用边或 run_id。 | `content.md` 全文；`sources.json`；§4 执行记录；§5 未验证 | informational | none |
| 发布冲突与生命周期 | pass | 候选是 `content/02A` 的 Draft，不是正式课件，不在发布清单；没有 `reviewed`/`content-ready` 状态；审查输出在候选外，不附加到候选，不更新进度。 | `lesson-source.json`；`index.html`；`review/` 输出路径；`lesson-source-v1.md` §3.3 | informational | none |

## 4. Actually run

所有执行均为只读检查或固定 Toolkit 只读校验；未执行课程代码、模型、Go/Redis/Envoy 测试、候选引用命令、HTML、Mermaid 或浏览器。

1. **Profile 只读加载**：`node --input-type=module -e '…loadProjectProfile…' /tmp/learning-toolkit-t08/.learning-toolkit/src/profile.js /tmp/learning-toolkit-t08` → exit 0，返回 `project: modern-backend-infrastructure`、`profile_version: 1`、完整 documents/progress/content/resources/generation/validation/publishing/extensions。
2. **CLI 用法检查**：`node /tmp/learning-toolkit-t08/.learning-toolkit/bin/learning-toolkit.mjs` → exit 2，`CLI_USAGE`，提示 validate/install/verify；非模块错误。
3. **固定 validate**：`node /tmp/learning-toolkit-t08/.learning-toolkit/bin/learning-toolkit.mjs validate --profile /tmp/learning-toolkit-t08 --lesson /tmp/learning-toolkit-t08/content/02A/lesson-source.json --format json` → exit 0，stdout `{"diagnostics":[]}`。这是结构校验，不是教学或事实通过。
4. **完整候选摘要**：固定规范摘要命令（metadata 移除 status/review 后 canonicalize；body/sources/resource 原始字节）→ §2.1 值；读完全部候选后重算一致；最终重算一致。
5. **候选清单**：`find content/02A -type f -printf '%P\t%s\t%T@\n'` → 3 个文件，大小/mtime 与初次一致；无候选写入。
6. **证据文件哈希**：`sha256sum docs/v2/02a/evidence/runs/47611386275/*.json` 与 manifest `files_sha256` 对比 → 7/7 一致。
7. **原始观测抽查**：`jq '.pings|length' r1-slow.json` → 590；`max(.elapsed_ms)` → 8.466769999999997；非 ok → 0；`summary.json` 的 p95/p99/max/overlap/EVAL 字段与候选表一致。
8. **本地链接**：解析 `content.md` 的 4 个相对链接 → 全部存在（model.js、validation.md、run-record.md、data-dictionary.md）。
9. **固定来源只读核对**：按 pinned SHA 读取 Envoy/Redis/Valkey 文件（见 §2.2），逐项核对 26 个 E/RE/V 锚点、版本默认值/异常分支与相关测试断言；`git ls-remote` 核对 6 个 tag→SHA：Envoy v1.40.2→`b2d89e0…`、v1.39.6→`aacd034…`；Redis 8.12.1→`ee35d3c…`、8.10.0→`5279a8d…`；Valkey 9.2.1→`d1a5517…`、8.1.0→`67c8683…`；GitHub Release API 核对 6 个发布日期与 `prerelease:false/draft:false`；`v1.40.2` 的 cluster stats 确认 `upstream_rq_pending_active`/`upstream_rq_active`/`upstream_cx_active` 与 overflow 语义；`redis@8.12.0:src/config.c:4306` 确认 `io-threads-client-types` 已在 8.12.0；PR #5366 确认“Fix double mutex unlock when shrinking IO threads”，9.2.0 仍有重复 unlock、9.2.1 已修复；9.1.0 已含 active time、9.0.0 无；Valkey 博客原文确认作者/日期/环境/四组数值。
10. **CI 运行状态**：GitHub Actions API `runs/47611386275` → `completed/success`、`run_attempt 1`、`head_sha c4235e2…`、workflow 名 `02A isolated Redis evidence probe`；归档的 manifest/summary/六轮文件哈希一致。
11. **报告交付**：写 `review.staging/review.md`；计算其 SHA-256；写 `review.staging/review.json`；用固定 Ajv/Review Schema 校验 `review.json`；再次重算候选摘要；确认 `review` 不存在后一次 `mv review.staging review`；确认目录仅 `review.md`、`review.json`。最终校验结果见 §8。

## 5. Unverified

以下项未执行，不能写成通过或失败；它们不改变本报告对**内容层**的结论，但在渲染/验收前必须补验：

| 项 | 原因 | 影响/下一步 |
|---|---|---|
| L1 模型实际重算 | 本次审查禁止执行课程模型；只读了 `model.js` 与 `docs/v2/02a/validation.md` 的回归记录，表值与记录逐项一致 | 需要时在渲染/验收任务中用固定 `verify-models.cjs` 重跑 144 组合；本报告只证明模型语义与记录一致，不声称独立复算 |
| L2 p95/p99 独立重算 | 未运行 `verify-probe.py`；已核对 summary 与原始 pings 的计数/max/非 ok=0，以及 manifest 哈希 | 需要独立复算时运行固定验证脚本；本报告不声称独立重算了每个分位 |
| CI 远端 artifact 下载 | 未重新下载 GitHub artifact；仓库内归档 7 个文件与 manifest 哈希全部一致，API 确认运行状态 | 需要时从 run 重新下载并比对；归档字节已核对 |
| Mermaid 实际渲染 | 未运行 Mermaid/浏览器 | 渲染任务中确认 D1–D6 的布局、线型、图例和无障碍替代 |
| 工作台 UI 控件/计时/键盘/减少动效 | 本候选为 Markdown-only，无工作台实现 | 渲染任务按 T07/U01–U06 验证初始暂停、步进、播放、复位、暂存、比较、页面隐藏、reduced-motion |
| 独立讲义入口 | Authoring 契约为单一正文、不复制讲义；候选无 handout 资源/渲染入口 | 渲染任务按 T10 生成/接入并验证默认收起与独立阅读 |
| HTML/离线/窄屏/字体缩放/正式回归 | 未生成 HTML，未运行浏览器 | 渲染任务按 T12 与 design.md 执行；不得用本审查替代 |
| 完整订单读链路 L3 | W02B 只读接口/固定发压/MySQL 对账尚不存在；候选明确“未执行” | 按 `experiment-plan.md` 在授权隔离环境执行，保存 manifest/run_id/原始观测/对账/复位 |
| 上游测试实际执行 | 只读了 Envoy/Redis/Valkey 测试断言；未编译或运行上游测试套件 | 需要时建立独立环境执行；不要把“读测试”写成“测试通过” |
| 生产 p99/真实吞吐/CPU 归因 | 没有生产或真实组件数据；L2 只是隔离探针/公开案例 | 不能外推；需要真实链路和联合指标 |
| `01C` 全文逐段核对 | 只核对了发布状态、标题与前置存在性；未逐段重读 01C | 若需更严格的前置内容审查，另行读全文；当前前置链与发布/路线一致 |

## 6. 总体结论

- **outcome: changes-required**。
- 无 `blocker`：未发现伪造符号/调用边、未验证的核心技术事实被当作实测、非法资源、发布冲突或前置断裂；完整链路未执行已被候选明确披露，属 A 课允许的待复现项（不是把模拟冒充实测）。
- 3 项 `required`：
  1. **D4 图例/图形不一致**（`content.md:201-213`）：文字说“虚线”，图中没有虚线。
  2. **工作台复位/暂存契约冲突**（`content.md:382`）：候选说切换/复位清空暂存；模板与 U02/U04 说保留已暂存对照。
  3. **Redis 版本归因不准确**（`content.md:260`）：`io-threads-client-types` 在 8.12.0 已存在，不是 8.12.1 补丁新增。
- 3 项 `suggestion`：D1 事件发布器节点命名；E01/E04/E05 证据锚点补全；工作台初始暂停/步进/减少动效契约（见 T07 行）。
- 结构校验 exit 0 只说明 Schema/路径/资源等结构通过，不抵消以上 required，也不构成教学或发布通过。

## 7. 失效与复审

本报告结论只对 §2.1 的完整候选摘要和本报告字节有效。元数据除 `status`/`review` 外任何字段、正文、来源或任一声明资源变化后，旧摘要与旧报告立即失效；不得只改文字保留原结论。作者修复后必须重新计算摘要，并由新的独立上下文复审所有受影响项（至少 D4、T07 复位、8.12.0/8.12.1 版本归因，以及相关图表和来源）；不得复制本报告的 pass。报告交付后不得静默改写；`review.json` 的 `report_sha256` 必须与 `review.md` 原始字节一致。

## 8. 输出文件与执行结果

- `review/review.md`：本文件；UTF-8；SHA-256 见 `review.json.report_sha256`。
- `review/review.json`：Source v1 审查记录；`schema_version:"1.0"`、`report:"review.md"`、`reviewer`、`reviewed_at`、`outcome:"changes-required"`、完整候选摘要。
- 交付方式：先写 `review.staging` 的两个文件，固定 Ajv/Review Schema 校验通过，最后一次性 `mv review.staging review`；`review` 在重命名前不存在，未覆盖任何既有输出。
- Validate 精确结果：exit 0，`{"diagnostics":[]}`（仅结构通过）。
- 候选未变：摘要初始/读后/终态三次一致；清单 3 文件大小与 mtime 未变；候选内无写入；正式课件/索引/进度未由本审查修改。
