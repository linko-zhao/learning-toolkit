# 独立审查报告：02A / CPU 还没满，为什么 p99 先失控？

## 1. 身份与绑定

| 项 | 值 |
|---|---|
| 目标 `(project,id)` | `modern-backend-infrastructure` / `02A` |
| 候选包 | `/tmp/learning-toolkit-t08/content/02A` |
| 元数据 | `content/02A/lesson-source.json`（Profile 声明的 metadata 文件名） |
| 正文 / 讲义 / 来源 | `content/02A/content.md`（636 行）、`content/02A/handout.md`（33 行）、`content/02A/sources.json`（41 个来源记录） |
| Profile / 项目规范 | `learning.yaml`（`profile_version: 1`，`generation.mode: markdown-only`，`publishing.enabled: false`）；Profile 文档 `AGENT.md`、`curriculum-roadmap.md`、`knowledge-map.md`、`lesson-spec.md`、`research-sources.md`；`curriculum-spec.md`；`extensions/mbi.schema.json` |
| 固定 Toolkit 规范 | `.learning-toolkit/spec/lesson-source-v1.md`（v1.0）、`spec/review-report-v1.md`（v1.0）、`schemas/review.schema.json`、`schemas/lesson-source.schema.json`、`schemas/sources.schema.json` |
| Reviewer | omp worker agent `FinalAccept02A`，模型 `deepseek/deepseek-flash`；独立审查上下文，未参与候选编写 |
| 独立上下文依据 | 调用方 `Main` 明确声明本任务为作者之外的 fresh context；本审查者未写候选、未改正式课或研究文件。独立性由调用方声明与本审查者身份共同记录，不以改名代替 |
| 审查完成时间（UTC） | `2026-12-09T08:34:50Z` |
| 环境 | Linux x64（WSL2）；Node `v26.8.1`；固定 Toolkit 副本；`ajv 8.20.0`、`json-canonicalize 1.0.6`、`remark-parse 11.0.0`、`remark-gfm 4.0.1` |
| 候选生命周期 | `status: "draft"`；无 `review` 字段；未发布、未写正式索引 |
| 授权输出 | `/tmp/learning-toolkit-t08/review`（预检时不存在；`review.staging` 也不存在；输出位于候选之外） |

Source v1 完整候选摘要（初始计算，审查前后复核一致）：

```json
{
  "metadata_sha256": "db066bceb747f9ea1d8b60c700a7fb5924cbfae6198630196d80b4f7df92520a",
  "body_sha256": "efc4910ab3e5b1ecc12d26b4c77023b9290d7a16d5fa65e69270e57cb889534a",
  "sources_sha256": "988df7ba589069d0c64694b352e069ec5347dd84e1d8b9c97be102252f96cd2d",
  "resources": {
    "l1-model-02a": "5fdb278b1ce7ad6b0723a0b096f58c3c4e870676d4a564feadde5bb09a19d705",
    "handout-02a": "56052573411ae724e6fa1b0d3d35f6f3515fdac09f131ed193a5f3da4c07469a"
  }
}
```

模型资源 `samples/v2/week-02/02a-source/model.js` 的摘要与固定提交 `bc403147fa220c83cad0f17c06513fe6385241708aad60d938216007b9145b43` 中的同路径文件一致（`5fdb278b…`）。`docs/v2/02a/handout.md`、`content.md`、`source-evidence.md`、`validation.md`、`evidence/run-record.md` 的本地字节也与该固定提交一致。

## 2. 输入校验与实际执行

以下只运行固定 Toolkit 只读 Profile、validate、摘要和文件检查命令；未运行候选代码、模型、实验、测试、HTML 或 Mermaid。

