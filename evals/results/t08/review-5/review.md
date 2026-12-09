# 02A 独立审查报告

## 1. 身份与绑定

| 字段 | 值 |
|---|---|
| 目标 `(project, id)` | `modern-backend-infrastructure / 02A`（`type: A`，标题「CPU 还没满，为什么 p99 先失控？」） |
| 候选路径 | `/tmp/learning-toolkit-t08/content/02A`；元数据 `content/02A/lesson-source.json`；正文 `content.md`；讲义 `handout.md`；来源 `sources.json` |
| 项目根与 Profile | `/tmp/learning-toolkit-t08`；`learning.yaml`（`profile_version: 1`，`generation.mode: markdown-only`，资源根 `content/labs/samples`） |
| 项目基线 | Git `HEAD` / candidate 研究基线 `bc403147fa220c83cad0f17c06513fe6385241708aad60d938216007b9145b43`（`bc40314`，2026-12-07T15:56:29+08:00） |
| 规范版本 | 项目 `lesson-spec.md` V2-02；`curriculum-spec.md`；Review Report v1.0；Lesson Source v1.0；Review schema v1（`.learning-toolkit/schemas/review.schema.json`） |
| 固定 Toolkit | `/tmp/learning-toolkit-t08/.learning-toolkit/`（`bin/learning-toolkit.mjs`、`src/profile.js`、锁定依赖由安装包提供） |
| 运行环境 | Linux x86_64（WSL2），Node `v26.8.1`；审查时间 UTC `2026-12-09T08:23:09Z` |
| Reviewer | 独立上下文 `AcceptOffline02A`；模型 `deepseek/deepseek-flash`；调用方已明确确认本次为与作者分离的全新上下文；未据角色名或改名推断独立性 |
| 审查范围 | 仅本地固定文件；无网络、Web、GitHub API、git remote、外部检索或实时 CI；未执行候选中的课程代码、模型、实验、HTML 或 Mermaid |
| 候选状态 | 元数据仍为 `status: draft`；本报告不修改候选、不附加记录、不提升生命周期、不更新课程进度或发布索引 |

### 1.1 完整候选摘要（initial；原始字节，未归一化）

```json
{
  "metadata_sha256": "7c4a8c6ccfa0ffc38e5a221b3d61aefe353cdf93b3b0c48b0cca4e5fb5febf2c",
  "body_sha256": "4f0a70be519107411d486031e6debc017cc0cf096fe42ecab0daf0793faf78ca",
  "sources_sha256": "988df7ba589069d0c64694b352e069ec5347dd84e1d8b9c97be102252f96cd2d",
  "resources": {
    "l1-model-02a": "5fdb278b1ce7ad6b0723a0b096f58c3c4e870676d4a564feadde5bb09a19d705",
    "handout-02a": "56052573411ae724e6fa1b0d3d35f6f3515fdac09f131ed193a5f3da4c07469a"
  }
}
```

候选文件清单（审查前后一致）：`content.md` 62,519 B；`handout.md` 10,742 B；`lesson-source.json` 4,265 B；`sources.json` 18,907 B。模型资源实际路径 `samples/v2/week-02/02a-source/model.js`，其 SHA-256 与 `l1-model-02a` 声明值一致。

### 1.2 实际读取的文件与来源

