# L01 独立审查报告 · 模型不会读文档，Agent 为什么能回答？

## 1. 身份与绑定

### 1.1 目标、版本与审查身份

| 项目 | 值 |
| --- | --- |
| 目标 | `(project, id) = (mini-agent-runtime, L01)`，运行机制型，R0 |
| 候选路径 | `/tmp/toolkit-t09.xaG5Mb/project/t09-content/L01`，元数据 `lesson-source.json` |
| 项目根 | `/tmp/toolkit-t09.xaG5Mb/project` |
| 固定 main | `991ffbd383e876bbf8b20b4c5ea557273fc9c3b2` |
| R0 Gate A 固定 SHA | `78be98ad43752c007767bf1e66d4d8bd3e09ab59` |
| Profile | `learning.yaml`，`profile_version: 1`；`content.metadata: lesson-source.json`；`generation.mode: markdown-only`；`progress.authority: t09-progress/STATUS.md`（shadow）；正式发布事实仍以根 `STATUS.md` 与 `docs/course-v2/manifest.json` 为准 |
| 固定 Toolkit | `0.0.0-test.9`，commit `5d39e5fb2d6f7926e4de7a719bf34612e3ecfaa8`，package SHA-256 `fabd257a63169838599b587f528ef49ee7bf8e5d1b33d6407a15175459627dd4` |
| Reviewer / 模型 | `deepseek/deepseek-flash:high` |
| 独立上下文 | 调用方明确确认为 fresh reviewer context，独立于作者；未使用作者输出摘要作为证据 |
| 审查 UTC | `2026-12-09T09:11:37Z` |
| 环境 | Node `v26.8.1`；Linux `6.18.58.1-microsoft-standard-WSL2` x86_64 |
| 规范 | 安装版 `skills/lesson-review/SKILL.md`、`references/reviewing.md`、`spec/review-report-v1.md`、`spec/lesson-source-v1.md`、`schemas/review.schema.json`、`schemas/lesson-source.schema.json`、`schemas/sources.schema.json` |

### 1.2 完整候选摘要（Source v1）

初始摘要在任何元数据派生正文读取之前计算并保存；完成正文、来源、全部资源与核心源码核对后立即重算，随后又在报告 staging 后重算：三次结果逐字段相等。

```json
{
  "metadata_sha256": "6e4a297f74eea266d4f70d00f7583a9ca667465a29ed3d2ea163165739c40b71",
  "body_sha256": "5f05b67753bd182168bf105170a945297df9ee4ca93a81e71cda3f9e8bdb3989",
  "sources_sha256": "639ea22f670afbabfbf4b8a50d26851af5a5f87e8ce18e626b30874633f32354",
  "resources": {
    "r0-model-experiment": "0304b6ca84223dacb7fcafdf4df502312e558ff5e804d211eb7f5d47bea3a487",
    "r0-go-tests": "d5b631fd992c16a853255306ab81bf4092928f40bffa928cbb32055a9c5766d1",
    "r0-document-fixture": "3ba4f79b5f043bad38458d8f73bcfe09d68c951a2bb34592f2b8a8246f7fe6eb",
    "r0-source-attachment": "b3aea34318497f02592e4215add618c0a5302186008a0e4e74a7997c7d339bd6",
    "l01-original-page": "7279b7c8ba44bdc00d45707cea09fe5faea37106fa19fd885259d8d87775a946"
  }
}
```

候选目录初始与复审 inventory 均为且仅为 `content.md`、`lesson-source.json`、`sources.json`；三文件 SHA-256 分别为 `5f05b677…3989`、`575a2a0d…6205`、`639ea22f…2354`，前后一致。

### 1.3 实际读取的候选、Profile、来源与资源

**候选文件：** `lesson-source.json`、`content.md`（526 行，完整）、`sources.json`（29 个来源条目，完整）。

**声明资源（全部本地读取/核对）：**

