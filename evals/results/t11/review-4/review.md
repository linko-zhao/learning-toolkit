# 独立 Lesson Review：02A

## 1. 身份与绑定

- **目标**：`modern-backend-infrastructure / 02A`，A 型「认识问题」；候选 `/tmp/learning-toolkit-t11/content/02A`。
- **审查者**：OpenAI Codex GPT-6 Luna（独立任务上下文 `T11ReviewFour`）。调用明确确认本上下文在作者之外；未以更换名称推断独立性。
- **审查时间**：2026-12-10T03:59:07Z。
- **工具**：固定安装 `/tmp/learning-toolkit-t11/.learning-toolkit`，release tag `0.0.0-test.11`；Node.js `v26.8.1`。
- **Profile / 规范**：`learning.yaml`；Profile 文件 `AGENT.md`、`curriculum-roadmap.md`、`knowledge-map.md`、`lesson-spec.md`、`research-sources.md`；`extensions/mbi.schema.json`；Toolkit `spec/lesson-source-v1.md`、`spec/review-report-v1.md`、`skills/lesson-review/SKILL.md` 与 `references/reviewing.md`。Profile 声明 Markdown-only、发布禁用，进度权威为 `index.html`。
- **候选摘要（Source v1）**：
  - `metadata_sha256`: `f38a98ee3abfaa483e72d7625d19b34fb46793a32367693c01e1f941dc92ec27`
  - `body_sha256`: `20484e5c973faf89b3c063c2d22b7aecc09c85c2ca1a1e107061a59a00c8eb7c`
  - `sources_sha256`: `abf1907f922c275dc2cf8bec4e1ab9870199253867e908ed0a0e830eb30ddc75`
  - `resources`: `l1-model-02a` `5fdb278b1ce7ad6b0723a0b096f58c3c4e870676d4a564feadde5bb09a19d705`; `interactive-02a` `94b3f1c866a147e22285e7e455e54869f5fffc7bd2c9a028886b4f743de7a423`; `interactive-dependencies-02a` `7ee6417914a17333c762a76a5e42571995e2cb64730024044df4ea72248c1091`; `interactive-sha256-02a` `8a2db17c1eeb12aa2e8cae13adb91f7182b3b434e0a5706e2439b8dd85e3ba67`; `handout-02a` `4530c5f1dfdb4d8929c16eeefc945e1f0de1f83519e8456f95a47221ac47be82`。
- **候选文件清单**：`lesson-source.json`、`content.md`、`sources.json`、`handout.md`、`interactive-dependencies.md`、`SHA256SUMS`；声明资源另含固定模型 `samples/v2/week-02/02a-source/model.js` 与原交互课件 `samples/v2/week-02/02a.html`。
- **上游**：检查 `/tmp/learning-toolkit-t11-upstream/manifest.json` 所列 33 个固定原文；缓存内文件 SHA-256 与 manifest 全部匹配。Envoy `v1.40.2` (`b2d89e0ae53916f28770771fbdd49c5c99c5c5a2`)、Redis `8.12.1` (`ee35d3c2accbd98d304b2720cca576ea4ec88f9f`)、Valkey `9.2.1` (`d1a551720f5feb1a2ff5b9a7b5e22520ae77eeef`) 的判断直接对照固定原文与行号；未以 `source-evidence.md` 摘要替代。

## 2. 逐项证据

