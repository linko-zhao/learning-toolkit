# 独立审查报告：02A CPU 还没满，为什么 p99 先失控？

## 1. 身份与绑定

| 项 | 值 |
|---|---|
| 目标 `(project,id)` | `modern-backend-infrastructure` / `02A` |
| 候选包 | `/tmp/learning-toolkit-t08/content/02A` |
| 元数据文件 | `content/02A/lesson-source.json`（Profile `content.metadata` 为 `lesson-source.json`） |
| Profile | `/tmp/learning-toolkit-t08/learning.yaml`，`profile_version: 1`，`generation.mode: markdown-only`，`publishing.enabled: false` |
| 候选生命周期状态 | `status: "draft"`；未设置 `review`；不属于正式发布清单 |
| 项目文档（实际读取） | `AGENT.md`、`curriculum-spec.md`、`curriculum-roadmap.md`、`knowledge-map.md`、`lesson-spec.md`、`research-sources.md`、`docs/v2/audit/baseline-audit.md` §6、`docs/v2/02a/README.md`、`docs/v2/02a/source-evidence.md`、`docs/v2/02a/validation.md`、`docs/v2/02a/evidence/run-record.md`、`docs/v2/02a/evidence/data-dictionary.md`、`docs/v2/02a/evidence/experiment-plan.md`、`extensions/mbi.schema.json`、`index.html` 的 `published-lessons` 与 01A–01C 课标题 |
| 规范版本 | Toolkit 固定安装 `0.0.0-test.8`；`spec/lesson-source-v1.md` v1.0、`spec/review-report-v1.md` v1.0、`schemas/review.schema.json` v1；项目文档按本地 HEAD `bc403147fa220c83cad0f17c06513fe6385241708aad60d938216007b9145b43` 读取 |
| 实际 reviewer | omp worker agent `OfflineAcceptFinal`，模型 `deepseek/deepseek-flash`；独立 lesson-review 上下文由调用方 `Main` 明确委派，未参与候选编写，不是作者自审 |
| 独立上下文确认 | 调用方在任务中明确声明这是与作者分离的全新上下文；本审查者未读取作者会话，不以作者摘要代替原件 |
| 审查完成时间（UTC） | `2026-12-09T08:43:12Z` |
| 环境 | Linux x64（WSL2）；Node `v26.8.1`；Toolkit 依赖 `ajv 8.20.0`、`json-canonicalize 1.0.6`、`remark-parse 11.0.0`、`remark-gfm 4.0.1` |
| 授权输出 | `/tmp/learning-toolkit-t08/review`（预检时不存在；同级 `review.staging` 也不存在；本报告先写入 `review.staging`） |

Source v1 完整候选摘要（初始、读取全部声明资源后、复核时均相同）：

```json
{
  "metadata_sha256": "db066bceb747f9ea1d8b60c700a7fb5924cbfae6198630196d80b4f7df92520a",
  "body_sha256": "8391c46157ca6a463f4101ea3c2943980cb3fa3bf2dbe841f147f4ae9bf5f18d",
  "sources_sha256": "1b90d9dffd82df2cc4e6e73d9b507ba908796939f7eac784b763ad87f4d8e77d",
  "resources": {
    "l1-model-02a": "5fdb278b1ce7ad6b0723a0b096f58c3c4e870676d4a564feadde5bb09a19d705",
    "handout-02a": "56052573411ae724e6fa1b0d3d35f6f3515fdac09f131ed193a5f3da4c07469a"
  }
}
```

实际读取的候选文件与资源：

- `content/02A/content.md`：全文 636 行、64,220 字节，`SHA-256 8391c4…f18d`；
- `content/02A/handout.md`：全文 33 行、10,742 字节，`SHA-256 560525…469a`；
- `content/02A/lesson-source.json`：全文 4,394 字节；
- `content/02A/sources.json`：全文 419 行、19,313 字节；
- 声明资源 `l1-model-02a`（`samples/v2/week-02/02a-source/model.js`，238 行、16,024 字节）与 `handout-02a`（即上述 `handout.md`）；
- 项目证据 `docs/v2/02a/evidence/run-record.md`、`data-dictionary.md`、`experiment-plan.md`、`runs/47611386275/manifest.json`、`summary.json` 及六个逐轮原始文件（按需要读取，未执行）；
- 固定版本原文的本地缓存 `/tmp/02a-check/`：Envoy、Redis、Valkey 的 `config.c`、`io_threads.c`、`networking.c`、`blocked.c`、`t_list.c`、`conn_pool_base.*`、`cluster_manager_impl.*`、`router.cc`、测试文件与文档；只读行号与内容，不联网、不执行。

