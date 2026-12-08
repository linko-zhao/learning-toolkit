# Learning Toolkit 设计调研：modern-backend-infrastructure 基础设施审计

> 审计对象：`linko-zhao/modern-backend-infrastructure`，`main` 固定提交 `bc403147fa220c83cad0f17c06513fe6385241708aad60d938216007b9145b43`（GitHub API 实际返回 64 位不透明 SHA）。
>
> 审计日期：2026-12-08。范围仅限本仓库的事实、契约、工作流、证据与可共享边界；不做外部技术研究，不改课程仓库，也不实施正式功能。
>
> 标记约定：**观察**＝在固定 SHA 的文件/API/本地字节比较中直接得到；**规定**＝仓库文档明确写的契约；**建议**＝本次设计调研的判断；**未验证**＝未在本轮独立执行或无法从仓库证明。

## 0. 结论摘要

- **课程的权威契约已经分层，但只对 V2 生效。** `lesson-spec.md` 定义 V2 单课教学契约（七段语义、证据状态、L1/L2/L3、T01–T14），`design.md` 定义唯一视觉/交互契约（固定 25 色、阅读布局、D01–D10、N01–N06），`AGENT.md` 定义 S1–S8 制作流程与发布红线；`curriculum-spec.md`、`curriculum-roadmap.md`、`knowledge-map.md`、`research-sources.md` 继续持有课程、业务与版本语义。**规定**见 [AGENT.md][AG]、[lesson-spec.md][LS]、[design.md][DS]。
- **正式课仍是 V1 手写单文件，V2 只有 02A 独立样板。** 4 节正式课（01A/01B/01C/02A）共 4/96 发布进度，均无 builder 标记；唯一 V2 成品是 `samples/v2/week-02/02a.html`（196,117 B），源在 `samples/v2/week-02/02a-source/`，不进入 `published-lessons`。**观察**见 [index.html][IDX]、[正式 02A][02A]、[V2 02A][02AV2]。
- **从研究到课件已有一条可重复的 V2 流水线，但只被 02A 完整走通。** Markdown 研究 `docs/v2/02a/*.md` → `prepare.py` 生成静态片段与 `lesson.json` → `build-lesson.mjs` 内嵌 CSS/JS/模型/CSP → `validate-lesson.py` 静态校验 → Node 模型回归 → Playwright `file://` 离线 smoke。**规定**见 [AGENT.md S1–S8][AGS]、[模板说明][TMPL]；**观察**见 [prepare.py][PREP]、[build-lesson.mjs][BUILD]、[validate-lesson.py][VAL]。
- **证据分层是这套课程最值得提取的“基础设施”，也是最不能伪造的部分。** 02A 有 144 组 L1 确定性模型、1 次 L2 CI Redis 局部探针、1 个 L2 公开 Valkey 案例；完整订单读链路的 L3 仍待复现。**观察**见 [02A 证据记录][RUNREC]、[实验方案][EXPP]。
- **推荐样板：以 02A 预览已有内容做“隔离 Markdown 表达”，不正式化、不迁移、不新增 L3 证据。** 它验证的是“研究→教学表达→证据边界→验收”的链路，而不是再生成一个 HTML 或第 5 节正式课。**建议**，详见 §9。

## 1. 审计基线与方法

### 1.1 固定基线

| 项目 | 事实 |
|---|---|
| 仓库 | `linko-zhao/modern-backend-infrastructure`，public，default branch `main` |
| 固定提交 | `bc403147fa220c83cad0f17c06513fe6385241708aad60d938216007b9145b43`，提交时间 2026-12-07T07:56:29Z，标题 `Record final V2.1 remote acceptance (#13)` |
| 当前 main | 与固定提交相同（审计时 `gh api repos/.../commits/main` 返回同一 SHA） |
| 对象格式 | 64 位 SHA，即 SHA-256 Git 对象格式；CI 在 checkout 前按 `GITHUB_SHA` 长度设置 `GIT_DEFAULT_HASH=sha256`，同时兼容 40 位。**观察**见 [lesson-template-check.yml][WFSHA] |
| 树规模 | 261 个 tree 条目：40 个 tree、221 个 blob；路径清单由 [固定 SHA 的 tree][TREE] 获取 |
| 本地仓库 | 目标目录为空仓库（无提交），没有课程代码副本；本轮不 clone、不运行构建/浏览器/Docker |

**方法**：所有 GitHub 文件通过 `github file_read` 读取，tree/issue 元数据通过 `gh api` 获取；没有使用 curl/raw URL 读取 GitHub 文件。对关键文件做了字节大小、行锚点、构建标记、内嵌实验副本的一致性检查；对 CI/浏览器/中间件运行只引用仓库内已归档记录，不把归档当成现状或本机复现。

### 1.2 阅读范围

完整或按节阅读：[AGENT.md][AG]、[README.md][R]、[curriculum-spec.md][CS]、[curriculum-roadmap.md][CR]、[knowledge-map.md][KM]、[lesson-spec.md][LS]、[research-sources.md][RS]、[design.md][DS]、[week-01-design.md][W01D]、[V1 审计][AUDIT]、[V2 升级报告][UPG]、[V2.1 验收][ACC]、[02A 内容/讲义/来源/验证/证据][02ADOC]；以及 `templates/`、`scripts/`、`.github/workflows/`、`labs/week-01/`、4 节正式课和 2 个 preview 产物。Issue 元数据单独核对：#1–#16 closed，#17 open。

### 1.3 历史文档的使用边界

仓库自己规定：审计报告保留历史状态，不回写当时发现；V2.1 验收也不回写 V2 历史。**规定**见 [AGENT.md][AG] 的发布边界段与 [design.md][DS] §9.2。因此：

- `docs/v2/audit/baseline-audit.md` 是 `f6225b2…` 时点的审计，不能把其中的行号当作当前行号；本文只在“设计理由/保留项”层面引用。
- `docs/v2/upgrade-report.md` 是 #9 的交付记录；`docs/v2/acceptance-v2.1/README.md` 是 #13 在 `092aaba…` 等基线上的验收。它们证明“当时执行过什么”，不证明当前文件仍然可运行。
- 本文的“现状”以固定 SHA `bc4031…` 的文件与 API 为准；`#17` 是固定 SHA 之后创建的开放任务，只作为 issue 元数据引用，不当作已实现。

## 2. 权威契约与仓库实际路径

### 2.1 契约分层

| 文件/契约 | 权威范围 | 硬约束（摘要） | 不应由它决定 |
|---|---|---|---|
| [lesson-spec.md][LS] | **唯一 V2 单课教学契约** | 一课一个可检验工程问题；2–3 个核心机制（[§5][LS62]）；七段语义；A/B/C 分工；正文先于操作；独立讲义默认收起（[§9][LS190]）；证据状态与 L1/L2/L3 分离；T01–T14 验收 | 视觉 token、像素、组件实现 |
| [design.md][DS] | **唯一 V2 视觉/交互规范** | 25 个固定色 token（[§2][DS2]）；正文 48rem、讲义 40rem、宽内容 70rem（[§4][DS4]）；工作台（[§7][DS7]）；44px 目标；D01–D10、N01–N06（[§9][DS9]）；离线、键盘、减少动效 | 教学深度、技术结论、统计口径 |
| [AGENT.md][AG] | **AI 制作流程与发布边界** | S1–S8；先研究再渲染；正式课冻结；仅授权发布；`samples/` 不进 manifest；证据不得编造 | 课程路线本身 |
| [curriculum-spec.md][CS] | 课程目标、32 周、A/B/C 节奏、统一订单系统、业务契约 | 同一套 Go 订单系统；写/发布/投影/读/观测契约；L1/L2/L3 环境级别 | 单课页面结构 |
| [curriculum-roadmap.md][CR] | 32 周问题、重点组件、版本切面、实验判据、回访 | 每周一个工程问题；W01–W32；阶段出关证据 | 视觉实现 |
| [knowledge-map.md][KM] | K01–K22、前置依赖、回访、跨组件桥接 | 先边界后机制；K 编号与回访周 | 单课叙事顺序 |
| [research-sources.md][RS] | 版本基线、一手资料索引、证据维护 | 固定 release/tag、实际 commit、默认值、发布等级；文档/源码/测试/运行分级 | 具体课的技术主张 |
| 课型与节奏 | 32 周、8 阶段、96 课；A 认识问题约 35 分钟、B 取证与验证约 50 分钟、C 比较与迁移约 35 分钟；每周三次学习 | 同周形成“认识机制→工程取证→比较演进与迁移”闭环；每课一个必做真实实验目标 | 单课页面视觉 |
| [index.html][IDX] | 发布目录与进度 | `course-catalog` 32 周/96 课；`published-lessons` 仅正式课；V2 预览单独入口 | 课程内容 |
| [templates/lesson/README.md][TMPL] | 公共模板、输入契约、构建/校验命令 | `lesson.json` + 静态片段 + 可选 model；单文件离线；builder 生成物才可被替换 | 专业模型与教学事实 |