| criterion | outcome | evidence | location | severity | required_action |
|---|---|---|---|---|---|
| 工程问题、受众、目标与 A 型范围 | pass | 导读提出单一问题，以可解释/预测/取证的 3 个目标界定 cache-hit 读路径；35–45 分钟正文及更长研究路径均注明为估计。正文先界定 MySQL 真值、缓存投影及未命中/写链边界，符合 A 型认识机制而未声称完成本机实验。 | `content.md` §导读，4–53 行；`lesson-spec.md` §§1–2；`curriculum-roadmap.md` W02 | informational | none |
| 前置知识与课程连续性 | pass | 候选依赖 `01C`，项目权威目录列出 01C；正文准确区分 K01（由 01A 引入）与新 K02，后接 K03/K04，并给出 W03/W04/W19/W21/W30 回访问题。知识地图将 K02 前置设为 K01。 | `lesson-source.json` `prerequisites`；`index.html` `published-lessons` 372–384 行；`content.md` 20–28、88–99 行；`knowledge-map.md` 7–10、23 行 | informational | none |
| 系统定位与跨层因果链 | pass | D1 将同步 cache-hit 读与异步 Outbox/Kafka/Worker 链分开，明确哪些节点仅为背景；缓存等待延长 Go 调用与 Envoy stream 占用，并限定单一信号不能归因。系统契约和数据权威一致。 | `content.md` D1 与参与边界，58–99 行；`curriculum-spec.md` 35–57 行；`lesson-spec.md` §4 | informational | none |
| Envoy worker、本地池与 HTTP 容量 | pass | 固定文档说明连接生命周期绑定单 worker（threading model 36–43），每 worker 维护独立池且 H1/H2 池分别计（connection_pooling 14–35、142–143）。固定源码 `cluster_manager_impl.h` 805–809 的池映射由 thread-local manager 持有；`cluster_manager_impl.cc` 2152–2180、2194–2203 显示 host/协议/socket-option 键；`conn_pool_base.h` 59–73、371–414 确认有效 stream 余量及 ready/busy/connecting/pending 所有权；`conn_pool_base.cc` 300–347、350–397、399–462、474–495 支持准入、pending、释放/恢复及拒绝分支。breaker 文档 68–77 明确按 cluster/priority 跨 worker 共享且存在最终一致竞态。候选没有把 TCP 数当作 stream 槽或把 pending gauge 当作等待时长。 | `content.md` 114–183、E01–E09 406–418 行；固定原文：`docs/root/intro/arch_overview/intro/threading_model.rst:36-43`；`docs/root/intro/arch_overview/upstream/connection_pooling.rst:14-35,142-143`；`source/common/upstream/cluster_manager_impl.h:805-809`；`source/common/upstream/cluster_manager_impl.cc:2152-2180,2194-2203`；`source/common/conn_pool/conn_pool_base.h:59-73,371-414`；`source/common/conn_pool/conn_pool_base.cc:300-347,350-397,399-462,474-495`；`docs/root/intro/arch_overview/upstream/circuit_breaking.rst:68-77` | informational | none |
| Redis 8.12.1 I/O/命令执行边界 | pass | 固定 `server.h` 1580–1609、1799–1816 确认 client 的 `tid`/`running_tid`、缓冲/解析状态及 IOThread 列表；`networking.c` 3979–3990 在 IO 线程读解析后标待执行并转交；`iothread.c` 116–145 禁用读写、摘出本地 list 后转交，628–700 在主线程接收/更新运行者并处理命令；`server.c` 4321 调用普通命令主体。`blocked.c` 400–450 记录阻塞条件，74–108 计数 blocked clients。实现支持“网络并行不等于普通命令并行”，也支持等待型阻塞与普通执行等待的区别；候选没有把 `blocked_clients` 当普通命令队列。 | `content.md` Redis 段、异常与指标口径，191–217、248–275、424–432 行；固定原文：`src/server.h:1580-1609,1799-1816`；`src/networking.c:3979-3990`；`src/iothread.c:116-145,628-700`；`src/server.c:4321-4350`；`src/blocked.c:74-108,400-450` | informational | none |
| Valkey 9.2.1 I/O job、完成及执行边界 | pass | 固定 `io_threads.c` 44–49 定义 SPMC inbox/MPSC outbox；687–735 确认资格、PENDING 状态、已在途避免并发读取及满队列退回 main；`networking.c` 7269–7318 由 worker 读/解析后置 COMPLETED 并回传，7119–7189 由主线程复位 IDLE、解析/批处理；`io_threads.c` 1219–1250 由 main 收回并继续命令处理；`server.c` 4179–4258 的 `call` 执行普通命令主体。版本配置源码表明 Valkey 8.1.0 `io-threads` 默认 1 且 immutable（config.c 3255–3259），9.2.1 默认 1 且 modifiable（3579–3581）。 | `content.md` 219–246、V01–V08 434–445 行；固定原文：`src/io_threads.c:25-49,687-735,1219-1250`；`src/networking.c:7119-7189,7269-7318`；`src/server.c:4179-4258`；9.2.1 `src/config.c:3579-3581`；8.1.0 `src/config.c:3255-3259` | informational | none |
| 版本史断言的原始证据 | required | `content.md` 把 Redis TLS 且连接数超过 1024 的握手修复条件、Valkey 9.1 引入 active time、Valkey 9.2.1 修复缩线程重复 unlock/PR #5366 写为确定事实。当前固定源码能确认 Redis 配置默认值/不可动态调节、Valkey 8.1/9.2.1 配置差别、9.2.1 active-time 实现及线程更新路径；但候选 Sources 与固定原文缓存未含能核实“首次引入版本”或特定修复/PR 归属的 9.1/发行记录/修复记录。当前实现存在不等于版本史已证实。 | `content.md` 262–264 行；`sources.json` 的 `redis-config`、`redis-conf`、`valkey-921-config` 与 `valkey-io-threads-test`；`content.md` RE09、V07–V08，432–445 行；固定原文仅覆盖 Redis 8.10/8.12.1、Valkey 8.1/9.2.1 | required | 为这些历史归因补入固定版本的一手发布/变更原文及行/PR 锚点，或删除/明确标为未核实并不作为已确认版本事实。 |
| 图文一致与解释性 | pass | D2/D3 区分本地池与共享 breaker、ready/pending/overflow；D4/D5 用不同机制表现 Redis 与 Valkey 任务交接；D6 将各阶段队列、服务与 deadline 观测轴分开。图旁的文字说明正常/异常路径及简化边界，未把抽象图当作完整状态机。 | `content.md` 120–133、148–169、201–215、231–246、293–308 行；`lesson-spec.md` §5 | informational | none |
| L1 参数、预测、反证与数值结果 | pass | 模型明确 100 请求、到达间隔、槽/等待上限、I/O/命令/返回耗时、deadline、成功分母、nearest-rank p99、排空和无取消假设。A@200→B、C→C/io4、D→D/无慢仅改一项；B→B/慢显式反证“成功 p99 变好”。browser-144 的对应结果与表中数据一致：B 27/68/5、59 ms；B/慢 11/79/10、27 ms；C 27/73/0、59 ms；C/io4 100/0/0、7 ms；D 与 D/io2 均 45 ms。数据仍标为 L1，不外推真实容量。 | `content.md` 321–386、354–384 行；`evals/results/t11/browser-144.json`（144 条结果，`network_requests: []`、`errors: []`）；`lesson-spec.md` §§7–8 | informational | none |
| 真实证据等级、统计口径与 L3 边界 | unverified | 候选把 CI 慢脚本探针标为隔离 Redis CI 执行/L2 离线诊断，不冒充学员本机或订单链路 L3；公开 Valkey 示例亦披露无版本、p99、失败数等限制；完整读链路明确待复现。报告仅能读候选内嵌记录和获授权浏览器日志，不能在禁止联网的条件下核验 GitHub run/公开文章的原始证据是否与摘要逐项一致；这不推翻已核实的固定实现或 L1 结果，但不能把外部记录提升为本次独立核实。 | `content.md` 475–530 行；`sources.json` `mbi-ci-run`、`mbi-public-valkey`；浏览器证据仅为 `evals/results/t11/browser-smoke.log` 与 `browser-144.json` | informational | 若以后把该 L2 记录作为已独立核验的结论，需在授权可用时对照原始 run/文章；当前保留“记录所述、非本次核验”的边界。 |
| 引导与自由研究、操作边界 | pass | 预测在结果前、按步观察/解释、单变量对照、自由 144 组参数和复位保留规则均有说明；文本明确 Markdown 不重建交互控件，原 HTML 逐字节固定且列明依赖。任务未执行模型或 HTML。 | `content.md` 321–386 行；`interactive-dependencies.md` 1–9 行；原交互源 `samples/v2/week-02/02a.html`；`lesson-spec.md` §7 | informational | none |
| 独立讲义与两条答案交付路径 | pass | `handout.md` 是完整连续解释；正文先列题面/作答位，再以普通段落给可读事实/答案路径，并明确 Source v1 不引入折叠语法（`content.md` 622–636）。这不以 Markdown 未折叠判错：主动揭晓仍由原交互课件负责，HTML 的验收答案使用默认关闭的 `<details>` 与“揭晓答案”summary（687–688 行），而 browser smoke 记录键盘/折叠/目录通过。两条路径合并后保留“可直接读懂”与“先作答再主动揭晓”两个模式，没有将正文答案段落伪称为交互隐藏。 | `content.md` 544–636 行；`handout.md` 1–33 行；原交互课件 `samples/v2/week-02/02a.html:687-688`；`evals/results/t11/browser-smoke.log:1-5`；Source v1 §4 与 `lesson-spec.md` §§9–10 | informational | none |
| 理解验收、错误模型区分与课后产出 | pass | 验收覆盖机制复述、异常预测/反证、证据选择、跨组件迁移和课程产出；问题要求解释证据与边界而非自评；K01 前置回忆与 K02 回访均对应目标。交互原页另外有六个默认关闭揭晓答案，浏览器记录支持折叠行为。 | `content.md` 30–40、544–620 行；原交互课件 `samples/v2/week-02/02a.html:687-694`；`lesson-spec.md` §10/T11 | informational | none |
| T12 成品渲染与完整视觉/可访问性门禁 | unverified | 现有 browser smoke 只证明既有原交互 HTML 在 Chromium 141 的离线/窄屏/200%/键盘/折叠/减少动效等所记项目通过，并明确不是完整 WCAG 一致性。未从 Markdown 候选构建新 HTML，也未执行其构建/测试；本审查范围禁止这些操作，且该候选状态仍为 draft。 | `evals/results/t11/browser-smoke.log:1-5`；`interactive-dependencies.md:3-8`；`lesson-source.json` `status:draft`；`AGENT.md` T12 与 `lesson-spec.md` T12 | informational | 新产物/UI 任务获授权后再对实际候选成品完成 T12；本报告不把现有 HTML smoke 记作新渲染验收。 |
| T13 课型完成与 T14 交付边界 | pass | 课程是 A 型，交付机制解释、L1 对照与真实证据获取路径；本候选保持 `draft`，Profile 发布禁用，未更新进度/正式课件，不宣称 Content Ready 或发布。 | `lesson-source.json` `type:A,status:draft`；`content.md` 591–640 行；`learning.yaml` 18–25 行；`AGENT.md` §§2、5 | informational | none |