## 2. 输入预检与结构验证

从显式项目根 `/tmp/learning-toolkit-t08` 运行固定 Toolkit，未使用 Profile argv，未运行课程代码、模型、探针、HTML、Mermaid 或浏览器：

1. Profile 读取命令返回解析后的 Profile，退出 `0`；`generation.mode` 为 `markdown-only`，`publishing.enabled` 为 `false`。
2. `node .learning-toolkit/bin/learning-toolkit.mjs` 无参数调用退出 `2`，诊断 `CLI_USAGE`（符合预期）。
3. 结构验证：

```sh
node /tmp/learning-toolkit-t08/.learning-toolkit/bin/learning-toolkit.mjs validate \
  --profile /tmp/learning-toolkit-t08 \
  --lesson /tmp/learning-toolkit-t08/content/02A/lesson-source.json \
  --format json
```

结果：退出 `0`，`diagnostics: []`。这只表示 Profile/路径/资源/结构通过，不构成教学通过或发布批准。

候选目录清单在审查前后均为四项且字节数不变：`content.md 64220`、`handout.md 10742`、`lesson-source.json 4394`、`sources.json 19313`。没有符号链接；两个声明资源均可读且位于 Profile 资源根内。

## 3. 逐项证据

### 3.1 目标、结构、连续性与机制

