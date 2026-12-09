# L01 独立审查报告

报告契约：`spec/review-report-v1.md`（R2 / T06）。总体结论：**changes-required**。审查时间（UTC）：**2026-12-09T09:21:27Z**。

## 1. 身份与绑定

### 1.1 目标、候选与固定版本

| 项目 | 值 |
| --- | --- |
| 目标 `(project,id)` | `mini-agent-runtime` / `L01` |
| 候选元数据 | `/tmp/toolkit-t09.xaG5Mb/project/t09-content/L01/lesson-source.json` |
| 候选正文 / 来源 | `content.md` / `sources.json`（同目录） |
| 审查输出 | `/tmp/toolkit-t09.xaG5Mb/review-final`（交付前仅 `review-final.staging`；预检时两者均不存在） |
| Profile | `learning.yaml`，`profile_version: 1`；`generation.mode: markdown-only`；`publishing.enabled: false`；`resources.roots` 含 `t09-content/docs/course-v2/l01/internal/integration/cmd` |
| 进度权威 / 适配器 | `t09-progress/STATUS.md`、`t09-progress/manifest.json`；`mar-status-manifest`；正式 `STATUS.md` 与 `docs/course-v2/manifest.json` 未修改 |
| 项目 main | `991ffbd383e876bbf8b20b4c5ea557273fc9c3b2` |
| R0 工程基线 | Gate A `78be98ad43752c007767bf1e66d4d8bd3e09ab59` |
| 固定 Toolkit | `0.0.0-test.9`，commit `5d39e5fb2d6f7926e4de7a719bf34612e3ecfaa8`，package SHA-256 `fabd257a63169838599b587f528ef49ee7bf8e5d1b33d6407a15175459627dd4` |
| 运行环境 | Node `v26.8.1`；Linux x64；离线，无网络/GitHub/API/远端 git 调用 |
| 规范版本 | `spec/review-report-v1.md`（R2 / T06）；`spec/lesson-source-v1.md` v1.0；Source v1 Schema `1.0` |
| 候选生命周期 | metadata `status: "draft"`；未附加 `review`；不代表 Reviewed/Content Ready/Published |

### 1.2 独立性、审查者/模型/渲染器与时间

- 实际独立 reviewer：`deepseek/deepseek-flash`。
- 独立上下文调用标识：`ReviewL01Final` / T09（与作者/编辑上下文分离；未读取或采用任何先前审查结论作为证据）。
- 实际渲染器：**无**。本次按 Markdown 源文本审查，没有执行 HTML/Markdown 渲染器、浏览器、Playwright 或课件脚本；因此不存在可记录的页面渲染器版本。最终页面折叠、答案隐藏、布局、键盘、移动端与可访问性仍是未验证项，不能由本报告冒充通过。
- 实际 UTC 审查时间：`2026-12-09T09:21:27Z`。

### 1.3 校验与预检

| 命令 / 操作 | 结果 |
| --- | --- |
| `cd /tmp/toolkit-t09.xaG5Mb/project && node --input-type=module -e 'import { pathToFileURL } from "node:url"; const { loadProjectProfile } = await import(pathToFileURL(process.argv[1]).href); console.log(JSON.stringify(await loadProjectProfile(process.argv[2])));' .learning-toolkit/src/profile.js /tmp/toolkit-t09.xaG5Mb/project` | 退出 0；返回解析后的 Profile（root、project、documents、progress、content、resources、generation、validation、publishing、extensions） |
| `cd /tmp/toolkit-t09.xaG5Mb/project && node .learning-toolkit/bin/learning-toolkit.mjs` | 退出 2；`CLI_USAGE`，提示只接受 `validate` / `install` / `verify`；不是模块/导入失败 |
| `cd /tmp/toolkit-t09.xaG5Mb/project && node .learning-toolkit/bin/learning-toolkit.mjs validate --profile /tmp/toolkit-t09.xaG5Mb/project --lesson /tmp/toolkit-t09.xaG5Mb/project/t09-content/L01/lesson-source.json --format json` | 退出 0；`{"diagnostics":[]}`。结构通过不等于教学质量通过 |
| `references/reviewing.md` 的 Source v1 完整摘要命令，参数 `<toolkit>=/tmp/toolkit-t09.xaG5Mb/project/.learning-toolkit`、`<project>=/tmp/toolkit-t09.xaG5Mb/project`、`<metadata>=/tmp/toolkit-t09.xaG5Mb/project/t09-content/L01/lesson-source.json` | 退出 0；输出下方摘要；读取后重算逐字节一致 |
| `find t09-content -type f` 清单 | 3 个文件：`content.md` 47645 bytes、`lesson-source.json` 4831 bytes、`sources.json` 13747 bytes；读取前后清单一致 |
| `git diff --stat 78be98… 991ffbd… -- go.mod cmd internal integration` | 空输出、退出 0；工作树 Go 路径与 Gate A 基线一致 |
| `git cat-file -e` 全部声明来源路径/修订 | 全部存在；`git show` 读取固定对象，不从移动后的工作树拼贴 |
| `sha256sum docs/course-v2/l01/r0-source-excerpts.txt` | `b3aea34318497f02592e4215add618c0a5302186008a0e4e74a7997c7d339bd6`，与正文和资源声明一致 |

