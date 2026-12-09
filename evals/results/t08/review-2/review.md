# 独立审查报告：02A CPU 还没满，为什么 p99 先失控？

## 1. 身份与绑定

| 项 | 值 |
|---|---|
| 目标 `(project,id)` | `modern-backend-infrastructure` / `02A` |
| 候选包 | `/tmp/learning-toolkit-t08/content/02A` |
| 元数据文件 | `content/02A/lesson-source.json`（Profile `content.metadata` 为 `lesson-source.json`） |
| Profile | `/tmp/learning-toolkit-t08/learning.yaml`，`profile_version: 1`；资源根 `content / labs / samples`；`generation.mode: markdown-only`；`publishing.enabled: false` |
| 项目规范 | `AGENT.md`、`curriculum-roadmap.md`、`knowledge-map.md`、`lesson-spec.md`（V2 单课教学契约）、`research-sources.md`、`index.html`（权威进度）、`extensions/mbi.schema.json`、`templates/lesson/README.md`、`docs/v2/02a/README.md`、`docs/v2/02a/validation.md`、`docs/v2/02a/source-evidence.md`、`docs/v2/02a/evidence/run-record.md`、`docs/v2/02a/evidence/data-dictionary.md`、`docs/v2/02a/evidence/experiment-plan.md` |
| Toolkit 规范 | `spec/lesson-source-v1.md`（v1.0）、`spec/review-report-v1.md`（v1.0）、`schemas/review.schema.json`（v1）、`schemas/lesson-source.schema.json` |
| 实际 reviewer | `ReReview02A`，独立 `lesson-review` worker subagent；模型 `deepseek/deepseek-flash`；未参与候选编写 |
| 独立上下文 | 调用方 `Main` 明确声明本次为 fresh independent re-review，且本轮未沿用作者结论；候选与正式文件只读 |
| UTC 审查时间 | `2026-12-09T07:51:05Z` |
| 环境 | Linux x86_64（WSL2）；Node `v26.8.1`；固定 Toolkit `/tmp/learning-toolkit-t08/.learning-toolkit/`（`ajv 8.20.0`、`json-canonicalize 1.0.6`、`remark-parse 11.0.0`、`remark-gfm 4.0.1`） |
| 候选状态 | `status: "draft"`；无 `review` 关联；未提升为 reviewed / content-ready |
| 输出 | `/tmp/learning-toolkit-t08/review`（候选外、项目输出路径；预检时不存在） |

### 完整候选摘要（Source v1）

初始计算与读完全部候选、资源及审查结束前复核的结果逐字节相同：

```json
{
  "metadata_sha256": "54dec1750c91dbc29988dae6fdd160ca93279dd38c33a7016316bd61704fb8d2",
  "body_sha256": "9223c9958b9dbad59c6f206f4a12ada58908ba788814aa877be3831e0ff49561",
  "sources_sha256": "4c362a09a5a0c676005608ab38b509a27ec0fd247b225decedc8f429ef40dd08",
  "resources": {
    "l1-model-02a": "5fdb278b1ce7ad6b0723a0b096f58c3c4e870676d4a564feadde5bb09a19d705"
  }
}
```

候选目录清单（审查前后相同）：`content.md` 61,544 B；`lesson-source.json` 3,901 B；`sources.json` 18,360 B。声明资源 `samples/v2/week-02/02a-source/model.js` 为 238 行，SHA-256 `5fdb278b…`；路径位于 Profile 允许的 `samples` 根内。

### 已读输入