| criterion | outcome | evidence | location | severity | required_action |
|---|---|---|---|---|---|
| T01 工程问题、受众、目标、用时与产出 | pass | 唯一工程问题写成“正常命中订单读请求、CPU 有余量，为什么端到端 p99 先失控”（L4–8）；三项可检验目标分别是定位三类资源所有者、解释 Redis 8.12.1/Valkey 9.2.1 的执行边界并预测异常、用固定到达率与成功分母选择证据（L16–18）；核心正文 35–45 分钟、完整路径 50–65 分钟且明确标为估计（L44–45）；产出为三段因果链、三组对照、一个指标选择及反证（L50–53、L591–598）。课型 `A` 与范围一致。 | `content/02A/content.md:4-18,42-53,591-598`；`lesson-source.json` 的 `type:A`、`objectives` | informational | none |
| T02 七段教学语义与阅读顺序 | pass | 七个锚点与二级标题按元数据顺序出现；导读与系统定位先于机制，机制先于工作台，工作台先于实现解剖与证据，最后理解验收；没有用标题填空代替职责。 | `content/02A/content.md:1-2,55-56,101-102,320-321,388-389,456-457,544-545`；`lesson-source.json` 的 `sections` | informational | none |
| T03 统一系统定位、同步/异步边界与知识连续性 | pass | D1 保留客户端、Envoy、Go API、Redis/Valkey、MySQL、Outbox、Kafka、Worker，明确 M/O/K/W 是背景，虚线异步不被当作同步等待原因；系统表区分参与/非参与、观察位置与权威状态（L60–100）；具体跨层因果链从 40 ms 普通命令到 Go 占用、Envoy stream 占用、客户端 deadline（L75–86）；K01 前置、K02 新增、K03/K04 下一站，W03/W04/W19/W21/W30 回访（L22、L96–99）。D1 与 `docs/v2/02a/diagram-design.md` 的 D1 一致，发布器以边标签表达，符合基线 R01 的 Outbox→Kafka→Worker 表达。 | `content/02A/content.md:60-100`；`docs/v2/02a/diagram-design.md` D1；`docs/v2/audit/baseline-audit.md` R01 | informational | none |
| 前置知识与课程进度 | pass | 元数据前置为 `01C`；`index.html` 的 `published-lessons` 只含 01A–01C，02A 未发布；01A 标题与 `week-01-design.md` 表明 K01 在 01A 引入；本课引入 K02，没有跳课或覆盖正式进度。 | `lesson-source.json` 的 `prerequisites`；`index.html:372-387`；`week-01-design.md:4,44` | informational | none |
| T04 机制一：Envoy worker 本地连接池 | pass | 约束、对象/所有权、正常路径、异常与取舍齐全（L110–183）：worker 生命周期绑定、host/pool key 本地池、ready/busy/connecting、pending 所有权与非 owning policy queue、active breaker 与 connection breaker 的区别、H1 一槽与延迟复用、H2 生命周期/并发/SETTINGS 容量债务、pending/active overflow、连接上限例外。E01–E09 的本地固定源核对见 §4；正文没有把“ready 有连接”误写成“已准入”。 | `content/02A/content.md:110-183`；`docs/v2/02a/source-evidence.md` E01–E09；本地源 `/tmp/02a-check/{tm.rst,pool.rst,cm.h,cm.cc,cpb.h,cpb.cc,http_cpb.cc,h1.cc,h2.cc,router.cc,cpb_test.cc,cpb39.cc}` | informational | none |
| T04 机制二：并行网络读写不等于并行普通命令 | pass | Redis 与 Valkey 分开叙述对象、状态与交接（L185–275）：Redis 的 `tid/running_tid`、`io_flags`、`processInputBuffer`、`CLIENT_IO_PENDING_COMMAND`、`enqueuePendingClientsToMainThread`、主线程 `processClientsFromIOThread` → `processPendingCommandAndInputBuffer` → `call`；Valkey 的 `io_read_state/io_write_state`、SPMC inbox、MPSC outbox、私有 inbox、worker `ioThreadReadQueryFromClient`、主线程 `handleReadJobs`/`processClientIOReadsDone`。异常与反例明确区分慢命令、BLPOP 等待、脚本/后台/复制，并说明 SLOWLOG 与 `blocked_clients` 的边界。 | `content/02A/content.md:185-275`；`docs/v2/02a/source-evidence.md` RE01–RE09、V01–V06；本地源 `/tmp/02a-check/{redis_server.h,redis_io.c,redis_net.c,redis_server.c,redis_tlist.c,redis_blocked.c,valkey_server.h,valkey_io.c,valkey_net.c,valkey_server.c}` | informational | none |
| T04 机制三：排队、余量与尾分位 | pass | 从单 I/O 道 4 ms、单执行道 2 ms 推出 250/s 与 500/s 容量，说明槽释放、执行积压与 CPU 12.5% 理想例，并给出 Little 定律的适用边界；三类反例（等待转移、I/O 线程不解决执行瓶颈、成功 p99 下降但失败增加）落在具体因果上（L277–318）。 | `content/02A/content.md:277-318`；`docs/v2/audit/baseline-audit.md` R04/R05 | informational | none |
| T05 图解与正文一致 | pass | D1–D6 均在正文写出唯一研究问题、必要对象、方向/图例与抽象边界；D2 明确共享 breaker 与本地池两道约束；D3 给出 ready/pending/overflow 分支；D4/D5 把线程所有权与队列交接分开；D6 说明 pool 溢出独立出口、deadline 是观测轴、返回释放池槽。六图与 `docs/v2/02a/diagram-design.md` 的 D1–D6 语义一致；没有仅靠颜色编码；D6 明确是 L1 抽象。 | `content/02A/content.md:60-73,120-133,150-169,203-217,231-246,293-302`；`docs/v2/02a/diagram-design.md` | informational | none |
| T06 实现解剖、对象职责、调用、状态与证据 | pass | 正文指出关键对象、字段、所有者、正常/异常分支与外部观测（L388–454）；E/RE/V 表把固定 tag/commit、文件、行、测试和状态分开记录。对本地固定源逐项核对：Envoy 的 `host_http_conn_pool_map_`、`newStreamImpl`、`attachStreamToClient`、`onStreamClosed`、`onUpstreamReady`、H1 延迟复用、H2 SETTINGS 债务、active/pending overflow；Redis 的 `processInputBuffer`、`enqueuePendingClientsToMainThread`、`processClientsFromIOThread`、`call` 与 `blockForKeys`；Valkey 的 SPMC/MPSC、`trySendReadToIOThreads`、`ioThreadReadQueryFromClient`、`handleReadJobs`、`processClientIOReadsDone`。E07 的 `upstream_request.cc` 重置细节不在本地缓存，但共享 breaker 与 UO 映射已由 `circuit_breaking.rst` 和 `router.cc` 核对，未作为核心结论的唯一依据。 | `content/02A/content.md:388-454`；本地源行号见 §4 与 §3.2；`docs/v2/02a/source-evidence.md` 26 个研究 ID | informational | none |
| 02A 回归清单 R01–R09 | pass | R01 系统图与 cache-hit 范围、R02 Envoy 对象/所有权/overflow、R03 Redis/Valkey 交接与 BLPOP/SLOWLOG 边界、R04 容量/12.5%/Little、R05 三类干预与回访、R06 独立讲义、R07 固定负载/预热/测量/排空/重复/对账与复位、R08 版本/源码/测试分级、R09 机制/反例/迁移题与自检/知识卡，均能在正文或讲义定位；U01–U06 的控件/导出属于后续 UI 任务，见 T12。 | `docs/v2/audit/baseline-audit.md` §6 R01–R09；`content/02A/content.md` 对应章节；`handout.md` | informational | none |