### 2.2 实际路径（固定 SHA）

```text
AGENT.md / README.md / curriculum-spec.md / curriculum-roadmap.md
knowledge-map.md / lesson-spec.md / design.md / research-sources.md
index.html                         # 目录 + 两段 JSON + V1 蓝色视觉
lessons/week-01/01a.html           # V1 正式课，65,059 B
lessons/week-01/01b.html           # V1 正式课，73,621 B；内嵌 7 个 lab 文件
lessons/week-01/01c.html           # V1 正式课，65,349 B
lessons/week-02/02a.html           # V1 正式课，72,338 B
samples/v2/week-02/02a.html        # V2 唯一成品样板，196,117 B，preview
samples/v2/week-02/02a-source/     # lesson.json + 24 个 HTML 片段 + model.js + prepare.py
samples/v2/template-demo/          # 合成模板验证，非课程内容
templates/lesson/                  # layout.html / base.css / runtime.js / render.mjs / navigation.mjs
scripts/                           # build-lesson / validate-lesson / test-* / smoke-* / compare-*
docs/v2/audit/                     # V1 审计（历史）
docs/v2/02a/                       # 内容、讲义、来源、图示、验证、证据
docs/v2/upgrade-report.md          # #9 交付记录
docs/v2/acceptance-v2.1/           # #13 验收记录、截图、JSON、日志
labs/week-01/                      # Dockerfile / compose / envoy / schema / main.go / run.py / go.mod
.github/workflows/                 # 模板检查、02A 证据探针
```

路径与大小由固定 SHA 的 tree API 与文件读取核对；目录链接见文末引用表。

### 2.3 统一订单系统与课程语义

**规定**：所有课共享同一套业务链路与不变量，不另造长期架构。**观察**见 [curriculum-spec.md][CS] 的统一实验段：

```text
客户端 → Envoy → Go 订单 API → MySQL 订单与 Outbox
                         ↘ Redis / Valkey（派生读模型）
MySQL → 事件发布器 → Kafka → Go 投影 Worker → Redis / Valkey
Kubernetes 管工作负载；应用实验 etcd 管发布开关/租约；Envoy 静态 upstream 起步。
```

业务契约的关键点：

- 写入 `CreateOrder(request_id)`；MySQL 唯一约束保存请求意图与结果；订单与 outbox 同事务；重复键查回既有结果，同键不同负载返回冲突。
- 发布允许重复；`event_id`、`order_id`、`aggregate_version` 关联结果；Kafka key 为 `order_id`。
- 投影按业务版本条件更新；去重依据与副作用要么同一原子操作，要么可验证重放收敛；Kafka lag、outbox 年龄、投影陈旧、业务重复分开观测。
- 读 cache-aside；缓存陈旧与不可用分开处理；超时不等于 miss。
- 观测用 `run_id`、`request_id`、`event_id`、attempt 对齐；指标只用低基数维度；成功、失败、拒绝、超时、在途分开，缺失不等于 0。

这些契约是后续所有共享/保留判断的基础：**可以共享“如何教、如何验、如何构建”，不能共享“这门课的业务真值、版本结论和证据”。**

## 3. 研究到课件的工作流

### 3.1 S1–S8（规定）

[AGENT.md][AGS] 把制作流程定义为“先研究，再渲染”：

| 步骤 | 动作 | 闸门 |
|---|---|---|
| S1 确认位置 | 复核最新 main、索引、课号/课型、目标文件、前置 K、周问题、真实实验存在性、授权 | 范围/学习状态卡；不重复、不跳课、不覆盖 |
| S2 设计大纲 | 2–3 个核心机制；学习者已有知识、约束、原因、异常反例；统一系统定位；七段语义；A/B/C 重心与用时 | 问题→约束→推导→实现→异常→取舍→验证的因果链 |
| S3 研究事实 | 一手 version/tag/commit、发布等级、实际配置、类型、字段、线程/所有权、方法分支、测试、观测 | 按 lesson-spec §6.2 建证据 ID/主张表；区分文档/源码/读测试/执行/抽象/待验证 |
| S4 写讲解与图解 | 可见正文的自然因果推导；对象/方法解剖；局部结构/交接/状态/调用图；正常/异常/取舍；独立完整讲义 | 正文可独立理解；图有研究问题；源码详情默认折叠 |
| S5 设计实验与验收 | 预测、初态、每步对象/状态/反馈、单变量对照/反证；引导→自由；L1/L2/L3；指标/分母/业务对账 | 实验设计、数据字典、真实记录或待验证路径、复位、理解题 |
| S6 内容审查 | T01–T11、T13；每条关键事实、因果、来源、指标、课型、证据边界；图与源码锚点对应 | 通过/失败/不适用/未验证；核心不通过返回 S2–S5 |
| S7 渲染集成 | `lesson.json`、静态 HTML、模型、证据；build 生成自包含 HTML；validate 静态确认；design 控件与可访问性 | 目标文件、构建/校验记录；真实 `file://`、窄屏、键盘、复位、折叠、控制台、减少动效 |
| S8 交付核对 | T01–T14、实际执行/未验证、远端差异、业务不变量、原课回归 | 提交清单；授权才同步索引；失败/未验证不记通过 |

### 3.2 02A 的实际数据流（观察）

```text
docs/v2/02a/content.md ─┐
docs/v2/02a/handout.md ─┤
docs/v2/02a/source-evidence.md ─┤
docs/v2/02a/diagram-design.md ─┼→ prepare.py → 24 个 HTML 片段 + handout.html
docs/v2/02a/evidence/*.md ─────┘                │
                                                 ├→ lesson.json（8 个一级 section、9 个 guided 场景、144 组合参数、4 个预测、review/reflection）
                                                 ├→ model.js（L1 队列模型）
                                                 └→ build-lesson.mjs → samples/v2/week-02/02a.html
                                                      → validate-lesson.py
                                                      → test-02a.mjs / test-template.mjs
                                                      → smoke-lesson.mjs --02a / smoke-v2-release.mjs
```

**关键观察：**

- `prepare.py` 自己读取 `content.md`、`source-evidence.md`、`handout.md`、`experiment-plan.md`、`data-dictionary.md`，并按硬编码的二级标题切段；它还把相对 Markdown 链接改写为固定 `PIN` 的 GitHub blob 链接。**观察**见 [prepare.py L13–L14][PREPL] 与 [L78–L141][PREPL2]。
- `lesson.json` 明确把教学职责映射到 8 个一级章节：`guide`、`system`、`envoy`、`cache`（包含 `redis`/`valkey` 子节）、`queue`、`experiment`、`verification`、`review`；`handout` 独立、默认收起，估计 12–18 分钟。**观察**见 [02A manifest][02ASRC]。
- `build-lesson.mjs` 从 `design.md` 读取唯一 canonical `:root`，内嵌 `base.css`、`runtime.js`、领域 JS、讲义和必要图/数据；输出 CSP 禁止外部资源；正式路径必须 `meta.preview=false` + `--formal`，已有正式文件还要 `--replace`，且拒绝替换非生成文件。**观察**见 [build-lesson.mjs L50–L62][BUILDL]。
- 相邻课解析只接受带 builder 标记且同 scope（`lessons/` 或 `samples/v2/`）的文件，不会把 V1 页当上一课/下一课；**观察**见 [navigation.mjs][NAV] 的 [L20–L35][NAVL]。
- `validate-lesson.py` 检查 UTF-8/zh-CN、单 h1/main、七种 section 角色、系统图、讲义/答案/源码/高级参数默认关闭、ID/本地引用、资源与外部请求 API、嵌入 JSON、JS 语法、CSP、canonical token 块；它明确不是 HTML5/可访问性/浏览器测试。**观察**见 [validate-lesson.py][VAL] 的文件头与 `finish()`。
- `test-02a.mjs` 用 V1 原模型的纯函数逐快照对比 144 组（通过 [L13–L14][TEST02L] 的字符串切片提取 V1 模型）；检查 9 个 golden 场景、比较、判断、导出；重跑 `prepare.py` 与 `build-lesson.mjs`，要求源片段和成品字节不变，并检查 77 个固定源码链接。**观察**见 [test-02a.mjs][TEST02]。
- `test-template.mjs` 负责模板 demo 的确定性重建、非法输入拒绝、A/B/C 变体、导航 fixture、合成模型守恒；**不验证 02A 的技术事实**。**观察**见 [test-template.mjs][TESTT]。
- 真实浏览器由 `smoke-lesson.mjs`、`smoke-navigation.mjs`、`smoke-reading-layout.mjs`、[smoke-v2-release.mjs][SMOKE] 覆盖；CI 在 `ubuntu-24.04` 上安装隔离的 Playwright-core 1.56.1，执行五组浏览器脚本并上传截图 artifact。**观察**见 [模板检查 workflow][WF] 与 [命令段][WFCMD]；02A 证据探针是另一个仅手动触发的 workflow（[02a-evidence-probe.yml][WF02]）。
- 发布索引不自动生成：`published-lessons` 由人维护，`test-release-index.py` 校验正式 manifest 与真实 h1/路径、32 周/96 课、预览不入 manifest、入口链接与下载。**观察**见 [index.html L372–L390][IDXM]、[test-release-index.py][TRI]、[AGENT.md L80–L85][AGPUB]。