- 候选：完整 `content.md`（634 行）、完整 `lesson-source.json`、完整 `sources.json`、声明资源 `model.js`。
- 项目：Profile 全部文档（`AGENT.md`、`curriculum-roadmap.md`、`knowledge-map.md`、`lesson-spec.md`、`research-sources.md`、`index.html` 的 `published-lessons` 与 02A 预览段）、`extensions/mbi.schema.json`、`templates/lesson/README.md`、`docs/v2/02a/README.md`、`validation.md`、`source-evidence.md`、`evidence/run-record.md`、`evidence/data-dictionary.md`、`evidence/experiment-plan.md`；以及原课 `lessons/week-02/02a.html` 的 `simulate`/presets 和 `docs/v2/audit/verify-models.cjs` 的 golden 场景。
- 固定一手来源与记录（抽查核心主张的声明行及上下文）：Envoy v1.40.2/v1.39.6 的 threading、connection_pooling、circuit_breaking、cluster_stats、`cluster_manager_impl.{h,cc}`、`conn_pool_base.{h,cc}`、`http/conn_pool_base.{h,cc}`、`http1/conn_pool.cc`、`http2/conn_pool.cc`、`router.cc`、`conn_pool_base_test.cc`；Redis 8.12.1/8.10.0 的 `server.h`、`networking.c`、`iothread.c`、`server.c`、`t_list.c`、`blocked.c`、`slowlog.tcl`、`config.c`、`redis.conf`；Valkey 9.2.1/8.1.0 的 `server.h`、`io_threads.c`、`networking.c`、`server.c`、`config.c`、`io-threads.tcl`；MBI 固定 revision `bc403147…` 的模型、运行记录、数据字典、实验方案、来源映射与验证文档；GitHub Actions run `47611386275`、Redis 8.12.1/8.10.0 发布页、Valkey 9.2.1/8.1.0/9.1.0 发布页、PR #5366。
- 实际固定源码行与引用的对应关系见下表；未执行的课程脚本、模型、探针、浏览器和上游测试未写成通过。

## 2. 逐项证据

结构校验先于元数据派生读取执行；随后才读取正文、元数据和来源：

```sh
node /tmp/learning-toolkit-t08/.learning-toolkit/bin/learning-toolkit.mjs validate \
  --profile /tmp/learning-toolkit-t08 \
  --lesson /tmp/learning-toolkit-t08/content/02A/lesson-source.json \
  --format json
```

退出码 `0`，唯一输出为 `{"diagnostics":[]}`。结构通过不等于教学通过，以下逐项判断。