- `docs/course-v2/l01/lesson.js`（原始 L01 确定性回放，完整读取）
- `integration/runtime_test.go`（固定 SHA，完整读取）
- `internal/document/document.go`（固定 SHA，完整读取）
- `docs/course-v2/l01/r0-source-excerpts.txt`（完整读取，SHA-256 `b3aea343…39bd6`，与 `git show 991ffbd:…` 及本地文件一致）
- `docs/course-v2/l01/index.html`（原始 L01 页面；读取结构、实验控件、静态时序、实践、理解验收及源码嵌入区；SHA-256 `7279b7c8…a946`）

**Profile 文档（全部读取）：** `AGENTS.md`、`STATUS.md`、`TEACHING-GUIDE.md`、`DESIGN.md`、`docs/refactoring/03-Learning-System-V2-Plan.md`、`docs/refactoring/02-Runtime-Architecture-V2-Plan.md`、`docs/refactoring/04-Refactoring-Roadmap.md`、`docs/course-v2/pipeline.md`、`docs/course-v2/knowledge-map.json`、`docs/course-v2/manifest.json`、`docs/architecture/stages/R0.md`、`docs/architecture/stages/R0-Acceptance.md`、`docs/course-v2/R0-Gate-B.md`、`t09-progress/STATUS.md`、`t09-progress/manifest.json`、`t09-extensions/mar.schema.json`。

**来源清单：** 29 项全部在 `sources.json` 声明的 revision/path 上存在（`git cat-file -e` 全部 OK）；包括 Profile 文档、R0 规范/Gate A/Gate B、L01 原页/JS/附件、L01 样板 REVIEW、L02 候选 REVIEW，以及 `78be98ad…` 的 `cmd/runtime/main.go`、`internal/document/document.go`、`internal/model/model.go`、`internal/model/scripted.go`、`internal/runtime/driver.go`、`internal/runtime/protocol.go`、`internal/runtime/errors.go`、`integration/runtime_test.go`、`integration/architecture_test.go`、`internal/runtime/protocol_test.go`、`integration/cli_test.go`。未联网；URL 可用性未由网络验证。

### 1.4 预检与 validate 顺序

1. Profile 只读 API：`node --input-type=module -e 'import { pathToFileURL } from "node:url"; const { loadProjectProfile } = await import(pathToFileURL(process.argv[1]).href); console.log(JSON.stringify(await loadProjectProfile(process.argv[2])));' .learning-toolkit/src/profile.js .`
   结果：退出 0，返回 `project: mini-agent-runtime`、`profile_version: 1` 及完整 Profile；无诊断。
2. CLI 加载：`node .learning-toolkit/bin/learning-toolkit.mjs`
   结果：退出 2，`CLI_USAGE`（预期用法错误，不是模块缺失）。
3. 校验（在读取任何元数据派生正文/资源前）：
   `node .learning-toolkit/bin/learning-toolkit.mjs validate --profile . --lesson t09-content/L01/lesson-source.json --format json`
   结果：退出 0，`{"diagnostics":[]}`。
4. 结构通过不等于教学质量通过；后续事实核对均独立进行。

## 2. 逐项证据

