# Lesson Source Specification v1.0

状态：R1 / T01 已落地；T02 Profile与T03只读校验CLI已交付。Renderer和Skills不在本版本实现范围内。

## 1. 课程源包与路径

一个课程源包由独立 JSON 元数据、唯一 Markdown 正文和结构化来源清单组成：

```text
lesson-source.json   # 名称最终由项目 Profile 声明
content.md
sources.json
review.json          # Reviewed/Content Ready 时的独立审查与候选摘要
review.md            # 审查证据正文；内容答案仍只在课程正文
```

`body`、`sources` 相对课程包；`review` 是独立 `review.json` 路径，其中的 `report` 再指向审查报告。独立审查先写候选外的获授权输出目录，报告字段见 [Review Report v1](review-report-v1.md)；后续课程项目任务在摘要仍匹配时才可附加记录。`resources[].path` 相对课程项目根并受 Profile 资源根约束，因此可继续引用 MBI `samples/v2/...`、MAR `docs/course-v2/...` 与 `integration/...`，不要求复制或重排旧资源。fixtures 中的原资源路径按各自被审计仓库解释，正文使用固定 HTTPS 链接以便独立阅读；Toolkit 不包含这些课程仓库的文件副本。

核心正文、结论、实验说明与理解验收只维护在 `content.md`。JSON 保存机器可校验的身份、映射与证据元数据，不复制讲义正文。不使用 Front Matter、MDX、Directives 或通用实验 DSL。

## 2. 版本与 JSON

- 元数据和来源清单均为 UTF-8 JSON，Schema 为 JSON Schema Draft 2020-12。
- `schema_version` 当前只接受 `"1.0"`；未知版本拒绝，不自动迁移。
- 对象重复键拒绝。JSON Schema 无法检查解析前的重复键，读取器必须先做语法树查重，再交给 Ajv；本仓库测试读取器展示了这个边界，不是 T03 CLI。
- 核心对象 `additionalProperties:false`。项目语义只放在 `extensions.<namespace>`，命名空间匹配 `[a-z0-9]+(?:-[a-z0-9]+)*`，值必须再经项目本地 Schema 校验。
- v1 内新增可选字段也需明确兼容决策；破坏性变更递增主版本并提供显式迁移。

## 3. 核心字段

| 字段 | v1 约束 |
|---|---|
| `project`, `id`, `type`, `title` | 保留项目身份和原课程 ID；跨项目键为 `(project,id)`；课型由项目规范解释 |
| `objectives` | 至少一个可验收目标 |
| `prerequisites` | 原项目课程 ID 数组；存在性、无环与进度由后续项目校验负责 |
| `body` | 唯一核心 Markdown 入口 |
| `sections` | `{id,heading,kind?}`；ID 在课内唯一，与正文锚点/标题按顺序一一对应 |
| `resources` | `diagram / experiment / evidence / asset`；ID 唯一，至少一个 `source_ids` |
| `sources` | 结构化来源清单路径 |
| `acceptance` | 指向 `kind:"acceptance"` 的章节 ID；不另存答案 |
| `status` | 仅 `planned / draft / reviewed / content-ready` |
| `review` | 独立 `review.json` 路径；记录审查报告及其原始字节SHA-256、审查者、UTC 时间、结论和候选摘要 |
| `extensions` | 项目命名空间及本地 Schema 约束的值 |

`sections.kind` 只允许 `orientation / mechanism / experiment / evidence / practice / acceptance`。未知语义不得静默降级。

### 3.1 来源

`sources.json` 的每项包含稳定 `id`、标题、HTTPS URL、获取日期和 `verification`。仓库来源另记 `repository`、固定 `revision`、原始 `path`；40 位与 64 位 Git 对象 ID 均可表示。验证状态为 `document-confirmed / source-confirmed / test-read / executed / pending`。

Schema 只检查结构和固定版本形状，不联网验证 URL，也不把“读过测试”提升成“本机执行通过”。

### 3.2 资源

共同字段：`id / kind / path / description / source_ids`。

| 类型 | 追加约束 |
|---|---|
| `diagram` | `format` 为 `mermaid / svg / png / jpeg / webp`；必须有技术问题 `question` 与文字替代 `alt` |
| `experiment` | 必须有 `parameters`、非空 `scenarios`、`expected_observations`、`run_level`、`version`；`path` 指向项目已有模型/场景入口 |
| `evidence` | `classification` 为 `simulation / source-confirmed / test-read / executed / pending` |
| `asset` | 保留源码摘录、fixture 等附件身份，不隐式执行 |