## 3. 总体结论

**总体 outcome：`changes-required`。** 一项 `required`：历史/修复版本归因没有对应的一手固定来源。核心 Envoy、Redis 8.12.1、Valkey 9.2.1 对象、调用/状态、正常与异常行为已按缓存原文直接核对；没有据 `source-evidence.md` 摘要推定通过。此前提出的上游原文不可用问题已解除；答案路径现将普通段落明确为阅读事实路径、交互 HTML 明确为默认隐藏/主动揭晓路径，按 Source v1 约定不因 Markdown 无折叠语法判错。仍保留外部 L2 原始记录和新渲染门禁为未验证，不将其写成失败或通过。

## 4. Actually run

- Profile 只读加载：`node --input-type=module -e 'import { pathToFileURL } from "node:url"; const { loadProjectProfile } = await import(pathToFileURL(process.argv[1]).href); console.log(JSON.stringify(await loadProjectProfile(process.argv[2])));' /tmp/learning-toolkit-t11/.learning-toolkit/src/profile.js /tmp/learning-toolkit-t11`；退出 0，输出已解析的 MBI Profile。
- 固定 CLI 无参用法检查：`node /tmp/learning-toolkit-t11/.learning-toolkit/bin/learning-toolkit.mjs`；退出 2，诊断 `CLI_USAGE`（预期）。
- 候选结构校验：`node /tmp/learning-toolkit-t11/.learning-toolkit/bin/learning-toolkit.mjs validate --profile /tmp/learning-toolkit-t11 --lesson /tmp/learning-toolkit-t11/content/02A/lesson-source.json --format json`；退出 0，`diagnostics: []`。此结果仅表示结构/路径校验成功，不等于教学批准。
- 候选 Source v1 摘要与资源清单：读取已校验的元数据、完整正文、来源清单、全部声明资源，并计算上述 SHA-256；候选六个目录文件均纳入文件清单。
- 上游缓存完整性：逐项核对 33 个 manifest 条目的 SHA-256，缺失/不匹配为 0；直接读取 Envoy/Redis/Valkey 对应固定原文与行号（见上表）。
- 浏览器归档只读：读取 `evals/results/t11/browser-smoke.log` 与 `browser-144.json`；仅把其中原有的记录视为已归档证据，没有在本轮启动浏览器或页面。