### 3.3 命令（现行文档规定）

```sh
# 02A 准备 + 构建
python3 -B samples/v2/week-02/02a-source/prepare.py
node scripts/build-lesson.mjs --source samples/v2/week-02/02a-source/lesson.json \
  --output samples/v2/week-02/02a.html

# 静态 / token / 模型 / 证据 / 索引
python3 scripts/validate-lesson.py samples/v2/week-02/02a.html
node docs/v2/audit/verify-design-tokens.cjs
node docs/v2/audit/verify-models.cjs
node scripts/test-template.mjs
node scripts/test-02a.mjs
python3 -B docs/v2/02a/evidence/test-evidence.py
python3 scripts/test-release-index.py

# 真实浏览器（file:// 断网）
node scripts/smoke-lesson.mjs samples/v2/week-02/02a.html --02a
node scripts/smoke-v2-release.mjs
```

命令与依赖边界见 [模板说明][TMPL] 和 [AGENT.md][AG]。**观察**：仓库没有 `package.json`/锁文件；浏览器测试依赖由 CI/本地临时目录安装，生成物不包含它。

### 3.4 自动化的边界

**规定**：静态工具不能替代真实浏览器、技术结论审查或完整 WCAG；“工具不可用时诚实列缺口”。**观察**：

- builder/validator 能保证结构、离线、token、确定性，不能证明 Envoy/Redis/Valkey 的技术主张、实验设计或 p99 口径。
- T01–T14 是人工评审清单；`validate-lesson.py` 的 PASS 只代表静态结构通过。
- 02A 的 77 个固定源码链接由 `test-02a.mjs` 检查“是否出现在 HTML 中”，不检查上游内容是否仍支持该主张；上游内容正确性依赖 #6 的固定 SHA 阅读记录。

## 4. L1 / L2 / L3 证据体系

### 4.1 定义（规定）

[lesson-spec.md §8.1][LS8] 把学习动作而非“证据可信度”分为三层：

| 层级 | 最小交付 | 不能声称 |
|---|---|---|
| **L1 教学模拟** | 可预测模型、逻辑/假设、单位、状态、输入、排除变量；模型守恒/边界/确定性/种子检验 | 不代表真实实现全部细节；不贴“实测”；不据模型数值给生产阈值 |
| **L2 真实证据离线诊断** | 已实际取得、可追溯的记录（本课程实测、上游公开实验、正式复盘）；原始链接/版本/日期/环境 + 足够离线摘要、日志/数据/图表；说明诊断问题与可验证范围 | 原始数据缺失/来源未知要明说；公开案例不能冒充本仓库/本机实测；作者结论不能外推到本课模型；只读源码/测试不算真实运行 |
| **L3 本地复现** | 可控隔离真实环境执行基线→故障→对照→恢复；记录 manifest、run ID、输出、指标、业务对账、清理；提供可复现命令与判据 | 仅“可执行实验设计”不算已复现；未执行/失败/不完整都要保留真实状态；手工/导入数据保留来源 |

另有**证据状态**维度（文档/发布确认、源码确认、测试确认、实际运行、教学抽象、待验证推断），与 L1/L2/L3 不是同一维度。**规定**见 [lesson-spec.md §6.2][LS107]。

### 4.2 当前证据清单（观察）

| 课程/产物 | L1 | L2 | L3 | 结论边界 |
|---|---|---|---|---|
| 01A 正式课 | 内嵌超时模型（V1） | 无已归档真实记录 | 无 | 机制与预测可学；不能称实测 |
| 01B 正式课 | 对照演练 + 可导入记录 | 无已归档真实记录 | lab 工程与运行脚本存在；仓库没有已提交的实跑证据 | 页面明确“符合预期”不等于完整实测；不能把分类器通过当实测 |
| 01C 正式课 | 重试预算模型（V1） | 无（仅有版本/源码资料，按契约不算真实运行） | 无 | 设计与取舍可学；未实机 |
| 02A 正式课（V1） | 队列模型（4 预设/144 组合） | 无 | 无 | 计划中的 W02 实验未实现 |
| **02A V2 样板** | 144 组确定性模型、2216 快照、9 个 golden 场景 | CI Redis 8.12.1 局部探针（run 47611386275，3544 PING、6 窗口）；Valkey CM4 公开案例（字段不完整） | 隔离 Redis 探针已执行；**完整 POOL/IO/SLOW/MySQL 对账待复现** | A 课可验收；B 课/完整读链路不能冒充完成 |
| [template-demo][DEMO] | 合成队列模型 | 无 | 无 | 只验证模板能力，不是课程 |

**02A 证据的精确边界（观察）：**

- L2 CI：Redis 8.12.1、`io-threads=1`、4 逻辑核 runner、2 CPU quota/512 MiB 容器；6 个窗口共 3544 次 PING 全部成功；两个注入窗口的相交 PING max RTT 为 8.467/9.866 ms，基线/恢复 max 低于 0.5 ms；EVAL SLOWLOG 14.929/14.878 ms。**这是闭环局部探针，不是固定到达率压测，也不是完整订单链路。** 见 [run-record.md][RUNREC]。
- L2 公开 Valkey CM4：作者报告 I/O threads 5→2 后吞吐更高；缺精确版本/digest、run_id、p99、失败数、重复波动。**不能当本课实测或因果证明。** 见 [run-record.md][RUNREC]。
- L3：`labs/week-01/main.go` 只有 `GET /healthz` 与 `POST /orders`，没有 `GET /orders/{id}`、cache client 或读路径指标；`compose.yaml` 没有 Redis/Valkey/Kafka。完整 02B 读链路仍需新增受控实验，当前不存在。**观察**见 [main.go L37–L45][MAINL]、[compose.yaml][COMPOSE]、[experiment-plan.md][EXPP]。
- 因此 02A V2 的证据标签必须保持：L1 教学模拟；L2 局部 CI/公开案例；L3 局部已执行、全链路待复现。**不能把 L1 144 组写成“实测”，也不能把 L2 的局部探针写成“订单 p99”。**

### 4.3 数据字典的最小契约（规定）

[data-dictionary.md][DATA] 已定义可复用的导入契约：来源/manifest、`level`/`kind`/`status`、`source_commit`/`run_origin`、`expected_version`/`actual_version`/`registry_digest`/`image_id`、环境与资源、profile/config、协议/workload、UTC 时间、文件 SHA256、清理/业务对账、`checks`（parse/provenance/mechanism/scope 分离）。分桶规则：`missed` 不计实发分母；`success` 必须按时且业务合法；`timeout` 含迟到/未知；`rejected` 需可关联的资源溢出证据；其余 `other_error`；未到截止 `unsettled`；缺失不得当 0。**这是最值得共享的证据 schema，但具体值必须留在课程仓库。**

## 5. 工程问题因果链

### 5.1 课程层面的因果链（规定）

[roadmap][CR] 与 [knowledge-map][KM] 用 8 个阶段、22 个 K 节点把“一次请求”拆成连续问题：

| 阶段 | 周 | 问题链 | K |
|---|---|---|---|
| 一 | W01–W04 | 超时后订单是否成功 → 排队与尾延迟 → 锁/调度/连接争用 → 从哪一层停止接活 | K01–K04 |
| 二 | W05–W08 | 写入确认了什么 → 重启从哪条日志恢复 → 快照为何拖慢前台 → 维护债务如何挤压写入 | K05–K07 |
| 三 | W09–W12 | 失去成员哪些写失败 → 有副本为何仍丢可用性/最新写 → 哪种读能证明看见写 → 慢节点与分区恢复轨迹 | K08–K10 |
| 四 | W13–W16 | 事件副作用只发生一次 → 重放/乱序回退旧状态 → 停顿 Worker 回来为何还能写 → CDC/schema 破坏旧消费者 | K11–K13 |
| 五 | W17–W20 | 配置 ACK 后为何走旧路径 → relist 打满 API → 过载时谁先执行 → Pod 终止如何保护在途 | K14–K16 |
| 六 | W21–W24 | 容器被 CPU 饿住 → RSS 拖坏无关组件 → 磁盘慢与网络慢为何相似 → 监控后端不可用时失去什么 | K17–K18 |
| 七 | W25–W28 | 迁移时谁拥有 key 写权 → 历史变远恢复受哪段限制 → 二进制回退何时失效 → 备份恢复后为何不算完成 | K19–K20 |
| 八 | W29–W32 | 持久工作流重跑如何避免重复扣库存 → 缓存故障如何拖垮入口/数据库 → 哪个指标决定放量 → 如何证明故障停止且数据修复 | K21–K22 |