| criterion | outcome | evidence | location | severity | required_action |
|---|---|---|---|---|---|
| Profile 与 Toolkit 预检 | pass | `loadProjectProfile` 返回完整 Profile（project、documents、resources.roots、generation、publishing、extensions）；裸 CLI 退出 2 并返回 `CLI_USAGE`，符合固定工具契约 | `learning.yaml`；Toolkit `src/profile.js`、`bin/learning-toolkit.mjs`；本次 Actually run | informational | none |
| 候选绑定、路径与资源根 | pass | 元数据文件名、`project`、`id`、`body`、`sources` 与候选目录一致；唯一声明资源位于 `samples/`，在 `resources.roots` 内；输出位于候选外；`review` 字段不存在 | `content/02A/lesson-source.json`；`learning.yaml`；验证输出 | informational | none |
| 结构校验 | pass | `validate --format json` 退出 0，`diagnostics:[]`；章节/资源/来源/扩展/发布状态未触发结构错误 | 上文 exact validate；候选元数据 | informational | none |
| 来源清单形状 | pass | 40 条来源均有 HTTPS URL、`retrieved_at`、`verification`；仓库来源均有 40/64 位 `revision`、`repository`、`path`；ID 无重复；资源 `source_ids` 可解析 | `content/02A/sources.json`；`lesson-source.json` | informational | none |
| 元数据身份、课型与目标 | pass | `project=modern-backend-infrastructure`、`id=02A`、`type=A`、标题与正文一致；3 个目标分别覆盖定位/预测/证据选择；A 型约 35–45 分钟、完整路径 50–65 分钟，明示为估计 | `lesson-source.json`；`content.md:1-52` | informational | none |
| 前置知识与 K 连续性 | pass | `prerequisites:["01C"]`；`published-lessons` 含 01A–01C；正文复述 01A 的 K01 结论、引入 K02，并说明 K03/K04、W19/W21/W30 回访；K02 在 `knowledge-map.md` 的前置为 K01 | `lesson-source.json`；`index.html:372-388`；`knowledge-map.md:8-10`；`content.md:25-45,90-97` | informational | none |
| 七段教学语义 | pass | 7 个稳定锚点顺序为 orientation→system→mechanism→workbench(experiment)→implementation→evidence→acceptance；每节有实质内容，非标题填空；实现解剖与验证分开 | `lesson-source.json` 的 `sections`；`content.md:1-2,53-54,99-100,318-319,386-387,454-455,542-543` | informational | none |
| 系统定位 D1 | pass | D1 使用统一系统节点（客户端、Envoy、Go API、MySQL、Outbox、发布器、Kafka、Worker、Redis/Valkey），实线同步、虚线异步；MySQL 仅回源参与，未暗示全部组件已部署；研究问题明确 | `content.md:56-97`；`lesson-spec.md` §4；`templates/lesson/README.md` 的节点/边口径 | informational | none |
| 跨层因果链 | pass | 40 ms 普通命令→Go cache 调用占用→Envoy upstream stream 延迟→worker 池槽释放延迟；给出 pending、cache RTT、SLOWLOG 线索；反向回源与 Kafka lag 的边界清楚 | `content.md:60-97` | informational | none |
| 机制一 Envoy：约束、对象、正常/异常、取舍 | pass | 约束为 worker 本地所有权与 stream 容量；对象表覆盖 `ThreadLocalClusterManagerImpl`、`ConnPoolImplBase`、`ActiveClient`、cluster resource manager；正常路径 newStream→ready/attach 或 pending→onUpstreamReady；异常含 pending/active/connection breaker、load shed、H2 SETTINGS 债务；取舍与指标口径完整 | `content.md:100-198`；Envoy `conn_pool_base.{h,cc}`、`http/conn_pool_base.{h,cc}`、`http1/conn_pool.cc`、`http2/conn_pool.cc`、`cluster_manager_impl.{h,cc}`、`conn_pool_base_test.cc`、相关文档；E01–E09 | informational | none |
| D2/D3 图解 | pass | D2 区分 worker 本地池、host/pool key、H1 单槽/H2 stream 余量与共享 breaker；明确无“借槽”边；D3 给出 ready/pending/overflow 与 onUpstreamReady/onStreamClosed 的分支；图例与状态语义可读 | `content.md:118-198`；Envoy 固定源码 | informational | none |
| 机制二 Redis：对象、交接、正常/异常 | pass | `client` 的 `tid`/`running_tid`/`io_flags`、`IOThread` 列表；`processInputBuffer` 设置 `CLIENT_IO_PENDING_COMMAND`；`enqueuePendingClientsToMainThread` 禁用读写、摘 list、批量移交；主线程校验、`running_tid=main`、`processPendingCommandAndInputBuffer`→`processCommand`→`call`→`proc`；异常含解析不完整、错误/关闭、阻塞/pubsub 留主线程；BLPOP 与 SLOWLOG 边界清楚 | `content.md:200-260`；Redis `server.h`、`networking.c`、`iothread.c`、`server.c`、`t_list.c`、`blocked.c`、`slowlog.tcl`；RE01–RE08 | informational | none |
| D4 图例与边 | pass | 虚线统一定义为运行所有权/线程交接（含 `running_tid` 与响应返回），实线为同线程调用；图中 I→P、P→H、H→M、M→C、C→R→E、E→I、M→F 与源码顺序相符；明确“交接时禁用读写、两者不能同时在两个线程读写同一 client”。第一轮 D4 required 项已按当前图例/边修正 | `content.md:202-219`；Redis `iothread.c:116-145,628-745,782-833`；`networking.c:3827-4005`；`server.c:4222-4393` | informational | none |
| 机制二 Valkey：任务协议与执行边界 | pass | `io_read_state`/`io_write_state`、SPMC inbox、MPSC outbox、private inbox、job priority；`trySendReadToIOThreads` 资格/在途/满回退；worker `ioThreadReadQueryFromClient` 读/解析/COMPLETED_IO/回传；主线程 `handleReadJobs`→`processClientIOReadsDone`/batch；普通命令仍在主线程 `call`；inbox 满回退、outbox 暂存、错误/部分输入均说明 | `content.md:220-245`；Valkey `server.h`、`io_threads.c`、`networking.c`、`server.c`；V01–V06 | informational | none |
| D5 图解 | pass | 研究问题明确：I/O 并行为何不使普通命令并行；共享 inbox 的 worker 并行、outbox 回主线程、batch/立即处理、错误/未完整分支；图例区分 worker 网络完成与命令完成 | `content.md:232-245`；Valkey 固定源码 | informational | none |
| 机制三排队、饱和与尾分位 | pass | 从服务率推导排队，单 I/O 道/多道/单执行道；CPU 局部忙与全机占比的边界；Little 定律条件；三类反证；D6 把池、I/O、执行、返回与 deadline 画清；p99 只取按时成功样本 | `content.md:246-318`；`lesson-spec.md` §5/§8；`docs/v2/02a/validation.md` §1 | informational | none |
| Redis 8.12.1 `io-threads-client-types` 版本主张 | pass | 固定 8.12.1 `config.c:4306` 为 `createEnumConfig("io-threads-client-types", …, IMMUTABLE_CONFIG \| MULTI_ARG_CONFIG, …, IO_THREADS_CLIENT_TYPE_ALL, …)`；`io-threads` 在同文件 4311 默认 1 且 `IMMUTABLE_CONFIG`；8.10.0 同项默认 1、没有 client-types 配置；正文明确限定“固定 8.12.1 的行为，不据此判断首次引入版本”；TLS >1024 修复与 8.12.1 发布 #16307 相符 | `content.md:260`；`content.md:430`（RE09）；Redis `config.c` 8.12.1/8.10.0；Redis 8.12.1 发布页；`sources.json` 的 redis-config/redis-810-config/redis-conf | informational | none |
| Valkey 版本与默认值主张 | pass | 8.1.0 `io-threads` 为 `IMMUTABLE_CONFIG`、默认 1；9.2.1 为 `MODIFIABLE_CONFIG`、默认 1，`updateIOThreads` 可在队列压力下拒绝并先 drain；9.2.1 发布页明确 #5366 修复缩减线程的重复 unlock；`used_active_time` 自 9.1；8.1.0/9.2.1 发布页与 PR 可核对 | `content.md:260,442-443`；Valkey `config.c`、`io_threads.c`、`server.c`；V07–V08；Valkey 发布页；PR #5366 | informational | none |
| 工作台假设、预测、参数、步骤、观察、解释 | pass | 明示模型口径（100 条、到达率、槽、I/O 道、命令耗时、返回、deadline、队列上限）；给出可预测假设；预测题先于答案；九组场景、模型表、引导步骤、观察与原因解释；自由实验与复位契约；本 Draft 不执行模型、不渲染工作台 | `content.md:318-385`；`lesson-source.json` 的 `parameters/scenarios/expected_observations`；`lesson-spec.md` §7 | informational | none |
| 144 组网格与九场景数值 | pass | 4 到达率 × 4 槽 × 3 I/O × 3 命令模式 = 144；`verify-models.cjs` 对该 144 组合检查守恒/上界/完成/p99，并对九场景持有精确 golden；候选九场景表与 `validation.md` §1、golden 值逐项一致；B→B/慢 反例（27/68/5→11/79/10，p99 59→27）明确标为不可称优化；正文标注 L1、Draft 未重新执行 | `content.md:334-371`；`lesson-source.json`；`docs/v2/audit/verify-models.cjs:37-67`；`docs/v2/02a/validation.md` §1/§5；`model.js` 的 `simulate` | informational | none |
| 工作台场景/复位语义 | pass | 正文写“场景或参数变更清除预测并保留已暂存的对照；普通复位保留参数、预测与暂存状态”，与模板 README 的“参数或场景变更清预测并保留暂存组，普通复位保留参数/预测/暂存”一致；与 validation U01/U02/U04 的预测清空、复位保留、切场景保留暂存相符；比较多变量不可单独归因 | `content.md:382`；`templates/lesson/README.md` §3；`docs/v2/02a/validation.md` U01/U02/U04 | informational | none |
| L1 / L2 / L3 证据分离 | pass | L1 明确为模型、run_level `L1`、本 Draft 不执行；L2 是同一 CI 运行的离线诊断与作者报告公开案例；L3 区分 CI 局部执行与学员本机待复现；未将模拟、归档或预测写成实跑；完整订单读链路明确未执行 | `content.md:454-540`；`lesson-source.json` 的 `run_level/version`；`lesson-spec.md` §8；`docs/v2/02a/validation.md` | informational | none |
| L2 CI 证据卡 | pass | GitHub Actions run `47611386275` 经 GitHub API 读为 success、attempt 1、branch main @ `c4235e2`；manifest 给出 run_id、环境、Redis 8.12.1、epoll、amd64、repo digest、image ID、配置与清理；summary 六轮 3544 PING、0 timeout、0 other_error；p99 取 590 成功样本第 585 位；两轮各 1 次相交且即该轮 max；正文的 max/p99/失败分母边界与 run-record 一致 | `content.md:470-514`；`docs/v2/02a/evidence/run-record.md`；`runs/47611386275/manifest.json`、`summary.json`；GitHub Actions API | informational | none |
| L2 公开 Valkey 案例 | pass | 来源、作者、日期、CM4 环境、时钟、Raspbian/Docker Compose、benchmark 参数、io-threads 5/2 的 SET/GET req/s 与 p50 均标明“作者报告”；明确缺版本/commit/digest、原始逐请求、run_id、p99、失败/超时、重复；不推断 9.2.1 或本机收益 | `content.md:507-514`；`docs/v2/02a/evidence/run-record.md` §2；`sources.json` 的 mbi-public-valkey | informational | none |
| 完整订单读链路待复现 | pass | 正文明确“未执行，待复现”；W01 只有 MySQL/Go API/Envoy/写订单路径，无 GET/cache、固定发压与采集；列出只读 GET、合成数据、版本/镜像 digest、CPU/内存/网络、open-loop、预热/测量/排空、重复、POOL/IO/SLOW/SLOW-IO、MySQL 对账与复位；与 experiment-plan 一致 | `content.md:515-540`；`docs/v2/02a/evidence/experiment-plan.md`；`sources.json` 的 mbi-experiment-plan | informational | none |
| 实现解剖与源码证据 | pass | E01–E09、RE01–RE09、V01–V08 给出对象/字段/方法/分支/行锚；源码确认、文档确认、读测试、发布确认分开；未把 test-read 写成执行通过；未伪造符号或调用边；固定 SHA 与行号是定位锚点而非跨版本承诺 | `content.md:386-452`；`sources.json`；固定源码行抽查（见 Actually run） | informational | none |
| 指标、数据字典与证据边界 | pass | 区分成功 p99 与迟到响应/完成数、max 与 p99、gauge 与 counter、缺字段 null、SLOWLOG 执行区间与 RTT、Valkey active time 与 CPU busy-wait/队列长度；分母、nearest-rank、样本数、拒绝/超时并列；未把模型毫秒当生产阈值 | `content.md:246-318,477-540`；`docs/v2/02a/evidence/data-dictionary.md`；`lesson-spec.md` §8 | informational | none |
| 工程验证、取舍与反证 | pass | 三个可证伪假设（池/stream、I/O、主线程命令）各有首选证据、推翻观察、单变量改动；设计取舍表给出增加连接/H2、增加 I/O 线程、timeout 回源、拆命令、只看 p99 的收益/代价/回退；至少一个反证 B→B/慢；未声称完整链路已执行 | `content.md:454-541`；`docs/v2/02a/validation.md` R01–R09 | informational | none |
| 理解验收 | pass | 四类主动回忆覆盖机制复述、异常预测/反证、证据选择、迁移/设计；另有前置 K01 回忆与课后产出；答案集中放在末尾并提示先作答；答案给条件、理由、反例，接受有依据的不同解释；自检表与 K02 知识卡；完成条件对应导读目标 | `content.md:542-634`；`lesson-spec.md` §10；`docs/v2/02a/validation.md` R09 | informational | none |
| 图文一致与图例 | pass | D1–D6 均有研究问题、对象/关系/状态、图例与抽象边界；D1 的同步/异步、D2/D3 的池/breaker、D4/D5 的两套交接、D6 的排队阶段与正文一致；未把推断画成源码确认；Mermaid 未渲染，见 Unverified | `content.md:56-97,118-198,202-245,305-318`；`lesson-spec.md` §5.2；`templates/lesson/README.md` | informational | none |
| 发布、范围与进度 | pass | 候选 `status: draft`；`publishing.enabled: false`；`index.html` 的 `published-lessons` 只有 01A–01C；02A 仅出现在样板预览说明，不计正式进度；未替换正式 `lessons/week-02/02a.html`；未生成 HTML/index 数据 | `lesson-source.json`；`learning.yaml`；`index.html:151-152,372-388`；`AGENT.md` 二/五 | informational | none |
| 候选摘要与文件清单绑定 | pass | 初始摘要、读完全部候选/资源后的摘要、审查结束前摘要逐字节相同；候选三文件清单与大小前后相同；资源哈希与声明一致；未写候选 | 本报告 §1、Actually run、§7；`find content/02A`；`sha256sum` | informational | none |
| 执行与安全边界 | pass | 只执行固定 Toolkit 的 Profile/validate/摘要、文件检查与只读源码/记录读取；未执行课程 model.js、verify-models.cjs、verify-probe.py、探针、npm 脚本、HTML、Mermaid 或浏览器；未把 GitHub Actions 成功当成完整链路实测 | Actually run；Unverified | informational | none |
| D4 图例措辞的精确性 | suggestion | “交接时同时发生‘禁用读写’和当前 owner 变化”略强于源码：禁用读写在 I/O 线程的 `enqueuePendingClientsToMainThread` 完成，`running_tid=main` 在主线程 `processClientsFromIOThread` 设置；两者属于同一交接过程但不是同一原子时刻。图与结论不受影响 | `content.md:213`；Redis `iothread.c:116-145,628-745` | advisory | 可将“同时发生”改为“在同一交接过程中先后完成/在禁用期间不可读写”，以精确区分禁用与 owner 更新；非必须 |
| 工作台场景切换的复位措辞 | suggestion | 正文明确场景/参数变更清预测并保留暂存、普通复位保留参数/预测/暂存，但未写明“场景/参数变更复位当前运行”以及 validation U02 的“页面隐藏停止 timer”；模板 README 与 U02 有该行为 | `content.md:382`；`templates/lesson/README.md` §3；`docs/v2/02a/validation.md` U01/U02 | advisory | 可补一句“切换场景/参数从初始态重跑并停止播放；页面隐藏停止计时”，让 #8 的行为契约在正文也可见；非必须 |
| 版本历史补充来源 | suggestion | PR #5366 与 Valkey 9.1 active-time 已被固定源码/发布页/PR 核对，但 `sources.json` 只有 9.2.1 源码条目，没有 PR/9.1 文档条目；正文的版本历史句依赖 source-evidence 的补充链接 | `content.md:260`；`sources.json` 的 valkey-*；`docs/v2/02a/source-evidence.md` | advisory | 可在 sources.json 增加 PR #5366 与 Valkey 9.1 INFO/发布页的固定来源条目，或明确引用 source-evidence；非必须 |