| criterion | outcome | evidence | location | severity | required_action |
| --- | --- | --- | --- | --- | --- |
| 目标、受众、范围与前置 | pass | 元数据标题/类型/目标与 L01 一致；正文标注 35–45 分钟、Go/JSON 阅读前置、候选 Draft；R0 canonical scope 与 R0 规格 §2 一致；`prerequisites: []` 符合 Learning Plan §4.1 的 L01“—（Go/JSON 阅读基础）”。 | `lesson-source.json` L2–L40；`content.md` L3–L5、L18；`docs/refactoring/03-Learning-System-V2-Plan.md` §4.1；`docs/architecture/stages/R0.md` §2 | informational | none |
| 知识连续性与 L02/Day34 排除 | pass | K0/K1/K3 与 L01 映射一致；L39 明确 L02 仍是候选、未发布；全文无 Day34、旧日序、L02 正文或 L03–L06 内容；L02 REVIEW 自述候选未发布。 | `lesson-source.json` L145–L155；`content.md` L22–L31、L39；`docs/course-v2/l02-candidate/REVIEW.md` L1–L7；`sources.json` L146 | informational | none |
| 核心机制：三方案、Driver 唯一执行点、两轮请求与接纳时机 | pass | L44–L62 三方案对照；L64–L77 Driver 控制；L79–L97 时序与文字替代；L99–L125 两轮输入、接纳与失败边界；与 `driver.Run` L62–L140、`validateResponse` L48–83、`documentID` L14–35 相符（`document.Parameters` 的职责另见必需项）。 | `content.md` L44–L125；`driver.go` L47–142；`protocol.go` L14–103 | informational | none |
| 源码对象职责/调用：`document.Parameters` 是否参与提案校验 | required | L73 声称 Driver 用 `document.ToolName`、`document.SecurityID` 与 `document.Parameters` 校验提案；L283 又称 Runtime 在校验时使用 document 的参数约束。固定 SHA 的 `documentID` 只读取字面 `document_id` 并与 `document.SecurityID` 比较，不解析 `document.Parameters`。`document.Parameters` 仅在 `newRequest` L100 作为 ToolDefinition 发送给模型；`validateResponse` 校验工具名 `document.ToolName`，`driver.Run` L104–L113 调用 `documentID`。Runtime Plan §5.1 明确“不把可见 definition 当完整运行时校验”。 | `content.md` L73、L283；`protocol.go` L14–35、L48–83、L94–103；`driver.go` L72–113；`docs/refactoring/02-Runtime-Architecture-V2-Plan.md` §5.1 | required | 改写 L73/L283：Driver 用 `document.ToolName` 校验工具名，用 `document.SecurityID`/`documentID` 严格校验文档 ID；`document.Parameters` 只是随请求发送给模型的参数形状，不是运行时提案校验器。不要声称 Parameters 参与校验。 |
| 工程问题→约束→实现→正常/异常→取舍→证据链 | pass | L44–L62 方案取舍；L64–L77 控制权；L99–L125 正常/失败；L186–L201 校验顺序；L330–L434 状态表与控制流；L436–L459 取消/字节/依赖；L461–L503 实践。 | `content.md` L44–L62、L99–L125、L186–L201、L330–L459 | informational | none |
| 校验顺序、计数与接纳时机（尝试 vs 已接纳） | pass | L186–L201 的顺序与 `driver.Run` L62–L140 对齐；L228–L233 的计数/历史表与 `ToolAttempts++` L118、history 写回 L132–140 对齐；L354–L373 状态表与 X03/X05 断言一致；`no_next_model` 1/0/1 与 `runtime_test.go` L193 一致。 | `content.md` L186–L201、L228–L233、L354–L373；`driver.go` L62–140；`runtime_test.go` L187–218 | informational | none |
| 版本、固定 SHA 与一手来源 | pass | 正文 L7/L277–L278 固定 78be；29 个来源在声明 revision/path 全部存在；资源摘要与本地字节一致；附件 b3aea343…39bd6 与 `git show 991ffbd:…` 及本地一致；L01 页面 7279b7c8…a946 与 L02 REVIEW 记录的 L01 哈希一致。 | `sources.json`；`content.md` L7、L277–L278、L440–L448；`lesson-source.json` resources；固定 Git 对象 78be/991ffbd | informational | none |
| 图文一致（Mermaid 时序 vs 正文） | pass | L79–L95 的参与者、方向、两次 Generate、读取、成组接纳与 L97 文字替代及 `driver.Run` 顺序一致；未声称渲染或执行 Mermaid。 | `content.md` L79–L97 | informational | none |
| 实验契约：假设/预测、参数、步骤、观察、解释 | pass | L128–L184 四组预设、参数空间、预测项与 32 组合表；L203–L258 无 JS 轨迹；L260–L270 观察/证据分层与限制；metadata experiment 参数/scenarios/expected_observations/run_level/version 完整；原 `lesson.js` 分支顺序与表值一致。 | `content.md` L128–L270；`lesson-source.json` L55–L88；`docs/course-v2/l01/lesson.js` L23–L121；`docs/samples/l01/REVIEW.md` 的 32 组合探针段 | informational | none |
| 证据分类与实测边界（simulation/source-confirmed/test-read/pending） | pass | L260–L270 明确 simulation、source-confirmed 历史、test-read、pending；L39 说明记录不等于本 Draft 执行；metadata `r0-model-experiment` 为 simulation-only，`r0-go-tests` 为 test-read，`r0-document-fixture` 为 source-confirmed；无 executed 声明。 | `content.md` L39、L260–L270；`lesson-source.json` L55–L120 | informational | none |
| 理解验收能否识别错误模型 | pass | L508–L518 四问覆盖因果复述、运行推演、职责归属、故障/迁移；L521–L526 答案区分未知工具、预算、无效正文、固定流程，且 L526 明确 R1a 不是 R0 已有能力。 | `content.md` L508–L526 | informational | none |
| 项目专用契约：运行机制型、K0/K1/K3、R0、Scenario、Markdown-only、无 R1+ 实现声明 | pass | `type=运行机制型`；extension 为 K0/K1/K3、stage R0；L18 范围；L29–L31 规划状态；L39/L526 明确 R1–R7 规划；L128–L270 仅 Markdown/无 JS；Scenario 为 X01A/X01B/X02/X03；validator 结构通过。 | `lesson-source.json` L2–L40、L145–L155；`content.md` L18、L29–L31、L39、L526；`sources.json` | informational | none |
| 元数据/来源/资源结构、路径安全与摘要覆盖 | pass | Profile 预检退出 0；validate 退出 0 且 diagnostics 为空；5 个 resources 均在 Profile roots 内且摘要覆盖；29 个 sources 在声明 revision/path 存在；候选 inventory 与摘要稳定。 | `lesson-source.json`；`sources.json`；安装版 validate 输出；候选哈希 | informational | none |
| 能力标签与 Draft 执行边界 | pass | extension 的 `capability_status: tested` 指 R0 Gate A 既有工程能力；L39、L267–L268 明确记录是历史证据、Draft 未重跑；未把本地 Draft 标成 executed。 | `lesson-source.json` L153；`content.md` L39、L267–L268 | informational | none |
| Markdown 可读性、章节锚点与唯一正文 | pass | 526 行六节，锚点紧邻完全匹配的 H2；无 Front Matter、MDX、脚本或非锚点 raw HTML；Mermaid/Go/sh 围栏只是内容；正文连续可读，答案未在正文外复制。 | `content.md` L9–L10、L41–L42、L127–L128、L272–L273、L461–L462、L506–L507；完整正文 | informational | none |
| R0-X02 测试断言摘要：重复 ID 是否零工具 | required | L315 将“重复 ID”与“断言 protocol 且零工具调用”合并。固定 SHA 的 `TestR0X02_InvalidProposal` L120–L174 对非法提案断言 protocol 1/0/1；但 `TestR0X02_DuplicateID` L176–L185 断言 protocol 2/1/3：第一个工具组已接纳，第二个提案才被拒绝。L354–L373 的状态表已正确写“重复 CallID 2/1，历史 3”。 | `content.md` L315 与 L354–L373；`runtime_test.go` L120–185 | required | 拆分/改写 L315：非法工具/角色/finish/ID/参数 → protocol 1/0/1；重复 ID → protocol 2/1/3、第一组已接纳。不要用“零工具调用”概括 X02 全部。 |
| 资源映射：document.go 是否包含两份 fixture 正文 | required | L445 将 `document.go`/`r0-document-fixture` 用途写成“两份 fixture 正文、工具名、文档 ID 与参数约束”；metadata L109 描述“两份 fixture 正文来源”。固定 SHA 的 `document.go` L9–L14 只有基线 `SecurityText`；`changed` 正文在 `runtime_test.go` L58–L59 的测试用例及 `index.html` 的 `changed-text`/`lesson.js` 读取路径中，不在 document.go。 | `content.md` L445；`lesson-source.json` L109；`document.go` L9–L24；`runtime_test.go` L52–L99；`index.html` 的 `changed-text`；`lesson.js` 的 `trace()` | required | 将 L445/L109 改为“基线正文、工具名、文档 ID、参数约束与 Read”；如需声明 changed fixture，指向 `runtime_test.go` 与 `index.html`（或 lesson.js 的读取），并补相应 source_ids。 |
| 无 JS 轨迹与“不模拟取消/参数解析”限制的一致性 | suggestion | L212/L224 写“取消检查通过”，L212 写“参数…检查通过”；L270 明确“不模拟取消”、固定文档 ID；`lesson.js` 的 `trace()` 没有取消/参数解析，只按工具名/额度分支。 | `content.md` L212、L224、L270；`lesson.js` `trace()` L36–L121 | advisory | 将轨迹中的这些步骤标注为真实 Driver 的语义，或改为“本模拟固定参数有效、未引入取消”，避免读者把模拟当成执行了参数/取消检查。 |
| 校验顺序对初始请求字节检查的完整性 | suggestion | L190–L193 的顺序表第 3 步只说构造请求并调用 Generate；`driver.Run` L69–L79 在 Generate 前还有 `len(input) > MaxRequestBytes` 和 `checkJSONSize(request)`，超限返回 budget。L436–L441 已覆盖该行为，故不是核心缺失。 | `content.md` L190–L193、L436–L441；`driver.go` L69–L79 | advisory | 在第 3 步补“并检查请求字节上限”，或在顺序表注明字节检查在 Generate 前。 |
| 配置切换的重置范围 | suggestion | L141 说“选择配置会重置额度和工具名”；`lesson.js` 的 scenario change 也把 fixture 重置为 actual。 | `content.md` L141；`lesson.js` scenario change handler | advisory | 改为“重置额度、工具名与 fixture”。 |
| 独立上下文、输出预检与不修改候选/发布状态 | pass | 调用方明确确认 fresh independent context；输出 `review-1` 与 `.staging` 在审查前均不存在；候选 `status: draft`、无 `review`；审查只读取候选/项目；报告只写 staging。 | 调用方绑定；`lesson-source.json` status；输出路径；候选 inventory | informational | none |