课程设计的关键因果不是“组件清单”，而是：**客户端观测 ≠ 服务端执行；请求成功 ≠ 副作用一次；确认返回 ≠ 业务可见；配置 ACK ≠ 流量生效；指标正常 ≠ 证据完整。** 这些反例在每课重复出现，是教学契约 T04/T08/T09 的核心。

### 5.2 仓库基础设施层面的因果链（观察 + 建议）

```text
正式课冻结 + 只允许 02A 独立样板
  → 新模板/构建/视觉只覆盖 samples/ 与 template-demo
  → 4 节正式课仍是 V1 手写单文件，index 仍是 V1 蓝色目录
  → 两套视觉/两套内容源并存；迁移需要逐课授权与回归

单文件离线（file:// 断网、无运行时依赖）
  → 构建期把 base.css/runtime.js/模型/图/讲义全部内嵌
  → 02A 成品 196,117 B；V1 每页 65–74 KB；跨课重复 CSS/JS
  → 共享只能发生在“构建期源”，不能靠运行时公共资源

证据诚实门槛（L1/L2/L3 分离、未执行不记通过）
  → 02A 只能到“L1 + L2 局部 + L3 局部”
  → 完整订单读链路未实现，02B 不能凭模型生成
  → 样板只能验证 A 课与证据边界，不能顺手“补齐”B 课

发布索引手工维护（manifest + catalog）
  → 测试能校验路径/h1/周数/预览排除
  → 但不能自动证明 catalog 与 roadmap 语义一致
  → 需要在发布流程中保留人工核对闸门

CI 只对 V2 相关路径触发
  → 正式 lessons/labs 的单独变更不进入静态/模型/浏览器检查
  → V1 与实验的回归主要依赖人工审计/提交前检查
```

**建议**：Learning Toolkit 应把“因果链”作为一等设计对象——不是把课程内容抽成通用文案，而是把“什么条件下结论成立、什么证据能反驳、哪一步不能自动化”固化为契约和样例。这样共享工具不会把课程最宝贵的“边界感”磨平。

## 6. 源内容现状

### 6.1 正式课（V1）

**观察**：4 节正式课都是手写单文件，`<html lang="zh-CN">`、内嵌 CSS/JS、无 `mbi-lesson-builder-v2` 标记；`index.html` 的 `published-lessons` 有 4 个条目（01A/01B/01C/02A），进度 4/96。文件大小分别为 65,059 / 73,621 / 65,349 / 72,338 B。**规定**：V1 不因 V2/V2.1 验收自动迁移；正式课件冻结。见 [index.html][IDXM]、[design.md §9.2][DSSTAT]、[AGENT.md][AG]。

| 课 | 现状（可观察） | 价值/保留点 | 缺口 |
|---|---|---|---|
| [01A][01A] | 超时时间线、场景/预算、双视图、独立讲义、复习卡；V1 蓝色 | 截止时间/未知结果、MySQL 权威、提交前/后对照 | 无真实运行记录；源码/内部对象解剖偏少 |
| [01B][01B] | 5 组对照、预测/记录、JSON 导入、原始日志折叠、7 个 lab 文件内嵌 | 真实实验工程、订单/Outbox 对账、复位 | 页面记录是假设/导入，不等于已实测；分类器不验证元数据完整性 |
| [01C][01C] | 重试预算模型、三方案对照、版本/源码卡、讲义 | 重试边界、重复副作用、设计取舍 | 无实机；复杂模型直接暴露多控件 |
| [02A][02A] | 队列模型、4 预设、144 组合、计划中的 W02 实验、讲义 | 三处等待、失败分母、反例、K01→K02 | 无真实观测；内部实现正文偏少；计划实验未实现 |

**观察**：01B 的 7 个内嵌 lab 文件与 `labs/week-01/` 当前文件逐字一致（本轮对 7 个文件做了字节比较，全部 MATCH）。但 `labs/**` 不在 CI 触发路径内，且检查脚本中没有发现“内嵌副本 = labs 文件”的自动断言；因此这是一份**当前一致、未来可能漂移**的双事实源。**建议**：共享工具若处理实验内嵌，应在构建期从唯一源生成并比较，而不是维护两份。

### 6.2 V2 02A 样板

**观察**：`samples/v2/week-02/02a.html` 是 builder 生成物（`meta generator=mbi-lesson-builder-v2`、CSP、内嵌 token/CSS/runtime/模型），196,117 B；8 个一级章节；9 个 guided 场景；4 个参数（rate/slots/io/longcmd）共 4×4×3×3=144 组合；4 个预测；L1/L2/L3 证据块；独立讲义 12–18 分钟；review + reflection 导出。**源**：`02a-source/lesson.json` + 24 个 HTML 片段 + `model.js` + `prepare.py`；源目录说明见 [02a-source/README.md][02AREADME]。

**重要边界**：

- 它仍是 **A 课**（机制推导），不是 B 课；页面明确“完整 GET/cache 链路尚未实现”。
- L2 只证明“隔离 Redis 慢脚本附近另一个 PING 的 max RTT 上升”，不能证明固定到达率 p99、吞吐上限或订单链路。
- 9 个 guided 场景中包含反例（B/慢命令、D/I/O=2），但不是 9 次真实实验；所有数值是 L1 模型。
- 页面已通过 #13 的 D01–D10/N01–N06 和真实 Chromium 验收（[V2.1 验收][ACC]）；**本轮没有重跑**，只引用归档记录。

### 6.3 研究文档（Markdown）

**观察**：`docs/v2/02a/` 是 02A 的研究源，而不是课程成品：

| 文件 | 大小 | 作用 |
|---|---:|---|
| [content.md][CONTENT] | 18,000 B | 七段正文源：导读、系统定位、三机制、工作台、验证/取舍、讲义入口、理解验收 |
| [handout.md][HANDOUT] | 9,837 B | 连续独立讲义；与正文共享同一事实/边界 |
| [source-evidence.md][SRCEV] | 20,440 B | 6 个上游 tag/commit、E01–E09/RE01–RE09/V01–V08 主张表、固定行链接、测试“已读未执行” |
| [diagram-design.md][DIAG] | 5,935 B | D1–D6 的研究问题、关系设计、抽象边界；Mermaid 只是设计稿，不引入运行时 |
| [validation.md][VALID] | 8,348 B | L1 模型口径、9 场景数值、R01–R09 保留对照、T/U 待验 |
| [evidence/README.md][EVID] | 2,205 B | L1/L2/L3 交付状态与安全边界 |
| [evidence/run-record.md][RUNREC] | 9,326 B | CI 探针、Valkey 公开案例、未验证清单 |
| [evidence/experiment-plan.md][EXPP] | 11,672 B | 完整读链路实验设计（待 W02B） |
| [evidence/data-dictionary.md][DATA] | 12,323 B | 指标/记录/导入 schema |

**观察**：`prepare.py` 把这些 Markdown 当作构建输入，因此文档标题/句式变化可能直接破坏构建；`test-02a.mjs` 会重跑 prepare/build 并比较字节，能及时暴露漂移。**建议**：共享层若做 Markdown→课件，应把“可解析方言 + 标题锚点契约”显式化，而不是依赖隐式字符串替换。

### 6.4 实验工程

**观察**：`labs/week-01/` 是唯一真实实验资产：

- [compose.yaml][COMPOSE]：MySQL 9.7.4.1、Go API、Envoy v1.40.2；仅 loopback 18080；命名卷；本地实验凭据。
- [envoy.yaml][ENVOY]：静态 upstream、route timeout 0.6s、connect 0.25s、无 retry_policy；JSON access log 带 run_id/request_id/client_attempt/status/details/flags/upstream_attempts/duration。
- [schema.sql][SCHEMA]：orders（request_id UNIQUE、intent_hash、order_id）、outbox（event_id、order_id、aggregate_version、payload、外键）。
- [main.go][MAIN]：`GET /healthz`、`POST /orders`；`SetMaxOpenConns(8)`；独立 5s `txCtx`（`WithoutCancel`，为了可控 hook）；1062 后回滚并独立查询；同键同意图 200、不同意图 409；COMMIT 错则 unknown。
- [run.py][RUNPY]：合成 UUID、curl 1.5s、轮询 API/Envoy 终态、独立 MySQL 查询、版本/镜像 ID/fixture SHA256、resolved Compose、evidence.json；状态不明跳过重试。
- `Dockerfile`：`golang:1.27.4-bookworm`、`RUN go mod tidy && go build`；`go.mod` 只有 `go 1.27.0` 与 mysql driver 1.10.1，无 `go.sum`。

**缺口（观察）**：没有 Redis/Valkey/Kafka、没有 GET/read API、没有缓存指标、没有固定到达率负载、没有 MySQL 读对账；镜像 tag 未钉 digest；`go mod tidy` 在构建期解析依赖。**这些正是 L3 完整链路不能声称已完成的原因。**