## 3. 总体结论

**Outcome: `pass`。**

第一轮指出的三个 required 项均按原契约复核通过：

1. **D4 图例/边**：虚线现统一表示运行所有权/线程交接（含 `running_tid` 变化和响应返回），实线表示同线程调用；边 I→P、P→H、H→M、M→C、C→R→E、E→I 与 Redis `processInputBuffer`/`enqueuePendingClientsToMainThread`/`processClientsFromIOThread`/`processPendingCommandAndInputBuffer`/`call` 的实际顺序一致；“两者不能同时在两个线程读写同一 client”有源码断言支撑。仅余 `同时` 措辞建议，不构成 required。
2. **工作台场景/复位语义**：正文“场景或参数变更清除预测并保留已暂存的对照；普通复位保留参数、预测与暂存状态”与 `templates/lesson/README.md` §3 一致，也与 validation U01/U02/U04 的预测、暂存、复位边界相容；无 contradiction。
3. **Redis 8.12.1 `io-threads-client-types`**：固定 8.12.1 `config.c:4306` 默认 `IO_THREADS_CLIENT_TYPE_ALL`，8.10.0 无该配置；正文明确限定为固定 8.12.1 行为并写“不据此判断首次引入版本”，没有把默认值错归到其他版本；TLS 修复与 8.12.1 发布 #16307 的条件一致。

