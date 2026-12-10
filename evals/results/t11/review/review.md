# 02A 独立 Lesson Review

## 身份与绑定

- 目标：`modern-backend-infrastructure/02A`，A 型认识问题；候选 `/tmp/learning-toolkit-t11/content/02A/lesson-source.json`，正文 `content.md`。
- Reviewer：OpenAI Codex（omp worker `T11ReviewFive`），作者外新上下文；由任务明确确认。审查时间：2026-12-10T04:05:44Z。Toolkit：固定安装 `/tmp/learning-toolkit-t11/.learning-toolkit`；Node 版本未另行读取。
- Profile 与项目契约：`learning.yaml` Profile v1；课型与交付依据 `lesson-spec.md`（当前 V2 教学契约；T01–T14），路线 `curriculum-roadmap.md` W02，`knowledge-map.md` K01–K04，统一订单系统依据 `curriculum-spec.md`，旧课回归基线 `docs/v2/audit/baseline-audit.md`（02A R01–R09、U01–U06）。项目规则：`AGENT.md`；扩展 schema：`extensions/mbi.schema.json`；进度依据 `index.html` 的 published-lessons。
- 固定上游来源：Envoy v1.40.2 `b2d89e0ae53916f28770771fbdd49c5c99c5c5a2`、v1.39.6 `aacd0340210b536e99ec44ebe59ab9d16b259552`；Redis 8.12.1 `ee35d3c2accbd98d304b2720cca576ea4ec88f9f`、8.10.0 `5279a8d44818a5ca51e9abb91a9b8ce481d3c88b`；Valkey 9.2.1 `d1a551720f5feb1a2ff5b9a7b5e22520ae77eeef`、8.1.0 `67c8683792fc9ab7e295f833478eca180c5e4691`。固定原文缓存 `/tmp/learning-toolkit-t11-upstream`；发布与 PR 原始 API JSON 缓存 `/tmp/learning-toolkit-t11-upstream/release-evidence`，未联网。
- 候选文件清单：`content.md`、`handout.md`、`interactive-dependencies.md`、`lesson-source.json`、`sources.json`、`SHA256SUMS`。声明资源：冻结模型 `samples/v2/week-02/02a-source/model.js`、原交互课件 `samples/v2/week-02/02a.html`、依赖清单、SHA256SUMS、讲义副本。未读取其它路径或执行候选内容。
- Source v1 摘要（metadata 排除 status/review）：`metadata_sha256=f38a98ee3abfaa483e72d7625d19b34fb46793a32367693c01e1f941dc92ec27`；`body_sha256=bd4a9d7fe751f4edbb170d5a97b187f792b77ab6ff7cb5564ea3040d5d383625`；`sources_sha256=61355a81039526cd1daebbbacdaa937f52f47ef505f45a0cf85722327dd6c22a`；资源：`l1-model-02a=5fdb278b1ce7ad6b0723a0b096f58c3c4e870676d4a564feadde5bb09a19d705`、`interactive-02a=94b3f1c866a147e22285e7e455e54869f5fffc7bd2c9a028886b4f743de7a423`、`interactive-dependencies-02a=7ee6417914a17333c762a76a5e42571995e2cb64730024044f4ea72248c1091`、`interactive-sha256-02a=8a2db17c1eeb12aa2e8cae13adb91f7182b3b434e0a5706e2439b8dd85e3ba67`、`handout-02a=4530c5f1dfdb4d8929c16eeefc945e1f0de1f83519e8456f95a47221ac47be82`。

## 逐项判断

### T01 — 工程问题、目标与课型
- `criterion`: T01 工程问题与重心；A 型目标与产出
- `outcome`: pass
- `evidence`: 单一问题聚焦于 CPU 总量未满时 cache-hit 请求 p99 失控；三目标可检验，明确估计阅读时长、学习路径与口述/对照/信号产出；正文区分 A 课与后续真实实验。
- `location`: `content.md` §§导读 L4–53；`lesson-source.json` objectives、type；`curriculum-roadmap.md` W02。
- `severity`: informational
- `required_action`: none