- 候选：`lesson-source.json`、`content.md`（636 行，完整）、`handout.md`、`sources.json`（全部 41 个来源记录）及两个声明资源。
- Profile 与项目契约：`AGENT.md`、`curriculum-spec.md`、`curriculum-roadmap.md`（W02 与相邻路线）、`knowledge-map.md`、`lesson-spec.md`（完整）、`research-sources.md`、`extensions/mbi.schema.json`、`index.html` 的 `published-lessons` 数据块。
- 02A 原始研究与证据：`docs/v2/02a/README.md`、`content.md`、`handout.md`、`diagram-design.md`、`source-evidence.md`、`validation.md`；`docs/v2/02a/evidence/README.md`、`run-record.md`、`data-dictionary.md`、`experiment-plan.md`；`docs/v2/audit/baseline-audit.md` §6。
- 前置课程：`lessons/week-01/01a.html`、`01c.html`（K01 与 01C 的衔接）。
- 固定源码本地快照（`/tmp/02a-check/`，审查时只读）：Envoy `tm.rst`、`pool.rst`、`cm.h`、`cm.cc`、`cpb.h`、`cpb.cc`、`http_cpb.h/.cc`、`h1.cc`、`h2.cc`、`cb.rst`、`cluster_stats.rst`、`router.cc`、`cpb_test.cc`、`cpb39.cc`；Redis `server.h`、`networking.c`、`iothread.c`、`server.c`、`t_list.c`、`blocked.c`、`slowlog.tcl`、8.10/8.12 `config.c`；Valkey `server.h`、`io_threads.c`、`networking.c`、`server.c`、8.1/9.2.1 `config.c`、`io-threads.tcl` 及公布的 Valkey 博客本地快照。
- 本地归档原始 CI 文件：`docs/v2/02a/evidence/runs/47611386275/{manifest,summary,r1-baseline,r1-slow,r1-recovery,r2-baseline,r2-slow,r2-recovery}.json`。
- 41 个来源 ID 已逐个读取：Envoy 侧 `envoy-threading-model`、`envoy-connection-pooling`、`envoy-cluster-manager-h`、`envoy-cluster-manager-cc`、`envoy-conn-pool-h`、`envoy-conn-pool-cc`、`envoy-http-conn-pool-h`、`envoy-http-conn-pool-cc`、`envoy-http1-conn-pool`、`envoy-http2-conn-pool`、`envoy-circuit-breaking`、`envoy-cluster-stats`、`envoy-router`、`envoy-conn-pool-test`、`envoy-139-conn-pool`；Redis 侧 `redis-server-h`、`redis-networking`、`redis-iothread`、`redis-server-c`、`redis-t-list`、`redis-blocked`、`redis-slowlog-test`、`redis-config`、`redis-conf`、`redis-810-config`；Valkey 侧 `valkey-server-h`、`valkey-io-threads`、`valkey-networking`、`valkey-server-c`、`valkey-io-threads-test`、`valkey-810-config`；MBI 侧 `mbi-model-02a`、`mbi-run-record`、`mbi-data-dictionary`、`mbi-experiment-plan`、`mbi-ci-run`、`mbi-probe-workflow`、`mbi-public-valkey`、`mbi-source-evidence`、`mbi-validation`、`mbi-handout-02a`。

## 2. 实际执行与未验证

### 2.1 Actually run（仅固定 Toolkit 预检、只读检查与文件检查）