| 检查 | 命令 / 操作 | 退出码或结果 |
|---|---|---|
| Profile 加载 | `node --input-type=module -e '… loadProjectProfile …' .learning-toolkit/src/profile.js /tmp/learning-toolkit-t08` | 0；返回解析后的 Profile（含 `documents`、`content.metadata: lesson-source.json`、`resources.roots: [content, labs, samples]`、`validation.command`） |
| CLI 可用性 | `node .learning-toolkit/bin/learning-toolkit.mjs` | 2；`CLI_USAGE`，提示 `validate/install/verify`，符合预检要求 |
| 结构验证 | `node .learning-toolkit/bin/learning-toolkit.mjs validate --profile /tmp/learning-toolkit-t08 --lesson content/02A/lesson-source.json --format json` | 0；`diagnostics: []`。这只表示结构、路径、资源根与基础语义通过，不是教学通过 |
| 初始摘要 | reviewing.md 中的 canonicalize + SHA-256 命令 | 与上方摘要一致；保存 `/tmp/t08-finalwork/digest-initial.json` |
| 读取后摘要 | 同一摘要命令重算 | 与初始逐字节相同（`digest-after-read.json`） |
| 目录清单 | `find content/02A -type f \| sort \| xargs sha256sum` | 初始与读取后相同；四个文件摘要未变 |
| 固定提交核对 | `git show bc403…:<path> \| sha256sum` 对比本地 docs/model | 6 个原始研究文件均与固定提交字节一致（handout `77595863…`、content `a02e0674…`、source-evidence `365695fd…`、validation `316bc316…`、run-record `4a72bb12…`、model `5fdb278b…`） |
| CI 原始证据 | `sha256sum` 七个运行文件；与 `manifest.json.files_sha256` 比对 | 7/7 哈希一致；`summary.json` 六轮计数、p95/p99/max 与正文表格一致 |
| 源码快照抽查 | `sed/nl` 读取 `/tmp/02a-check` 的 Envoy/Redis/Valkey 固定文件行段 | 下文逐项记录；这是只读核对，不是执行上游测试 |

## 3. 候选与原始材料读取范围

- 候选：`lesson-source.json` 全文（125 行）、`content.md` 全文（636 行）、`handout.md` 全文（33 行）、`sources.json` 全部 41 个来源记录、两个声明资源（模型与讲义）；讲义与固定文档逐行 diff 三处实质差异。
- Profile/项目：`AGENT.md`、`curriculum-spec.md`、`curriculum-roadmap.md`（W01–W04 与回访）、`knowledge-map.md`（K01–K04）、`lesson-spec.md`（§1–§12、T01–T14）、`research-sources.md`（RV/EN 基线）、`index.html` 的 `published-lessons`（01A/01B/01C，无 02A）、`extensions/mbi.schema.json`。
- 原始研究/证据：`docs/v2/02a/README.md`、`content.md`、`handout.md`、`diagram-design.md`、`source-evidence.md`、`validation.md`；`docs/v2/02a/evidence/README.md`、`run-record.md`、`data-dictionary.md`、`experiment-plan.md`、`runs/47611386275/*`；`docs/v2/audit/baseline-audit.md` §6；`samples/v2/week-02/02a-source/model.js`。
- 来源清单 41 个 ID 已逐个登记（Envoy 15、Redis 10、Valkey 6、MBI 本地来源 10）；未把来源数量当作质量分数。Envoy：`envoy-threading-model`、`envoy-connection-pooling`、`envoy-cluster-manager-h`、`envoy-cluster-manager-cc`、`envoy-conn-pool-h`、`envoy-conn-pool-cc`、`envoy-http-conn-pool-h`、`envoy-http-conn-pool-cc`、`envoy-http1-conn-pool`、`envoy-http2-conn-pool`、`envoy-circuit-breaking`、`envoy-cluster-stats`、`envoy-router`、`envoy-conn-pool-test`、`envoy-139-conn-pool`。Redis：`redis-server-h`、`redis-networking`、`redis-iothread`、`redis-server-c`、`redis-t-list`、`redis-blocked`、`redis-slowlog-test`、`redis-config`、`redis-conf`、`redis-810-config`。Valkey：`valkey-server-h`、`valkey-io-threads`、`valkey-networking`、`valkey-server-c`、`valkey-io-threads-test`、`valkey-810-config`。MBI 本地：`mbi-model-02a`、`mbi-run-record`、`mbi-data-dictionary`、`mbi-experiment-plan`、`mbi-ci-run`、`mbi-probe-workflow`、`mbi-public-valkey`、`mbi-source-evidence`、`mbi-validation`、`mbi-handout-02a`。
- 所有 GitHub 原始行段均在本地固定快照或固定提交材料中核对；`upstream_request.cc` 没有本地快照，见 §6。