## 3. 总体结论

**outcome: `changes-required`**

没有 blocker，也没有使核心结论无法成立的核心未验证项。三项 `required` 必须修正：`document.Parameters` 被误述为提案校验器；X02 测试摘要把重复 ID 也概括为零工具调用；`document.go` 资源被误述为包含两份 fixture 正文。其余硬维度通过；三项 suggestion 不阻塞。

### 3.1 Findings（按严重度）

1. **required** — `content.md` L73/L283：`document.Parameters` 不参与提案校验；固定 SHA 的 `documentID` 只做字面 `document_id`/`document.SecurityID` 校验，`Parameters` 只在 `newRequest` 中作为 ToolDefinition 发送。修正后才能准确描述“可见定义不等于运行时校验”。
2. **required** — `content.md` L315：R0-X02 的重复 ID 子测试断言 2/1/3，不是零工具；非法提案子测试才是 1/0/1。需拆分表述。
3. **required** — `content.md` L445 与 `lesson-source.json` L109：`document.go` 只含基线 `SecurityText`；changed fixture 在 `runtime_test.go` 与 `index.html`/`lesson.js`。需修正资源映射并补足 source_ids（若继续声明 changed）。

### 3.2 Unverified（不写成通过或失败）

- **本地执行**：未运行 Go 测试、CLI、浏览器 JavaScript、32 组合探针或模型；候选也明确未执行。影响：无法独立复现运行时行为；本报告以固定 SHA 源码、测试源码、原附件/原页面与历史记录为依据。下一步：由获授权执行者在 78be 的隔离副本运行 `GOTOOLCHAIN=local GOPROXY=off go test -count=1 -v ./integration -run 'TestR0X(01A|01B|02|03)'` 及原 32 组合探针。
- **渲染与浏览器**：未渲染 Mermaid、未运行页面/键盘/390px/离屏/可访问性检查；本候选是 Markdown-only，无渲染器。影响：页面级视觉与交互未验证；下一步：若后续生成 HTML，按 TEACHING-GUIDE 与 DESIGN 执行浏览器、键盘、无 JS、离线和可访问性验收。
- **网络 URL**：未联网访问 GitHub；只用本地 Git 对象验证 29 个 source 的 revision/path 存在与内容。影响：远端 URL 当前可用性未验证；本地固定对象已核对。
- **项目 Python 门禁**：未运行 `scripts/check-course-structure.py` 或 `docs/course-v2/course_map.py`（审查授权禁止 Python/course 检查，且本候选不在正式课程目录）。影响：正式发布/入口/manifest 一致性未审；本报告只覆盖 Markdown 源包与独立教学质量。

