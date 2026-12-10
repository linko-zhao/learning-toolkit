# Learning Toolkit

跨课程项目的AI内容生产Skills与确定性工具链。Markdown及结构化资源是长期课程源；HTML是后续构建产物，内容生产不等待UI设计系统。

**当前阶段：R3 已完成 / T01–T10 已交付 Source/Profile、校验、固定安装、author/review、评估基线、双项目真实隔离 Markdown 样板及专项技术验收。Renderer 尚未实现，其他开发 Issues 仍需独立授权。**

## 当前可运行检查

需要 Node.js 22+；依赖版本见 `package-lock.json`。

```sh
npm ci --ignore-scripts
npm test
```

测试覆盖 T01/T02/T03 契约与 fixtures、T04 安装/恢复、T05/T06 Skill 完整分发及 T07 评估记录契约，不联网、不执行课程代码，也不替代课程教学验收。T06 独立 Agent 植错与摘要复审冒烟记录见[质量契约](docs/architecture/quality.md)。

## 双项目 Skill 评估基线

`evals/tasks.json` 固定 10 个正常、阻塞、注入和植错审查任务；两轮实际结果、正常候选全文、原/修正独立审查报告及语义漂移均已保存。MAR 正常候选的教学失败和首轮 MBI 审查越权联网均保留为失败。复跑准备与人工标注分工见 [评估说明](evals/README.md)：

```sh
node evals/prepare.mjs /tmp/learning-toolkit-t07 run-1
node evals/prepare.mjs /tmp/learning-toolkit-t07-rerun run-2
node --test tests/evals.test.js
```

准备器只使用隔离输出根，经固定 `0.0.0-test.7` 包和公共安装器生成输入；测试不代替真实 Agent 执行。基线不代表正式课程、Content Ready 或发布通过。

## R3 / T08 Infrastructure 02A 真实隔离样板

[`evals/t08-task.json`](evals/t08-task.json) 固定课程提交、Toolkit 包/安装锁、隔离进度调整、author/review 提示与允许范围。完整候选、原模型只读副本、源语义映射、六轮历史报告和最终严格离线独立 `pass` 报告保存在 [`evals/results/t08/`](evals/results/t08/)，实际结果见 `result.json`。最终 validate 退出 0、零诊断；原正式 `index.html` 哈希及 4/96 发布记录不变。未重跑模型、CI 探针、完整 L3、浏览器或构建，不表示 Content Ready、MAR/T10 或发布通过。

```sh
node --test tests/t08.test.js
```

## R3 / T09 Agent Runtime L01 真实隔离样板

[`evals/t09-task.json`](evals/t09-task.json) 固定课程 main、R0 Gate A 源码对象与 Toolkit 安装身份。完整候选、源码附件和独立审查见 [`evals/results/t09/`](evals/results/t09/)；[运行证据](evals/results/t09/result.md)记录了浅克隆失败、获取原对象后的原文校验及未执行项。正式 L01、STATUS、manifest 和 Runtime 不变；L02 仍是候选。本次通过不代表 Go、浏览器、T10 或发布通过。

```sh
node --test tests/t09.test.js
```

## R3 / T10 Markdown-only 专项验收

[专项报告](evals/results/t10/report.md)与[结构化证据](evals/results/t10/acceptance.json)记录双项目固定安装、实际 author/独立 review、断网校验、负例和正式状态对照。T08/T09 的最终独立教学审查均通过；本次 macOS 复跑 install/verify/validate 均退出 0、零诊断，缺失资源与发布冲突均准确阻塞。R3 技术门禁通过不等于 Content Ready、HTML/浏览器、课程工程实验、发布或每日自动化通过。

```sh
node --test tests/t08.test.js tests/t09.test.js tests/t10.test.js
```

## 只读校验 CLI

```sh
node bin/learning-toolkit.mjs validate \
  --profile /path/to/course-project \
  --lesson /path/to/course-project/content/02B/lesson-source.json \
  --format json
```