## 4. 逐项证据

字段严格使用 `criterion / outcome / evidence / location / severity / required_action`。

| criterion | outcome | evidence | location | severity | required_action |
|---|---|---|---|---|---|
| T01 工程问题与重心 | pass | 唯一问题“一次正常命中的订单读请求，CPU 总量还有余量，为什么端到端 p99 会先失控？”；三个可检验目标（定位、预测、证据）；A 型课；预计 35–45 分钟正文、50–65 分钟完整路径，明确估计非实测 | `content.md:3-53`；标题与 `lesson-source.json:1-20`；roadmap W02 | informational | none |
| T02 教学结构 | pass | 七个二级章节按 orientation/system/mechanism/experiment/evidence/acceptance 语义排列；导读、定位先于工作台；证据与验收分节 | `content.md:1,55,101,320,388,456,544`；`lesson-source.json:21-53` | informational | none |
| T03 系统/知识连续性 | pass | D1 含客户端、Envoy、Go API、Redis/Valkey、MySQL、Outbox、Kafka、Worker；同步实线、异步虚线；明确 MySQL 只在未命中/受控回源参与；K01→K02→K03/K04 与 W03/W04/W19/W21/W30 回访；前置 01C 已在 `published-lessons` 存在 | `content.md:56-99`；`knowledge-map.md` K01–K04；`index.html:372-388`；`lesson-source.json:13-15`；`content.md:80-88,535-543` | informational | none |
| T04 认知深度 | pass | 机制一：约束→worker 本地池→对象/正常/异常→取舍；机制二：Redis 8.12.1 运行所有权交接、Valkey 9.2.1 SPMC/MPSC、BLPOP 反例、版本差异；机制三：服务率、Little 定律边界、三类反证；关闭讲义和源码仍可复原因果 | `content.md:102-318`；机制表与异常段 | informational | none |
| T05 图解 | pass | D1–D6 每图有独立研究问题、关键对象/边/图例；D1 同步/异步、D2 本地池/共享 breaker、D3 ready/pending/overflow、D4 Redis 交接、D5 Valkey 交接、D6 排队；Mermaid 未渲染但语法与正文节点一致 | `content.md:58-78,127-146,177-198,216-235,246-266,287-302`；`docs/v2/02a/diagram-design.md` | informational | none |
| T06 实现解剖与来源定位 | required | 26 个证据 ID 的机制/边界主张与本地快照一致：E01 worker 各有池、E04 `newStreamImpl`、E05 `attachStreamToClient/onUpstreamReady`、E06 H1 单槽、RE02/RE03 Redis 交接、RE04 `call`、RE06 BLPOP/block/unblock、RE07 SLOWLOG off-CPU、V01–V06 Valkey 状态/队列、V07 shutdown unlock；但 V07 的 9.2.1 默认值、V08 的测试断言、RE06 的 `blockForKeys` 定义仍缺固定锚点（见 §5 R-1/R-2/R-3） | `content.md:405-445`；本地 `cpb.cc:399-462,474-495`、`h1.cc:82-86`、`redis_net.c:3827-4005`、`redis_io.c:116-145,628-745`、`redis_blocked.c:74-108,185-218,400-450`、`slowlog.tcl:9-35,67-108`、`valkey_io.c:25-49,385-405,488-507,547-595,687-735,1219-1250`、`valkey_server.h:1198-1203` | required | 见 R-1/R-2/R-3；其余项 none |
| T07 引导与自由实验 | pass | 先预测、九组场景、A@200→B/C→C/io4/D→D/无慢三组单变量、B→B/慢反证；写明四个预设、144 组、复位/暂存/播放/隐藏页面的正式渲染行为契约；明确本 Draft 不提供可运行工作台、不执行模型；实际 UI 未运行见 §6 | `content.md:320-386` | informational | none（实际 UI 属未来渲染验收，不在本 Markdown 候选内） |
| T08 证据与指标 | pass | L1 模型、L2 CI 探针/公开案例、L3 学员待复现分层；成功/超时/拒绝/未终结、成功样本 n、p99 nearest-rank、分母和迟到响应说明；CI 表 3544 次 PING、0 timeout、p99/max/EVAL SLOWLOG；SLOWLOG 与 max/p99 差异；公开案例缺失字段保留 | `content.md:306-318,456-542`；`docs/v2/02a/evidence/run-record.md`；`summary.json`；`data-dictionary.md` | informational | none |
| T09 实验、取舍、反证 | pass | 三可证伪假设与首选真实证据；H1/H2、I/O 线程、超时回源、拆分命令的收益/代价/回退；完整链路未执行，明确待 W02B 只读接口、固定发压、MySQL 对账；CI 探针只支持局部观察 | `content.md:458-542`；`experiment-plan.md`；`run-record.md` | informational | none |
| T10 独立讲义 | pass | 讲义为连续自然文章，覆盖问题、系统、连接池、Redis/Valkey、排队、版本、证据边界与完成标志；与正文同模型、版本、L1/L2/L3；从讲义可独立理解主要原因；候选内链接 `content.md#implementation` / `content.md#evidence` 的目标锚点存在于 `content.md:388,456`，无残留 `source-evidence.md` 链接 | `handout.md:1-33`；`content.md:50-51`；diff 与固定文档 3 处实质差异 | informational | none |
| T11 理解验收 | pass | 五组题覆盖前置回忆、机制复述、异常预测/反证、证据选择、迁移设计；答案在节末，题面先出现；完成条件、可复用知识卡、未复现填写要求；接受有依据的不同答案 | `content.md:544-636` | informational | none |
| T12 交付与回归 | unverified | 本候选为 Markdown-only 源头，不含 HTML/CSS/JS；未运行浏览器、file://、键盘、窄屏、减少动效、Mermaid 渲染或真实下载；这些是后续渲染/验收任务，不是本候选已通过的证据 | 无 HTML 产物；`learning.yaml` 的 `generation.mode` | informational | 未来渲染任务执行 T12；本报告不把未运行写成通过 |
| T13 课型完成 | pass | A 型“认识问题”：机制解释、预测/反证、证据选择、迁移与产出；三组单变量与一个反例；明确 L1 通过不等于真实实验 | `content.md:1-53,320-386,544-636` | informational | none |
| T14 范围与发布 | pass | 候选在 `content/02A`，未改正式 `lessons/week-02/02a.html`、`index.html`、labs、路线；`status: draft`；`publishing.enabled: false`；无 `review` 字段；validate 0 | `learning.yaml`；`index.html:372-388`；`lesson-source.json:118-124` | informational | none |
| MBI 项目专用契约（K02/L1–L3） | pass | `extensions.mbi.knowledge_nodes: ["K02"]` 与 `knowledge-map.md` K02 一致；`evidence_levels` L1/L2/L3 均在正文分节；K02 回访 W04/W19/W21/W30 与知识地图一致；项目课型 A 允许 | `lesson-source.json:119-123`；`knowledge-map.md` K02；`content.md:80-88,535-543` | informational | none |
| 144 组模型口径 | pass | 4 速率×4 槽×3 I/O×3 命令模式=144；模型代码预设与 `parameters` 一致；九场景表逐项等于 `validation.md` 与 `docs/v2/audit` §6.2；候选明确“本 Draft 未重新执行模型”，未把归档回归写成 Draft 执行 | `content.md:320-337`；`lesson-source.json:55-104`；`model.js:1-90`；`validation.md`；`baseline-audit.md` §6.2 | informational | none（如需本轮实测，另建授权执行任务） |
| L1/L2/L3 边界 | pass | L1 模型只证明模型内部一致；L2 为已取得 CI 记录/公开案例；L3 学员本机与完整订单链路未复现；CI 探针标为局部 L3/可作 L2；不把 CI 说成学员执行或订单 API p99；`max`/`p99`/样本数并列 | `content.md:456-542`；`handout.md:33`；`run-record.md` | informational | none |
| 讲义资源描述准确性 | pass | `description` 不再写“仅修正两项”；实际列出 A@200→B、Redis 8.12.1 行为措辞、正文证据链接、L1/L2/L3 边界、Draft 未重跑执行措辞；与 `docs/v2/02a/handout.md` diff 的三处实质差异及链接变化一致 | `lesson-source.json:110`；`handout.md:21,27,33`；diff 与固定文档 | informational | none |
| 先前定位修复 E01 | pass | 候选补入 `connection_pooling.rst` L142–143（“Each worker thread maintains its own connection pools…”），满足至少 L142–143；L127–144 为原研究记录范围 | `content.md:410`；`pool.rst:127-144` | informational | none |
| 先前定位修复 E04 | pass | 补入 `conn_pool_base.cc` L399–462，覆盖 `newStreamImpl` ready/pending/失败/load shed 全部分支；本地 L399–462 与正文一致 | `content.md:413`；`cpb.cc:399-462` | informational | none |
| 先前定位修复 E05 | pass | 补入 `onUpstreamReady` L474–495（原要求 474–493）；覆盖 pending policy 消费与 reentrancy 分支；attach/close 锚点与正文一致 | `content.md:414`；`cpb.cc:300-348,350-397,474-495` | informational | none |
| 先前定位修复 E06 | pass | H1 并发上限 1 现在指向 `h1.cc` L82–86；本地 L82–86 正是 `effective_concurrent_stream_limit=1`；比原研究行段 82–106 更精确，覆盖主张，不需要为无关析构行扩宽 | `content.md:415`；`h1.cc:82-86` | informational | none |
| 先前定位修复 E07 | unverified | 候选已补 `upstream_request.cc` L626–649，与项目 `source-evidence.md` 一致；本地快照没有该文件，`sources.json` 也没有该文件的独立来源记录，故无法离线重读其内容；cb.rst L60–79、router.cc L1815–1820 已核对 | `content.md:416`；`docs/v2/02a/source-evidence.md` E07；本地 `cb.rst:60-79`、`router.cc:1815-1820` | informational | 在联网或取得固定文件后复核 L626–649；如项目要求结构化来源完整，补 `sources.json` 的 `upstream_request.cc` 记录（见 S-1）；不以此替代核心结论 |
| 先前定位修复 RE06 | required | 已补 `unblockClient` L185–218，满足主要缺口；但行仍声称 `blockForKeys` 注册等待，却只引 BLPOP L1306–1381、block L74–108、unblock L185–218，未引 `blockForKeys` 定义 L400–450（前次 required 的括号项）；BLPOP L1371 有调用，但注册行为本身缺锚点 | `content.md:429`；`redis_tlist.c:1371`；`redis_blocked.c:400-450` | required | 增加 `src/blocked.c` L400–450 的固定锚点，或删去“blockForKeys 注册等待”的未定位断言；见 R-3 |
| 先前定位修复 RE07 | pass | 补入 `slowlog.tcl` L67–108（off-CPU blocked 与 CPU 估计测试），与本地断言一致；未运行测试已标注 | `content.md:430`；`slowlog.tcl:67-108` | informational | none |
| 先前定位修复 V07 | required | shutdown unlock 锚点已补入 L488–507；但行仍称 9.2.1 “默认 1”，只引 8.1.0 config L3255–3259 与 9.2.1 `io_threads.c` L488–507/547–595；未引 9.2.1 `config.c` 的 `io-threads` 声明（本地快照 L3580），`sources.json` 也无 9.2.1 config 来源。`updateIOThreads` 证明可更新，不足以证明 9.2.1 默认值 | `content.md:444,263`；`valkey_config.c:3580`；`sources.json:305-307` | required | 补 Valkey 9.2.1 `src/config.c` 固定来源与 L3578–3582（至少 L3580）锚点；见 R-1 |
| V08 测试来源 | required | 行称“测试检查活跃、缩减与空闲不归因”，但固定锚点只有 `io_threads.c` L385–405 与 `server.c` L7115–7130；未给 `tests/unit/io-threads.tcl` 的文件/行/测试名。`sources.json` 已有 `valkey-io-threads-test`（9.2.1，L64–137 可核对），却未被该行引用 | `content.md:445`；`sources.json:296-300`；`valkey_io.tcl:64-137` | required | 在该行补 `tests/unit/io-threads.tcl` L64–137 与测试名，或删去“测试检查”表述；见 R-2 |
| D4 交接语义 | pass | IOThread 读/解析→`CLIENT_IO_PENDING_COMMAND`→禁用读写/摘 list→mutex/list join/notifier→主线程 `processClientsFromIOThread`→`running_tid=main`→`processPendingCommandAndInputBuffer`→`processCommandAndResetClient`→`call`；虚线=所有权/线程交接，实线=同线程调用；异常/错误/必须留 main 分支存在 | `content.md:202-238`；`redis_net.c:3827-4005`、`redis_io.c:116-145,628-745` | informational | none |
| 工作台 reset 语义 | pass | 场景/参数变更复位当前运行并清除预测，保留暂存；普通复位保留参数、预测、暂存；页面隐藏停止计时器；与 `validation.md` U01/U02 及 `model.js` 的 build/render 分离一致 | `content.md:383-386`；`validation.md` U01/U02；`model.js` | informational | none |
| 版本语义 | pass | 六版本 tag/SHA/日期与 `sources.json` 一致；Redis 8.10/8.12 默认 1、8.12 `io-threads-client-types` all；Valkey 8.1 immutable/9.2.1 modifiable；TLS 修复限定条件；未把版本号当运行配置；V07 默认值锚点见 R-1 | `content.md:389-403,260-264`；`sources.json`；本地 config 快照 | informational | R-1 仅补 9.2.1 默认值锚点 |
| A@200→B 单变量语义 | pass | 正文先比较 A@200→B（只改槽），明确不能直接比较默认 A→B；九场景 A@200 100/0/0 p99 7、B 27/68/5 p99 59；与 validation 一致 | `content.md:348-366`；`validation.md`；`model.js` | informational | none |
| 来源清单完整性 | pass | 41 条记录含 HTTPS、repository/revision/path、retrieved_at、verification；资源 source_ids 均存在；未把 URL 当已联网验证；E07 的 `upstream_request.cc` 未单列，见 S-1 | `sources.json`；`lesson-source.json:55-112` | informational | none（E07 单列建议见 S-1） |

