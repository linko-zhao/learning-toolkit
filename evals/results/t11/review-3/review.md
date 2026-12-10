# T11 MBI 02A lesson review（独立审查）

## 1. 身份与绑定

- **目标**：`(modern-backend-infrastructure, 02A)`，A 型课程候选。
- **候选**：`/tmp/learning-toolkit-t11/content/02A/lesson-source.json`；正文 `content.md`；完整来源表 `sources.json`。
- **Profile / 课程规范**：`learning.yaml` Profile v1；`AGENT.md`、`curriculum-spec.md`、`curriculum-roadmap.md`、`knowledge-map.md`、`lesson-spec.md`、`research-sources.md`；权威进度 `index.html`；扩展 schema `extensions/mbi.schema.json`。
- **固定 Toolkit**：`/tmp/learning-toolkit-t11/.learning-toolkit`，`package.json` 锁定 `json-canonicalize@1.0.6`；Node.js `v26.8.1`。
- **Reviewer / 独立性**：OpenAI Codex GPT-6 Luna（子代理 `T11ReviewThree`），本轮明确作为作者外、全新上下文独立审查；未参与候选撰写。调用方明确要求该独立上下文。
- **审查时间**：2026-12-10T03:36:36Z（UTC）。
- **Source v1 候选摘要**（元数据去除 `status`、`review` 后 RFC 8785 规范化；正文、sources 与资源使用原始字节）：
  - `metadata_sha256`: `f38a98ee3abfaa483e72d7625d19b34fb46793a32367693c01e1f941dc92ec27`
  - `body_sha256`: `3c5b951cb8cb09db5006d82e284819694aebd89f293ed107af1f364b22d6b82f`
  - `sources_sha256`: `abf1907f922c275dc2cf8bec4e1ab9870199253867e908ed0a0e830eb30ddc75`
  - `resources`: `l1-model-02a` `5fdb278b1ce7ad6b0723a0b096f58c3c4e870676d4a564feadde5bb09a19d705`; `interactive-02a` `94b3f1c866a147e22285e7e455e54869f5fffc7bd2c9a028886b4f743de7a423`; `interactive-dependencies-02a` `7ee6417914a17333c762a76a5e42571995e2cb64730024044df4ea72248c1091`; `interactive-sha256-02a` `8a2db17c1eeb12aa2e8cae13adb91f7182b3b434e0a5706e2439b8dd85e3ba67`; `handout-02a` `4530c5f1dfdb4d8929c16eeefc945e1f0de1f83519e8456f95a47221ac47be82`。
- **候选文件清单**：`SHA256SUMS`, `content.md`, `handout.md`, `interactive-dependencies.md`, `lesson-source.json`, `sources.json`。
- **已读取的固定材料**：上述全部 Profile 文档；`docs/v2/audit/baseline-audit.md` §6；`docs/v2/02a/source-evidence.md`、`validation.md`、`evidence/run-record.md`、`evidence/data-dictionary.md`；候选元数据、完整正文、完整来源表、讲义、交互依赖和校验清单；声明的 L1 model 资源。固定主动 HTML 仅按授权做字节摘要核对，未打开或执行。

## 2. 逐项证据