| 操作 | 命令 / 方法 | 结果 |
|---|---|---|
| Profile 装载 | `node --input-type=module -e '… loadProjectProfile(process.argv[2]) …' /tmp/learning-toolkit-t08/.learning-toolkit/src/profile.js /tmp/learning-toolkit-t08` | exit 0；返回 `modern-backend-infrastructure`、Profile v1、资源根与 `markdown-only` |
| CLI 依赖/用法 | `node /tmp/learning-toolkit-t08/.learning-toolkit/bin/learning-toolkit.mjs` | exit 2；唯一诊断 `CLI_USAGE`，无模块/依赖错误 |
| 候选校验 | `node /tmp/learning-toolkit-t08/.learning-toolkit/bin/learning-toolkit.mjs validate --profile /tmp/learning-toolkit-t08 --lesson /tmp/learning-toolkit-t08/content/02A/lesson-source.json --format json` | exit 0；`diagnostics: []`。结构通过不等于教学或证据通过 |
| 初始摘要 | `reviewing.md` 的固定 digest 脚本，参数为 Toolkit、项目根、`lesson-source.json` | exit 0；见 §1.1。脚本只读候选与资源，不执行候选代码 |
| 读取后摘要复核 | 同一固定 digest 脚本，保存 `/tmp/02a-digest-after-read.json`，与初始值 `diff` | exit 0；逐字节一致；`metadata/body/sources/resources` 全部匹配 |
| 候选清单复核 | `find content/02A -type f -printf '%P  %s\n' \| sort`，与初始清单 `diff` | exit 0；4 个文件、大小与路径完全一致 |
| 归档 CI 字节核对 | 在 `runs/47611386275` 执行 `jq -r '.files_sha256 \| to_entries[] \| "\(.value)  \(.key)"' manifest.json \| sha256sum -c -` | exit 0；7/7 `OK` |
| CI 汇总核对 | `jq` 读取 `summary.json`；总计 attempts/success 3544，timeouts/other_errors 0；逐行与 `run-record.md` 表一致 | 与候选证据卡数字一致 |
| 引用缺口检查 | `grep -n 'source-evidence' content/02A/handout.md content/02A/content.md` | exit 1（无匹配）；候选正文/讲义未再引用 `source-evidence.md`；`sources.json` 的来源记录仍存在 |
| 资源来源核对 | `sha256sum content/02A/handout.md docs/v2/02a/handout.md`；`diff -u` 两份讲义 | 候选讲义与固定文档有 3 处实质差异；见 R-2 |
| 工作区观察 | `git status --short`、`git diff -- index.html` | 候选 `content/02A/` 为未跟踪；`index.html` 的 4 行删除存在于候选文件之前（15:20 对 16:10/16:17），不是本次候选写入；未修改候选 |
| 环境 | `node --version`；`date -u` | `v26.8.1`；`2026-12-09T08:23:09Z` |

### 2.2 Unverified（未执行，不是失败也不是通过）

| 项 | 原因 | 影响 / 下一步 |
|---|---|---|
| GitHub Actions 运行 `47611386275` 的外部成功状态、attempt 与触发 SHA | 严格离线；未打开 GitHub/API。只核对了本地归档 `manifest.json`、`summary.json` 与 7 个原始文件的字节哈希 | 外部来源身份未被独立确认；候选的 L2/L3 数字使用本地归档，不依赖实时页面。若发布，需按数据字典另行核对运行来源 |
| 六个发布 tag 的远端 SHA、draft/prerelease 状态 | 严格离线；只读取项目 `source-evidence.md` 与本地快照，未查询发布 API | 影响版本状态措辞，不影响已核对的对象/分支/默认值；发布前需按固定入口复核 |
| `upstream_request.cc` L626–649（E07 的 overflow→reset） | 本地快照未包含该文件；只在项目 `source-evidence.md` 中读到映射 | 与 R-1 的证据锚点缺口相关；修复锚点时一并复核 |
| Valkey PR #5366 的上游合并状态 | 离线；本地 `io_threads.c` 的 `shutdownIOThread` 代码可读，PR 页面未读 | 支持代码行为，不证明 PR 编号/合并时间 |
| Envoy/Redis/Valkey 上游测试执行 | 合同明确不运行；候选也只标 `读测试` | 不能称“测试已通过”；候选未这样声称 |
| 浏览器、HTML、Mermaid 渲染、键盘/窄屏/断网/减少动效/T12 | 候选是 Markdown-only，没有 HTML 产物；合同禁止运行浏览器/Mermaid | T12 属于后续渲染任务；本报告不把静态 Markdown 检查当作页面验收 |
| 交互工作台实际运行、计时器、复位、播放、暂存比较 | 候选明确“不渲染工作台”；未执行 `model.js` | T07 只验证文本契约；运行行为待渲染与真实浏览器验收 |
| 完整订单读链路 L3 | 候选明确未执行；本审查也不执行 | 候选已将缺口标为「未执行，待复现」；不构成冒充实测 |
| 学员本机 L3 Redis 探针 | 候选明确说明 CI 不是学员本机 | 保留「学员本机待复现」 |
| L1 模型独立重跑 | 合同禁止执行课程模型；只读取冻结 `model.js`、`validation.md` 回归表与候选九场景表 | 候选未声称 Draft 重跑；归档回归与表值一致，独立重算仍需后续固定工具/授权任务 |
| Valkey 公开博客当前页面 | 离线；读取了本地博客快照并核对四个数值 | 数值与快照一致；未验证页面当前版本 |
| 原始生产/订单数据、MySQL 对账、Envoy/Go/MySQL 实测 | 未提供、未执行 | 候选已正确列为不做/待复现，不冒充完整链路 |