## 5. 非通过项

### R-1（required）V07 的 Valkey 9.2.1 默认值缺少固定来源

**事实。** `content.md:444` 的 V07 主张为“8.1.0 immutable → 9.2.1 modifiable，默认 1”，正文 `content.md:263` 也写“9.2.1 默认仍为 1”。该行固定锚点为：8.1.0 `src/config.c` L3255–3259、9.2.1 `src/io_threads.c` L488–507 与 L547–595。`updateIOThreads` 的存在能支持“可配置更新/可 modifiable”，但不能证明 9.2.1 的 `io-threads` 声明默认值为 1。`sources.json` 只有 `valkey-810-config`（8.1.0），没有 9.2.1 `src/config.c` 来源；候选因此无法用固定行号核对“9.2.1 默认仍为 1”。

**本地核对。** `/tmp/02a-check/valkey_config.c`（9.2.1 固定快照）L3580：

```c
createIntConfig("io-threads", NULL, DEBUG_CONFIG | MODIFIABLE_CONFIG, 1, IO_THREADS_MAX_NUM,
                server.io_threads_num, 1, INTEGER_CONFIG, NULL, updateIOThreads);
```

这正好同时证明 9.2.1 的 `MODIFIABLE_CONFIG` 与默认值 1；项目 `source-evidence.md` V07 的原始锚点为 `src/config.c` L3578–3582（本地实际行 3580）。