### T02 — 七段教学结构与教学顺序
- `criterion`: T02 教学结构；七段语义、解释先于操作
- `outcome`: pass
- `evidence`: 导读、系统定位、核心机制、交互研究、实现解剖、工程验证、理解验收均有明确章节/链接；正文先讲约束机制，工作台随后出现。来源索引和固定源码证据可用于核验，而非正文理解前提。
- `location`: `content.md` L1–320、320–388、388–544、544–640；`lesson-spec.md` §§3、11。
- `severity`: informational
- `required_action`: none

### T03 — 系统定位与知识连续性
- `criterion`: T03 统一订单系统、前置/当前/后续 K 与跨层因果
- `outcome`: pass
- `evidence`: D1 区分同步 cache-hit 与异步 Outbox/Kafka/Worker；MySQL 真值、回源边界及非参与节点清楚。K01→K02→K03/K04 与后续回访明确，示例因果链从命令延迟连到 Go 占用、Envoy stream/pool 和客户端 deadline，并给出替代解释及观测限制。
- `location`: `content.md` L55–99；`curriculum-spec.md` L35–57；`knowledge-map.md` L7–12。
- `severity`: informational
- `required_action`: none

### T04 — 机制深度及工程因果
- `criterion`: T04 约束、推导、内部实现、正常/异常、取舍、反证
- `outcome`: pass
- `evidence`: Envoy worker-local pool/stream 与 breaker、Redis client 所有权交接、Valkey inbox/outbox 状态和主线程命令执行分别讲明设计约束、正常路径、边界/失败路径及跨层后果。慢命令与等待型阻塞命令、普通命令与后台工作区别明确；局部资源余量和尾分位有模型解释与生产反证。讲义单独可读且不依赖展开源码/交互。
- `location`: `content.md` L101–319、388–456；`handout.md` L1–33；固定源码锚点 E01–E09、RE01–RE09、V01–V08，见 `content.md` L406–445。
- `severity`: informational
- `required_action`: none

### T05 — 图解与图文一致
- `criterion`: T05 图的研究问题、对象/边、图例和抽象边界
- `outcome`: pass
- `evidence`: D1–D6 各自提出研究问题并以文字解释同步/异步、worker 所有权、ready/pending/active、跨线程交接和等待链；图中抽象状态、未绘制分支及非完整状态机限制均有说明。交互版相关对象/模型口径一致。
- `location`: `content.md` L58–73、120–169、201–246、291–302；`samples/v2/week-02/02a.html` D1–D6；`model.js` L6–13、20–22。
- `severity`: informational
- `required_action`: none

### T06 — 实现解剖、源码与固定版本
- `criterion`: T06 对象/调用/状态、版本和一手证据
- `outcome`: pass
- `evidence`: 三项目对象职责和调用链映射到固定 commit、具体路径/行与读测试；来源清单含固定 revisions 及新增发布/PR 来源。缓存原始 release JSON 核实：Redis 8.12.1 是非 prerelease，发布正文将 TLS 握手挂起限定于 TLS 开启且连接数 >1024；Valkey 9.1.0 标为首个 stable，RC1 标为首个 release candidate且列出 cumulative active I/O thread usage metric；Valkey 9.2.1 release 明确 #5366 修复运行时缩减 I/O threads 时 double mutex unlock。PR #5366 API JSON 的标题为 “Fix double mutex unlock when shrinking IO threads”，`merged_at=2026-11-19T02:15:45Z`，merge SHA `6357e3dc4397b966341cc01a5cfbdff95a0932e9`；正文准确说明 updateIOThreads 与 shutdownIOThread 的重复 unlock、UB 和不新增测试的理由。正文对 release/PR 的归属与候选来源表相符。关键上游机制源码缓存已按要求抽查，第四轮已核对的其余固定原文不重复全量重读。
- `location`: `content.md` L191–264、393–445（RE09、V07–V08）；`sources.json` IDs `redis-8121-release`、`valkey-910-release`、`valkey-910-rc1-release`、`valkey-921-release`、`valkey-pr-5366`；原始 JSON：`release-evidence/{redis-8.12.1-release,valkey-9.1.0-release,valkey-9.1.0-rc1-release,valkey-9.2.1-release,valkey-pr-5366}.json`。
- `severity`: informational
- `required_action`: none