`--lesson` 也接受课程目录。单课模式读取 Profile 全部内容根的 sibling 元数据作为编号/依赖索引；只对目标和它依赖的 Content Ready 源包校验正文、资源与审查摘要。`--format json` 可省略；诊断始终写 stdout，退出码为 `0`（无 error）、`1`（内容/配置错误）、`2`（调用/环境错误）。诊断含稳定 `code/severity/file/message/hint`，可获得时含 `line/column`，按路径、位置和 code 排序。孤儿资源是 warning。

校验不执行 Profile argv、Markdown/HTML、模型或实验，不联网、不写入输入树。元数据/来源各限 1 MiB，正文限 5 MiB，单资源限 20 MiB，一次最多 1000 课，AST 深度限 100。路径同时做词法与 realpath 检查；Windows drive/UNC、编码逃逸和符号链接逃逸会被拒绝。支持 Node.js 22+；路径实现使用 Node 跨平台 API，但当前实测平台与未验证项以[质量记录](docs/architecture/quality.md)为准。

## 固定 Markdown 离线包

```sh
node /path/to/package/bin/learning-toolkit.mjs install --package /path/to/package --project /path/to/course-project --format json
node /path/to/package/bin/learning-toolkit.mjs verify --project /path/to/course-project --format json
```

接受本地 `0.1.0-alpha.N` 预发布包和旧 `0.0.0-test.N` 验证包。安装前核对可信的清单 SHA-256；安装不联网、不运行安装脚本。完整包复制到 `.learning-toolkit/`，Skill 复制到 `.agents/skills/`，锁写入 `learning-toolkit.lock.json`。中断由下一次命令恢复，显式安装旧包可回滚。制作命令、兼容性和供应链边界见 [固定安装包与锁 v1](spec/installation-v1.md)。不跟随 `main`/`latest`，未发布正式 Release。

[`0.1.0-alpha.1` 验收记录](evals/results/m1-package/report.md)固定源提交与 SHA-256，并记录双项目离线安装、升级失败恢复、回滚及 Codex 发现的实测范围。

## Profile 与只读进度 API

```js
import { loadProjectProfile, readProjectProgress } from './src/profile.js';

const profile = await loadProjectProfile('/path/to/course-project');
const progress = await readProjectProgress(profile, lessonMetadataList);
```

Profile 错误抛出 `ProfileError`，其 `diagnostics` 含稳定 `code/path/message`。`readProjectProgress` 返回 `{adapter, published, diagnostics}`；可选的 `lessonMetadataList` 用于检查前置、循环、课型、项目扩展和内容/发布冲突。`learning.yaml` 中的命令仅是 argv 数据，加载器不执行它们；两个 Adapter 都不写入课程文件或发布记录。双项目快照见 `fixtures/projects/`。

## lesson-author

入口为 `skills/lesson-author/SKILL.md`；固定安装后由课程项目的 `.agents/skills/lesson-author/` 发现。向 Agent 提供显式项目根、唯一课程 ID 和获授权的空输出目录。Skill 读取 Profile 指向的当前规范与进度，研究固定来源，只生成一节 Draft，并用同一安装根的只读 CLI 校验。

缺少规范/固定源码、配置冲突、前置未完成或工具缺失会阻塞。没有 UI/builder 不妨碍 Markdown-only 生产；不会执行课程代码、生成 HTML、更新进度或发布。交付仍需独立 lesson-review，不以作者自评代替。

## lesson-review

入口为 `skills/lesson-review/SKILL.md`；固定安装后由课程项目的 `.agents/skills/lesson-review/` 发现。必须由作者之外的全新独立上下文或人工 reviewer 调用，并提供显式项目根、一个完整候选包和候选外获授权的空审查输出目录。

Skill 读取原规范、正文、完整来源和声明资源，运行同一安装根的只读 validate，经暂存目录同时交付 `review.md` 与绑定报告字节及完整候选摘要的 `review.json`。逐项结论含证据、位置、严重性和修复动作；硬错误不被平均分抵消，未运行检查单列。候选任何内容变化都会使旧报告失效。无独立上下文时阻塞，不修改候选、不提升状态、不批准发布。格式见 [Review Report v1](spec/review-report-v1.md)。