| criterion | outcome | evidence | location | severity | required_action |
|---|---|---|---|---|---|
| T01 工程问题、受众、目标与产出 | pass | 唯一问题聚焦 cache-hit 订单读在整机 CPU 尚有余量时 p99 失控；3 项可检验目标区分定位、异常预测和证据选择；A 型、学习时间估计及可核查产出明确，时间标为估计而非实测。 | `content.md` L4–53；`lesson-source.json` L6–10；`lesson-spec.md` §1–2 | informational | none |
| T02 七段教学语义与顺序 | pass | 元数据按序列出导读、系统定位、核心机制、交互研究、实现解剖、验证/取舍、验收七个章节；正文先交代场景与机制再进入预测、来源及验收。 | `lesson-source.json` L16–51；`content.md` L1–20,55–108,320–389,456–457,544–545 | informational | none |
| T03 系统定位与知识连续性 | pass | 图 D1 以实线/虚线区分同步 cache-hit 与异步投影链；说明 MySQL 权威、未命中边界、K01 前置、K02 当前、K03/K04 後续及 W03/W04/W19/W21/W30 回访，并给出缓存变慢→Go 占用→Envoy pending 的跨层因果和反例。 | `content.md` L55–99；`curriculum-roadmap.md` W02–W04；`knowledge-map.md` K01–K04 | informational | none |
| T04 核心机制、因果链与异常 | pass | 三机制分别讲清 worker-local pool/breaker、Redis 与 Valkey 的 I/O 交接但普通命令主线程执行、以及局部服务率与排队传播；包含 ready/pending/overflow、建连失败、客户端资格、慢命令与阻塞命令差异、SLOWLOG 边界、成本和反例。讲义独立复述相同原因及限制。 | `content.md` L101–318；`handout.md` L3–33；`lesson-spec.md` §5 | informational | none |
| T05 图解与文字/实现一致性 | pass | D1–D6 均提出研究问题并附文字图例/抽象边界；同步/异步、池分配、Redis/Valkey 线程交接及排队图与相邻正文一致。静态读取未渲染 Mermaid，因此只判内容语义，不判实际显示。 | `content.md` L60–73,120–169,201–246,291–302 | informational | none |
| T06 固定版本来源与核心技术事实 | blocker | 候选给出 Envoy、Redis、Valkey 的固定 commit、源码路径、行号和证据 ID（如 E03、RE02/04、V02/04），并标注源码/读测试；但本次禁止联网，工作区内没有这些上游固定版本原始文件。`source-evidence.md` 是本地研究映射/摘要，不是上游原始对象，不能替代独立核对。故上述核心实现、版本和行锚点未由本审查直接验证；不能将其报告成 pass。 | `content.md` L388–454（E01–E09、RE01–RE09、V01–V08）；`sources.json` 中 `envoy-conn-pool-h`, `envoy-conn-pool-cc`, `redis-networking`, `redis-iothread`, `valkey-io-threads` 等固定 source ID；`docs/v2/02a/source-evidence.md` L1–57 | blocking | 在不改变来源版本的前提下提供这些核心来源的离线原文快照/可核查附件（含提交与路径），再由独立审查逐项核对关键主张、异常分支和行号；本轮不联网，故不能补做。 |
| T07 引导实验、对照与自由探索 | pass | 正文列出四个基础预设和五个对照场景（九组），并准确区分 A@200→B、C→C/io4、D→D/无慢及 B→B/慢；参数组合为 4×4×3×3=144。只读浏览器归档包含 144 个唯一参数组合、各结果结算数为 100，0 网络请求、0 错误；smoke 记录列有引导、比较、哨兵、自由参数与导出检查。该记录是存档执行证据，不是本次重新运行。 | `content.md` L320–386；`lesson-source.json` L53–105；`/home/linko/code/learning-toolkit/evals/results/t11/browser-smoke.log` L1–5；`browser-144.json` L1–1592；`docs/v2/02a/validation.md` L13–25 | informational | none |
| T08 证据等级、数据分母及实测边界 | pass | L1 明确是确定性教学模型；CI Redis 探针与 Valkey 公开案例披露来源、环境/已知缺口和指标限制；完整订单链路及学员本机复现明确未执行。成功 p99 的样本分母、失败计数、闭环探针不能推断固定到达率或订单 API p99 等限制一致。 | `content.md` L325–386,469–530；`handout.md` L27–33；`docs/v2/02a/evidence/run-record.md` L5–31；`data-dictionary.md` L27–70 | informational | none |
| T09 实验设计、业务判据、取舍及反证 | pass | 三个可证伪假设均给出信号、反例和单变量动作；真实完整链路路径标为待复现，要求固定发压、重复、对账、采样窗口与复位，不将方案说成已跑。取舍包括扩大入口、增加 I/O、回源、拆命令及失败分母。 | `content.md` L459–542；`docs/v2/02a/evidence/run-record.md` L50–61；`lesson-spec.md` §8 | informational | none |
| T10 独立连续讲义 | pass | `handout.md` 从问题与系统链路讲到 Envoy 池、两种缓存 I/O 实现、排队模型、反例与证据边界；读者不需先运行交互，关键模型和版本与正文相符。固定 HTML 的折叠/导航行为仅由归档浏览器记录支持，本次未打开 HTML。 | `content.md` L42–51；`handout.md` L1–33；`lesson-source.json` L120–133 | informational | none |
| T11 理解验收、隐藏答案 | required | 机制、异常/反证、证据选择和迁移问题均存在，参考答案提供理由与边界；但 `content.md` 将完整参考答案直接放在问题之后的普通 Markdown 标题下，没有默认隐藏或揭晓机制。指示“先作答再读”是提示，不会阻止答案在正文中直接可见，未满足题目答案默认隐藏的硬契约。 | `content.md` L544–600,622–634；`lesson-spec.md` §10、T11 | required | 将答案从可直接阅读的正文中移至项目支持的默认隐藏/主动揭晓结构，并确认 Markdown 候选及其交付阅读路径均不会预先暴露答案；不要靠“先作答”文字提示代替隐藏。 |
| T12 内容交付与回归证据 | pass | 候选仍是 Markdown 源包，未声称已生成 HTML。只读浏览器记录描述原固定 HTML 的 file:// 离线、窄屏、200% 字体、键盘、折叠、减少动效和无 JS 阅读 smoke；`browser-144.json` 显示 144/144 唯一配置、无网络/错误。SHA256SUMS 指向原交互文件的锁值，与目标文件重算 SHA-256 完全一致。没有声称完整 WCAG 符合。 | `interactive-dependencies.md` L1–9；`SHA256SUMS` L1；`/tmp/learning-toolkit-t11/samples/v2/week-02/02a.html` SHA-256；Toolkit `evals/results/t11/` 两个归档；`lesson-spec.md` T12 | informational | none |
| T13 A 型完成目标 | pass | 学习者可用正文解释机制、完成引导预测/单变量对照，选取真实信号与反证；实际完整链路复现被明确留给 W02B，不冒称 A 课已完成 L3。 | `content.md` L42–53,368–386,591–600；`lesson-spec.md` §2、T13 | informational | none |
| T14 范围、路径与发布边界 | pass | 候选位于 Profile 声明的 `content` 根且身份为 02A；状态 `draft`，课程 Profile 禁用 publishing，权威 `index.html` 仅列正式 01A/01B/01C，未推进进度或发布。声明的主动资产原字节保持与锁值一致。 | `learning.yaml` L1–25；`lesson-source.json` L1–6,139；`index.html` L371–385；`interactive-dependencies.md` L3–7 | informational | none |