### 1.4 Source v1 完整候选摘要

规范化元数据时移除 `status` 与 `review`；正文、来源和资源使用原始字节，不做 Unicode 或行尾归一化。

| 字段 | SHA-256 |
| --- | --- |
| `metadata_sha256` | `7cc88223059a41004448222307a868e6dfdc736e784f300042c3524639c32a3c` |
| `body_sha256` | `1cd7e91b0f11418b4d3462ad8ee65360e3a12c89645868551274f3448d121161` |
| `sources_sha256` | `639ea22f670afbabfbf4b8a50d26851af5a5f87e8ce18e626b30874633f32354` |
| resource `r0-model-experiment` | `0304b6ca84223dacb7fcafdf4df502312e558ff5e804d211eb7f5d47bea3a487` |
| resource `r0-go-tests` | `d5b631fd992c16a853255306ab81bf4092928f40bffa928cbb32055a9c5766d1` |
| resource `r0-document-fixture` | `3ba4f79b5f043bad38458d8f73bcfe09d68c951a2bb34592f2b8a8246f7fe6eb` |
| resource `r0-source-attachment` | `b3aea34318497f02592e4215add618c0a5302186008a0e4e74a7997c7d339bd6` |

初始摘要已原样保存；完整读取候选后重算，与初始值逐字节一致；交付前再次重算候选并复查清单。本报告和 `review.json` 只绑定上述完整候选摘要。

### 1.5 实际读取的候选、Profile、来源与资源

- 候选：`content.md` 全文（526 行）、`lesson-source.json` 全文、`sources.json` 全文。
- Profile 文档：`AGENTS.md`；`STATUS.md`；`learning.yaml`；`docs/refactoring/03-Learning-System-V2-Plan.md`；`docs/course-v2/knowledge-map.json`；`TEACHING-GUIDE.md`；`DESIGN.md`；`docs/refactoring/02-Runtime-Architecture-V2-Plan.md`；`docs/refactoring/04-Refactoring-Roadmap.md`；`docs/course-v2/pipeline.md`；`docs/architecture/stages/R0.md`；`docs/architecture/stages/R0-Acceptance.md`；`docs/course-v2/R0-Gate-B.md`；`docs/course-v2/manifest.json`；`t09-progress/STATUS.md`；`t09-progress/manifest.json`；`t09-extensions/mar.schema.json`。
- 工作区实际读取：`docs/samples/l01/REVIEW.md` 全文；`docs/course-v2/l02-candidate/REVIEW.md` 全文；`docs/course-v2/l01/lesson.js` 全文；`docs/course-v2/l01/r0-source-excerpts.txt` 全文；`docs/course-v2/l01/index.html` 的控件、静态时序、命令与相关正文段落（非全部 649 行）。
- 固定 Go 对象（Gate A SHA `78be98…`）：`cmd/runtime/main.go`；`internal/document/document.go`；`internal/model/model.go`；`internal/model/scripted.go`；`internal/runtime/driver.go`；`internal/runtime/protocol.go`；`internal/runtime/errors.go`；`integration/runtime_test.go`；`integration/architecture_test.go`；`integration/cli_test.go`；`internal/runtime/protocol_test.go`。
- 声明的全部 29 个 source ID 均已读取到所声明路径/修订：`project-status`、`formal-manifest`、`agent-rules`、`learning-plan`、`knowledge-map`、`teaching-guide`、`design`、`roadmap`、`runtime-contract`、`teaching-pipeline`、`r0-spec`、`gate-a-record`、`l01-gate-b-record`、`l01-sample-review`、`l02-candidate-review`、`l01-html`、`l01-lesson-js`、`l01-attachment`、`go-main`、`go-document`、`go-model`、`go-scripted`、`go-driver`、`go-protocol`、`go-errors`、`go-integration-test`、`go-architecture-test`、`go-protocol-test`、`go-cli-test`。
- 候选声明资源：`r0-model-experiment`、`r0-go-tests`、`r0-document-fixture`、`r0-source-attachment` 全部读取并计算原始字节摘要。