### T07 — 引导/自由实验与复位
- `criterion`: T07 预测、逐步观察、解释、单变量对照、高级能力
- `outcome`: pass
- `evidence`: Markdown 明示该节描述并链接固定原交互课件，不伪装为自身控件；九场景、144 参数空间、预测/逐步/播放/暂停/复位、暂存和自由探索由原课件提供。模型口径、恢复/复位语义及单变量配对在正文列明。仅根据固定浏览器记录核读其通过范围，不把本轮核读记作再次执行。
- `location`: `content.md` L320–386；`interactive-dependencies.md` L1–9；`browser-smoke.log` L1–5；`browser-144.json` 顶层与 144 条结果。
- `severity`: informational
- `required_action`: none

### T08 — 证据等级、指标和来源边界
- `criterion`: T08 L1/L2/L3、数据分母、窗口与证据完整度
- `outcome`: pass
- `evidence`: L1 模型明确排除的真实因素、成功 p99 nearest-rank 分母、失败/迟到/在途和队列峰值口径均列明；CI Redis 记录被限为闭环 PING/EVAL 的局部信号，披露没有固定发压、完整链路与生产结论。Valkey 博客的具体版本、p99、失败样本等缺项也已披露。Valkey active time 不冒称 CPU busy-wait 或队列长度。课程来源所称实际执行与教学模型边界清晰。
- `location`: `content.md` L325–336、447–530；`handout.md` L21–33；`sources.json` `mbi-ci-run`、`mbi-public-valkey`、`mbi-run-record`、`mbi-data-dictionary`。
- `severity`: informational
- `required_action`: none

### T09 — 验证设计、取舍和反证
- `criterion`: T09 基线/单变量/恢复、业务判据、替代方案
- `outcome`: pass
- `evidence`: 三个竞争假设各配首选信号、反证与单变量操作；L1 包含重复场景对照与 p99 下降但失败增加的反例；生产 L3 明确未执行并给出只读 GET、open-loop、固定版本/环境、重复、恢复与 MySQL 对账方案。未把方案当运行结果。
- `location`: `content.md` L352–386、459–530、532–542；`curriculum-spec.md` L51–64；`lesson-spec.md` §8。
- `severity`: informational
- `required_action`: none

### T10 — 独立讲义
- `criterion`: T10 讲义独立阅读、入口、正文可独立理解及一致性
- `outcome`: pass
- `evidence`: 候选有独立连续讲义副本及正文入口；讲义覆盖关键机制、异常、版本、模型限制、取舍及证据边界。正文并未把解释藏在讲义中。候选讲义与正文的 8.12.1、Valkey 9.2.1、K02 因果和证据路径一致。
- `location`: `content.md` L42–53；`handout.md` L1–33；metadata resource `handout-02a`。
- `severity`: informational
- `required_action`: none

### T11 — 理解验收与答案揭晓
- `criterion`: T11 机制/异常/证据/迁移题、可检查答案和回访
- `outcome`: pass
- `evidence`: 题目覆盖机制复述、异常预测、信号选择与反证、跨组件迁移、真实证据解读；答案含理由/条件/边界，完成产出、K 回访清楚。Source v1 正文答案作为普通可读段落，默认隐藏/主动揭晓由原交互课件 `<details>` 路径提供；按任务指定接受该双路径设计，不以 Markdown 无折叠判错。固定 browser-smoke 记录报告折叠和键盘检查通过。
- `location`: `content.md` L544–640；`samples/v2/week-02/02a.html` L687–694（交互题与揭晓）；`browser-smoke.log` L2–4。
- `severity`: informational
- `required_action`: none

### T12 — 交付、回归与可访问性
- `criterion`: T12 自包含交互交付及原课回归
- `outcome`: pass
- `evidence`: 候选显式冻结原 HTML 为已声明资源，SHA256SUMS 与实际文件 digest 一致；依赖清单说明离线 CSP、自包含和无外部加载。固定浏览器 smoke 记录 file:// 离线、320/390px、200% 缩放、键盘、折叠、Reduced motion、无 JS 路径及计时器通过，并说明不是完整 WCAG 认证。144 条浏览器参数记录无网络请求、无错误、条数吻合。
- `location`: `interactive-dependencies.md` L1–9；`SHA256SUMS`；`browser-smoke.log` L1–5；`browser-144.json` 顶层 `browser/combinations/network_requests/errors/results`。
- `severity`: informational
- `required_action`: none