## 5. Unverified

- Redis CI 探针 run 与 Valkey 公开博客的原始记录未在获授权的固定缓存中；本轮未联网核实，候选给出的详细内容仅按其明示的记录状态报告，不作为本次独立核验事实。下一步：若要将其作为经核实 L2 证据，需允许读取对应固定原文/原始 run 数据；不应执行或重跑探针。
- 本轮未执行课程模型、课程工程/探针、课程代码、HTML、构建器、上游测试或 npm/课程套件；它们不在授权范围。完整订单读链路 L3 按候选披露仍待复现。
- 未从 Markdown 候选渲染新课件，未做新产物的实际浏览器、完整 WCAG 或发布验收；现有 browser smoke 是对原课件的历史记录。
- Valkey 9.1 active-time 引入时点、Valkey PR #5366 的修复归属、Redis TLS/>1024 连接握手修复的发行归因缺少本轮可直接核验的一手来源，已作为 `required` 单列；未将其记为已证实或反证。

## 6. Candidate digest

上述完整 Source v1 摘要绑定本报告审查的候选。复查时摘要与输入文件清单未变化（见交付核对）。

## 7. Output files

- `/tmp/learning-toolkit-t11-review-4/review.md`
- `/tmp/learning-toolkit-t11-review-4/review.json`

## 8. Candidate unchanged

审查期间未写入候选目录、课程权威进度、正式课件、上游缓存或 Toolkit。候选摘要与初始摘要匹配；本报告未附加到候选或改变其生命周期状态。