## 3. 前次必修问题复核

| 项 | 结果 | 证据 |
|---|---|---|
| 讲义不再留下未解决的 `source-evidence.md` 引用 | **pass** | `handout.md:21` 改为链接 `content.md#implementation`；`handout.md:33` 只写证据边界；`grep 'source-evidence' handout.md content.md` 无匹配。`sources.json` 的 `mbi-source-evidence` 指向项目内实际存在的 `docs/v2/02a/source-evidence.md` |
| L1/L2/L3 明确分层 | **pass** | `content.md:469`（L1）、`:475`（L2）、`:517`（L3）；`handout.md:33` 逐层说明 L1 模型、L2 离线记录、L3 待复现 |
| CI 探针不被说成订单 API p99 | **pass** | `content.md:498` 明确“完整订单 API p99”不能证明；`handout.md:33` “不是订单 API p99” |
| 完整 L3 尚未复现 | **pass** | `content.md:521`、`:530`；`handout.md:33` “尚未复现，学员本机也未执行” |
| 模型回归标为归档记录、不冒充 Draft 执行 | **pass** | `content.md:336`“本 Draft 未重新执行模型”；`lesson-source.json:58`“本 Draft 未执行该模型”；`handout.md:33`“课程归档记录报告模型已回归，本 Draft 未重新执行模型”。`validation.md` 确有原模型 144 组合回归记录 |
| 同一证据 ID 不被说成两次实验 | **pass** | `content.md:479`“同一真实运行，L3 是执行活动，L2 是随后离线诊断，不重复计作两次实验” |
| A@200→B 单变量表述 | **pass** | `content.md:353` 先比较 A@200→B；`handout.md:27` 同一修正；九场景表 A@200 与 B 仅槽数不同 |
| D4（Redis 运行权限交接） | **pass** | `content.md:191-218` 与本地 `networking.c`/`iothread.c` 锚点一致；D4 图与正文的 `running_tid`、禁用 I/O、`enqueuePendingClientsToMainThread`、`processClientsFromIOThread` 顺序一致 |
| 复位语义 | **pass** | `content.md:386` 场景/参数变更清预测、保留暂存；普通复位保留参数、预测与暂存；与 `validation.md` U01/U02 一致 |
| 版本默认值/调用状态 | **pass** | 本地 Redis 8.10/8.12 `config.c` 的 `io-threads` 默认 1、不可动态改；8.12.1 `io-threads-client-types` 默认 `IO_THREADS_CLIENT_TYPE_ALL`；Valkey 8.1 immutable、9.2.1 modifiable 且默认 1；`h1.cc:82-86` 并发上限 1；`h2.cc:17-51`/`http_cpb.cc:130-160` 与正文一致 |

## 4. 逐项硬维度

> 采用报告规范字段：`criterion / outcome / evidence / location / severity / required_action`。总体结论不计算总分，也不因通过项抵消 required。