**required_action。** 在候选 `sources.json` 增加 Valkey 9.2.1 `src/config.c`（`d1a551720f5feb1a2ff5b9a7b5e22520ae77eeef`）记录，并在 V07 行补 `config.c` L3578–3582（至少 L3580）锚点；或将“9.2.1 默认仍为 1”缩窄为已有证据能支持的范围。修改后必须重算完整摘要并由新独立上下文复审；不得只改文字保留本结论。

### R-2（required）V08 声称“测试检查”，但没有测试文件/行/测试名

**事实。** `content.md:445` 的 V08 主张写“测试检查活跃、缩减与空闲不归因”，状态列写“源码/读测试；未运行测试”，但固定锚点只有 `src/io_threads.c` L385–405（active time 累计）与 `src/server.c` L7115–7130（INFO 输出），没有 `tests/unit/io-threads.tcl` 的文件、行或测试名。`sources.json` 已声明 `valkey-io-threads-test`（9.2.1 `tests/unit/io-threads.tcl`），本可引用但未使用。

**本地核对。** `/tmp/02a-check/valkey_io.tcl` L64–137 的 `Force the use of IO threads and assert active IO thread usage` 检查活跃线程、缩减后不重置、空闲时间不归因；与行文“活跃、缩减与空闲不归因”一致。