没有 blocker 或 required。三个 suggestion 均为措辞/引用完备性建议，不影响机制、证据、实验、验收或发布边界。无核心未验证；L1 模型执行、CI 重跑、浏览器/Mermaid、完整订单读链路和 01C 正文阅读见 Unverified，均未改变本结论。

## 4. Actually run

| 检查 | 命令/操作 | 退出码或结果 | 时间（UTC） |
|---|---|---|---|
| Profile API | `node --input-type=module -e '…loadProjectProfile…' .learning-toolkit/src/profile.js /tmp/learning-toolkit-t08` | 退出 0；返回 project、profile_version 1、resources.roots、generation、publishing、extensions | 2026-12-09T07:50Z |
| 裸 CLI 契约 | `node .learning-toolkit/bin/learning-toolkit.mjs` | 退出 2；`CLI_USAGE`（预期） | 2026-12-09T07:50Z |
| 结构验证 | `node .learning-toolkit/bin/learning-toolkit.mjs validate --profile /tmp/learning-toolkit-t08 --lesson /tmp/learning-toolkit-t08/content/02A/lesson-source.json --format json` | 退出 0；`{"diagnostics":[]}` | 2026-12-09T07:50Z |
| 候选完整摘要（初始） | 固定 `reading/reviewing` 的 Node canonicalize + SHA-256 命令；输出保存到审查侧临时文件 | 退出 0；§1 摘要 | 2026-12-09T07:50Z |
| 候选完整摘要（读后/审查后） | 同一摘要命令重复两次 | 退出 0；与初始逐字节相同 | 2026-12-09T07:50-07:51Z |
| 候选文件清单 | `find content/02A -type f -printf '%P %s\n' \| sort` | 3 文件；前后相同（61,544 / 3,901 / 18,360 B） | 2026-12-09T07:50-07:51Z |
| 候选与资源哈希 | `sha256sum content/02A/* samples/v2/week-02/02a-source/model.js` | 正文 `9223c995…`、元数据 `54dec175…` 对应规范化摘要、来源 `4c362a09…`、模型 `5fdb278b…` | 2026-12-09T07:50Z |
| 已读固定源码抽查 | `sed`/`grep`/`read` 读取 Envoy、Redis、Valkey 固定 SHA 的声明行；读取原课 `02a.html` 的 simulate/presets；读取 `verify-models.cjs` golden | 只读；无课程代码执行 | 2026-12-09T07:50-07:51Z |
| L2 原始记录读取 | `jq` 读取 `docs/v2/02a/evidence/runs/47611386275/manifest.json`、`summary.json` | 只读；run_id、环境、六轮统计与正文一致 | 2026-12-09T07:50Z |
| GitHub Actions 状态 | `read` GitHub Actions run `47611386275` | 只读；completed success，branch main @ c4235e2，workflow_dispatch，attempt 1 | 2026-12-09T07:50Z |
| 发布/PR 状态 | `read` Redis 8.12.1/8.10.0、Valkey 8.1.0/9.2.1/9.1.0 发布页、PR #5366 | 只读；日期、SHA、TLS #16307、双 unlock #5366、active time 9.1 与正文一致 | 2026-12-09T07:50Z |
| 未执行 | 课程 `model.js`、`verify-models.cjs`、`verify-probe.py`、Redis 探针、npm 脚本、HTML 构建、Mermaid 渲染、浏览器、上游测试 | 未运行；见 Unverified | — |