### 6.5 进度与发布

**观察**：

- `index.html` 的 `published-lessons` 只有 4 条；`course-catalog` 仍是 8 阶段/32 周；进度控件按 manifest 计算，所以显示 4/96。
- V2 02A 在 `sample-preview` 区域单独出现（[index L149–L156][IDXP]），带“打开/下载”两个链接；`test-release-index.py` 断言它不在正式 paths 中，且 README/索引都有入口。
- `latest` 由已发布课号排序取最后一项，当前是正式 02A（V1），不是 V2 样板。
- 没有学习者进度持久化；01A/B/C/02A 的“完成/复习”是页面内状态或导出，不是账号/服务端进度。**观察**：仓库没有数据库/账号/后端；这是单文件离线课的预期边界。

## 7. 适合共享与必须项目保留

### 7.1 可共享的“基础设施”

| 共享候选 | 依据 | 建议形态 | 不能共享的部分 |
|---|---|---|---|
| 教学审查骨架 | lesson-spec 七段、A/B/C、T01–T14 | 提取问题/机制/证据/验收流程；七段及A/B/C只由Profile引用 | 固定结构、课型、机制数量和具体技术结论 |
| 视觉系统 | design.md 25 色、阅读布局、44px、D01–D10/N01–N06 | 唯一 token 源 + CSS/layout/runtime + 只读 token 校验 | 课程品牌/首页 V1 视觉；具体课的图 |
| 构建/校验 | build-lesson、validate-lesson、确定性重建 | 通用 CLI；输入契约；正式/preview 路径守卫 | 课程路径约定、manifest 内容、正式发布授权 |
| 证据元数据 | data-dictionary 的来源/状态/环境字段 | 共享最小来源/真实性/验证状态契约；L1/L2/L3及分桶作为项目扩展 | 具体 run、等级定义、统计分桶、数值、上游 commit、结论 |
| 浏览器验收 | smoke-lesson/navigation/reading/release | 断网 `file://`、断点、键盘、对比度、无 JS 的测试骨架 | 具体课的回归断言/截图 |
| Markdown→课件 | prepare.py 的受控方言 + 固定 SHA 链接改写 | 通用“研究稿→片段”转换器；显式标题/锚点契约 | 02A 专用段落切分、句子替换 |
| 发布校验 | test-release-index 的 manifest/h1/路径/预览排除 | 通用索引校验器 | 4/96 数据、正式发布决定 |

### 7.2 必须项目保留的“真相”

- **课程语义**：32 周、8 阶段、96 课、A/B/C、K01–K22、W01–W32 问题、回访周。共享层只能引用，不能重写。
- **业务契约**：订单/Outbox/幂等键/aggregate_version/投影/读路径/观测字段；这是课程所有实验的共同底座。
- **版本基线**：Redis/Valkey/MySQL/Kafka/etcd/Envoy/K8s 的具体 tag/commit、默认值、发布等级、适用条件；`research-sources.md` 是索引，具体课仍需固定 SHA 研究。
- **技术主张与源码证据**：E01–E09/RE01–RE09/V01–V08 的对象、方法、分支、测试、行号；共享层不能生成或改写这些。
- **L1 模型语义**：02A 的 100 条、4ms I/O、2/6/40ms 命令、60ms deadline、FIFO 24、nearest-rank p99、失败分母；这些数值是教学契约的一部分，不是通用队列库的默认值。
- **L2/L3 资产**：CI run 47611386275 的 manifest/原始 JSON/SHA256、Valkey 公开案例的缺失字段、实验脚本、清理/对账记录。
- **V1 正式课与首页**：4 节正式 HTML、index 的 V1 视觉与 manifest；未经授权不得迁移/覆盖。
- **实验工程**：compose/envoy/schema/main.go/run.py 的 W01 业务不变量与故障注入方式。
- **发布权**：何时发布、是否恢复日更、是否迁移正式课；这些是用户/issue 授权，不是工具默认行为。

### 7.3 Skills 提取建议

**建议候选（不是最终Skill集合）**：以下是单仓库观察得到的职责切片；最终跨项目方案收敛为 [lesson-author / lesson-review](../architecture/skills.md)，证据研究作为author按需步骤，构建作为后期render调度，视觉复用已有能力，发布留课程仓库。

| Skill | 输入 | 输出/闸门 | 真相来源 |
|---|---|---|---|
| `lesson-authoring` | 课号、课型、周问题、K 节点、研究稿 | 七段大纲、目标/产出、T01–T04 自检 | lesson-spec + roadmap/knowledge-map |
| `lesson-evidence` | 主张表、上游固定版本、实验记录 | 证据 ID/状态、L1/L2/L3 标签、反证/分母/缺失 | lesson-spec §6.2/§8 + research-sources |
| `lesson-build` | `lesson.json` + 静态片段 + model | 自包含 HTML、CSP、确定性、正式/preview 守卫 | templates/lesson + build/validate |
| `lesson-visual-qa` | 生成页、目标视口 | D01–D10/N01–N06 记录、截图/JSON | design.md |
| `lesson-release` | 正式课、index manifest | 路径/h1/进度/预览排除；人工授权 | AGENT §5 + test-release-index |

**关键约束**：每个 skill 必须写明“源仓库 + 固定 SHA + 契约版本”，并声明“不得从本 skill 复制课程事实”。否则共享层会变成第二个事实源，和仓库的历史文档一样迅速漂移。

## 8. 现有问题（只列可观察/可引用项）

> 下列问题按“对 Learning Toolkit 的影响”排序；不推测未在文件/issue 中出现的原因。严重度是本次调研判断，不是仓库官方分级。