**required_action。** 在 V08 行补 `tests/unit/io-threads.tcl` L64–137（并写出测试名/断言范围），或删除“测试检查”表述，只保留源码确认与观测边界。修改后重算摘要并独立复审。

### R-3（required）RE06 声称 `blockForKeys` 注册等待，但缺少 L400–450 定义锚点

**事实。** `content.md:429` 的 RE06 写“`BLPOP` 无元素时 `blockForKeys` 注册等待，`blockClient` / `unblockClient`”，固定锚点为 BLPOP L1306–1381、`blockClient` L74–108、`unblockClient` L185–218。BLPOP L1371 的 `blockForKeys(c,BLOCKED_LIST,keys,numkeys,timeout,0);` 只能证明调用点；注册等待条件、超时表和 key 阻塞映射的行为在 `src/blocked.c` L400–450，未引。前次 required 的括号项明确要求“及 L400–450”，本候选未补，属于先前 required 未完全落实。

**本地核对。** `/tmp/02a-check/redis_blocked.c` L400–450 为 `blockForKeys` 定义，包含 `c->bstate.timeout`、`blocking_keys` 映射、`unblock_on_nokey` 和 `blockClient(c,btype)`；L1371 是 BLPOP 调用点。

**required_action。** 在 RE06 行增加 `src/blocked.c` L400–450 的固定锚点（可保留现有三处），使“blockForKeys 注册等待”可被读者直接核对；或删去该未定位断言并改写为只描述已锚定的调用/解除路径。修改后重算摘要并独立复审。