`executed` 证据还必须记录环境、命令文本、结果文件、采集者、UTC 采集时间和版本。命令不因其存在而获得执行授权。`pending` 保留未验证事项，禁止用模型或归档记录冒充实跑。

### 3.3 审查、候选与发布分离

`reviewed` 和 `content-ready` 必须有关联的独立 `review.json`，且其 `outcome:"pass"`。`report_sha256` 必须匹配 `report` 指向报告的原始字节；报告替换会使校验失败。候选摘要包含：

- `metadata_sha256`：元数据移除 `status` 与 `review` 后，按 RFC 8785 JSON Canonicalization Scheme 序列化的 UTF-8 字节摘要；其余内容字段全部参与；
- `body_sha256`：正文原始字节；
- `sources_sha256`：来源清单原始字节；
- `resources`：资源 ID 到资源原始字节 SHA-256 的映射，必须覆盖全部声明资源。

正文、来源和资源摘要使用原始字节，不做 Unicode 或行尾归一化；元数据是唯一的规范化摘要例外，以便 `draft → reviewed → content-ready` 只改变生命周期而不使同一内容候选失效。审查记录独立于被审查元数据，避免自引用；报告格式及独立审查要求见[质量契约](../docs/architecture/quality.md)。目标、验收、参数等其余元数据、正文、来源或资源变化都会使旧摘要不匹配。

`rendered`、`published`、发布日期和发布清单不属于 Source Schema，继续由独立产物记录和课程项目权威发布记录持有。`content-ready` 也不是发布事实。

## 4. Markdown 与唯一稳定章节写法

语法基线为 CommonMark 0.31.2，加 GFM 表格、任务列表、双波浪删除线和 autolink literals；解析锁为 `remark-parse@11.0.0`、`remark-gfm@4.0.1`、`singleTilde:false`。不含 footnotes、Front Matter、Directives、MDX、脚本或任意 HTML。围栏内 HTML/JS 只是示例文本。

每个 `sections` 条目在目标二级标题的上一行使用唯一受限写法：

```markdown
<a id="mechanism"></a>
## 机制标题
```

锚点必须单独占一段，ID 使用小写 kebab-case；下一个块必须是对应二级标题，标题文字必须与 `heading` 完全相等。除此之外的 raw HTML 均不允许。稳定引用使用 `#mechanism` 或 `content.md#mechanism`，构建器不得另造第二套章节标记。

**为什么不使用章节注释：** GitHub 实际渲染删除 `<!-- section: mechanism -->`，不能提供跳转目标。显式 `<a id>` 被保留并加 `user-content-` 前缀，标题仍自然可读；GitHub 的 DOM 使用其 `user-content` 锚点兼容机制，不能把原始 API HTML 当成独立 HTML 渲染契约。实测记录见 [GitHub 渲染验证](github-render-verification.md)。

## 5. 最小真实 fixtures

| fixture | 保留的真实输入 | 明确边界 |
|---|---|---|
| `fixtures/mbi-02a` | 02A 原 `model.js`、144 组合、局部 Redis 记录、完整读链路 pending、K02/L1/L2/L3 | 最小契约摘录，不是完整 R3 课程；未执行模型或 Redis |
| `fixtures/mar-l01` | 原 `lesson.js`、R0 Scenario ID、固定源码附件、Go 测试只读证据、K0/K1/K3 | 最小契约摘录；未执行浏览器或 Go 测试 |

fixtures 不改写旧 `lesson.json`、正式课程、目录、索引或发布状态。

完整 R3 样板另见 [隔离评估与复跑](../evals/README.md)。T09 复用 Source/Profile v1，未修改字段、路径规则或版本；原 L01 的交互与发布物不是该 Markdown 候选的一部分。

## 6. 验证边界

`npm test` 实际检查有效/无效 Schema 样例、未知版本、缺字段、执行证据必备项、完整候选摘要及变更失效、生命周期晋升、发布字段隔离、项目扩展、重复 JSON 键与语义 ID、标题映射、来源引用以及已记录的 GitHub 输出。

实际结果：2026-12-08，macOS arm64、Node.js v24.13.0，`npm test` 共 17 项，17 通过、0 失败。Node 22、Windows/Linux 尚未实测。

T03 CLI 已检查跨课重复编号、依赖/进度、文件存在与符号链接安全、AST allowlist、孤儿资源、通用诊断码和退出码；本节的17项记录仍是T01当时的契约测试基线，最新合计结果见[质量契约](../docs/architecture/quality.md)。教学深度、事实正确性和独立教学审查不能由 Schema 或 CLI 通过代替。