| criterion | outcome | evidence | location | severity | required_action |
|---|---|---|---|---|---|
| 输入绑定：Profile、路径、资源、校验、输出隔离 | pass | Profile 装载成功；CLI 为 `CLI_USAGE` exit 2；validate exit 0、`diagnostics: []`；资源真实路径存在；输出在候选外且预检时不存在 | `learning.yaml`；`.learning-toolkit/src/profile.js`；`content/02A/lesson-source.json`；本报告 §2 | informational | none |
| T01 目标、受众、问题与产出 | pass | 唯一工程问题、三项可检验目标、A 型学习路径与 35–65 分钟估计、四项产出；受众明确为有生产经验的 Go/C++ 工程师 | `content.md:1-54`；`lesson-source.json:3-20` | informational | none |
| T02 七段教学结构 | pass | `orientation/system/mechanism/workbench/implementation/evidence/acceptance` 七个锚点与元数据 `sections` 的标题逐字对应；先解释、再证据、再验收 | `content.md:1,55,101,320,388,456,544`；`lesson-source.json` 的 `sections` | informational | none |
| T03 系统定位、参与边界与知识连续性 | pass | D1 保留统一订单节点，实线同步、虚线异步；MySQL/Outbox/Kafka/Worker 明确标为非本课模型路径；K01→K02、W03/W04/W19/W21/W30 与 `knowledge-map` 一致；`prerequisites: ["01C"]` 存在且 01C 为 K01 课程 | `content.md:56-100`；`knowledge-map.md` K01/K02；`curriculum-roadmap.md` W02；`lessons/week-01/01c.html` | informational | none |
| T04 三机制深度与工程因果链 | pass | 每个机制都有约束、设计推导、对象/状态、正常与异常路径、取舍、验证信号；Envoy 池/breaker、Redis 交接、Valkey 任务队列、排队/P99 的因果链完整；源码快照与正文一致 | `content.md:102-319`；本地 `cpb.*`、`http_cpb.*`、`redis_*`、`valkey_*` 快照 | informational | none |
| T05 图解与图文一致 | pass | D1–D6 均有研究问题、节点/边语义与图例；D2 本地池/共享 breaker 分层；D3 ready/pending/active；D4/D5 两种交接；D6 L1 抽象；图注明确省略路径 | `content.md:58-73,118-130,151-169,196-210,224-243,287-300`；`diagram-design.md` D1–D6 | informational | none（实际 Mermaid 渲染见 §2.2） |
| T06 实现解剖、对象职责/调用/状态与来源定位 | **required** | 正文与本地源码快照总体一致；但证据表的若干固定锚点未覆盖其声称的关键分支：E04 的 `newStreamImpl` 分支、E05 的 `onUpstreamReady`、E06 的 H1 并发上限 1、E07 的 overflow→reset、RE06 的 `unblockClient`、RE07 的 off-CPU/CPU 估计测试、V07 的 `shutdownIOThread` unlock；E01 的「worker 各有池」也未落在所引 `pool.rst` 行段 | `content.md:410-418,429-430,444`；本地 `cpb.cc:399-462,474-495`、`h1.cc:82-86`、`blocked.c:185-218`、`slowlog.tcl:67-108`、`io_threads.c:488-507`；项目 `source-evidence.md` 已有相应锚点 | required | 按 `docs/v2/02a/source-evidence.md` 恢复/补上上述固定锚点，保证每条核心分支在候选表内可点开核对；改动后重算完整摘要并由新的独立上下文复审 |
| T07 预测、引导、单变量与复位契约 | pass | 先预测后揭晓；A@200→B、C→C/io4、D→D/无慢三组单变量与 B→B/慢反证；144 参数、九场景、阶段等待、复位/暂存/页面隐藏行为写明；明确 Draft 不渲染 | `content.md:321-387`；`lesson-source.json` 的 `parameters/scenarios/expected_observations` | informational | none（控件运行见 §2.2） |
| T08 证据分级、指标、分母与边界 | pass | L1/L2/L3 分开；CI 证据卡含来源、环境、版本、digest、两轮六窗口、成功/超时/拒绝、p99、max、样本数；p99 只取按时成功样本并给出 `ceil(590×0.99)=585`；本地 summary/manifest 与表值一致；未把 CI 说成订单 p99 | `content.md:457-530`；`run-record.md`；`data-dictionary.md`；本地 `summary.json`/`manifest.json` | informational | none（外部 CI 状态见 §2.2） |
| T09 实验设计、取舍与反证 | pass | 三个可证伪假设、首选真实证据、反证观察、单变量改动；完整链路列出只读 GET、固定 seed/版本/digest、open-loop、预热 10s/测量 30s/排空/≥2 轮、POOL/IO/SLOW/SLOW-IO、MySQL 对账；明确完整 L3 未执行 | `content.md:459-543`；`experiment-plan.md`；`data-dictionary.md` | informational | none |
| T10 独立讲义内容一致性 | pass | 讲义为连续自然文章，覆盖问题、系统、两种缓存实现、排队、版本、证据边界与完成标志；与正文同一模型/版本/证据 ID；L1/L2/L3 段在末尾；候选内链接 `content.md#implementation/#evidence` 的目标锚点存在 | `handout.md:1-33`；`content.md:388,456` | informational | none |
| 讲义资源描述准确性 | **required** | `description` 写「仅修正 A@200→B 单变量表述与 Redis 8.12.1 行为措辞」；实际与固定文档相比还有第 3 处：末尾新增整段 L1/L2/L3 证据边界，且 `source-evidence.md` 链接被改为 `content.md#implementation/#evidence` | `lesson-source.json:110`；`handout.md:21,27,33`；`docs/v2/02a/handout.md:21,27,33` 的 diff | required | 更新 `handout-02a` 的 `description`，如实列出三处修正/派生关系（或改称派生副本）；不要保留“仅修正”的表述；改动后重算摘要并复审 |
| T11 理解验收与错误模型识别 | pass | 机制复述、异常预测、证据选择、迁移/设计四类题；答案在题后并给出依据/反例；前置 K01 回忆与 K02 知识卡；明确区分 L1/L2/L3 与「未复现」；能识别“成功 p99 下降即改善”“blocked_clients 等于命令队列”“超时等于 miss”等错误模型 | `content.md:545-633` | informational | none（答案默认隐藏的 UI 行为见 §2.2） |
| T12 交付、HTML、浏览器、离线与可访问性 | unverified | 候选仅有 Markdown，没有 HTML；未执行浏览器、Mermaid、键盘、窄屏、断网、字体缩放或 reduced-motion 检查 | 候选无 HTML 产物；`learning.yaml` 的 `markdown-only`；本报告 §2.2 | informational | 后续渲染任务按 lesson-spec T12/design.md 执行真实浏览器与离线检查；不得把本报告当作 T12 通过 |
| T13 A 课型完成 | pass | 解释机制、提出可检验预测、选择真实证据与反证、给出迁移问题；没有把 B 课诊断卡或 C 课版本对照写成已完成交付 | `content.md:1-54,545-636`；`curriculum-spec.md` 的 A 型定义 | informational | none |
| T14 范围与发布分离 | pass | 候选仅新增 `content/02A`，未改正式 `lessons/`、`labs/`、路线、契约或 `published-lessons`；`status: draft`；输出在候选外；工作区 `index.html` 的 4 行删除早于候选文件且不是本候选写入 | `git status --short`；`git diff -- index.html`；`lesson-source.json` 的 `status` | informational | none（该工作区修改不是候选产物；不要在候选审查中改写它） |
| 先前 `source-evidence.md` 引用问题 | pass | 候选正文/讲义无该引用；讲义改为候选内 `content.md` 锚点；来源清单仍有一个本地存在的 `mbi-source-evidence` 记录 | `handout.md:21,33`；`sources.json:379-385`；`grep` exit 1 | informational | none |
| 证据 ID 语义与模拟/实测边界 | pass | 同一 CI 运行明确标为 L2/L3 两个使用面而非两次实验；模型回归标为归档；完整链路/学员本机标为未复现；未把模型值写成生产测量 | `content.md:336,479,498,519-530`；`handout.md:33`；`lesson-source.json:58` | informational | none |