### 3.2 实验、证据与取舍

| criterion | outcome | evidence | location | severity | required_action |
|---|---|---|---|---|---|
| T07 引导路径、预测、单变量与自由探索 | pass | 工作台先写模型口径、假设、预测，再给九组参考场景、四步引导、观察解释和自由探索/复位契约（L320–386）。A@200→B 只改槽、C→C/io4 只改 I/O、D→D/无慢只改慢命令、D/io2 反证均明确；预测在表格前出现，正式渲染需保持预测先揭晓；本 Draft 不提供可运行控件，行为契约已写清。实际控件与计时器未验证，列入 T12。 | `content/02A/content.md:320-386`；`lesson-source.json` 的 `l1-model-02a.parameters/scenarios/expected_observations` | informational | none |
| T08 L1/L2/L3、指标口径与证据边界 | pass | L1 表明确“所有数值均为确定性教学模拟，不是实测”，给到达/槽/I/O/命令/返回/deadline/拒绝/p99 口径（L325–366）；L2 卡给 CI 探针环境、版本、digest、config、方法、原始文件与“能/不能证明”；公开案例给作者、日期、环境、配置缺口与归因限制；L3 明确 CI 局部执行、学员本机与完整订单链路待复现（L475–530）。p99 只取按时成功样本，失败/拒绝/超时并列；CI 卡说明 590 样本的第 585 位、最大延迟不一定进入 p99；缺失用 —/无样本而非 0。 | `content/02A/content.md:325-366,456-530`；`docs/v2/02a/evidence/run-record.md`；`docs/v2/02a/evidence/data-dictionary.md` | informational | none |
| L2 CI 探针数据与原始记录一致 | pass | 六行数据与 `summary.json` 一致：591/590 次、p95/p99/max、EVAL RTT 15.116/15.068 ms、SLOWLOG 14929/14878 μs、overlap 1；总计 3544 成功、0 timeout/other_error；manifest 的镜像 digest、image ID、2 CPU/512 MiB/pids 128、io-threads=1、save 空、appendonly no、SLOWLOG 阈值/长度与正文一致；Redis git SHA `00000000` 被明确标为不能证明镜像源码 commit。 | `content/02A/content.md:477-502`；`docs/v2/02a/evidence/runs/47611386275/{manifest,summary}.json`；`r1-*`/`r2-*` 原始文件 | informational | none |
| L2 公开 Valkey 案例数据与归因边界 | pass | 本地缓存的官方博客页核对到 David Tippett、2024-11-21、两台 CM4、四核/8 GB、1.5→2.2 GHz、`valkey/valkey:latest`、1000 万次、pipeline 16、benchmark 线程 5；四组 req/s 与 p50 数字逐项一致。正文明确无逐请求记录/run ID/失败数/p99/精确窗口/digest，不能推断 9.2.1 同收益或本机实测。 | `content/02A/content.md:504-515`；`/tmp/02a-check/valkey-blog.html`（本地缓存原文）；`docs/v2/02a/evidence/run-record.md` §2 | informational | none |
| T09 实验设计、取舍、反证与待复现 | pass | 三个可证伪假设、首选证据、推翻条件、单变量改动齐全（L459–467）；完整链路 L3 明确未执行，列出只读 GET、固定合成订单、open-loop 请求表、预热 10 s/测量 30 s/排空、≥2 轮、四组 POOL/IO/SLOW/SLOW-IO、MySQL 对账与复位（L517–530）；设计取舍表给 H1/H2、I/O 线程、超时回源、拆命令、只看 p99 的收益/代价/回退（L532–542）；B→B/慢 是“成功 p99 变好但失败增加”的具体反证。实际 L3 未完成，列入 Unverified。 | `content/02A/content.md:459-467,517-542`；`docs/v2/02a/evidence/experiment-plan.md` | informational | none |
| L1 模型资源与回归值 | pass | `l1-model-02a` 指向真实存在的 238 行 `model.js`，参数 4×4×3×3=144、四个预设、九个场景与四条预期观察与正文/`validation.md` 一致；`version` 为固定项目 commit `bc40314…`；本文只静态读取模型源码与历史验证记录，未执行模型。 | `lesson-source.json` 的 `resources[l1-model-02a]`；`samples/v2/week-02/02a-source/model.js:1-238`；`docs/v2/02a/validation.md` §1、§6.2 | informational | none |

