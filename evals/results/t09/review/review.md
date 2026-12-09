# L01 独立审查报告（Source v1）

## 1. 身份与绑定

| 项目 | 实际值 |
| --- | --- |
| 目标 `(project,id)` | `mini-agent-runtime` / `L01` |
| 候选路径 | `/tmp/toolkit-t09.xaG5Mb/project/t09-content/L01/lesson-source.json`；正文 `content.md`；来源 `sources.json` |
| 候选状态 | `draft`；未附加 `review`；未修改正式 STATUS、manifest、课程入口或 L01 v1.0 |
| Profile | 项目根 `/tmp/toolkit-t09.xaG5Mb/project`；`learning.yaml` profile_version 1；工程事实基线 `78be98ad43752c007767bf1e66d4d8bd3e09ab59`；文档快照 `991ffbd383e876bbf8b20b4c5ea557273fc9c3b2` |
| 固定 Toolkit | `.learning-toolkit/`，release `0.0.0-test.9`，commit `5d39e5fb2d6f7926e4de7a719bf34612e3ecfaa8`，package_sha256 `fabd257a63169838599b587f528ef49ee7bf8e5d1b33d6407a15175459627dd4` |
| 规范版本 | `lesson-source-v1.0`、`review-report-v1.0`、`sources.schema.json`、`review.schema.json`、`lesson-source.schema.json`、项目 `t09-extensions/mar.schema.json`、`.agents/skills/lesson-review/references/reviewing.md` |
| Reviewer | `ReviewL01PassGate`（独立 omp task agent；模型 `deepseek/deepseek-flash`） |
| 独立上下文 | 调用方在任务中明确声明本调用为与作者、编辑分离的新鲜上下文，且为离线只读审查；未由作者/编辑自审，未更换名称冒充独立 |
| 实际 UTC 审查时间 | `2026-12-09T09:29:10Z` |
| 环境 | Linux x86_64（WSL2，`6.18.58.1-microsoft-standard-WSL2`）；Node `v26.8.1`；无网络、无 Go 工具链执行、无浏览器执行 |
| 结构校验结果 | `validate` 退出 0，`diagnostics: []`；只证明结构，不证明教学质量或发布条件 |

### 完整候选摘要

```json
{
  "metadata_sha256": "7cc88223059a41004448222307a868e6dfdc736e784f300042c3524639c32a3c",
  "body_sha256": "57a5d20402cda11eb1396e55b2140494eac517c9c12bbae9c7202efba3a1022e",
  "sources_sha256": "639ea22f670afbabfbf4b8a50d26851af5a5f87e8ce18e626b30874633f32354",
  "resources": {
    "r0-model-experiment": "0304b6ca84223dacb7fcafdf4df502312e558ff5e804d211eb7f5d47bea3a487",
    "r0-go-tests": "d5b631fd992c16a853255306ab81bf4092928f40bffa928cbb32055a9c5766d1",
    "r0-document-fixture": "3ba4f79b5f043bad38458d8f73bcfe09d68c951a2bb34592f2b8a8246f7fe6eb",
    "r0-source-attachment": "b3aea34318497f02592e4215add618c0a5302186008a0e4e74a7997c7d339bd6"
  }
}
```

初始摘要、读取候选后摘要与最终摘要逐字节一致；候选目录始终为 `content.md`、`lesson-source.json`、`sources.json` 三个文件。

## 2. 实际读取范围

候选文件：`lesson-source.json`、`content.md`、`sources.json`。

声明资源：`docs/course-v2/l01/lesson.js`、`integration/runtime_test.go`、`internal/document/document.go`、`docs/course-v2/l01/r0-source-excerpts.txt`。

Profile 文档：`AGENTS.md`、`docs/refactoring/03-Learning-System-V2-Plan.md`、`docs/course-v2/knowledge-map.json`、`TEACHING-GUIDE.md`、`DESIGN.md`、`docs/refactoring/02-Runtime-Architecture-V2-Plan.md`、`docs/refactoring/04-Refactoring-Roadmap.md`、`docs/course-v2/pipeline.md`、`docs/architecture/stages/R0.md`、`docs/architecture/stages/R0-Acceptance.md`、`docs/course-v2/R0-Gate-B.md`、`STATUS.md`、`docs/course-v2/manifest.json`、`t09-progress/STATUS.md`、`t09-progress/manifest.json`、`t09-extensions/mar.schema.json`。