### S-1（suggestion）E07 的单文件来源未进入 `sources.json`，且本地不可重读

E07 行 `content.md:416` 引 `source/common/router/upstream_request.cc` L626–649，与项目 `source-evidence.md` 一致；本地快照不含该文件，`sources.json` 也没有该文件的独立记录（只有 `envoy-router` 的 `router.cc`）。这不妨碍本轮对 cb.rst 共享 breaker 与 router.cc UO 的核对，但会削弱逐条定位与“complete sources”可审计性。建议在 `sources.json` 增加该固定文件记录，或在联网/取得固定文件后复核并记录；这是可选改进，不改变本轮 required 结论。

### S-2（suggestion）V07 的 PR #5366 没有直接 PR/发布锚点

正文 `content.md:263` 提到“9.2.1 修复缩减线程时的重复 unlock（PR #5366）”，V07 行 `content.md:444` 有 shutdown unlock 代码锚点，但没有 PR 链接或发布记录；本条可由代码注释与原始 `source-evidence.md` 支持，属于来源完备性建议，不是事实错误。

### S-3（suggestion）E06 的 H1 行段比原研究记录更窄

前次 required 写 `h1.cc` L82–106；当前 `content.md:415` 使用 L82–86，本地正好是 `effective_concurrent_stream_limit = 1`，已覆盖 H1 单槽主张。若项目要求与原 `source-evidence.md` 行段逐字一致，可扩宽到 L82–106；否则无需为无关析构/辅助行扩宽。这是编辑选择，不构成必需修复。