## 2. 逐项证据

| criterion | outcome | evidence | location | severity | required_action |
| --- | --- | --- | --- | --- | --- |
| 目标与受众 | pass | 标题、类型、三个目标与 L01/R0 运行机制定位一致；读者前置为 Go 接口调用与 JSON；面向已有后端经验的读者，没有把目标写成实现清单 | `lesson-source.json` 的 `title/type/objectives/prerequisites`；`content.md` L1–7、L30–34；Learning Plan §4.1、§6 | informational | none |
| 前置与知识连续性 | pass | `prerequisites` 为空，L01 是首个正式编号；K0/K1/K3 为本课目标，K2/K5/K7 明确标为 R0 入门或后续阶段规划；没有把 L02–L06 的内容当作已发布前置 | `lesson-source.json` `prerequisites/extensions.mar`；`content.md` L20–29、L36–39；Learning Plan §4.1；`knowledge-map.json` | informational | none |
| 核心机制与因果链 | pass | 同一安全规范问题贯穿单次调用、固定工作流与 Runtime；解释 Driver 执行权、两轮请求、完整消息组接纳、预算/取消/失败边界及后续 R1 压力；工程设计在源码摘录之前展开 | `content.md` L41–126、L321–435；R0 规格 §1–6；R0 Gate A 行为证据 | informational | none |
| 发布工具 schema 与执行校验分离 | pass | `document.Parameters` 只作为模型可见能力定义发布；`newRequest` 每轮携带同一 `ToolDefinition`；Driver 不用通用 JSON Schema 校验，而由 `validateResponse` 检查角色/finish/工具名，由 `documentID` 严格检查唯一 `document_id`；可见性不等于执行权 | `content.md` L61–73；`internal/document/document.go` L9–14；`internal/runtime/protocol.go` L14–35、L48–83、L94–102；`internal/runtime/driver.go` L91–118 | informational | none |
| X02 首提案与重复 ID 计数 | pass | `TestR0X02_InvalidProposal` 的 `assertInvalidResponse` 断言 `ErrProtocol`、1 次模型、0 次工具、1 条已接纳历史，读取回调会直接失败；`TestR0X02_DuplicateID` 断言第二轮 `protocol`、2/1、历史 3，首组保留且不再读取；正文表格和状态表与测试一致 | `content.md` L315–316、L367–380；`integration/runtime_test.go` L120–185；R0 Gate A 的 R0-X02 记录 | informational | none |
| baseline 与 changed fixture 生产者 | pass | 基线正文来自 `document.SecurityText`；替换正文来自 `TestR0X01A_ReadDocument` 的 `changed` 子测试 reader 覆盖，并非生产 `document.Read` 的返回；“资源映射”把基线归 `r0-document-fixture`、替换归 `r0-go-tests` | `content.md` L141–147、L180、L437–447；`internal/document/document.go` L9–14；`integration/runtime_test.go` L54–99；`docs/course-v2/l01/index.html` L175–176 | informational | none |
| 状态、尝试与提交顺序 | pass | `ToolAttempts++` 在读取调用前；提案/结果组只在结果字节、UTF-8、下一请求字节和上下文检查后同时写回 `History` 并登记 `seen`；合法 final 在上下文检查后追加并设置 `Final`；状态表与 `Driver.Run` 逐项一致 | `content.md` L112–126、L363–413；`internal/runtime/driver.go` L95–140；`integration/runtime_test.go` L39–50、L187–218、L220–264 | informational | none |
| 回放重置、无 Go/无 JS 边界 | pass | `lesson.js` 的 `reset` 清空 `run/prediction/position` 与四项预测，但保留当前条件；场景切换恢复预设额度/工具名/基线 fixture 后再 reset；`back` 只改快照位置；正文明确未执行 JavaScript/浏览器并给出无 JS 静态路径；模拟范围与未覆盖项列出 | `content.md` L130、L150–160、L203–239、L260–270；`docs/course-v2/l01/lesson.js` L190–225；`docs/course-v2/l01/index.html` L105、L170–188 | informational | none |
| 源码对象、调用与状态 | pass | 关键对象表的行号与 Gate A 对象逐项核对：`main.run` L22–39、`document` 常量 L9–14/Read L16–24、`model` 角色/Finish L9–23、类型 L25–58、`Scripted.Generate` L16–42、`Limits` L13–45、`Run` L47–142、`protocol` 各函数行号；包依赖方向与唯一 `Generate` 架构测试一致 | `content.md` L279–319；`cmd/runtime/main.go` L22–39；`internal/document/document.go` L9–24；`internal/model/model.go` L9–58；`internal/model/scripted.go` L16–42；`internal/runtime/driver.go` L13–142；`internal/runtime/protocol.go` L14–103；`integration/architecture_test.go` L14–64 | informational | none |
| 版本与一手来源 | pass | 正文、元数据与链接均固定 main `991ffbd…` 或 Gate A `78be98…`；所有声明路径/修订存在；附件字节与 SHA-256 一致；原 L01 页面、样板 REVIEW、Gate A/B 记录与固定 Go 源码均被实际读取，未联网 | `sources.json` 全部 29 项；`content.md` L275–292、L437–459；`git cat-file -e` 与 `git show` 只读检查；`r0-source-excerpts.txt` SHA-256 | informational | none |
| 图文一致 | pass | Mermaid 时序的“user + 固定工具定义 → tool_call c1 → 校验 → Read → 候选结果 → 成组接纳 → 第二请求 → final”与文字替代、`lesson.js` 的 `trace` 帧及 `Driver.Run` 的正常路径一致；没有把规划模块画成 R0 已实现 | `content.md` L75–110；`docs/course-v2/l01/lesson.js` L30–80；`internal/runtime/driver.go` L47–141 | informational | none |
| 实验参数、步骤、观察与反馈 | pass | 四组预设、32 组合数学（2×2×4×2）、A/B/C/D 静态轨迹、四项预测反馈字符串及预算四组合均能从 `lesson.js` 与 Go 测试核对；错误反馈解释停止规则；模拟明确不覆盖参数解析、重复 ID、工具额度耗尽、取消、字节/读失败、并发与 CLI | `content.md` L132–260、L493–501；`docs/course-v2/l01/lesson.js` L30–160、L196–238；`integration/runtime_test.go` L187–218；`docs/samples/l01/REVIEW.md` | informational | none |
| 先预测且提示不预告正确结果 | required | “四组原始预设”表的 `固定条件` 在预测之前写出 C“未知工具名”和 D“首次模型调用已耗尽模型额度”；紧随其后的“假设”又写出“合法提案若没有下一轮模型额度，读取在出发前停止”。这三处直接预告 C 的 `protocol` 与 D 的 `budget`，削弱了四项预测。原页面只暴露 C 的工具名 `other`、D 的最多 1 次模型调用，结果位于预测之后的 `<details>` | `content.md` L134–139、L150–152；`docs/course-v2/l01/index.html` L172（输入条件）与 L188（预测后的结果） | required | 把 C/D 的“固定条件”改为输入值（如“工具名 `other`”“模型额度 1/最多一次模型调用”），删除或后移带结论的“假设”；保留预测提示、轨迹与反馈。修改后计算新完整摘要并重新独立审查 |
| 证据分类与实测边界 | pass | 浏览器模型标为 `simulation` 且注明本轮未运行；Go 测试标为 `test-read` 且注明未执行；样板 REVIEW 与 Gate A 记录标为历史记录、不是本轮执行；本 Draft 标为 `pending`；`resources` 的 `run_level`/`classification` 与正文一致；没有把模拟或归档写成 executed | `content.md` L260–270；`lesson-source.json` 资源 `run_level/classification`；`sources.json` 的 `verification`；`docs/samples/l01/REVIEW.md`；`docs/architecture/stages/R0-Acceptance.md` | informational | none |
| 理解验收能否识别错误模型 | pass | 四个问题覆盖因果复述、两轮推演、职责归属、读取失败时尝试与接纳分离、固定工作流简化及第二工具设计压力；参考答案要求用角色/消息/计数/停止点解释；含无代码题，能区分“读取已尝试”与“结果已接纳”的错误模型 | `content.md` L507–526；Learning Plan §8 | informational | none |
| 项目专用 MAR/Profile 契约 | pass | `extensions.mar` 满足 `t09-extensions/mar.schema.json`：`knowledge_nodes` 非空、`stage` 为 `R0`、`capability_status` 为 `tested`；`tested` 对应 Gate A 已验收 R0 能力，不是本 Draft 本地执行；`status: draft` 未进入正式 manifest 或进度 | `lesson-source.json` `extensions.mar`；`t09-extensions/mar.schema.json`；`STATUS.md`；`docs/course-v2/manifest.json`；`R0-Acceptance.md` | informational | none |
| Markdown Source v1 结构 | pass | 安装的 validate 退出 0、`diagnostics:[]`；六个 section 锚点/标题与 `sections` 一一对应；仅使用允许的 `<a id>` 原始 HTML；正文/来源/资源为 UTF-8 JSON 与 Markdown；资源 ID、来源 ID 与 Profile 资源根有效 | `lesson-source.json`；`content.md` L9–10、L41–42、L127–128、L272–273、L461–462、L506–507；`spec/lesson-source-v1.md`；validate 命令 | informational | none |
| 发布、进度隔离与来源诚实 | pass | 候选位于 `t09-content`，没有写入正式课程入口、manifest 或 STATUS；正式 L01 v1.0 仍 Published，L02–L06 仍未发布；`t09-progress/STATUS.md` 明确是隔离 Draft 视图；L02 记录与 STATUS 一致；正文不把 Draft 冒充发布或掌握 | `content.md` L1–7、L36–39；`t09-progress/STATUS.md`；`t09-progress/manifest.json`；`docs/course-v2/manifest.json`；`docs/course-v2/l02-candidate/REVIEW.md` | informational | none |
| 原 L01、Go 测试与附件一致性 | pass | 四组预设/控件/两份 fixture、`direct answer`、32 组合探针、R0-X01A/B/X02/X03 断言、附件摘录与 SHA-256、原始 worktree/测试/CLI 命令均与固定来源一致；正文行链接与附件逐字核对 | `docs/course-v2/l01/lesson.js`；`docs/course-v2/l01/index.html` L105–188、L603–618；`docs/course-v2/l01/r0-source-excerpts.txt`；`integration/runtime_test.go`；`content.md` L132–260、L437–459 | informational | none |
| Markdown 折叠、答案可见与页面渲染 | unverified | Markdown 源没有 `<details>` 折叠；参考答案在源文本中可见；项目规范要求源码/答案默认折叠、桌面/390px/键盘/无 JS/离线验证。当前没有 Markdown 渲染器或 HTML 页面可测，不能据此判为通过或失败 | `content.md` L521–526；`DESIGN.md` §5；`TEACHING-GUIDE.md` 的可重复质量门禁；`spec/lesson-source-v1.md` 不允许任意 HTML | informational | 渲染器/正式页存在后，验证源码与答案默认折叠、390px、键盘、无 JS、离线与可访问性；发布门禁保持未满足 |
| 浏览器、键盘、离线与可访问性 | unverified | 本次没有启动浏览器、Playwright、axe 或本地服务；没有 1440/390px、键盘、无 JS、离线、复制/下载或实体读屏结果；这些不是 Markdown 源本次可完成的事实 | 任务范围；`docs/course-v2/pipeline.md` 的页面与资源门禁；`TEACHING-GUIDE.md` Gate B | informational | 发布前按规定执行浏览器/离线/键盘/可访问性检查并记录工具、命令、结果与缺口 |
| 本地 Go、CLI、lesson.js 执行 | unverified | 没有运行 `go test`、`-race`、`vet`、`build`、CLI 或 `lesson.js`；候选本身明确标为 `test-read`/`simulation`，没有把历史 Gate A 或样板 REVIEW 记录写成本轮执行；因此不构成“模拟冒充实测” | `content.md` L260–270；`R0-Acceptance.md`；`docs/samples/l01/REVIEW.md` | informational | 若发布要求本轮 executed 证据，按固定 SHA 运行相关 Go/CLI 与浏览器回放，并记录环境、命令、结果、时间；不得用历史记录替代 |
| 结构校验记录 | suggestion | “本 Draft 只做 Markdown 转写与结构校验”没有给出校验命令、Toolkit/Node 版本、退出码或时间；本次 reviewer 独立运行 validate 退出 0，但候选自身没有可审计的 executed 记录 | `content.md` L268；validate 实际命令见 1.3 | advisory | 在正文记录实际 validate 命令/版本/退出码，或删去未记录的“结构校验”措辞 |
| `非法响应` 的协议/预算措辞 | suggestion | L116 写“非法响应返回 `protocol`”，但 `validateResponse` 对响应超限返回 `budget`，仅形态/角色/finish/工具名等违规返回 `protocol`；后文状态表 L373 已写“`protocol` 或 `budget`”，两处可更一致 | `content.md` L116、L373；`internal/runtime/protocol.go` L48–66 | advisory | 改为“形态/角色等违规返回 protocol；响应超限返回 budget”，与状态表一致 |
| 工具额度“最多读取 1 次”措辞 | suggestion | L69 在“工具额度”行写 `DefaultLimits()` 默认 2，随后“本课模拟固定为 2，最多读取 1 次”。R0 的 `MaxToolCalls` 是 2，`TestR0X03_CallBudgets/bounded_repeated_calls` 实际启动两次读取；该句只对四组浏览器预设成立，易与 R0 工具预算混淆 | `content.md` L69、L493–501；`internal/runtime/driver.go` L13–27；`integration/runtime_test.go` L187–218 | advisory | 明确区分“R0 `MaxToolCalls=2`”与“浏览器四组预设各读取一次”，或删去“最多读取 1 次”的歧义表述 |