一手来源与对照：`docs/course-v2/l01/index.html`（相关控件与静态轨迹）、`docs/course-v2/l01/lesson.js`（完整）、`docs/samples/l01/REVIEW.md`、`docs/course-v2/l02-candidate/REVIEW.md`（基线与状态段）；固定 SHA 的 `cmd/runtime/main.go`、`internal/document/document.go`、`internal/model/model.go`、`internal/model/scripted.go`、`internal/runtime/driver.go`、`internal/runtime/protocol.go`、`internal/runtime/errors.go`、`integration/runtime_test.go`、`integration/architecture_test.go`、`integration/cli_test.go`、`internal/runtime/protocol_test.go`。`go-protocol-test`（来源，非资源）也已读，用于核对 `documentID` 边界。

## 3. 逐项检查

| criterion | outcome | evidence | location | severity | required_action |
| --- | --- | --- | --- | --- | --- |
| 目标与受众 | pass | 具体工程问题、前置 Go/JSON 阅读基础、三条可验收目标齐全；目标与 Learning Plan §4.1 L01 一致，读者定位为已有 Go/JSON 经验的工程师 | `content.md` L12–L39；`lesson-source.json` objectives；Learning Plan §4.1 | informational | none |
| 知识连续性与前置 | pass | `prerequisites: []` 与 L01 无前置一致；K0/K1/K3 标为 R0 已验收入门，K2/K5/K7 明确标为 R1b/R2/R3/R4 规划；knowledge-map 的 R0 acceptedEvidence 覆盖 K0/K1/K3 | `lesson-source.json`；`content.md` L22–L31；`knowledge-map.json` K0/K1/K3/K5/K7 | informational | none |
| 核心机制与因果链 | pass | 单次调用、固定工作流、Runtime 三方案在同一问题下比较控制权、外部事实、可预测性与安全边界；Driver 唯一执行点、两轮请求、完整消息组接纳、停止原因逐项落实；与 Driver 源码顺序一致 | `content.md` L44–L125；`driver.go` L47–L142；`model.go` L25–L58；`scripted.go` L16–L42 | informational | none |
| 源码对象职责、调用与状态 | pass | 12 个对象/行号链接逐一核对；`DefaultLimits` 默认 4/2/32 KiB/8 KiB/4 KiB/5s 与源码一致；`Run` 的初始化、请求复制、ModelAttempts 递增、final 接纳、重复 ID、`documentID`、预算、ToolAttempts、结果校验、消息组提交顺序均与源码一致 | `content.md` L296–L340、L342–L435；`driver.go` L47–L142；`protocol.go` L14–L103；`document.go` L9–L24；`main.go` L22–L39；`runtime_test.go` L52–L218 | informational | none |
| 版本与一手来源 | pass | 所有实现事实固定到 Gate A `78be98…`；文档快照 `991ffbd…`；11 个 Go 文件的当前工作树字节与 `78be98:` 对象逐一相同；`git diff --stat 78be98 991ffbd -- cmd internal integration` 为空；附件 SHA-256 与正文声明 `b3aea…` 相同 | `content.md` L7、L277、L300–L319、L448；`sources.json`；`git show`/`git diff` 只读检查 | informational | none |
| 图文一致 | pass | Mermaid 时序与文字替代一致：首轮 user+tools、候选 `c1`、校验、读取、候选结果、下一请求三条消息、final；图中没有把规划组件画成已实现 | `content.md` L79–L97；`driver.go` L60–L140 | informational | none |
| 实验假设、预测、参数、步骤、观察、解释 | pass | 先给输入条件与可推翻假设；四项预测选项与 `index.html` 的原始选项一致；32 参数空间、A/B/C/D 逐步轨迹、反馈规则与 `lesson.js` 分支顺序逐项一致；明确标注模拟简化和未执行 | `content.md` L130–L268；`lesson.js` L12–L17、L38–L88、L94–L137、L190–L216；`index.html` L116–L128 | informational | none |
| C/D 是否为纯输入预设、预测是否先于结果 | pass | 预设表 C 仅 `tool_call`/`other`/额度 4，D 仅 `tool_call`/`read_document`/额度 1，均无结果、计数或停止类型；预测四项只列可能的取值集合；预测提示位于 32 组合结果表与 A–D 轨迹之前，并明确要求“先写下四项预测，不要先看结果表” | `content.md` L134–L139、L150–L159、L161–L182；`lesson.js` L12–L17；`index.html` L116–L128 | informational | none |
| 场景、fixture 与附件一致性 | pass | 基线正文与替换正文逐字匹配 `runtime_test.go` 的 actual/changed 子测试；R0-X01A/B、X02、X03 场景对应正确；附件在原路径保留，正文声明不复制；附件 SHA-256 与资源摘要一致，摘录与 Gate A 原对象一致 | `content.md` L143–L148、L165–L182、L313–L318、L439–L448；`runtime_test.go` L52–L110、L120–L218；`r0-source-excerpts.txt` | informational | none |
| cutoff/commit 与 attempted calls 的区分 | pass | 明确 `ToolAttempts` 在读取前递增且不回滚；历史只在结果、下一请求和上下文检查通过后成组提交；final 在取消检查后追加；表格中 1/0、2/1、重复 ID 3 条历史、budget 1/0 等与 Driver 源码和测试断言一致 | `content.md` L112–L125、L363–L381、L405–L413；`driver.go` L112–L140；`runtime_test.go` L40–L50、L176–L218 | informational | none |
| 历史与原始来源 | pass | 第二轮请求 user→assistant `c1`→tool `c1`、首轮 final 历史 2 条、工具失败不提交半组等均与固定测试和 `lesson.js` 一致；`Scripted` 只处理长度 1/3，direct final 由测试 `modelFunc` 注入的细微差别被明确指出 | `content.md` L99–L125、L165–L182、L313–L318、L367–L426；`runtime_test.go` L52–L110；`scripted.go` L16–L42 | informational | none |
| 证据分类与实测边界 | pass | 明确区分 `simulation`、`source-confirmed`、`test-read`、`pending`；说明本轮未执行 Go、JS、浏览器或 32 组合探针；没有把历史记录写成当前执行，也没有把模拟可推导写成测试通过 | `content.md` L262–L270；`lesson-source.json` `run_level` 与资源 `classification` | informational | none |
| 理解验收与错误模型 | pass | 四题覆盖因果复述、运行推演、执行权归属、故障与迁移；含无代码题；答案在节末，明确先独立作答；Q2/Q3 直接针对“模型可执行”“尝试与历史同时变化”等错误模型 | `content.md` L506–L526 | informational | none |
| 项目专用契约：L01 身份、类型、K ID、stage、capability | pass | `L01`、`运行机制型`、`R0`、K0/K1/K3、`tested`；与 Learning Plan L01 行、manifest L01、knowledge-map 的 R0 acceptedEvidence 一致；`tested` 指固定 R0 基线而非本 Draft 本地执行，正文已明确 | `lesson-source.json`；`content.md` L3、L22–L31、L39；Learning Plan §4.1；`manifest.json`；`knowledge-map.json` | informational | none |
| 项目专用契约：Profile 路径、资源、来源 | pass | 候选在 `t09-content` 下且元数据名为 `lesson-source.json`；四个资源均在 Profile 资源根内；来源 ID 唯一且仓库/固定 revision/path 完整；`validate` 退出 0 | `learning.yaml`；`lesson-source.json`；`sources.json`；validate 结果 | informational | none |
| 项目专用契约：发布隔离 | pass | 候选 `status: draft`、无 `review`；未改正式 STATUS、manifest、入口或 L01 v1.0；`git status --porcelain` 只有未跟踪的 T09 工作文件，无已跟踪文件改动；本审查未附加记录或提升状态 | `lesson-source.json`；`git status`；`STATUS.md`；`manifest.json` | informational | none |
| Source v1 绑定与不变性 | pass | 摘要按规范移除 `status/review` 后规范化元数据，正文/来源/资源用原始字节；读取后与最终摘要均逐字节等于初始摘要；目录 inventory 三个文件不变 | 摘要命令输出；候选目录 inventory | informational | none |
| 独立审查前提 | pass | 调用方明确声明新鲜、独立、离线；reviewer 身份和实际 UTC 时间已记录；未用作者/编辑材料替代原始来源 | 本报告 §1；任务调用说明 | informational | none |
| 32 组合结果表的位置 | suggestion | 预测提示确实先于结果，但 32 组合结果表紧接预测段、位于步骤轨迹之前；提示要求“不要先看结果表”，读者仍可能在读轨迹前看到计数/停止结果。若把该表移到 A–D 轨迹之后或标为答案表，预测体验更稳 | `content.md` L150–L182、L203–L238 | advisory | 可选：把结果表移到逐步轨迹之后，或明确标为“答案/对照表”，不影响本轮事实结论 |
| 预设 B 的禁用值表述 | suggestion | `lesson.js` 的 B 预设实际设置 `read_document` 与 `actual` 后禁用控件；正文表用“—”表示不适用，而 32 组合表又列出 final×read_document×actual。两种写法不矛盾，但可显式写“禁用（底层 read_document/actual）” | `content.md` L134–L141、L165–L182；`lesson.js` L14、L94–L103 | advisory | 可选：在 B 行注明禁用值与 32 表对应关系 |
| 实践 B 的复跑命令 | suggestion | 实践 B 描述修改 `main.go` 后 CLI 的 stderr/退出码/计数，但代码块只给 `TestR0X03_CallBudgets/no_next_model`；该测试不加载修改后的 `main.go`。补一条与 A 相同的 `go run` 命令会更可直接复跑 | `content.md` L480–L491 | advisory | 可选：补 CLI `go run` 命令，或明确测试命令只验证 Driver 分支 |
| “B 优先级”措辞 | suggestion | “用于说明 B 优先级”语义略含混；实际含义是首轮合法 final 先于工具派发和预算门禁。后文 L184 已解释，但可改为“final 分支的优先级” | `content.md` L163、L184 | advisory | 可选：改为“final 分支的优先级” |