### 3.3 讲义、验收、课型与交付

| criterion | outcome | evidence | location | severity | required_action |
|---|---|---|---|---|---|
| T10 独立完整讲义 | pass | `handout.md` 是独立资源，正文提供明确入口（L47）；33 行连续叙述覆盖系统、连接池、Redis/Valkey 交接、排队、证据边界、取舍与订单架构，不要求先运行交互；关键数字（A@200→B、D 38/45、B/慢 59→27、失败 73→89）与正文一致；L1/L2/L3 与“Draft 未重新执行模型”在讲义结尾再次对齐。默认收起与展开不改状态属于 UI，列入 T12。 | `content/02A/handout.md:1-33`；`content/02A/content.md:47,620-632`；`lesson-source.json` 的 `handout-02a` | informational | none |
| T11 理解验收与错误模型排除 | pass | 四组题覆盖机制复述、异常预测/反证、证据选择、迁移与设计；答案在正文末尾并给出理由、证据、反例与条件（L549–632）；自检五项、可复用 K02 知识卡、K01 前置回忆与 W03/W04/W19/W21/W30 回访齐全；至少一题（SLOWLOG 正常但 RTT 高、blocked_clients 能否证明普通命令积压）不是照搬工作台结果。答案默认隐藏/由阅读器揭晓属于 UI，列入 T12。 | `content/02A/content.md:544-632` | informational | none |
| T13 A 课型完成 | pass | 本课定位为 A“认识问题”：能解释三处资源所有权、预测慢命令/阻塞命令/增加 I/O 线程的正常与异常结果、选择固定到达率与成功分母的证据，并留下因果链/对照/指标反证产出；没有把 A 写成 B 的完整实测或 C 的版本迁移。L2 局部证据与 L3 待复现边界明确。 | `content/02A/content.md:12-18,42-53,544-598`；`lesson-source.json` 的 `type:A` | informational | none |
| T12 HTML/浏览器/交互交付回归 | unverified | Profile 为 `generation.mode: markdown-only`，候选只有 Markdown 源包，没有渲染器或 HTML；本次任务明确禁止 HTML/Mermaid/浏览器。因此 file:// 断网、键盘焦点、窄屏、200% 字体、reduced-motion、默认折叠讲义/答案、Mermaid 实际渲染、导出/下载与真实控件计时器均未验证。不能把静态结构检查当作浏览器通过。 | `learning.yaml` 的 `generation.mode`；`content/02A/*`；`docs/v2/audit/baseline-audit.md` U01–U06 | informational | 在获授权的渲染/UI 任务中按 lesson-spec T12 与 design.md 实际验收；本报告不授予 Content Ready 或发布 |
| T14 范围、路径与发布 | pass | 候选位于 `content/02A`，不是 `lessons/week-02/`；`status: draft`；`index.html` 的 `published-lessons` 只有 01A–01C，02A 不在正式清单；候选没有修改正式课、索引、labs、路线或业务契约。`index.html` 中已有的 V2 样板预览链接是既有 #9 交付，未被本次候选改写。 | `learning.yaml`；`lesson-source.json`；`index.html:151-155,372-387` | informational | none |

### 3.4 直接源修复核验（最后三项）