## 4. Actually run

| 操作 | 结果 |
| --- | --- |
| Profile 只读 API（`loadProjectProfile`） | 退出 0；返回 `mini-agent-runtime`、`profile_version: 1` 与完整 Profile；无诊断。 |
| `node .learning-toolkit/bin/learning-toolkit.mjs` | 退出 2；`CLI_USAGE`，提示 validate/install/verify；符合预检预期。 |
| `node .learning-toolkit/bin/learning-toolkit.mjs validate --profile . --lesson t09-content/L01/lesson-source.json --format json` | 退出 0；`{"diagnostics":[]}`；在任何元数据派生正文/资源读取之前完成。 |
| Source v1 摘要 Node 单行命令（reviewing.md 提供的固定命令） | 退出 0；输出 1.2 的摘要；初始、正文读取后、报告 staging 后三次逐字段相等。 |
| `find` + `sha256sum` 候选 inventory | 3 个文件；SHA-256 与 1.2 一致；前后 inventory 相同。 |
| `git rev-parse HEAD`、`git cat-file -t 78be…`、`git diff --quiet 78be… -- cmd internal integration go.mod` | HEAD `991ffbd…`；78be 为 commit；工作树 Go 源码与 Gate A 无差异（退出 0）。 |
| `jq` 读取 `sources.json` + `git cat-file -e <revision>:<path>` 循环 | 29 个来源全部存在（OK），无 missing。 |
| `git show 78be…:<path> \| cat -n` 逐项核对正文行号链接 | `main.go` L22–39、`document.go` L9–14/L16–24、`model.go` L9–23/L25–58、`scripted.go` L16–42、`driver.go` L13–45/L47–142、`protocol.go` L14–35/L37–46/L48–83/L85–103、`errors.go` L9–27、`runtime_test.go` L52–99/L101–110/L120–185/L187–218/L220+、`cli_test.go` L16、`architecture_test.go` L14–64 均与固定 SHA 原文相符。 |
| `sha256sum` 附件与页面 | 附件 `b3aea343…39bd6`；页面 `7279b7c8…a946`；与资源摘要及 `git show 991ffbd` 附件一致。 |
| `grep`/`read`/`jq` 只读检查候选正文、元数据、来源、Profile 文档 | 无候选或项目写入；未执行候选引用的 Go/JS/浏览器/Mermaid 命令。 |

审查环境时间与版本见 1.1。没有把结构校验、历史记录或源码阅读写成执行。

## 5. 失效与复审

本报告只适用于 1.2 的完整候选摘要和 `review.json` 记录的 `report_sha256`。候选元数据除 `status/review` 外任何字段、正文、来源或任一资源变化都会使本报告失效；三项 required 修复后必须重新计算摘要并由新的独立 reviewer 复审受影响项，不得复制本报告的 pass 结论。审查者未修改候选、未提升 `status`、未更新进度/manifest/入口/发布状态，也未修复 findings。
