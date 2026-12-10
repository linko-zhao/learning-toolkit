# Markdown 内容源与 Project Profile

状态：R1 / T01 Source v1、T02 Profile v1与T03只读校验 CLI 已实现；Source字段以[正式规范](../../spec/lesson-source-v1.md)和`schemas/`为准，Profile公开入口为`src/profile.js`，双项目只读进度Adapter位于`src/progress.js`，校验入口为`bin/learning-toolkit.mjs`。现状见[矩阵](../research/repository-audit.md)，选择理由见[ADR](../decisions/0001-markdown-first.md)。

## 文件组织：新增能力，不强迁旧契约

新 Markdown 课程包默认 `content/<原课程ID>/lesson-source.json` + `content.md` + `sources.json`，按需放 diagrams/、experiments/、evidence/、assets/、review.md。没有内容的目录不创建；不默认 handout.md。课程ID沿用项目（例如02A、L01），不造全局统一编号。跨项目键是 `(project,id)`。

MBI 既有 lesson.json、HTML片段、model.js 与正式构建器不覆盖；MAR 已有 Markdown 附件、Go fixture、replay 与发布清单不重命名。Profile 可将新元数据命名为独立 `lesson-source.json`，避免与旧 builder 的 lesson.json 冲突；旧 manifest 仍服务旧 renderer，新源元数据服务 Markdown。由 Adapter 明确转换而非让同一文件假装满足两种Schema；最终切换必须单独授权，清理失效副本。

源路径由 Profile 声明，不强求两项目统一目录。R3 仅隔离样板：从既有资料表达Markdown，保留原资产引用，不改正式课/索引。

## 最小核心元数据

采用JSON + JSON Schema Draft 2020-12；重复JSON键显式拒绝，不能依赖JSON.parse最后值覆盖。Profile用受限YAML 1.2：单文档、JSON兼容类型、字符串键，拒绝重复键、别名/锚点、标签和合并键。元数据不重复放正文Front Matter，避免双事实源。

| 字段 | 约束 |
|---|---|
| `schema_version` | 明确支持的Source版本，未知主版本拒绝；不自动迁移 |
| `project`, `id`, `type`, `title` | project匹配Profile；ID/课型由项目声明；标题必须可读 |
| `objectives` | 可验收的教学目标，不以章节数定义质量 |
| `prerequisites` | 项目课程ID引用，必须存在、无环且符合权威进度；既修样板复用不得冒充新课完成 |
| `body` | 单一核心Markdown入口，相对课程包路径 |
| `sections` | `{id, heading, kind?}`；稳定ID与正文标题一一映射；kind只用声明的语义 |
| `resources` | 有ID、kind、path、说明、来源引用；按类型补字段 |
| `sources` | 结构化`sources.json`入口；具体条目记录URL/仓库/固定版本/路径/获取日期和验证状态 |
| `acceptance` | 理解验收所在章节ID列表，不重复存答案正文 |
| `status` | planned / draft / reviewed / content-ready；有明确验收记录，不靠字符串自证 |
| `review` | 按需引用报告、候选摘要及检查记录；非作者自评 |
| `extensions` | 项目命名空间，必须由Profile允许的Schema声明；核心字段之外不任意扩展 |

资源类型首批收敛为 diagram、experiment、evidence、asset；sources是出处，不是下载后可执行脚本。diagram声明format（mermaid/svg/其他明确支持格式）、技术问题、可读文字替代与来源；experiment引用项目现有模型/场景、参数、预期观察、运行级别与版本，不定义通用实验DSL；evidence声明simulation/source-confirmed/test-read/executed/pending等项目允许分类、环境/命令/结果文件及来源。真实执行记录必须有采集者、时间和版本；命令仅是文本，不隐式执行。项目L1/L2/L3属于项目扩展，不升为全局统一等级。

## Markdown与稳定章节

基线为CommonMark 0.31.2 + 明确GFM子集：表格、任务列表、双波浪删除线（remark-gfm `singleTilde:false`）、autolink literals；不含footnotes。正式GFM规范与remark实现并非同一版本，R1需锁定解析器/插件/选项及节点fixtures。普通inline与reference-style链接/图片均支持，引用定义由成熟AST解析并检查目标；不人为禁止标准语法。禁用可执行MDX、任意HTML片段和正文脚本；围栏中的HTML只是示例文本，不执行。Front Matter/Directives不是本源格式，不把普通冒号文本或分隔线猜成执行指令。

R1不引入Directives：普通图片/链接/围栏足够表达已知资源。`sections`保留稳定ID，正文中在目标二级标题上一行使用唯一受限标记 `<a id="mechanism"></a>`；这是唯一允许的结构HTML形式，不接受其他任意HTML作为渲染内容。GitHub阅读保持自然标题，实际GitHub Markdown API会把ID重写为`user-content-mechanism`并保留锚点。内部稳定引用写作 `content.md#mechanism`；后续构建器必须生成同样目标。原章节注释方案经真实渲染验证会完全消失，已废弃；v1不并存两种写法。