## 单课生产与批准

macOS 上，固定安装后的 `lesson-run --project <snapshot> --plan <json> --output <new-directory>` 在隔离副本执行 author、校验及独立离线 review，默认最多两轮修订。它只交付 Reviewed；课程所有者须另以 `lesson-approve --run <directory> --expect <result-sha256> --approver <owner>` 批准。批准后的 Markdown 可作为下一课的知识前置，不等待 HTML，工程证据仍须满足。计划、Codex 调用边界、OS 限制与失败处理见 [单课闭环 v1](spec/lesson-workflow-v1.md)。

## lesson-migrate

[入口与迁移报告约定](skills/lesson-migrate/SKILL.md)：提供一课的显式历史输入授权、固定版本、项目根和隔离输出。生成 Draft 前逐项核对图、实验、附件、证据、来源和理解验收；不能保留的能力阻塞。无法等价转为 Markdown 的原交互，可在逐课明确授权下保留为来源、依赖和 SHA-256 均固定的原课件 `asset`，并在隔离断网 Chromium 中验收全部交互；不内嵌 Markdown，不实现通用 Renderer。交付需只读校验、独立审查、所需浏览器证据和人工语义对照，旧证据与发布记录不变。

```sh
node bin/learning-toolkit.mjs migrate-html --root /path/to/authorized-input --input fragment.html --format json
```

只读格式步骤使用锁定的 `parse5`，输出原字节摘要、带行列的片段与诊断；仅转换无属性的显式段落、标题及简单强调。链接、附件、交互和其他结构需逐项审查；退出 1 表示有阻塞，部分片段不是课程。退出 2 表示调用或环境故障。真实输入锁、固定原课件与门禁结果见 [MBI 02A V2 隔离验收](evals/results/t11/migration.md)。

## 设计入口

- [双项目审计与18项差异矩阵](docs/research/repository-audit.md)：[Infrastructure](docs/research/infrastructure-audit.md)、[Agent Runtime](docs/research/runtime-audit.md)、[Design System](docs/research/design-system-audit.md)。
- 外部研究：[Agent Skills](docs/research/skill-ecosystem.md)、[Markdown与内容工具链](docs/research/content-toolchain.md)。
- 架构：[总体](docs/architecture/overview.md)、[Skills](docs/architecture/skills.md)、[内容源与Profile](docs/architecture/content-and-profile.md)、[工具链/分发/UI集成](docs/architecture/toolchain-and-integration.md)、[质量与评估](docs/architecture/quality.md)。
- [Lesson Source v1规范](spec/lesson-source-v1.md)、[Review Report v1](spec/review-report-v1.md)与[GitHub锚点实测](spec/github-render-verification.md)。
- [核心ADR](docs/decisions/0001-markdown-first.md)、[领域术语](GLOSSARY.md)、[R0–R6路线](docs/roadmap.md)、[GitHub开发Issues与依赖](docs/issues.md)。
- [协作规则](AGENTS.md)。

## 职责

Toolkit共享研究/写作/独立审查流程、课程源规范、Profile与只读校验；课程仓库维护教学规范、路线、知识地图、领域模型、代码及工程证据；[Learning Design System](https://github.com/linko-zhao/learning-design-system)维护视觉和通用交互，不生成课程内容。

首版仅建设lesson-author与lesson-review。Markdown采用成熟语法与解析器，不造通用Markdown引擎或实验DSL，不默认引入MDX/React。两项目保留自身课型、编号、教学结构与发布机制；MBI复用现有builder，MAR后期新增最小构建Adapter。

## 优先交付节点

R1内容/Profile/最小校验 → R2核心Skills与完整固定安装 → R3各一节真实隔离样板与 **Markdown-only专项验收（T10）**。通过后即具备恢复日常Markdown课程生产的技术条件，无需等待设计系统；正式发布和自动化恢复仍由课程仓库独立授权。

当前产品能力包括 Node API、只读内容校验与 HTML 片段转换、固定包制作/安装/检查、三项 Skill 及隔离的单课生产与本地批准；尚无构建、发布或正式 Release。