## 5. 非通过项（required）

### R-1（required）证据表固定锚点未覆盖若干核心分支

**事实。** 候选正文与本地源码快照的核心语义一致：`newStreamImpl` 在 `cpb.cc` L399–462 分 ready/pending/建连/失败；`onUpstreamReady` 在 L474–495 消费 pending；H1 在 `h1.cc` L82–86 设置并发上限 1；`blocked.c` L185–218 为 `unblockClient`；`slowlog.tcl` L67–108 含 off-CPU 与 CPU 估计测试；`io_threads.c` L488–507 的 `shutdownIOThread` 处理缩减时的 unlock。项目 `source-evidence.md` 已记录这些锚点。

**缺口。** 候选 T06 表把 E04 只指向 HTTP 入口 L50–105 与 `cpb.cc` L253–297；E05 只指向 `cpb.cc` L300–348/350–397；E06 的 H1 仅指 `h1.cc` L40–45；E07 只指 `circuit_breaking.rst` L60–79 与 `router.cc` L1815–1820；RE06 只指 `blocked.c` L74–108；RE07 只指 `slowlog.tcl` L9–35；V07 只指 config 与 `io_threads.c` L547–595。读者按这些行段不能直接核对对应的核心分支。E01 的“worker 各有池”也没有落在其引用的 `pool.rst` L14–35 或 `tm.rst` L36–47；实际证据在 `pool.rst` L142–143。