## 5. Unverified

| 项 | 原因 | 影响 | 下一步 |
|---|---|---|---|
| L1 模型九场景/144 组的实际执行 | 审查契约禁止执行课程代码/模型；只读取 `model.js`、`verify-models.cjs` golden、`validation.md` 记录 | 未独立重跑 144 组合和九场景数值；但公式、参数、golden 与正文表一致，且候选明确标 L1、未声称执行 | 授权项目任务在固定环境运行 `verify-models.cjs` 并记录命令/环境/结果；复审受影响数值 |
| CI Redis 探针重跑/原始 artifact 哈希重算 | 未重跑探针；只读 manifest/summary 与 GitHub API 成功状态 | 未独立验证 3544 样本的原始字节哈希和 Actions artifact 完整性；正文已把结论限定为局部 L2/L3，未外推生产 | 在授权环境下载 artifact、重算 `files_sha256`、运行 `verify-probe.py`，与摘要对账 |
| 完整订单读链路 L3 | 候选明确“未执行，待复现”；W01 无 GET/cache | 不影响本 A 课的机制/证据边界结论；不能证明生产 p99 或池/命令队列因果 | 按 experiment-plan 实现 W02B 只读接口、固定发压、采集、MySQL 对账与复位后提交新证据 |
| Mermaid/HTML 实际渲染 | 未启动渲染器/浏览器；候选为 markdown-only 源包 | 图形语义只做源码级检查；D1–D6 的最终 DOM/可访问性未验证 | #8/#9 渲染后按 design.md、T12 和浏览器 smoke 验收 |
| 01A/01C 正文的 K01 覆盖 | 只核对 `index.html` 已发布与 `knowledge-map` 的 K01→K02 关系，未读 01C 全文 | 前置链结构存在；不能独立确认 01C 是否完整覆盖 K01 的每个结论 | 由项目任务或 01C 独立审查核对正文映射 |
| 上游 Envoy/Redis/Valkey 测试执行 | 只读测试/源码；候选自身标 `test-read`/`source-confirmed` | 未声称上游测试通过；未运行编译或测试套件 | 需要时在固定版本独立环境运行对应测试并记录 |
| 全部 40 个来源的全文逐行阅读 | 按核心主张抽查固定行与上下文；未逐行读完整 40 个文件 | 未发现与候选冲突；非核心行未逐字核对 | 复审新增/变更主张时按 E/RE/V ID 定点读取 |