## 3. 实际执行与未验证事项

### 3.1 Actually run

| 操作 / 命令 | 环境与时间 | 退出码 / 实际结果 |
| --- | --- | --- |
| Profile 只读加载（见 1.3 第一行） | Node v26.8.1，Linux x64，离线；2026-12-09 | 0；返回解析后 Profile |
| `learning-toolkit.mjs` 无子命令 | 同上 | 2；`CLI_USAGE` |
| `validate --profile … --lesson … --format json` | 同上 | 0；`{"diagnostics":[]}` |
| Source v1 摘要（规范化元数据 + 原始正文/来源/资源） | 同上 | 0；初值与读取后重算逐字节一致 |
| `find t09-content -type f` 清单前后比较 | 同上 | 3 个文件，前后一致 |
| `git show` / `git cat-file -e` 固定对象与来源路径 | 本地 `.git`，无远端 | 全部对象/路径存在；行号与正文引用一致 |
| `git diff --stat 78be98… 991ffbd… -- go.mod cmd internal integration` | 本地 `.git` | 空；Go 工作树与 Gate A 基线一致 |
| `sha256sum` 原附件 | 本地 | `b3aea343…7d339bd6`，与正文一致 |
| `git status --porcelain` / 候选清单复查 | 本地 | 未写入候选；见 §5 的交付复查 |
| `date -u` / `node --version` / `install.json` / `verify.json` | 本地 | `2026-12-09T09:21:27Z`；Node v26.8.1；Toolkit 0.0.0-test.9 |