**影响。** 这不是事实反转（本地快照支持正文），而是候选自身可追溯性不足；对独立学习者和后续复审，证据表不能独立支撑 T06。

**required_action。** 按项目 `source-evidence.md` 恢复：E01 加 `pool.rst` L127–144（至少 L142–143）；E04 加 `cpb.cc` L399–462；E05 加 `cpb.cc` L474–493；E06 加 `h1.cc` L82–106；E07 加 `upstream_request.cc` L626–649 并复核本地可得性；RE06 加 `blocked.c` L185–218（及 L400–450）；RE07 加 `slowlog.tcl` L67–108；V07 加 `io_threads.c` L488–507。完成后重算完整摘要，由新的独立上下文复审；不要只改文字保留本次结论。

### R-2（required）讲义资源描述声称“仅修正”两项，实际有三处实质变更

**事实。** `lesson-source.json:110` 的描述写「复制自项目固定文档 docs/v2/02a/handout.md，仅修正 A@200→B 单变量表述与 Redis 8.12.1 行为措辞」。与固定文档的实际 diff 为：`handout.md:21` 改写 Redis 8.12.1 行为并替换 `source-evidence.md` 链接；`handout.md:27` 改写 A@200→B；`handout.md:33` 新增整段 L1/L2/L3 证据边界与“归档模型回归、Draft 未重跑”的说明。第三段不是措辞微调，而是资源内容的新增。

**影响。** 元数据对资源来源与变更范围的陈述不准确；后续渲染/审计可能把该讲义误当作与固定文档仅有两次措辞修正的副本。

**required_action。** 更新 `handout-02a` 的 `description`，如实写明三处修正（含新增证据边界段与链接变化），或将其明确标为“派生副本（含新增证据边界段）”。修改后重算完整摘要并复审。

## 6. 总体结论

**outcome: `changes-required`。**

- 无 `blocker`：核心机制、对象/调用/状态、版本默认值、L1/L2/L3 边界、CI 归档数字与关键反证均经本地固定快照/归档核对；没有发现把模拟/归档写成实测，也没有发现订单 p99 冒充。
- 无核心 `unverified`：完整链路 L3 与学员本机 L3 是候选已明确声明的待复现项，不是被掩盖的核心断言；外部 CI/发布 API 状态属于来源身份层，已在 §2.2 明示。
- 两个 `required`：R-1 证据锚点覆盖；R-2 讲义资源描述准确性。任一 required 即不能给 `pass`。
- 本次结论只适用于 §1.1 摘要。除 `status/review` 外的元数据、正文、来源或任一声明资源变化都会使本报告失效；R-1/R-2 修复后必须重算摘要并由新的独立上下文复审，不能复用本次 pass/证据。

## 7. 交付与候选不变

- 输出：`/tmp/learning-toolkit-t08/review/review.md`、`/tmp/learning-toolkit-t08/review/review.json`（由 `review.staging` 原子重命名交付）。
- 候选：审查前后摘要逐字节一致，文件清单一致；未修改 `content/02A` 内任何文件，未提升 `status`，未写课程进度/索引/发布记录。
- 网络：本次审查全程严格离线；未访问 Web、GitHub API、git remote、外部检索或实时 CI；只读取本地固定文件与本地归档。