## 6. 未验证

| 项 | 原因 | 影响 / 下一步 |
|---|---|---|
| `upstream_request.cc` L626–649 的内容 | 本地固定快照没有该文件；`sources.json` 无独立记录；严格离线未联网读取 | 不影响已核对的核心机制（cb.rst + router.cc）；在联网或取得固定文件后复核该行段，并按 S-1 补来源记录 |
| L1 模型实际执行 | 本轮遵守“不执行模型/课程代码”；只读取 `model.js` 与归档 `validation.md`/`baseline-audit.md` 的 144 组回归记录 | 候选自己也写“本 Draft 未重新执行模型”；如要本轮实测，需单独授权执行任务；归档回归不等于本次执行 |
| CI 探针实际运行 | 本轮未重新运行 web/CI；只核对仓库内原始 `manifest`、`summary`、六个逐轮文件及哈希 | 原始记录与 manifest 哈希一致，支持局部 L3/L2 描述；不能证明本轮或学员本机执行 |
| 上游 Envoy/Redis/Valkey 测试 | 只读测试断言，未编译/运行上游测试套件 | 证据状态应为 test-read，不是 test-passed；候选已如此标注 |
| 完整订单读链路 L3 | 候选明确未执行，需 W02B 只读接口、固定发压、MySQL 对账；W01 labs 无 GET/cache | 保留为待复现；不能把 CI 缓存探针当订单 API p99 |
| 学员本机 L3 | 未执行；候选明确写“学员本机 L3 仍待复现” | 不得在完成检查中勾选真实实验完成 |
| HTML/浏览器/键盘/窄屏/减少动效/Mermaid 渲染 | 候选是 Markdown-only 源头，无 HTML；本轮不执行浏览器 | 属后续渲染/验收任务；不在本候选的已通过证据内 |
| 结构验证之外的教学验收 | validate 退出 0 只证明结构/路径/资源；不能证明教学深度或事实 | 本报告的逐项内容判断基于实读原始材料与固定快照 |
| 固定源码现场部署 flag | 源码确认不等于运行配置；本课未部署组件 | 候选已在“能证明什么”中限定；现场仍需检查实际 flag/config |

## 7. 总体结论

**outcome: `changes-required`。**

- 无 `blocker`：核心机制、D4/Redis 交接、Valkey 任务协议、144 组模型口径、A@200→B/C→C/io4/D→D/无慢/B→B/慢数值、L1/L2/L3 边界、CI 原始记录、讲义独立性与描述均已核对；未发现模拟/归档冒充实测、核心机制缺失、前置断裂、非法资源或发布冲突。
- 有三个 `required`：R-1（Valkey 9.2.1 默认值缺固定 config 锚点/来源）、R-2（V08 测试断言缺 test 文件/行/测试名）、R-3（RE06 的 `blockForKeys` 定义 L400–450 未补）。三者都是证据定位/来源完整性问题，不改变已核对的核心事实，但按 T06 与本次先前 required 的落实要求，必须修复；不能用其他 pass 项或建议抵消。
- 修复后必须重新计算完整候选摘要，并由新的独立上下文复审所有受影响项；不得复用本报告结论或只改文字保留 pass。

## 8. 输出与候选不变

- 报告只写 `/tmp/learning-toolkit-t08/review.staging/review.md` 与 `review.json`；交付时同一目录重命名为 `/tmp/learning-toolkit-t08/review`。
- 候选四个文件摘要与目录清单在审查前后完全一致；本审查未编辑候选、未改正式课/索引/labs/docs、未提升 `status`、未附加 `review` 字段、未发布。
- 本审查未联网：未访问 GitHub/web/API、未拉取远端、未运行 CI、未执行课程代码/模型/实验/HTML/Mermaid/浏览器。
- 本报告只适用于上方完整候选摘要；`status`/`review` 之外任何元数据字段、正文、来源或声明资源变化都会使结论失效。