未执行：`go test`、`go test -race`、`go vet`、`go build`、CLI 运行、`lesson.js`、浏览器/Playwright、axe、静态课程结构检查、`course_map.py`、任何网络/GitHub 查询或安装脚本。课程代码和候选引用命令均未运行。

### 3.2 Unverified（附原因、影响与下一步）

1. **Go 行为**：R0-X01A/B、X02、X03–X07 的测试、race、vet、build 与 CLI 未执行。原因：本次是 Markdown 源独立审查，任务范围内不运行课程代码；候选标为 `test-read`，历史 Gate A 记录仅作来源。影响：本报告只能确认测试源码/断言与正文一致，不能声称本轮通过。下一步：发布前按固定 Gate A SHA 运行并记录环境、命令、结果。
2. **浏览器回放**：`lesson.js`、原 L01 HTML、Markdown 渲染器、桌面/390px、键盘、无 JS、离线、复制/下载、axe/实体读屏均未执行。原因：没有渲染器/浏览器执行；候选明确是 Markdown 源。影响：折叠、答案默认隐藏、布局与可访问性未验证，不能作为发布通过证据。下一步：渲染器存在后按 TEACHING-GUIDE/DESIGN 实测并记录。
3. **课程结构检查器**：`python3 scripts/check-course-structure.py`、`python3 -m unittest discover -s scripts …`、`python3 docs/course-v2/course_map.py check` 未运行。原因：这些检查针对正式 HTML 课程目录、manifest/入口/摘录与折叠结构；本候选是 `t09-content` 下的 Markdown Draft，未加入正式课程。影响：不能把正式页面/发布一致性视为已验证。下一步：发布映射到正式课程时在相应根运行并回读。
4. **外部来源**：未联网访问 GitHub/远端；只读取本地固定对象和工作区。原因：任务要求离线。影响：不验证远端仓库在审查时的实时状态；只验证声明的本地修订/字节。下一步：发布前如需远端证据，按授权联网复核。