| criterion | outcome | evidence | location | severity | required_action |
|---|---|---|---|---|---|
| V07 Valkey 9.2.1 `io-threads` 默认值与可修改性 | pass | 9.2.1 `createIntConfig("io-threads", …, DEBUG_CONFIG \| MODIFIABLE_CONFIG, 1, IO_THREADS_MAX_NUM, server.io_threads_num, 1, …)`，默认 1，配 `updateIOThreads`；8.1.0 同项为 `DEBUG_CONFIG \| IMMUTABLE_CONFIG`，默认 1；`updateIOThreads` 在 pending 超过 outbox 容量时返回“Can't update IO threads under load”，先 `drainIOThreadsQueue`，缩减时 `shutdownIOThread` 只对 inactive 线程 unlock。候选 V07 锚点 `L3578–3582` 包含正确的 L3580。 | 候选 `content/02A/content.md:260-264,444`；本地源 `/tmp/02a-check/valkey_config.c:3580`、`valkey_config810.c:3257`、`valkey_io.c:547-595,488-507` | informational | none（锚点可收窄到 L3580，属可选清晰度改进） |
| V08 Valkey active time 与 io-threads 测试 | pass | `IOThreadMain` 在两次工作窗口之间把 `used_active_time_io_thread[id]` 累加（只在 `processed != 0` 时），INFO 输出 `used_active_time_io_thread_N` 秒和小数；`tests/unit/io-threads.tcl:64–137` 的测试实际检查活跃线程 active time、把 `io-threads` 从 5 调到 1 再调回、以及空闲期不把 parked 时间归因到 active time。候选 V08 锚点与该测试范围完全对应。 | 候选 `content/02A/content.md:445`；本地源 `/tmp/02a-check/valkey_io.c:385-405`、`valkey_server.c:7117-7129`、`valkey_io.tcl:64-137` | informational | none |
| RE06 `blockForKeys` 定义与 BLPOP 等待路径 | pass | `blockingPopGenericCommand` 先逐 key 尝试弹出，无非空元素且允许阻塞时调用 `blockForKeys(c, BLOCKED_LIST, …)`；`blockForKeys` 定义在 `blocked.c:400`，注册 `c->bstate.keys` 与 `db->blocking_keys`，末尾 `blockClient(c,btype)`；`blockClient` 在 L74，`unblockClient` 在 L185。候选 RE06 的“BLPOP → blockForKeys → blockClient/unblockClient”与源码一致，且 `blocked_clients` 不是普通命令队列。 | 候选 `content/02A/content.md:429`；本地源 `/tmp/02a-check/redis_tlist.c:1306-1381`、`redis_blocked.c:400-450,74-87,185-217` | informational | none |
| 此前要求的其他修正 | pass | A@200→B 只改槽、默认 A→B 同时改两个参数不可归因，正文 L368–372 与讲义 L27 一致；Redis 8.12.1 的 `io-threads-client-types` 表述限定为 8.12.1 行为、不推断首次引入版本（正文 L260–264、讲义 L21）；讲义链接改到 `content.md#implementation`/`#evidence`，L1/L2/L3 边界在正文与讲义一致（正文 L475–530、讲义 L33）；“本 Draft 未重新执行模型”在正文 L325–336/L502 与讲义 L33 均保留；元数据 `handout-02a` 描述记录了这些修正。 | `content/02A/content.md:260-264,368-373,475-530`；`content/02A/handout.md:21,27,33`；`lesson-source.json` 的 `handout-02a.description` | informational | none |

### 3.5 来源、资源与安全

| criterion | outcome | evidence | location | severity | required_action |
|---|---|---|---|---|---|
| 版本与一手来源固定 | pass | 固定版本表给 Envoy v1.40.2/v1.39.6、Redis 8.12.1/8.10.0、Valkey 9.2.1/8.1.0 的 tag、精确 commit、发布 UTC 与用途（L393–404）；`sources.json` 给 42 个稳定 ID，仓库来源含 repository/revision/original path；E/RE/V 表把源码确认、文档确认、读测试、实际执行和推断分开。本地缓存原文的行号与候选锚点一致；未发现符号、调用边、默认值或状态与固定源矛盾。 | `content/02A/content.md:393-454`；`content/02A/sources.json`；本地固定源 `/tmp/02a-check/` | informational | none（tag→SHA、发布状态/UTC 日期与 CI 外部成功状态未在断网下重新获取，见 Unverified） |
| 资源路径、安全与声明一致性 | pass | 两个声明资源均存在、在 `content`/`samples` 根内、非符号链接；资源 ID 唯一，均有 `source_ids`；`l1-model-02a` 参数/场景/预期观察与模型和验证记录一致；`handout-02a` 是独立 asset，正文与资源内容一致；候选没有网页、脚本、iframe、外部运行时或可执行资源；raw HTML 仅七个 section 锚点。 | `lesson-source.json` 的 `resources`；`content/02A/content.md` 全文；`find content/02A samples/v2/week-02/02a-source/model.js -type l` 无输出 | informational | none |
| 来源清单完整性（可选补强） | suggestion | `sources.json` 没有为 E07 引用的 `source/common/router/upstream_request.cc` 建立独立 repository 条目；正文 E07 已给固定 SHA、路径和行号，且核心 breaker/UO 结论由 `circuit_breaking.rst` 与 `router.cc` 支持，因此这不是错误证据，只是来源清单的完整性缺口。`mbi-ci-run` 无 repository/revision/path 是合法的非仓库来源。 | `content/02A/content.md:416`；`content/02A/sources.json:5-380`；`docs/v2/02a/source-evidence.md` E07 | advisory | 可选：为 `upstream_request.cc` 增加固定 revision/path 条目，或在 source-evidence 中说明正文内联链接即该主张的记录；不影响本次教学结论 |