`resources`记录某路径的教学身份，正文用普通相对链接/图片引用该路径；无需另造 `resource://` 协议。例如图解旁明确“教学模拟”，实验写假设/参数/预测/步骤/观察/解释。每个资源需被正文或其他已声明资源引用，孤儿资源警告；缺资源阻塞。review/answer/callout 先用标题、引用块及正常段落，不因展示折叠需求引入新语法。项目新语义先声明Schema及可读降级，确实无法表达时才评估remark-directive。

Mermaid源优先本地 `.mmd` + Markdown围栏或图片预览；若保留预览SVG，标明生成来源/版本/摘要，不能把预览变成第二技术事实源。SVG适合专业图，但必须具备文本替代、经过安全检查，不携带脚本、事件和外链。节点/边JSON、状态机仅复用课程已有格式，不建立万能图DSL。

## 内容唯一来源

同一核心 content.md 同时支持交互课和文字阅读。工程对象、结论、来源、理解验收只维护一次；renderer组合实验与展开状态。独立handout仅在确有独立叙事价值时保留，并在元数据声明其目的与共享章节，不复制整篇正文。MBI既有独立讲义不得在未授权迁移时直接删除；先做逐段事实/能力保留映射。

## 生命周期与发布分离

| 状态 | 进入要求 | 允许的下一步 |
|---|---|---|
| Planned | 路线及依赖已定义 | 授权生成Draft |
| Draft | 正文、来源、资源与未验证项完整，校验完成 | 独立review |
| Reviewed | 报告绑定候选摘要、无未处理阻塞/必修 | 项目教学验收 |
| Content Ready | 项目验收、结构检查、来源与理解验收通过 | 授权构建，不自动发布 |
| Rendered | 独立产物记录绑定源摘要、renderer/UI版本、资源摘要、检查结果 | 项目发布门禁 |
| Published | 项目权威发布清单/记录指向已验收产物 | 显式发布事务 |

前四项是内容状态，后两项是产物/发布记录，不用一个字段覆盖历史。正文/资源变化使旧review与build摘要失配，当前内容退回Draft；旧已发布产物及其历史记录保留，不改写成未发布。Profile读取现有权威进度（MBI index manifest、MAR STATUS/课程发布记录），检测矛盾但不自动回写。样板从不自动计入正式进度。

[#19 单课闭环](../../spec/lesson-workflow-v1.md)只在隔离快照投影批准后的 Markdown 前置；未获所有者批准的 Reviewed 不计为 Content Ready。通用校验可检查前置源包和独立审查摘要，不能代替所有者授权。工程证据仍需项目门禁，不以无 HTML 为由阻塞。

## Profile v1 最小 Interface

项目根 `learning.yaml`：只含引用和有限声明，不执行模板/表达式。示例中的路径需R3由课程项目确认后填入，不能照抄到两项目：

```yaml
profile_version: 1
project: modern-backend-infrastructure
documents:
  agent: AGENT.md
  curriculum: curriculum-roadmap.md
  knowledge_map: knowledge-map.md
  lesson_spec: lesson-spec.md
  research: research-sources.md
progress:
  authority: index.html
  adapter: mbi-published-lessons
content:
  roots: [content]
  metadata: lesson.json
  lesson_types: [A, B, C]
resources:
  roots: [content, labs, samples]
generation:
  mode: markdown-only
validation:
  command: [node, .learning-toolkit/bin/learning-toolkit.mjs, validate]
publishing:
  enabled: false
extensions: {}
```

Runtime Profile改为引用自己的AGENTS、TEACHING-GUIDE、STATUS、当前架构与路线、课程根及fixture目录，不复制MBI七段结构。`documents`允许项目命名的额外引用（如runtime_contract、teaching_pipeline），路径必须存在；语义由课程规范解释，不把所有文档硬映射为统一栏目。固定一课/次与require-review是共享安全契约，不提供关闭开关。

Profile只读加载；路径相对项目根；本地资源只能在允许根内。`validation.command`是argv而非shell字符串，执行仍要求可信项目和调用授权，来自不可信仓库的Profile只解析不执行。构建命令独立声明，Markdown-only无需builder。进度adapter是发布包内已审核的标识，不是任意JS路径；两项目先有两个窄适配器，不造通用HTML查询语言。

## 冲突、扩展和演进

- 缺Profile/规范：报文件与缺失字段，阻塞生成；不从历史目录补猜。
- Profile与权威规范冲突：列双方位置，要求项目所有者修复；不得偷偷优先其一继续。
- 自定义课型：必须在项目规范和Profile中都明确；共享Skill不自行解释未知课型。
- 项目扩展：命名空间+显式本地Schema；未知扩展拒绝，不静默丢弃。
- 不支持版本：报支持范围，停止；兼容性需版本测试，不能假定追加字段永远兼容。
- 没有builder/HTML关闭：正常进行Markdown生产；请求render时清楚阻塞。
- 进度不一致/前置未完成：只读诊断，暂停，不更新index/STATUS消除冲突。

Profile与Source分别版本化；v1内新增可选字段仍需旧工具明确兼容。破坏性变更递增主版本并提供显式迁移计划，不在author内暗改已有源包。