这些未验证项没有被写成通过或失败；其中没有任何一项被用来抵消 §2 的 required finding。

## 4. 总体结论

**changes-required**。

- 没有 `blocker`：核心机制、工具定义/执行分离、X02 首提案与重复 ID 计数、baseline/changed fixture 生产者、状态/尝试/提交顺序、版本与固定来源、图文一致、理解验收及项目专用契约均有源码/原始资源证据支持；核心来源可访问。
- 有一个 `required`：实验在预测前通过“四组原始预设”的 C/D 固定条件和“假设”预告了 `protocol`/`budget` 结果，违反“先预测且提示不预告正确结果”的实验契约（见 §2 对应行）。
- 建议项（advisory）不抵消 required：结构校验记录、`非法响应` 的 protocol/budget 措辞、工具额度“最多读取 1 次”的歧义，可在同一次修复中顺带处理。
- 未验证项（浏览器/渲染/Go/结构检查）不构成本报告通过；发布/Content Ready 仍需项目最终门禁与独立发布授权。

validate 退出 0 只说明结构与路径检查通过，不构成教学质量、浏览器行为或本地执行通过。

## 5. 失效、复审与交付边界

- 本报告只适用于 §1.4 的完整候选摘要和 `review.json` 中的 `report_sha256`。元数据除 `status`/`review` 外任一字段、正文、来源或任一声明资源变化都会使旧摘要失效；必须计算新摘要并重新独立审查，不能复制旧 pass 或只改文字保留原结论。
- 本报告没有修改候选、没有设置 `reviewed`/`content-ready`、没有更新课程进度、入口、manifest、STATUS 或发布记录；没有运行课程代码或写入项目文件。
- 交付前已复查候选完整摘要、候选文件清单和 staging 内容；`review.md` 与 `review.json` 作为同一目录重命名后的成对产物交付。`review.json` 的 `report_sha256` 绑定本文件原始字节，`candidate` 绑定完整摘要；报告/记录任何变化都需要新的实际 UTC 审查时间。