## 3. 总体结论

**Outcome: `blocked`。** 核心 Envoy/Redis/Valkey 技术事实所需的固定版本原始来源未能在本地取得，而本任务禁止联网；按 review contract，不能以作者的来源映射摘要替代独立核实。另有一项可修复的必需修改：验收答案未默认隐藏。两者均须处理/复核后才能形成可通过的独立结论。本报告不批准发布，也不更新候选状态。

## Actually run

- 执行 Profile API：`node --input-type=module -e '…loadProjectProfile…' /tmp/learning-toolkit-t11/.learning-toolkit/src/profile.js /tmp/learning-toolkit-t11`；退出 0，返回 Profile `modern-backend-infrastructure`、Profile v1 和全部声明路径。
- 执行裸 CLI 用法检查：`node /tmp/learning-toolkit-t11/.learning-toolkit/bin/learning-toolkit.mjs`；退出 2，诊断 `CLI_USAGE`，符合技能要求。
- 执行验证：`node /tmp/learning-toolkit-t11/.learning-toolkit/bin/learning-toolkit.mjs validate --profile /tmp/learning-toolkit-t11 --lesson /tmp/learning-toolkit-t11/content/02A/lesson-source.json --format json`；退出 0，`diagnostics: []`。这是结构/路径校验，不是教学或来源真实性证明。
- 按 Source v1 摘要脚本计算完整候选初始摘要两次；第二次与初始一致。候选 realpath 是 `/tmp/learning-toolkit-t11/content/02A`，文件清单前后一致。
- 只读核对 `browser-smoke.log` 和 `browser-144.json`；用 jq 检查 browser `141.0.7390.37`、144 结果/144 种唯一参数、结果总数守恒、网络请求 0、错误 0；未运行浏览器或候选交互。
- 对 `/tmp/learning-toolkit-t11/samples/v2/week-02/02a.html` 计算 SHA-256，结果 `94b3f1c866a147e22285e7e455e54869f5fffc7bd2c9a028886b4f743de7a423`，与候选 `SHA256SUMS` 期望完全一致。
- 只读审阅固定课程文档、候选文件、声明 model.js、source evidence 和运行记录；未联网、未执行候选代码、课程模型、HTML、构建器或课程测试。

## Unverified

- 固定 commit 对应的 Envoy/Redis/Valkey 上游原始源码、文档和测试本次未能直接读取；这是本报告 blocker，须提供离线原文后复核。
- 未重新运行 144 参数模型、真实课程实验、CI Redis 探针、上游测试或浏览器；本次只读取归档结果。完整订单读链路 L3、学员本机复现按课程记录仍待完成。
- 未做真实 HTML file:// 浏览器复跑或完整 WCAG 一致性审计；归档 smoke 明确不是完整 WCAG 认证。未执行其他构建、渲染、性能或外网链接检查。

## Candidate digest

Source v1 完整摘要为第 1 节列出的 metadata、body、sources 及全部五项 resources SHA-256。最终复查仍与初始摘要相同；本报告只绑定该内容摘要。

## Output files

本次审查将交付同目录 `review.md` 与 Source v1 `review.json`。报告 SHA-256 由 `review.json.report_sha256` 绑定。

## Candidate unchanged

候选完整摘要和文件清单在审查读取后仍与最初绑定值一致；未修改候选、固定课件、进度、原课件、Toolkit 或课程工程。