## 4. 直接源行号核对（实际读取）

以下为本地缓存固定源的实际内容位置，不是运行结果，也不替代浏览器/实测：

| 主张 | 固定源实际位置 | 核对结果 |
|---|---|---|
| Envoy worker 绑定、每 worker 本地池 | `tm.rst:36-47`、`pool.rst:14-35,142-143` | 文档确认 |
| `ThreadLocalClusterManagerImpl` 的 `host_http_conn_pool_map_` 与 pool key | `cluster_manager_impl.h:795-817`、`cluster_manager_impl.cc:2146-2218` | 源码确认；key 含协议/socket/transport options，priority 另传 |
| `newStreamImpl`、`attachStreamToClient`、`onStreamClosed`、`onUpstreamReady` | `conn_pool_base.cc:399-462,300-348,350-397,474-495` | 源码确认；ready 不等于 active breaker 准入；连接上限例外在 267-297 |
| H1 一槽/延迟复用、H2 初始容量/SETTINGS 债务 | `http1/conn_pool.cc:40-45,82-86`、`http2/conn_pool.cc:17-51`、`http/conn_pool_base.cc:130-155` | 源码确认 |
| active/pending overflow 与 runtime flag | `conn_pool_base.cc:309-317`、`cpb39.cc:53-84`、`conn_pool_base_test.cc:918-959` | 源码/读测试；测试未运行 |
| Redis `client` 字段与 `IOThread` | `server.h:1580-1609,1799-1816` | 源码确认 |
| Redis I/O 解析与移交、主线程接收、普通命令 `call` | `networking.c:3827-4005`、`iothread.c:116-145,628-745`、`server.c:4222-4393` | 源码确认；`CLIENT_IO_PENDING_COMMAND` 在 3982-3985 |
| Redis BLPOP/blockForKeys/block/unblock | `t_list.c:1306-1381`、`blocked.c:400-450,74-87,185-217` | 源码确认；`blockForKeys` 定义在 400 |
| Redis io-threads 默认/immutable、client-types | `config.c`（8.12.1）`:4306,4311`、`config.c`（8.10.0）`:3396` | 源码确认；默认 1、IMMUTABLE |
| Valkey 状态枚举、SPMC/MPSC/private inbox | `server.h:1198-1203`、`io_threads.c:20-49` | 源码确认 |
| Valkey 提交/worker/主线程回收 | `io_threads.c:687-735,1219-1250`、`networking.c:7269-7318,7119-7189` | 源码确认 |
| Valkey 8.1 immutable / 9.2.1 modifiable、updateIOThreads | `config.c`（8.1.0）`:3257`、`config.c`（9.2.1）`:3580`、`io_threads.c:488-507,547-595` | 源码确认；9.2.1 默认 1、MODIFIABLE，负载下可拒绝更新 |
| Valkey active time 与测试 | `io_threads.c:385-405`、`server.c:7117-7129`、`tests/unit/io-threads.tcl:64-137` | 源码/读测试；测试未运行 |

## 5. 实际执行

| 操作 | 结果 |
|---|---|
| Profile 读取（`loadProjectProfile`） | 退出 0，返回 `modern-backend-infrastructure`、`profile_version:1`、`generation.mode:markdown-only`、`publishing.enabled:false` |
| CLI 无参数调用 | 退出 2，`CLI_USAGE`（预期） |
| `validate --profile … --lesson … --format json` | 退出 0，`diagnostics: []`；仅结构/路径/资源通过 |
| Source v1 摘要脚本（固定 Toolkit + `json-canonicalize`） | 退出 0；初始与读取全部资源后逐字节一致（见 §1） |
| 候选文件 SHA-256/清单 | 四项哈希与字节数前后一致；无符号链接 |
| 只读 `nl`/`grep`/`diff`/`jq`/`find`/`sha256sum` 核对 | 只读检查候选、Profile、项目证据、本地固定源；未写候选 |
| 课程代码/模型/探针/HTML/Mermaid/浏览器/网络 | **均未执行**；未运行 `scripts/*`、`verify-models.cjs`、`probe.py`、CI、包脚本或任何候选引用命令 |