## 6. 输出文件与候选未变

- 报告先写入 `/tmp/learning-toolkit-t08/review.staging/review.md`，`review.json` 随后写入同一 staging；复查候选摘要与清单后，以一次目录重命名交付 `/tmp/learning-toolkit-t08/review`。
- `review.json` 的 `report` 为 `review.md`，`report_sha256` 为 `review.md` 精确字节的 SHA-256；`candidate` 复制 §1 完整摘要；`outcome` 与本报告一致；`reviewer` 为 `ReReview02A` / `deepseek/deepseek-flash`；`reviewed_at` 为实际 UTC `2026-12-09T07:51:05Z`。
- 候选摘要初始与最终逐字节相同；候选三文件清单/大小相同；未写入候选、课程进度、索引、状态或 HTML。审查侧临时摘要/清单文件已在交付前删除，不在候选或正式输出内。

## 7. 失效与复审

本结论只适用于 §1 的完整候选摘要和上述报告字节。元数据中除 `status`/`review` 外任何字段、正文、来源清单或声明资源变化，都会使本报告失效；已交付报告不得静默改写。作者修复后必须重新计算摘要并由新的独立 reviewer 复审所有受影响项，不能复制本报告的 `pass`。本报告不将候选提升为 `reviewed`/`content-ready`，不批准发布，也不修改课程进度或正式 HTML。