| ID | 问题 | 证据（固定 SHA） | 影响 | 状态 |
|---|---|---|---|---|
| I1 | **CI 覆盖缺口**：workflow 只在 templates/scripts/samples/docs/design/index/README 等路径变更时触发；`lessons/**`、`labs/**`、`curriculum-*`、`knowledge-map.md` 不在触发列表 | [workflow paths L7–L26][WFL]；命令只校验 demo/02a [WFCMD] | 正式课/实验单独改动不会跑静态/模型/浏览器检查；V1 回归依赖人工 | 观察；建议补路径或明确人工闸门 |
| I2 | **两套视觉/内容系统并存**：4 节正式课无 builder 标记、V1 蓝色、65–74 KB；V2 样板是灰阶 token、builder 生成、196 KB；index 仍是 V1 蓝色 | [正式 02A][02A]、[V2 02A][02AV2]、[index][IDX]、[design §9.2][DSSTAT] | 共享设计系统只覆盖新管线；正式课迁移成本高；用户看到两套体验 | 已知且被“冻结/不自动迁移”政策接受 |
| I3 | **窄屏 system-map 消失**：`.figure .map-wide {display:none}`，仅在 `min-width:48rem` 恢复；没有窄版图 | [base.css L182–L191][CSSL]；[#17][ISSUE17] 也把此列为 P1 | 390/320px 读者只看到图注/文字摘要，图本体缺失；教学信息不对等 | 开放：issue #17（固定 SHA 之后创建） |
| I4 | **索引/catalog 手工维护**：`published-lessons` 与 `course-catalog` 是人写 JSON；测试校验路径/h1/周数/预览排除，但没有把 catalog 的周问题/项目与 roadmap 自动比对 | [index L167/L372][IDXC]、[test-release-index.py][TRI]、[AGENT L80–L85][AGPUB] | 路线文案或目录数据可能漂移；发布错误只能靠人工核对 | 观察；建议增加 roadmap↔catalog 的一致性检查（若共享层需要） |
| I5 | **研究稿与构建强耦合**：prepare.py 硬编码二级标题、section 标签、句子替换和文档 PIN；改动标题可能破坏构建 | [prepare.py L13–L14][PREPL] 与 [L78–L141][PREPL2] | 研究文档不能自由重构；02A 专用流程难直接复用到其他课 | 观察；test-02a 会捕获漂移，但成本在作者 |
| I6 | **完整 L3 读链路缺失**：labs 只有 healthz/POST；无 GET/cache、无 Redis/Valkey/Kafka、无固定发压/读对账 | [main.go L37–L45][MAINL]、[compose][COMPOSE]、[experiment-plan][EXPP] | 02A 不能升级为 B 课/完整实测；任何“订单读 p99 已复现”的说法都不成立 | 已知；明确标“待 W02B” |
| I7 | **实验可复现性不足**：无 `go.sum`；Dockerfile 构建期 `go mod tidy`；镜像 tag 未钉 digest | [Dockerfile L4][DOCKER]、[go.mod][GOMOD]、[compose L4/L26][COMPOSE] | 重建可能解析到不同依赖/镜像；多年后复现风险 | 观察；[V1 审计][AUDIT] 也记录过，未修 |
| I8 | **单文件带来的体积/重复**：base.css 22,509 B + runtime.js 23,554 B + 模型/图/讲义全部内嵌；02A 196,117 B；V1 每页 65–74 KB 且各自复制 CSS/JS | [02A 样板][02AV2]、[base.css][CSS]、[runtime.js][RUNTIME]；[V1 审计][AUDIT] 记录了 61,555 B CSS/62,315 B JS 的重复 | 96 课全量迁移后仓库体积/构建时间上升；无法靠浏览器缓存共享 | 离线单文件的必然取舍；建议共享“构建期源”，不承诺运行时共享 |
| I9 | **技术主张不能被静态工具验证**：validator 只查结构/资源/CSP/token；T01–T14 是人工清单；77 个源码链接只查“存在” | [validate-lesson.py][VAL]、[test-02a.mjs][TEST02]、[lesson-spec T01–T14][LS209] | 若把 `validate PASS` 当“内容通过”，会制造虚假质量信号 | 设计上必须保留人工闸门；共享工具应显式输出“非内容结论” |
| I10 | **#17 已列出的视觉收敛项尚未实施**：等高网格留白、工作台边框过重、超宽屏目录离正文 216px、10 个机制标签与 H3 同级、hover/移动输入规范不完整 | [#17][ISSUE17]（issue 元数据，非文件事实）；[base.css][CSS] 可验证窄图规则 | 样板视觉尚未冻结；正式迁移前需要先收敛 | 开放任务；固定 SHA 早于 #17 |

**不是问题、但需要设计时记住的约束：**

- 正式课冻结、自动日更暂停，是当前授权状态，不是遗漏；未经用户授权不能恢复/迁移。
- 02A V2 不进 manifest、不计进度，是有意设计；`test-release-index.py` 明确断言 preview 不在正式 paths。
- V2 样板的 L3 缺口不是“待补的假数据”，而是必须保留的真实状态；任何样板表达都不能把它抹平。
- 仓库是 SHA-256 对象格式；外部工具若假设 40 位 SHA 会失败，CI 已做兼容。共享工具必须把 SHA 当不透明字符串，不截断、不校验长度=40。

## 9. 推荐的样板与验收

### 9.1 选择结论

**建议：以 `samples/v2/week-02/02a.html` 及其 `02a-source/`、`docs/v2/02a/` 现有内容，在课程项目后续授权的隔离工作区表达为完整Markdown课程源包；Toolkit只维护评估任务和输入锁。不做正式化、不改原课、不新增工程证据。**

这不是再建一个课件，而是验证 Toolkit 能否把“已有 V2 内容”忠实表达为可审阅的研究/教学样例，同时保留其证据边界。

### 9.2 为什么是 02A

| 候选 | 优势 | 为什么不选/不作为主样板 |
|---|---|---|
| **02A V2** | 唯一走通“Markdown 研究→prepare→build→validate→模型回归→浏览器验收”的课；有 144 组 L1、L2 局部探针、L3 缺口、固定源码链接、独立讲义、9 个引导场景 | 只到 A 课；完整读链路未复现。但正因如此，适合验证“不能伪造” |
| 01A | 有 V1 模型、W01 业务不变量、正式发布 | 只有 V1 手写页；要表达需先做 V2 迁移/正式化，超出本轮范围 |
| 01B | 有真实 lab 工程、5 组对照、JSON 导入 | 没有已提交实跑证据；选它容易把“可运行/导入”误当 L3；且页面是 V1 |
| 01C | 重试/幂等/重复副作用的设计取舍完整 | 只有 V1 模型；无真实运行；不适合作为“研究→课件”全链路样板 |
| template-demo | 模板能力覆盖完整 | 合成内容，没有课程技术主张；只能验证 UI/构建，不能验证教学表达 |

### 9.3 隔离 Markdown 表达的范围

**建议产物位置**：课程项目授权的独立预览分支/worktree，按Profile声明课程源包位置；不在Toolkit维护课程事实副本。本次不创建样板。

建议结构（与 02A 现有 A 课骨架对应）：

1. **导读与目标**：唯一问题“CPU 未满为何 p99 先失控”；2–3 个可检验目标；前置 K01、当前 K02、后续 K03/K04 与回访 W19/W21/W30；A 课产出。
2. **系统定位**：统一订单读路径；标注 cache hit 同步路径、MySQL 权威、Outbox/Kafka 异步背景；至少一条跨层因果（缓存变慢→Go 调用占用→Envoy stream 占用→客户端超时）。
3. **完整机制讲解**：保留原课全部核心机制，覆盖Envoy连接池、Redis/Valkey I/O与主线程交接、排队/分母等内容；每个原有核心机制均保留约束→设计推导→内部实现→异常→取舍→验证，不能只深写一个、其余只列标题。
4. **L1 模型**：100 条等间隔、4ms I/O、2/6/40ms 命令、60ms deadline、FIFO 24、nearest-rank p99、成功分母；明确“模型不是实测”；给出一个反例（如 B/慢命令成功 p99 降但失败增加）。
5. **证据表**：L1/L2/L3 三行；L2 写清 run 47611386275 的环境/版本/窗口/3544 PING/8.467–9.866ms 的局部性；公开 Valkey 案例写清缺失字段；L3 写“隔离探针已执行、完整读链路待复现”，不填新 run_id。
6. **文字阅读路径**：正文可独立阅读；既有独立讲义先保留其叙述价值，事实/术语/证据与核心源一致；是否独立handout按内容规范决定，不强制新增重复全文。
7. **理解验收**：机制复述、异常/证据选择、迁移/设计取舍；答案默认隐藏；标注“理解通过/实机待补”。
8. **范围声明**：非正式课、不迁移、不计进度、不改 manifest、不新增 L3。

**不做**：不生成 HTML、不运行 build、不复制 02A 的 24 个片段、不把 L1 数值写成实测、不补 02B 结论、不引用外部新研究。

### 9.4 验收清单

| ID | 检查 | 通过标准 | 失败示例 |
|---|---|---|---|
| S1 | 基线固定 | 文档头写明课程仓库固定 SHA、02A 源路径、日期；所有上游主张用固定 tag/commit/blob 链接 | 用 `main`/latest 链接；用 40 位截断 SHA |
| S2 | 结构契约 | 七段语义可定位；A 课目标/产出/时长/前置 K/回访齐全；T01/T02/T03 可勾 | 只有标题没有职责；缺 K 依赖 |
| S3 | 机制深度 | 原课全部核心机制均保留，约束→推导→实现→异常→取舍→验证可定位；对象/所有权/分支可核查；T04/T06 可勾 | 只深写一个机制、其余只列标题；术语堆叠；把抽象写成实现 |
| S4 | 证据分层 | 每个数值/结论标 L1/L2/L3 与来源；L1 假设/单位/分母/种子；L2 环境/run/窗口/缺失；L3 真实状态；T08 可勾 | 把 144 组模型写成实测；把局部 PING 写成订单 p99；L3 填“已复现” |
| S5 | 反证与分母 | 至少一个可推翻原解释的反例；成功/超时/拒绝/在途分开；无样本不写 0；T09 可勾 | 只看成功 p99；失败增加仍称改善；缺失当 0 |
| S6 | 文字阅读 | 正文可单独读；既有讲义叙述价值不丢，事实一致；Markdown不要求实现UI折叠，后期renderer承担表现映射 | 为单一源删掉有效叙述；关键机制只能靠交互理解 |
| S7 | 理解验收 | 机制/异常/迁移三类题；答案隐藏；有判断依据与反例；T11 可勾 | 只标正确/错误；答案先出现 |
| S8 | 范围与发布 | 明确 preview/非正式；不改 index/manifest/正式课/labs；T14 可勾；无新增工程证据 | 顺手“正式化”；计入进度；新增 run_id/p99 |
| S9 | 可读性与链接 | Markdown 可解析；内部/外部链接在固定 SHA 可解析；术语与 02A 源一致；无断链 | 链接指向 main；术语换名导致证据 ID 对不上 |
| S10 | 独立复核 | 第二人按 T01–T14 抽查；每项记 PASS/FAIL/N/A/UNVERIFIED 与理由 | 只写“已验收”；未执行项不列 |

**总闸门**：S1–S9 全通过，S10 无未解释的 FAIL；任何 L3 相关项只能是“未验证/待复现”，不能是 PASS。样板通过不等于正式课迁移获授权。

### 9.5 与“技能提取”的关系

这份隔离 Markdown 样板同时是 **skill 的验收 fixture**：

- 用 `lesson-author` 生成完整候选源包，按需研究证据与实验，明确不触碰发布；
- 用独立 `lesson-review` 检查全部教学语义、证据边界和理解验收；
- 用确定性校验器检查结构、引用、状态与资源；
- 用02A原文/证据作语义对照，检查忠实性与范围；UI验收留到后期真实构建页面。

如果 Toolkit 的 skill 不能在不复制课程事实的前提下产出这份样板，说明 skill 还只是文档搬运，不是可复用基础设施。

## 10. 本轮未验证与限制

- **未运行构建/测试/浏览器**：本地目标仓库为空，未 clone 课程仓库；`build-lesson.mjs`、`validate-lesson.py`、`test-*.mjs`、Playwright、Docker、Go 均未在本轮执行。CI 成功记录（#9 的 47727643992、V2.1 的 47774698178/47775295816）来自 [V2 升级报告][UPG] 与 [V2.1 验收][ACC]，未独立重放。
- **未重新计算 02A L2 原始数据**：run 47611386275 的 manifest/JSON/哈希由归档记录与 `run-record.md` 说明；本轮只读摘要，未重跑 `verify-probe.py`。
- **未验证上游源码**：source-evidence 的 6 个 tag/commit 与 77 个固定链接是 #6 的研究结果；本轮没有逐个访问上游仓库或运行其测试。
- **未做真实移动/辅助技术测试**：I3 的窄图消失来自 CSS 规则 + #17 记录；没有在 390/320px 浏览器实测。D08 的对比度/键盘结论来自 #13 归档，不是本轮复测。
- **Issue #17 是元数据**：它创建于固定 SHA 之后；本文只把它作为“开放任务/已知问题”引用，不把其计划当现状。
- **文件大小/行号**：来自固定 SHA 的 tree API 与 `file_read`；若未来 main 变化，本文的行号/大小不再对应当前文件。引用时应继续使用固定 SHA。
- **未做外部技术研究**：按本轮范围，没有查 Envoy/Redis/Valkey/MySQL 的外部新资料；所有技术结论均来自仓库文档/固定链接的引用，不扩展。

## 11. 引用表（固定 SHA）

[TREE]: https://github.com/linko-zhao/modern-backend-infrastructure/tree/bc403147fa220c83cad0f17c06513fe6385241708aad60d938216007b9145b43
[AG]: https://github.com/linko-zhao/modern-backend-infrastructure/blob/bc403147fa220c83cad0f17c06513fe6385241708aad60d938216007b9145b43/AGENT.md
[AGS]: https://github.com/linko-zhao/modern-backend-infrastructure/blob/bc403147fa220c83cad0f17c06513fe6385241708aad60d938216007b9145b43/AGENT.md#L49-L62
[AGPUB]: https://github.com/linko-zhao/modern-backend-infrastructure/blob/bc403147fa220c83cad0f17c06513fe6385241708aad60d938216007b9145b43/AGENT.md#L80-L85
[R]: https://github.com/linko-zhao/modern-backend-infrastructure/blob/bc403147fa220c83cad0f17c06513fe6385241708aad60d938216007b9145b43/README.md
[CS]: https://github.com/linko-zhao/modern-backend-infrastructure/blob/bc403147fa220c83cad0f17c06513fe6385241708aad60d938216007b9145b43/curriculum-spec.md
[CR]: https://github.com/linko-zhao/modern-backend-infrastructure/blob/bc403147fa220c83cad0f17c06513fe6385241708aad60d938216007b9145b43/curriculum-roadmap.md
[KM]: https://github.com/linko-zhao/modern-backend-infrastructure/blob/bc403147fa220c83cad0f17c06513fe6385241708aad60d938216007b9145b43/knowledge-map.md
[LS]: https://github.com/linko-zhao/modern-backend-infrastructure/blob/bc403147fa220c83cad0f17c06513fe6385241708aad60d938216007b9145b43/lesson-spec.md
[LS62]: https://github.com/linko-zhao/modern-backend-infrastructure/blob/bc403147fa220c83cad0f17c06513fe6385241708aad60d938216007b9145b43/lesson-spec.md#L61-L89
[LS107]: https://github.com/linko-zhao/modern-backend-infrastructure/blob/bc403147fa220c83cad0f17c06513fe6385241708aad60d938216007b9145b43/lesson-spec.md#L107-L129
[LS8]: https://github.com/linko-zhao/modern-backend-infrastructure/blob/bc403147fa220c83cad0f17c06513fe6385241708aad60d938216007b9145b43/lesson-spec.md#L148-L158
[LS190]: https://github.com/linko-zhao/modern-backend-infrastructure/blob/bc403147fa220c83cad0f17c06513fe6385241708aad60d938216007b9145b43/lesson-spec.md#L190-L198
[LS209]: https://github.com/linko-zhao/modern-backend-infrastructure/blob/bc403147fa220c83cad0f17c06513fe6385241708aad60d938216007b9145b43/lesson-spec.md#L209-L232
[DS]: https://github.com/linko-zhao/modern-backend-infrastructure/blob/bc403147fa220c83cad0f17c06513fe6385241708aad60d938216007b9145b43/design.md
[DS2]: https://github.com/linko-zhao/modern-backend-infrastructure/blob/bc403147fa220c83cad0f17c06513fe6385241708aad60d938216007b9145b43/design.md#L18-L152
[DS4]: https://github.com/linko-zhao/modern-backend-infrastructure/blob/bc403147fa220c83cad0f17c06513fe6385241708aad60d938216007b9145b43/design.md#L238-L303
[DS7]: https://github.com/linko-zhao/modern-backend-infrastructure/blob/bc403147fa220c83cad0f17c06513fe6385241708aad60d938216007b9145b43/design.md#L376-L417
[DS9]: https://github.com/linko-zhao/modern-backend-infrastructure/blob/bc403147fa220c83cad0f17c06513fe6385241708aad60d938216007b9145b43/design.md#L472-L502
[DSSTAT]: https://github.com/linko-zhao/modern-backend-infrastructure/blob/bc403147fa220c83cad0f17c06513fe6385241708aad60d938216007b9145b43/design.md#L504
[RS]: https://github.com/linko-zhao/modern-backend-infrastructure/blob/bc403147fa220c83cad0f17c06513fe6385241708aad60d938216007b9145b43/research-sources.md
[IDX]: https://github.com/linko-zhao/modern-backend-infrastructure/blob/bc403147fa220c83cad0f17c06513fe6385241708aad60d938216007b9145b43/index.html
[IDXP]: https://github.com/linko-zhao/modern-backend-infrastructure/blob/bc403147fa220c83cad0f17c06513fe6385241708aad60d938216007b9145b43/index.html#L149-L156
[IDXC]: https://github.com/linko-zhao/modern-backend-infrastructure/blob/bc403147fa220c83cad0f17c06513fe6385241708aad60d938216007b9145b43/index.html#L167
[IDXM]: https://github.com/linko-zhao/modern-backend-infrastructure/blob/bc403147fa220c83cad0f17c06513fe6385241708aad60d938216007b9145b43/index.html#L372-L390
[01A]: https://github.com/linko-zhao/modern-backend-infrastructure/blob/bc403147fa220c83cad0f17c06513fe6385241708aad60d938216007b9145b43/lessons/week-01/01a.html
[01B]: https://github.com/linko-zhao/modern-backend-infrastructure/blob/bc403147fa220c83cad0f17c06513fe6385241708aad60d938216007b9145b43/lessons/week-01/01b.html
[01C]: https://github.com/linko-zhao/modern-backend-infrastructure/blob/bc403147fa220c83cad0f17c06513fe6385241708aad60d938216007b9145b43/lessons/week-01/01c.html
[02A]: https://github.com/linko-zhao/modern-backend-infrastructure/blob/bc403147fa220c83cad0f17c06513fe6385241708aad60d938216007b9145b43/lessons/week-02/02a.html
[02AV2]: https://github.com/linko-zhao/modern-backend-infrastructure/blob/bc403147fa220c83cad0f17c06513fe6385241708aad60d938216007b9145b43/samples/v2/week-02/02a.html
[02ASRC]: https://github.com/linko-zhao/modern-backend-infrastructure/blob/bc403147fa220c83cad0f17c06513fe6385241708aad60d938216007b9145b43/samples/v2/week-02/02a-source/lesson.json
[02AREADME]: https://github.com/linko-zhao/modern-backend-infrastructure/blob/bc403147fa220c83cad0f17c06513fe6385241708aad60d938216007b9145b43/samples/v2/week-02/02a-source/README.md
[PREP]: https://github.com/linko-zhao/modern-backend-infrastructure/blob/bc403147fa220c83cad0f17c06513fe6385241708aad60d938216007b9145b43/samples/v2/week-02/02a-source/prepare.py
[PREPL]: https://github.com/linko-zhao/modern-backend-infrastructure/blob/bc403147fa220c83cad0f17c06513fe6385241708aad60d938216007b9145b43/samples/v2/week-02/02a-source/prepare.py#L13-L14
[PREPL2]: https://github.com/linko-zhao/modern-backend-infrastructure/blob/bc403147fa220c83cad0f17c06513fe6385241708aad60d938216007b9145b43/samples/v2/week-02/02a-source/prepare.py#L78-L141
[DEMO]: https://github.com/linko-zhao/modern-backend-infrastructure/blob/bc403147fa220c83cad0f17c06513fe6385241708aad60d938216007b9145b43/samples/v2/template-demo/lesson.json
[TMPL]: https://github.com/linko-zhao/modern-backend-infrastructure/blob/bc403147fa220c83cad0f17c06513fe6385241708aad60d938216007b9145b43/templates/lesson/README.md
[CSS]: https://github.com/linko-zhao/modern-backend-infrastructure/blob/bc403147fa220c83cad0f17c06513fe6385241708aad60d938216007b9145b43/templates/lesson/styles/base.css
[CSSL]: https://github.com/linko-zhao/modern-backend-infrastructure/blob/bc403147fa220c83cad0f17c06513fe6385241708aad60d938216007b9145b43/templates/lesson/styles/base.css#L182-L191
[RUNTIME]: https://github.com/linko-zhao/modern-backend-infrastructure/blob/bc403147fa220c83cad0f17c06513fe6385241708aad60d938216007b9145b43/templates/lesson/scripts/runtime.js
[NAV]: https://github.com/linko-zhao/modern-backend-infrastructure/blob/bc403147fa220c83cad0f17c06513fe6385241708aad60d938216007b9145b43/templates/lesson/components/navigation.mjs
[NAVL]: https://github.com/linko-zhao/modern-backend-infrastructure/blob/bc403147fa220c83cad0f17c06513fe6385241708aad60d938216007b9145b43/templates/lesson/components/navigation.mjs#L20-L35
[BUILD]: https://github.com/linko-zhao/modern-backend-infrastructure/blob/bc403147fa220c83cad0f17c06513fe6385241708aad60d938216007b9145b43/scripts/build-lesson.mjs
[BUILDL]: https://github.com/linko-zhao/modern-backend-infrastructure/blob/bc403147fa220c83cad0f17c06513fe6385241708aad60d938216007b9145b43/scripts/build-lesson.mjs#L50-L62
[VAL]: https://github.com/linko-zhao/modern-backend-infrastructure/blob/bc403147fa220c83cad0f17c06513fe6385241708aad60d938216007b9145b43/scripts/validate-lesson.py
[TESTT]: https://github.com/linko-zhao/modern-backend-infrastructure/blob/bc403147fa220c83cad0f17c06513fe6385241708aad60d938216007b9145b43/scripts/test-template.mjs
[TEST02]: https://github.com/linko-zhao/modern-backend-infrastructure/blob/bc403147fa220c83cad0f17c06513fe6385241708aad60d938216007b9145b43/scripts/test-02a.mjs
[TEST02L]: https://github.com/linko-zhao/modern-backend-infrastructure/blob/bc403147fa220c83cad0f17c06513fe6385241708aad60d938216007b9145b43/scripts/test-02a.mjs#L13-L14
[TRI]: https://github.com/linko-zhao/modern-backend-infrastructure/blob/bc403147fa220c83cad0f17c06513fe6385241708aad60d938216007b9145b43/scripts/test-release-index.py
[SMOKE]: https://github.com/linko-zhao/modern-backend-infrastructure/blob/bc403147fa220c83cad0f17c06513fe6385241708aad60d938216007b9145b43/scripts/smoke-v2-release.mjs
[WF]: https://github.com/linko-zhao/modern-backend-infrastructure/blob/bc403147fa220c83cad0f17c06513fe6385241708aad60d938216007b9145b43/.github/workflows/lesson-template-check.yml
[WFL]: https://github.com/linko-zhao/modern-backend-infrastructure/blob/bc403147fa220c83cad0f17c06513fe6385241708aad60d938216007b9145b43/.github/workflows/lesson-template-check.yml#L7-L26
[WFCMD]: https://github.com/linko-zhao/modern-backend-infrastructure/blob/bc403147fa220c83cad0f17c06513fe6385241708aad60d938216007b9145b43/.github/workflows/lesson-template-check.yml#L44-L77
[WFSHA]: https://github.com/linko-zhao/modern-backend-infrastructure/blob/bc403147fa220c83cad0f17c06513fe6385241708aad60d938216007b9145b43/.github/workflows/lesson-template-check.yml#L31-L42
[WF02]: https://github.com/linko-zhao/modern-backend-infrastructure/blob/bc403147fa220c83cad0f17c06513fe6385241708aad60d938216007b9145b43/.github/workflows/02a-evidence-probe.yml
[AUDIT]: https://github.com/linko-zhao/modern-backend-infrastructure/blob/bc403147fa220c83cad0f17c06513fe6385241708aad60d938216007b9145b43/docs/v2/audit/baseline-audit.md
[UPG]: https://github.com/linko-zhao/modern-backend-infrastructure/blob/bc403147fa220c83cad0f17c06513fe6385241708aad60d938216007b9145b43/docs/v2/upgrade-report.md
[ACC]: https://github.com/linko-zhao/modern-backend-infrastructure/blob/bc403147fa220c83cad0f17c06513fe6385241708aad60d938216007b9145b43/docs/v2/acceptance-v2.1/README.md
[02ADOC]: https://github.com/linko-zhao/modern-backend-infrastructure/blob/bc403147fa220c83cad0f17c06513fe6385241708aad60d938216007b9145b43/docs/v2/02a/README.md
[CONTENT]: https://github.com/linko-zhao/modern-backend-infrastructure/blob/bc403147fa220c83cad0f17c06513fe6385241708aad60d938216007b9145b43/docs/v2/02a/content.md
[HANDOUT]: https://github.com/linko-zhao/modern-backend-infrastructure/blob/bc403147fa220c83cad0f17c06513fe6385241708aad60d938216007b9145b43/docs/v2/02a/handout.md
[SRCEV]: https://github.com/linko-zhao/modern-backend-infrastructure/blob/bc403147fa220c83cad0f17c06513fe6385241708aad60d938216007b9145b43/docs/v2/02a/source-evidence.md
[DIAG]: https://github.com/linko-zhao/modern-backend-infrastructure/blob/bc403147fa220c83cad0f17c06513fe6385241708aad60d938216007b9145b43/docs/v2/02a/diagram-design.md
[VALID]: https://github.com/linko-zhao/modern-backend-infrastructure/blob/bc403147fa220c83cad0f17c06513fe6385241708aad60d938216007b9145b43/docs/v2/02a/validation.md
[EVID]: https://github.com/linko-zhao/modern-backend-infrastructure/blob/bc403147fa220c83cad0f17c06513fe6385241708aad60d938216007b9145b43/docs/v2/02a/evidence/README.md
[RUNREC]: https://github.com/linko-zhao/modern-backend-infrastructure/blob/bc403147fa220c83cad0f17c06513fe6385241708aad60d938216007b9145b43/docs/v2/02a/evidence/run-record.md
[EXPP]: https://github.com/linko-zhao/modern-backend-infrastructure/blob/bc403147fa220c83cad0f17c06513fe6385241708aad60d938216007b9145b43/docs/v2/02a/evidence/experiment-plan.md
[DATA]: https://github.com/linko-zhao/modern-backend-infrastructure/blob/bc403147fa220c83cad0f17c06513fe6385241708aad60d938216007b9145b43/docs/v2/02a/evidence/data-dictionary.md
[MAIN]: https://github.com/linko-zhao/modern-backend-infrastructure/blob/bc403147fa220c83cad0f17c06513fe6385241708aad60d938216007b9145b43/labs/week-01/main.go
[MAINL]: https://github.com/linko-zhao/modern-backend-infrastructure/blob/bc403147fa220c83cad0f17c06513fe6385241708aad60d938216007b9145b43/labs/week-01/main.go#L37-L45
[COMPOSE]: https://github.com/linko-zhao/modern-backend-infrastructure/blob/bc403147fa220c83cad0f17c06513fe6385241708aad60d938216007b9145b43/labs/week-01/compose.yaml
[ENVOY]: https://github.com/linko-zhao/modern-backend-infrastructure/blob/bc403147fa220c83cad0f17c06513fe6385241708aad60d938216007b9145b43/labs/week-01/envoy.yaml
[SCHEMA]: https://github.com/linko-zhao/modern-backend-infrastructure/blob/bc403147fa220c83cad0f17c06513fe6385241708aad60d938216007b9145b43/labs/week-01/schema.sql
[RUNPY]: https://github.com/linko-zhao/modern-backend-infrastructure/blob/bc403147fa220c83cad0f17c06513fe6385241708aad60d938216007b9145b43/labs/week-01/run.py
[DOCKER]: https://github.com/linko-zhao/modern-backend-infrastructure/blob/bc403147fa220c83cad0f17c06513fe6385241708aad60d938216007b9145b43/labs/week-01/Dockerfile
[GOMOD]: https://github.com/linko-zhao/modern-backend-infrastructure/blob/bc403147fa220c83cad0f17c06513fe6385241708aad60d938216007b9145b43/labs/week-01/go.mod
[W01D]: https://github.com/linko-zhao/modern-backend-infrastructure/blob/bc403147fa220c83cad0f17c06513fe6385241708aad60d938216007b9145b43/week-01-design.md
[ISSUE17]: https://github.com/linko-zhao/modern-backend-infrastructure/issues/17