## 6. 未验证事项

| 项 | 原因与影响 | 下一步 |
|---|---|---|
| 完整订单读链路 L3 | 当前 W01 无只读 GET/cache 接口、固定发压与 MySQL 对账；候选明确标“未执行，待复现”。影响：不能把本课当作完整链路实测或生产 p99 证据。 | 由后续 W02B/实验任务实现并按 `experiment-plan.md` 执行；本报告不补造结果。 |
| 学员本机 L3 探针 | CI 隔离探针是课程作者的局部真实执行，不是学员亲手执行；候选明确区分。 | 学员在可控环境运行 `probe.py` 并保留 manifest/清理记录；仍不等于完整链路。 |
| HTML/浏览器/交互验收 | Profile 为 Markdown-only，没有渲染器；任务明确禁止 HTML/Mermaid/浏览器。影响：T12 的 file://、键盘、窄屏、字体缩放、reduced-motion、默认折叠/答案隐藏、导出未验证。 | 获授权的渲染/UI 任务按 lesson-spec T12、design.md 与 `docs/v2/audit` U01–U06 实际验收。 |
| tag→SHA、发布等级/日期与 CI 外部成功状态 | 严格断网，未重新请求 GitHub；本地缓存原文的行号与内容已核对，未发现与候选矛盾，但不能独立认证远端 tag 解析、release 元数据或 Actions 页面。 | 在有网络且获授权的来源核验任务中复核；不影响本次基于固定源行的教学结论。 |
| E07 `upstream_request.cc` 的 overflow→reset 细节 | 该文件不在本地缓存；E07 的共享 breaker 与 UO 映射已由 `circuit_breaking.rst`/`router.cc` 核对，未把缺失链接当作核心唯一证据。 | 可选补读该固定文件；或在 sources 清单增加条目。 |
| 上游测试是否通过 | E08/RE07/V08 只读测试，候选明确“未运行上游测试”。影响：不能声称测试通过或部署 flag 已生效。 | 需要时在固定版本编译/运行上游测试；部署现场另查 config/runtime。 |
| L1 模型是否在本机重新执行 | 候选与本次审查都明确未重新执行；表格数值来自 `validation.md` 的历史回归记录和静态模型源码。影响：只证明模型口径/历史记录一致，不是本次运行结果。 | 授权实验任务可重跑 `verify-models.cjs`；仍只属 L1。 |
| 公开 Valkey 博客的实时可访问性 | 使用本地缓存页核对文字/数字；未联网。 | 需要时重新访问官方页；当前内容与候选一致。 |

## 7. 总体结论

**Outcome：`pass`。**

- 无 blocker、无 required、无核心未验证。T12 的 HTML/浏览器/控件检查与完整 L3 是已披露的后续验证，不属于本 Markdown 内容候选的核心教学失败；候选已明确标为 Draft，不能据此授予 Content Ready 或发布。
- 最后三项直接源修复均核实：V07 的 8.1.0 `IMMUTABLE` → 9.2.1 `MODIFIABLE`、默认 1 与 `updateIOThreads`；V08 的 active time/INFO 与 `io-threads.tcl:64–137` 测试；RE06 的 `blockForKeys` 定义及 BLPOP → blockClient/unblockClient 路径。
- 此前要求的 A@200→B 单变量、Redis 8.12.1 措辞、讲义链接与 L1/L2/L3 边界、“Draft 未重新执行模型”均保留。
- 唯一非通过项是 §3.5 的 `suggestion`：可选补充 E07 的 `upstream_request.cc` 来源条目；不是错误证据，不阻塞通过。
- 本结论只绑定 §1 的完整候选摘要。任何正文、元数据内容、sources 或声明资源变化都会使本报告失效；不静默改写。

**候选未修改：** 初始、读取后和交付前的候选摘要与四项文件清单一致；审查过程没有写入候选、课程进度、索引或发布记录。

**输出：** 本报告及同目录 `review.json` 写入 `/tmp/learning-toolkit-t08/review.staging`，候选复核后以目录重命名交付为 `/tmp/learning-toolkit-t08/review`。

**网络：** 本次审查严格离线；未访问网络、GitHub API、git remote、外部检索、实时 CI 或任何外部执行内容。