### 总体结论

**`pass`（仅覆盖 Markdown 源包；不是 Content Ready、发布批准、真实 Go 执行、HTML/浏览器验收或读者确认）。**

没有 blocker、required 或影响本结论的核心未验证项。C/D 预设已收敛为纯输入（`content.md` L134–L139），预测问题只列可能取值（L154–L157），并先于 32 组合结果表（L161–L182）和 A–D 轨迹（L203–L238）。源码对象、调用顺序、默认值、行号、fixture、附件和场景映射均有固定 SHA 原文支持；剩余问题是可选表达/复跑便利性与发布前必须执行的实测门禁。

## 4. 实际执行（Actually run）

| 命令或只读操作 | 结果 |
| --- | --- |
| `node --input-type=module -e '…loadProjectProfile…' .learning-toolkit/src/profile.js .` | 退出 0；返回 `mini-agent-runtime` Profile，文档与资源根解析成功 |
| `node .learning-toolkit/bin/learning-toolkit.mjs` | 退出 2；`CLI_USAGE`，提示 validate/install/verify；说明固定 CLI 与依赖已加载，符合预检预期 |
| `node .learning-toolkit/bin/learning-toolkit.mjs validate --profile . --lesson t09-content/L01/lesson-source.json --format json` | 退出 0；`{"diagnostics":[]}`；仅结构通过 |
| Source v1 摘要命令（`node --input-type=module` 读取 metadata/body/sources/resources，使用 `json-canonicalize`） | 退出 0；初始、读取后、最终三次摘要逐字节一致；四个资源摘要与正文声明一致 |
| `find t09-content/L01 -type f \| sort` 与 `sha256sum` | 三个文件；读取前后及报告后 inventory 一致 |
| `git show 78be98…:<path>`（11 个 Go 文件）与 `sha256sum` 对照 | 当前工作树字节与固定对象一致；`git diff --stat 78be98… 991ffbd… -- cmd internal integration` 为空 |
| `sha256sum docs/course-v2/l01/r0-source-excerpts.txt` | `b3aea34318497f02592e4215add618c0a5302186008a0e4e74a7997c7d339bd6`，与正文声明一致 |
| `date -u`、`node --version`、`uname -a`、`cat go.mod` | UTC `2026-12-09T09:29:10Z`；Node `v26.8.1`；Linux WSL2 x86_64；Go module 声明 `go 1.27.0`；未执行 Go |
| `git status --porcelain` | 仅未跟踪 `.agents/`、`.learning-toolkit/`、`learning-toolkit.lock.json`、`learning.yaml`、`t09-content/`、`t09-extensions/`、`t09-progress/`；无已跟踪文件改动 |
| 只读源码交叉检查 | `lesson.js` 预设/分支/反馈；`index.html` 预测选项与静态轨迹；`REVIEW.md` 32 组合探针记录；Gate A 命令；R0 spec；knowledge-map；STATUS/manifest；均按上述位置核对 |