### T13 — A 型课型完成
- `criterion`: T13 A 课可解释机制、验证预测与交付学习产出
- `outcome`: pass
- `evidence`: A 课要求聚焦机制解释、引导预测/反证及证据获取方式，均有对应正文、模型动作和验收产出；不把完整真实实验完成误称为 A 课的已执行结果。课程契约允许 A 以 L1 完成并说明 L2/L3 路径。
- `location`: `content.md` L12–53、544–640；`lesson-spec.md` §2；`lesson-source.json` type/objectives。
- `severity`: informational
- `required_action`: none

### T14 — 范围与发布
- `criterion`: T14 候选路径、正式发布与进度边界
- `outcome`: pass
- `evidence`: 候选为独立 `content/02A` Draft；正文将正式发布、索引和完整 W02B 链路排除在本课范围之外。权威 index 的 published-lessons 仍仅列 01A–01C，未把样板记入正式进度。审查未改状态或进度。
- `location`: `lesson-source.json` `status=draft`；`content.md` L638–640；`index.html` L371–385；`AGENT.md` §§2、5。
- `severity`: informational
- `required_action`: none

## 结论

**Outcome: pass.** 无 blocker 或 required。未见来源版本/归属错漏：Redis TLS >1024 条件、Valkey 9.1 stable/RC1 active-I/O 指标，以及 #5366 修复与 merge 归属已由固定缓存的一手 API 发布/PR 原始 JSON 核对。主要机制和模型、实验边界、图文和验收链条符合当前课程契约。

## Actually run

- `node --input-type=module -e '…loadProjectProfile…' /tmp/learning-toolkit-t11/.learning-toolkit/src/profile.js /tmp/learning-toolkit-t11`：退出 0；返回 Profile v1，项目 `modern-backend-infrastructure`，content metadata `lesson-source.json`，A/B/C 类型、markdown-only mode。
- `node /tmp/learning-toolkit-t11/.learning-toolkit/bin/learning-toolkit.mjs`：退出 2，诊断 `CLI_USAGE`，符合固定安装完整性门槛。
- `node /tmp/learning-toolkit-t11/.learning-toolkit/bin/learning-toolkit.mjs validate --profile /tmp/learning-toolkit-t11 --lesson /tmp/learning-toolkit-t11/content/02A/lesson-source.json --format json`：退出 0，`diagnostics: []`。
- 只读操作：计算并保存候选 Source v1 摘要/目录清单；读取全部候选文件、声明资源、Profile/项目文档、固定 release/PR 原始 JSON及浏览器记录；比对资源散列。未执行其他候选或课程命令。

## Unverified

- 本轮未运行上游 Envoy/Redis/Valkey 测试或源码；候选和来源条目也明确这些测试只是阅读。若要将“测试通过”加入结论，需在对应固定版本环境运行并保存结果；当前报告未作该声称。
- 本轮未执行真实组件/完整订单读链路 L3、探针、模型、课程代码或 HTML/构建器；完整 W02B 与学员本机复现仍待执行。理由：任务授权范围禁止执行这些内容；影响仅限真实链路实验结论，候选已明确标为待复现，非本 A 课核心内容缺失。
- `browser-smoke.log` 与 `browser-144.json` 为固定既有记录，本轮只读核对，未重新启动浏览器；其记录不等于本次执行，且 smoke 明示不代表完整 WCAG conformance。需新交付浏览器时再按视觉/无障碍全量门槛执行；本次未认作未验证的核心教学事实。
- Node 版本未记录；未联网获取变动来源，完全依赖指定固定缓存和源码。

## Candidate unchanged

候选初始摘要与审查完成后的摘要/文件清单一致（见上）；未修改候选、课程进度、固定原课件、缓存或 Toolkit。结论仅绑定上述摘要。

## Output files

- `review.md`
- `review.json`