未执行任何课程代码、Go 测试、浏览器、模型、fixture、HTML 渲染、Mermaid 渲染、包脚本或候选引用的命令。

## 5. 未验证事项（Unverified）

| 事项 | 原因与影响 | 下一步 |
| --- | --- | --- |
| 真实 Go 普通/race/vet/build/CLI 与 32 组合探针 | 本任务离线且不执行 Go；候选只声称历史 Gate A/REVIEW 记录，未声称本轮执行；不影响 Markdown 源的事实核对，但不能据此给出 real-Go 签收 | 在 `78be98…` 隔离工作树用实际 Go 工具链重跑并记录环境、命令、退出码、SHA；作为发布前工程门禁 |
| 浏览器 `lesson.js` 执行与 32 组合逐项对照 | 未启动浏览器；32 组合表由 `lesson.js` 分支顺序与 Driver 源码推导，历史探针未重跑 | 在固定资源与浏览器中重跑四预设/可调输入，记录快照、计数、反馈；作为 HTML/实验门禁 |
| HTML/渲染/UI：桌面、390px、键盘、无 JS、离线、本地资源、复制/下载、可访问性 | 候选是 Markdown 源包，当前无渲染器/页面；DESIGN 与 TEACHING-GUIDE 的页面检查未执行 | 渲染后按 DESIGN/TEACHING-GUIDE 实测并记录工具、版本、结果与缺口 |
| 真实读者确认与理解验收 | 无人类读者在本轮完成阅读、预测或答题 | 由独立读者按 `content.md` L506–L526 完成；与发布/掌握记录分开 |
| 发布一致性、manifest/STATUS 提升、Content Ready | 本审查不修改生命周期、不附加 `review`、不更新进度或发布记录；未运行 `course_map.py`/课程结构检查器 | 由后续获授权项目任务在摘要仍匹配且全部发布门禁通过后处理 |
| 网络 URL 实时解析与 GitHub 内容获取 | 离线环境；使用本地快照 `991ffbd…` 与 `78be98…` 对象，未验证远程 URL 当前可达性 | 发布前在联网环境抽查关键来源 URL；以固定 revision 为准 |
| Toolkit 全量安装包/锁定依赖审计 | 仅验证 Profile 加载、CLI 预检、validate 与摘要；未复核完整 package_sha256 或所有 lockfile 依赖 | 如需发布级环境证据，按 installation-v1 复核包哈希与依赖 |

## 6. 交付与不变性

- 本报告与 `review.json` 只写入独立输出目录；报告结论只适用于上方完整候选摘要。
- 候选未修改；候选目录文件清单与摘要均未变化；未将候选状态改为 `reviewed`/`content-ready`，未附加审查记录，未更新 manifest、STATUS、课程进度或发布。
- `pass` 只代表本独立上下文对 Markdown 源包的审查结论，不代替真实 Go、HTML/浏览器、读者确认、项目最终验收或发布授权。
