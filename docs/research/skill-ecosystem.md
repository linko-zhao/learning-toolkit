# Agent Skills 生态调研：格式、宿主、分发与 UI 复用

状态：R0 调研，只做设计与事实核验，不实施 Skill、installer 或正式功能。调研日期：2026-12-08。引用页面均为当日访问；仓库事实以记录的 commit 为准。与 [Skills 职责设计](../architecture/skills.md)、[工具链与分发](../architecture/toolchain-and-integration.md)、[内容与 Profile](../architecture/content-and-profile.md) 配套。

## 结论摘要

1. **格式足够支撑 Markdown-first 的 author/review 共享 Skill。** 开放规范的最小契约只有 `name`、`description` 和 Markdown 正文；Agents 按元数据→正文→资源三级渐进加载。适合把“流程”放进 Skill，把项目事实留在 Profile 指向的权威文档。
2. **跨宿主只能依赖规范的六个 frontmatter 字段。** Claude Code 扩展了 `disable-model-invocation`、`model`、`context` 等字段；Codex 把界面与策略放在 `agents/openai.yaml`。若要求同一份 Skill 在 Codex 与 Claude Code 都能加载，核心文件不要依赖宿主扩展。
3. **Codex 当前原生扫描 `.agents/skills`。** 从当前目录逐级向上到仓库根，另加用户级 `~/.agents/skills`、管理员级 `/etc/codex/skills` 和内置 system skills；支持符号链接。项目级完整副本放 `.agents/skills/<name>/` 可被 Codex 发现。
4. **版本不能只写在 `SKILL.md`。** 官方规范没有强制的 `version` 字段或依赖图；`metadata.version` 只是自由字符串。固定版本应由发布锁（release/tag/commit/产物摘要/逐文件摘要）保证，而不是相信正文元数据。
5. **分发采用“完整 Release Vendor + `.agents/skills` 完整副本 + 锁摘要”是当前成本最低的可复现方案。** 不依赖 `npx skills add ...` 或 `git clone main`，不写正式 installer；更新和回滚都是显式提交整套 vendor 产物与锁。
6. **UI 能力优先复用 `jakubkrehel/skills`，不另建重复 UI Skill。** 该仓库 MIT、16 个 Skill、以 Markdown/参考文件为主、无 Skill 内脚本；pin 到 commit 即可。其 Claude Code 专用的 `disable-model-invocation` 与面向 Codex 的短描述存在跨宿主触发差异，必须实测，不能假定自动行为一致。

## 1. Agent Skills 开放规范

来源：[agentskills.io/specification](https://agentskills.io/specification)、[agentskills.io/home](https://agentskills.io/home)（2026-12-08）。规范最初由 Anthropic 开发并开放，现由 `agentskills/agentskills` 维护。

### 1.1 目录与字段

```text
skill-name/
├── SKILL.md          # 必需：YAML frontmatter + Markdown 指令
├── scripts/          # 可选：可执行代码
├── references/       # 可选：按需读取的文档
├── assets/           # 可选：模板、图片、数据
└── ...               # 其他文件不禁止
```

| 字段 | 必需 | 规范约束 |
|---|---|---|
| `name` | 是 | 1–64 字符；仅小写字母、数字、连字符；不以连字符开头或结尾；无连续连字符；必须与父目录名一致 |
| `description` | 是 | 1–1024 字符；说明“做什么”和“何时使用”；应含帮助匹配的关键词 |
| `license` | 否 | 许可名称或随包许可文件名 |
| `compatibility` | 否 | 1–500 字符；环境要求，例如产品、系统包、网络、Python 版本；“多数 Skill 不需要” |
| `metadata` | 否 | 字符串键值映射；宿主可存额外属性；建议键名唯一 |
| `allowed-tools` | 否 | 空格分隔的预批准工具；**实验性**，不同实现支持不一 |

规范没有定义 `version`、依赖、安装、更新、回滚或跨 Skill 调用的标准字段。正文无格式限制，但建议步骤、输入输出示例、边界情况。`scripts/` 应自包含或明确记录依赖，并处理边界情况；支持的语言因宿主而异（常见 Python、Bash、JavaScript）。

### 1.2 渐进加载

1. **元数据**：启动时加载所有 Skill 的 `name` + `description`，约 100 tokens/个。
2. **指令**：任务匹配后加载完整 `SKILL.md` 正文；建议正文少于 5000 tokens、少于 500 行。
3. **资源**：只有被引用且任务需要时才读取 `references/`、执行 `scripts/`、使用 `assets/`；脚本代码不必进入上下文，只有输出进入。

引用应相对 Skill 根，保持一层深度；深层链式引用可能被模型用 `head -100` 之类截断读取，导致信息不完整。长参考文件建议加目录。

### 1.3 校验

官方参考实现为 `skills-ref`（`agentskills/agentskills` 仓库），入口：

```bash
skills-ref validate ./my-skill
```

它检查 frontmatter 与命名约定。规范本身没有规定校验器的退出码、诊断格式或版本兼容矩阵；这些需要宿主或发布方自己定义。

### 1.4 规范层面的缺口

- 无强制 `version`；无法从格式判断两个 Skill 是否兼容。
- 无依赖声明；一个 Skill 引用另一个 Skill 只能靠自然语言和文件布局。
- 无统一触发语义；`description` 是唯一标准发现信号，但隐式/显式调用由宿主决定。
- 无安装/更新/回滚协议；分发由插件市场、CLI、手工复制等各自实现。
- `allowed-tools` 实验性；不应把它当作安全边界。
- 规范本身未定义安全模型；Anthropic 文档明确把 Skill 当作“安装软件”审查，恶意 Skill 可诱导工具调用或数据外泄。

## 2. Anthropic 官方实践

### 2.1 skill-creator 的创建规则

来源：[anthropics/skills `skills/skill-creator/SKILL.md`](https://github.com/anthropics/skills/blob/c82f95bc9d46711013adb11f692bcd915f559ce0/skills/skill-creator/SKILL.md)，仓库commit `c82f95bc9d46711013adb11f692bcd915f559ce0`（2026-12-04）。本轮在已知本地Skills目录未发现skill-creator，因此实际读取的是上游官方创建规则，不是本项目已安装组件。

其创建流程不是“写一段提示词”，而是一个可评估的迭代环：

1. **捕获意图**：这个 Skill 让 Agent 能做什么、何时触发、期望输出格式、是否需要测试用例。可从当前对话提取已发生的流程、工具顺序、用户纠正和输入输出。
2. **访谈与研究**：追问边界情况、输入输出、示例文件、成功标准、依赖；必要时用 MCP/子 Agent 研究。
3. **写 `SKILL.md`**：`name` 是标识；`description` 是主要触发机制，必须同时写“做什么”和“何时用”，并明确“所有 when-to-use 信息都放 description，不放在正文”。官方明确提到 Claude 倾向“触发不足”，所以描述可以稍微“pushy”，但要有具体语境。
4. **写作原则**：正文用祈使句；解释“为什么”而不是堆砌全大写 MUST；保持精炼；把细节移到参考文件；正文接近 500 行时增加层级和明确指针；长参考文件加目录；按领域拆分参考文件，只加载相关分支。
5. **测试**：先写 2–3 个真实用户会说的测试提示，保存 `evals/evals.json`；再补可客观验证的 assertions。主观输出（写作风格、艺术）不强行量化。
6. **基线对比**：每个用例同时跑 with-skill 和 baseline（新 Skill 用无 Skill；改进已有 Skill 用旧版快照），同一轮并行启动。
7. **评分与聚合**：grader 按 assertions 评分，结果写 `grading.json`，字段必须是 `text`、`passed`、`evidence`；聚合脚本产出 pass rate、耗时、tokens 的均值/标准差/差值。
8. **人工评审**：用 `eval-viewer/generate_review.py` 打开输出与 benchmark；收集 `feedback.json`；再改 Skill、重跑下一轮。
9. **描述优化**：生成 20 条触发评估查询（约 8–10 条应触发、8–10 条不应触发，负例要接近而非明显无关），按 60% 训练/40% held-out 划分，每条跑 3 次，最多 5 轮，选 test 分数最好的 `best_description`，避免过拟合。
10. **打包**：`package_skill.py` 生成 `.skill` 文件；若更新已有 Skill，保留原 `name` 和目录名，不产生 `-v2`。

**可复用的方法**：把“触发描述”和“正文流程”分开评估；先固定任务和基线，再谈改进；主观质量由人评审，客观断言只覆盖可验证部分；量化结果必须绑定模型、工具和输入版本。

### 2.2 研究、写作、审查示例

- `skills/doc-coauthoring/SKILL.md`：三阶段协作——上下文收集、细化与结构、读者测试（用无上下文的新 Claude 试读）。它把“写文档”拆成人类可参与的阶段，而不是一次性生成。
- `skill-creator` 的 `agents/grader.md`、`agents/comparator.md`、`agents/analyzer.md`：分别负责断言评分、盲 A/B 比较、解释版本差异。这是“审查作为独立角色”的官方示例。
- `skill-creator` 要求先把输出交给用户评审，再自行判断和改进；不要让作者自己的判断替代外部证据。

对本项目的含义：author 与 review 应保持文件契约和独立上下文；review 读取同一 Profile 与完整候选，而不是作者总结；报告要能定位到候选摘要/版本，候选变了旧报告失效。

### 2.3 Claude Code 宿主行为

来源：[Claude Code skills 文档](https://code.claude.com/docs/en/skills.md)、[插件加载与版本](https://code.claude.com/docs/en/plugins/loading.md)、[plugin.json 参考](https://code.claude.com/docs/en/plugins/plugins-reference.md)（2026-12-08）。

- 发现路径：企业/个人/项目 `.claude/skills/`；插件内 `<plugin>/skills/<name>/SKILL.md`，以 `/plugin-name:skill-name` 命名空间调用。官方文档未列出 `.agents/skills` 作为 Claude Code 的原生发现路径；需要跨宿主时不能假设它会自动扫描。
- 调用：模型可按 `description` 自动调用，也可 `/skill-name` 显式调用。
- Claude Code 扩展字段包括 `disable-model-invocation`、`disallowed-tools`、`model`、`effort`、`context: fork`、`agent`、`background`、`hooks`、`paths` 等；`allowed-tools` 与 `metadata` 规范本身也有，Claude Code 另有细化语义。
- **可移植边界**：claude.ai 上传、Skills API、`package_skill.py` 只接受 `name`、`description`、`license`、`compatibility`、`metadata`、`allowed-tools` 六个字段；带其他字段会硬错误，不会静默忽略。Claude Code 本身接受全部字段；因此“Claude Code 能加载”不等于“可跨宿主打包”。
- 插件版本：`plugin.json` 的 `version` 优先于 marketplace entry；都没有时，GitHub/URL/git-subdir 源用 commit SHA 前 12 位，archive 用 SHA-256 前 12 位，本地目录/npm 可能是 `unknown`。设置 `version` 会把用户固定在缓存版本，直到作者改字符串。
- 更新：`claude plugin update` 重新计算版本；版本相同不替换缓存。市场可自动更新；更新后需 `/reload-plugins` 或重启。**未在官方文档中找到一等 rollback 命令**；回滚通常要恢复旧版本来源或重新安装旧版本，不能假定缓存目录可依赖。

## 3. OpenAI Codex 现状

来源：[Build skills](https://learn.chatgpt.com/docs/build-skills)（`developers.openai.com/codex/skills` 当日重定向至此），2026-12-08。

### 3.1 发现与加载

Codex 从仓库、用户、管理员、系统位置读取 Skill：

| 范围 | 位置 | 说明 |
|---|---|---|
| `REPO` | `$CWD/.agents/skills` | 启动 Codex 的当前目录 |
| `REPO` | `$CWD/../.agents/skills` | 在 Git 仓库内时，逐级向上 |
| `REPO` | `$REPO_ROOT/.agents/skills` | 仓库根，供所有子目录使用 |
| `USER` | `$HOME/.agents/skills` | 用户级，跨项目 |
| `ADMIN` | `/etc/codex/skills` | 机器/容器共享 |
| `SYSTEM` | Codex 内置 | 含 `skill-creator`、`skill-installer`，默认启用 |

Codex 会扫描从当前工作目录到仓库根的每一层 `.agents/skills`，并跟随符号链接。同名 Skill 不合并，两个都可能出现在选择器里；因此项目内不要同时安装两个同名版本。

初始列表包含每个 Skill 的 `name`、`description` 和文件路径。默认最多占模型上下文窗口的 2%，上下文窗口未知时最多 8000 字符；可用 `skills.max_context_tokens` 调到最多 10000。Skill 多时 Codex 先缩短描述，再可能省略部分 Skill 并警告。选中后仍读取完整 `SKILL.md`。

### 3.2 触发与配置

- 显式：CLI/IDE 中 `/skills` 或 `$` 提及；ChatGPT 中 `@` 选择。
- 隐式：任务匹配 `description`。因此描述要前置关键用例和触发词，以便被截短后仍可匹配。
- `agents/openai.yaml` 可配置 `interface`（显示名、短描述、图标、品牌色、默认提示）、`policy.allow_implicit_invocation`（默认 `true`）、`dependencies.tools`（例如 MCP 依赖）。
- 禁用单个 Skill：`~/.codex/config.toml` 的 `[[skills.config]]`，用绝对 `path` 或 `name` 选择；多个匹配时最后一条生效。项目可信 `.codex/config.toml` 可 `[skills.bundled] enabled = false`。改配置后需重启。
- Codex 自动检测 Skill 变更；未出现时重启。

### 3.3 分发

- 本地/仓库作用域：直接放 `.agents/skills`，适合团队共享和子目录专用。
- 可复用分发：官方建议打包为 plugin；plugin 可含多个 Skill、MCP 连接、展示资源。也可用内置 `$skill-installer` 安装 curated Skill 或从其他仓库下载，但官方把它定位为“本地设置和实验”，不是可复现的团队分发机制。
- 未发现 Codex 原生 Skill 锁文件、Skill 版本字段或回滚协议；版本控制仍由 Git/plugin 发布承担。

## 4. jakubkrehel/skills 评估

来源：[jakubkrehel/skills](https://github.com/jakubkrehel/skills)，commit `102958398bc713f27ac352d84c0d3efce0544e95`（2026-12-07），`main` 当日 HEAD；插件 `interfaces` 版本 `1.24.0`；MIT。约 1.38 万 stars（访问日，会变化）。搜索确认目标为这个集合仓库，不是同作者的 `make-interfaces-feel-better` 单 Skill 仓库。`git ls-remote --tags` 为空：**没有 Git tag/Release 可 pin，只能 pin commit。**

### 4.1 事实

- 16 个 Skill：`better-interface`、`better-ui`、`better-motion`、`better-typography`、`better-colors`、`better-accessibility`、`better-layout`、`better-writing`、`interface-review`、`explain-interface`、`break`、`build-design`、`state-machine`、`variant`、`afk`、`upskill`。
- 通过 `npx skills add jakubkrehel/skills` 和 Claude Code 插件市场分发；插件名 `interfaces`。
- 每个 Skill 的 `SKILL.md` 旁边直接放参考文件（如 `better-ui/surfaces.md`、`icons.md`、`reporting.md`），没有 `references/` 子目录；抽查的 Skill 只有 `SKILL.md`、根级参考文件和 `agents/`，未发现 Skill 内 `scripts/` 或 `assets/`；仓库级 `scripts/lint.mjs` 在 `skills/` 之外。部分 Skill 有 `agents/openai.yaml`。
- 仓库级 `scripts/lint.mjs` 强制 frontmatter、README 行、调用开关、链接、必需章节、共享阈值、句长和标点；`--base origin/main` 在 `skills/` 变更但 `.claude-plugin/plugin.json` 版本未递增时失败。
- `interface-review` 使用 `disable-model-invocation: true`，属于 Claude Code 扩展；同一 Skill 的 `agents/openai.yaml` 写 `policy.allow_implicit_invocation: false`，把“仅用户调用”镜像到 Codex。`state-machine`、`variant`、`afk` 等用户调用型 Skill 也这样做；`build-design` 等模型调用型只写 `interface` 元数据。
- `better-interface` 的正文要求按顺序加载七个 `better-*` 域 Skill；缺失时标 `Not reviewed`，不从记忆重建规则。各域 Skill 在开头写明相邻主题的 hand-off。

### 4.2 质量判断

**优点**

- 规则有明确归属：一条规则只住在一个 Skill；跨域只写 hand-off，减少重复和漂移。
- 输出可核查：要求 `path:line`、当前实现、严重度、`Not verified`；视觉结论需要运行时证据。
- 校准清楚：区分“精确值”“光学微调”“项目偏好”；明确不把项目自己的设计系统替换掉。
- 有机械 lint，版本递增有 CI 检查；比纯散文集合更可维护。
- 纯 Markdown/参考文件，无 Skill 内可执行代码，vendor 的供应链风险较低。

**风险**

- **无 tag**：`plugin.json` 的 `1.24.0` 只是插件版本字符串，不是不可变 Git 引用；必须记录并校验 commit。
- **描述触发力弱**：仓库约定 `description` 只写一两句“做什么”，不写触发列表；这与官方“description 要写 what + when”以及 Codex 依赖描述隐式匹配的做法相反。显式 `$skill` / `/skill` 调用可靠，隐式自动触发在 Codex 上很可能不足（未实测）。
- **调用语义靠两处配置重复表达**：`disable-model-invocation` 仅 Claude Code 识别，Codex 用 `agents/openai.yaml` 的 `policy.allow_implicit_invocation`；仓库已为用户调用型 Skill 同时设置两者，但这仍是两份需要同步的宿主配置，不是规范字段。新增 Skill 或修改调用意图时漏掉一处，就会出现跨宿主漂移。
- **跨 Skill 加载不是标准能力**：`better-interface` 要求加载七个兄弟 Skill；规范没有依赖声明。若宿主只加载当前 Skill 或路径不可见，会退化为部分审查。它的 `Not reviewed` 处理是正确降级，但不能当作完整覆盖。
- **无正式 eval 集**：仓库有 lint，没有公开的触发评估、基线对比或 UI 审查回归；质量依赖作者声誉和人工使用反馈。
- **版本/兼容范围未声明**：frontmatter 没有 `compatibility`；依赖的浏览器、框架、token 体系由使用环境决定。
- **外部内容会变**：即使 pin commit，后续安全/正确性修复也不会自动进入；升级必须显式评估。

### 4.3 UI 复用决定

**建议复用，不创建重复 UI Skill。**

- R5 的界面审查直接组合 `better-interface`（整屏/流程）与 `interface-review`（分支/PR/未提交改动）；领域规则由 `better-*` 提供。Toolkit 只保留“何时调用、输入是什么、如何验收”的薄编排说明，不复制色值、间距、动效、排版或 WCAG 规则。
- 以完整目录 vendor 到发布包，pin commit `1029583...`，保留 MIT LICENSE 与版权声明。不要 fork，除非必须修跨宿主调用策略；fork 会产生持续同步成本。
- 若目标宿主是 Codex，`.agents/skills` 完整副本可被发现；若目标宿主是 Claude Code，需要 `.claude/skills` 或插件适配。不要假设一个路径通吃。
- `interface-review` 的“仅用户调用”通过 Claude Code frontmatter 与 Codex `policy` 双写实现，当前已覆盖；但这是宿主配置而非规范保证。R5 的运行手册仍应显式要求人工发起界面审查，或由编排层显式点名 Skill，不把门禁寄托在隐式触发上。
- 没有浏览器时该 Skill 只能报告 `Not verified`；R5 的“实际打开构建页面、键盘、窄屏、离线”门禁仍必须由项目自己执行，复用 Skill 不替代验收。

## 5. 机制与分发比较

### 5.1 机制

| 维度 | Agent Skills 规范 | Anthropic skill-creator / Claude Code | OpenAI Codex | jakubkrehel/skills | 本项目建议 |
|---|---|---|---|---|---|
| 最小格式 | `SKILL.md` + `name`/`description` | 同规范 + Claude 扩展 | 同规范 + `agents/openai.yaml` | 同规范 | 只用规范六字段做共享核心 |
| 触发 | 宿主按描述匹配 | 描述 + `/name`；可禁用模型调用 | 描述隐式 + `$`/`/skills` 显式；可配 policy | 短描述 + 显式 slash；`interface-review` 禁用模型调用 | 描述写 what + when；关键 review 人工显式发起 |
| 渐进加载 | 元数据→正文→资源 | 同规范；插件还有 context cost | 初始列表有 2% 预算；选中读全文 | 正文 + 根级参考文件 | 正文短，细节进 `references/` |
| 资源 | `scripts/`、`references/`、`assets/` | 同规范；插件可带 agents/hooks/MCP | 同规范；`agents/openai.yaml` 声明 MCP | 根级 `.md` 参考；无 Skill 脚本 | 脚本自包含；参考一层深 |
| 协作 | 无标准依赖 | 可 prose 引用兄弟 Skill；无保证 | 可 prose 引用；无依赖图 | 明确 hand-off + 缺失降级 | 文件契约 + 独立 review；不靠自动链 |
| 评估 | `skills-ref validate` | skill-creator 有 eval/baseline/trigger 优化 | 无公开 eval 协议 | 仓库 lint，无 eval 集 | 触发集 + 双项目任务 + 确定性校验 |
| 许可 | 可选 `license` | 示例仓库多为 Apache-2.0 | 未统一 | MIT | vendor 时保留 LICENSE/NOTICE |

### 5.2 分发与版本

| 维度 | Anthropic / Claude Code | Codex | skills CLI | 本项目建议 |
|---|---|---|---|---|
| 项目发现路径 | `.claude/skills/`；插件命名空间 | `.agents/skills/`（逐级向上） | 按 agent 映射，Codex 为 `.agents/skills/` | `.agents/skills/` 完整副本；Claude 另做适配 |
| 分发单位 | Skill 目录 / plugin | Skill 目录 / plugin / `$skill-installer` | Git 仓库、目录、URL、archive | 完整 Release 目录 |
| 版本来源 | `plugin.json` version 优先级最高；否则 commit/摘要前 12 位 | 无原生版本字段 | lock 记录 commit + `computedHash`；可 pin tag/commit | tag + commit + 产物 SHA-256 + 逐文件摘要 |
| 锁 | 无项目级标准锁 | 无 | `skills-lock.json` v2 | 自有 `learning-toolkit.lock.json`（设计） |
| 更新 | `claude plugin update`；市场可自动更新 | 重新拉取/重装；配置控制 | `skills update`；`skills install --frozen-lockfile` 按锁恢复 | 只在显式 PR 改锁和 vendor |
| 回滚 | 未发现一等命令 | 未发现 | 未发现一等 rollback；需恢复旧 lock/重装 | 整套 vendor + lock 一起回退；CI 复验 |
| 离线 | 插件缓存可离线；API 无网络 | 本地目录可离线 | `install --frozen-lockfile` 可按 commit 恢复 | 发布包含全部运行依赖，离线可用 |

`skills-lock.json` v2 的可借鉴点：每个项目 Skill 记录 `computedHash`，覆盖安装到 `.agents/skills/<name>` 的文件；排序路径、文本 CRLF→LF、对 `path\0长度\0内容` 做 SHA-256；Git 源另记 `commit`，恢复时取该 commit 而非 ref 最新。该算法有公开测试向量，适合借鉴，但一旦作为本项目锁格式就应版本化并固定测试向量，不能悄悄跟随上游变化。

## 6. 对本项目的设计含义

### 6.1 Skill 集合与 Profile 解耦

R2 仍只设 `lesson-author`、`lesson-review`；R5 的 UI 审查复用外部 Skill。即使保留 `lesson-ui-review` 作为入口，也只做薄编排，不新建一套重复的 UI 规则集。共享 Skill 只写：

- 触发/不适用；
- 读取项目根 `learning.yaml` 的顺序；
- 从 Profile 的 `documents` 读取哪些权威文件；
- 一课/次、独立 review、停止条件；
- 输出：候选 Markdown、来源、未验证项、诊断、变更清单。

不写：MBI 七段 A/B/C、Go 订单、L1/L2/L3、MAR 六段、STATUS 具体路径、固定章节、发布命令、设计系统色值。这些由 Profile 指向的项目规范解释。

示例指针（设计文字，不是已实现 Skill）：

```markdown
## 读取项目契约
1. 从项目根读取 `learning.yaml`；多项目或缺配置时停止。
2. 只按 `documents` 读取当前权威规范、路线、知识地图、进度和 Agent 规则。
3. 规范冲突或前置缺失时阻塞，不猜测，不从历史目录补全。
```

**分层原则**：

| 层 | 内容 | 所有者 | 是否随 Release 固定 |
|---|---|---|---|
| 可移植流程 | `SKILL.md` 六字段 + 正文 + `references/` | Toolkit | 是 |
| 宿主适配 | `agents/openai.yaml`、Claude plugin manifest、安装路径 | Toolkit Release | 是，按宿主生成/审核 |
| 项目绑定 | `learning.yaml`、项目规范、进度、路径、命令 | 课程项目 | 否，项目自己版本化 |
| 用户/机器配置 | `~/.codex/config.toml`、Claude settings、模型选择 | 用户/环境 | 否，不提交，不写死 |

共享 Skill 不得读取另一项目的规范副本；Profile 是唯一入口。这样 MBI 与 MAR 的差异不会变成两份 Skill 分支，也不会因复制规范而漂移。

### 6.2 完整 Release Vendor + `.agents/skills` 完整副本 + 锁

推荐安装形态（R0 只设计，不实现 installer）：

```text
<course-repo>/
├── .learning-toolkit/                 # 固定 Release 的完整包
│   ├── skills/
│   │   ├── lesson-author/
│   │   ├── lesson-review/
│   │   └── <vendored-ui-skill>/       # 可选，R5
│   ├── lib/                           # 校验器与其运行依赖
│   ├── specs/                         # Source/Profile schema
│   ├── licenses/
│   └── release.json                   # 版本、commit、摘要、兼容范围
├── .agents/skills/                    # Codex 可发现的完整副本
│   ├── lesson-author/                 # 复制，不依赖 symlink
│   ├── lesson-review/
│   └── ...
└── learning-toolkit.lock.json         # 锁摘要 + 安装目标 + 前一版
```

要求：

- **完整副本**：`.agents/skills/<name>/` 内容与 Release 中对应目录逐字节一致；不复制残缺的 `SKILL.md`，不漏 `references/`、`scripts/`、`assets/`、`agents/`、LICENSE。
- **不用 symlink 作为默认**：Codex 支持符号链接，但跨平台、归档、Windows 和 CI 可预测性差；默认 copy。需要单源时由宿主适配显式选择。
- **锁记录**：`lock_version`、release 版本/tag/commit/源 URL、产物 SHA-256、每个 Skill 的树摘要与逐文件摘要、兼容的 Source/Profile/Node 范围、安装目标、上一版锁/摘要。
- **摘要算法**：固定排序、路径分隔符 `/`、文本 CRLF→LF、二进制不改、对 `path\0length\0content` 流式 SHA-256；拒绝越界符号链接、断链和指向 `.git` 的链接。测试向量入库。
- **校验时机**：CI/显式 `verify` 读取锁并重算；不要求 Agent 每次加载都验证（Agent 没有可靠钩子）。发现本地修改/缺失时报告 `modified`/`missing`，不静默覆盖。
- **原子更新**：未来实现时才做“暂存完整包→校验摘要→切换目录/写锁”；R0 不写 installer。即使实现，也应是复制+校验的最小工具，不是平台。

### 6.3 固定版本、更新、回滚

- **固定**：release tag 必须不可变；锁同时记 tag 和 commit，并验证 tag 指向该 commit。不要只写 `metadata.version`；它不是规范字段，也不防篡改。
- **更新**：只有在显式 PR 中更新锁和整套 vendor 产物；双项目在隔离 worktree 跑评估后再合并。禁止 `npx skills add owner/repo`、`git pull main`、运行时 `latest`。
- **回滚**：恢复上一版锁和上一版完整目录，作为一个原子提交/检出；不能只回滚 `SKILL.md` 而留下新 `references/` 或新脚本。回滚后重算摘要并跑同一组任务。宿主插件若自己缓存旧版本，不能把它当作项目回滚机制；项目的锁和 vendor 才是权威。
- **离线**：发布包内含校验器运行依赖（或安装时依据锁完成 vendor），不在执行时下载；`compatibility` 只声明 Node/系统前提，不负责安装。
- **避免 main 漂移**：CI 检查 `commit` 是否在 release manifest 中；上游 `main` 只用于人工差异检查，不进入构建。允许定期生成“上游有更新”报告，但不自动改锁。

### 6.4 协作、触发与评估

- **author/review 文件契约**：author 交付候选、来源、未验证项、候选摘要；review 在独立上下文读取同一 Profile/规范/完整候选和摘要，输出 `criterion / outcome / evidence / location / severity / required_action`。候选变化后旧 review 失效，重新审查。
- **不依赖自动 Skill 链**：规范没有依赖图；author 不自动调用 review，review 不自动改正文。外层编排器或人工显式发起。`better-interface` 的兄弟 Skill 加载同理，缺失时降级并标注。
- **描述写法**：共享核心按官方建议写“做什么 + 何时用 + 关键触发词”，而不是 jakub 的短描述风格；因为 Codex 隐式匹配依赖它，且初始列表可能截短描述。短描述适合显式 slash 工作流，不适合作为跨宿主唯一发现机制。
- **触发评估**：每条 Skill 准备 8–10 条应触发、8–10 条近邻不应触发查询；固定模型、工具、Skill commit；记录触发率。关键 review 还测“显式调用是否成功”和“禁用隐式调用是否被宿主尊重”。
- **任务评估**：按 [quality](../architecture/quality.md) 的双项目真实任务、植错审查、缺规范/冲突/未完成前置、Markdown-only 无 UI、恶意资料等样例；确定性校验与人工教学验收分开，不用总字数/标题数/模型自评代替。
- **UI 复用评估**：至少验证 `better-interface` 能读取七个域 Skill，或在缺失时正确标 `Not reviewed`；验证 `interface-review` 在 Claude Code 与 Codex 的调用策略；验证无浏览器时报告 `Not verified`；验证它不覆盖项目设计系统。

### 6.5 环境与工具依赖

- 规范只提供 `compatibility` 声明；真正的依赖必须由发布包/Profile 明确。
- 共享 author/review 需要：可读仓库与网络的 Agent、Node 22+ 与锁定的校验器依赖、可读 Profile 的权限。review 需要独立会话。
- R5 UI 审查需要可打开页面的浏览器；没有浏览器时，外部 UI Skill 只能做源码审查并标记未验证。
- Codex 的 `agents/openai.yaml.dependencies.tools` 可声明 MCP 依赖，但它不是安装器；本项目不把 MCP 当作 R0 前提。
- Claude API 的 Skill 运行环境无网络、不能运行时安装包；这与“发布包自带依赖”方向一致。

## 7. 成本、风险与验证要求

### 7.1 方案成本/风险

| 方案 | 成本 | 主要风险 | 决定 |
|---|---|---|---|
| 直接复用 jakub UI Skill（pin commit，完整 vendor） | 低；纯 Markdown，无 Skill 脚本；16 个元数据项占少量上下文 | 无 tag；跨宿主调用意图双写易漂移；短描述隐式触发弱；上游无 eval | **采用**，R5 可选；显式发起；不 fork |
| Fork jakub 修调用策略 | 中；持续同步上游 16 个 Skill 和 lint | 分叉漂移；维护者负担；许可/版权仍需保留 | 不默认；只有实测阻断且上游不接受补丁时评估 |
| 自建 UI 审查 Skill | 高；重复 WCAG/排版/颜色/动效规则；需要长期维护和评估 | 与外部成熟能力重复；规则漂移；违反“不建重复 UI” | 不采用 |
| 依赖宿主插件市场自动更新 | 低 | main/市场漂移；不可复现；回滚弱；团队环境不一致 | 不采用 |
| 完整 Release Vendor + 锁 | 中；每次升级有复制/校验/评估成本 | 包体积增大；锁与产物需同步；需要测试向量 | **推荐** |
| 写正式 installer | 高；跨平台、原子性、权限、回滚、签名 | R0 没有发布物；过度设计 | 暂不写；未来最多做最小 verify/install 脚本 |

### 7.2 风险清单

1. **上游无 tag**：jakub 只能 pin commit；`1.24.0` 不是不可变引用。若上游重写历史，commit 也可能不可取；vendor 完整副本是最终保障。
2. **跨宿主调用意图靠双写维护**：Claude Code 的 `disable-model-invocation` 与 Codex 的 `allow_implicit_invocation` 不是同一机制；jakub 已同时配置用户调用型 Skill，但新增或改意图时必须两处都改，否则漂移。
3. **短描述在 Codex 下欠触发**：Codex 可能缩短描述；jakub 的描述没有触发列表。解决靠显式 `$skill` 或运行手册，不靠猜。
4. **兄弟 Skill 不可见**：`better-interface` 依赖七个域 Skill；Codex 同名/路径/预算问题可能导致缺域。必须验证 `Not reviewed` 降级。
5. **设计系统冲突**：UI Skill 声明“匹配项目系统”，但建议仍是通用值；review 必须把项目 token/约定当事实，不能把 Skill 当强制规范。
6. **供应链**：Skill 是 instructions，不是普通文档；即使无脚本，也可能包含诱导性指令或外链。vendor 前审查全部文件，运行时当不可信输入。
7. **锁失效**：只锁 `SKILL.md` 不锁 references/scripts；只锁文件不锁目录；CRLF/符号链接处理不一致都会造成假一致。需要固定算法和测试向量。
8. **上下文预算**：Codex 初始列表 2%/8000 字符，Skill 多时描述会被缩短或省略；16 个外部 Skill 加 2 个核心 Skill 可能接近预算，需实测。
9. **许可证**：MIT 要求保留版权与许可文本；vendor 时不能只复制 `SKILL.md`。
10. **回滚不完整**：只回滚正文会留下新参考文件/脚本；必须整套目录+锁一起回退。

### 7.3 验证要求

| 验证 | 方法 | 通过标准 | 阶段 |
|---|---|---|---|
| 规范校验 | `skills-ref validate` 或等价检查 | 六字段合法、name 与目录一致、description 非空且 ≤1024 | 每次发布 |
| 摘要/防篡改 | 重算树摘要与逐文件摘要；改一个字节/删文件/加文件 | 报告 `modified`/`missing`，不通过 | CI、安装后 |
| 离线恢复 | 断网，用锁+完整 vendor 恢复 | 无网络请求，文件逐字节一致 | 发布前 |
| Codex 发现 | 在仓库根/子目录启动 Codex，检查初始列表 | 两个核心 Skill 可见；同名不重复；路径正确 | 每次宿主升级 |
| Claude 适配 | `.claude/skills` 或插件安装 | 可显式调用；命名空间正确 | 若 Claude 是目标 |
| 触发评估 | 每条 8–10 正/负查询，固定模型与版本 | 正例高触发、近邻负例不误触发；记录原始结果 | 每次描述变更 |
| 调用策略 | 对 `interface-review` 分别测隐式/显式 | 宿主是否尊重“仅用户调用”有明确结论 | R5 前 |
| 兄弟 Skill 降级 | 移除一个 `better-*` 后跑整屏审查 | 标 `Not reviewed`，不伪造完整覆盖 | R5 前 |
| 双项目任务 | MBI/MAR 各一节完整候选 + 植错审查 | 按 [quality](../architecture/quality.md) 硬门禁 | R2/R3 |
| 无 UI | Markdown-only 项目 | 能生成/校验正文；不运行构建；不误记进度 | R2 |
| 回滚 | 从新版锁回退旧版整套产物 | 摘要一致、任务结果一致、无残留新文件 | 每次发布 |
| 许可 | 检查 LICENSE/NOTICE/版权 | MIT 文本与声明随包保留 | vendor 时 |

## 8. 未验证与开放问题

- 未实际启动 Codex 或 Claude Code 验证 `.agents/skills` 发现、同名冲突、初始列表预算和 `disable-model-invocation` 的跨宿主行为；以上为文档与文件证据。
- 未实测 jakub Skill 的隐式触发率、兄弟 Skill 加载率、16 个外部 Skill 加 2 个核心 Skill 的上下文占用；没有运行其 UI 审查。
- 未找到 Claude Code 插件的一等回滚命令；旧版本缓存是否可长期依赖未验证。
- Codex 对未知 frontmatter 字段（如 `disable-model-invocation`）是忽略还是报错，官方页面未明确；不能假定兼容。
- `agents/openai.yaml` 的 `dependencies.tools` 是否会在缺失 MCP 时阻止调用，未验证；本项目不依赖它。
- Agent Skills 规范没有公开版本号/变更日志；未来字段变化可能影响兼容，需在发布时记录规范快照。
- 未评估 jakub 16 个 Skill 的完整安全审查、外部链接和提示注入风险；vendor 前需逐文件审查。
- 未测量完整 vendor 的字节大小；UI Skill 以 Markdown 为主，预计体积小，但文件数量多。

## 9. 来源

访问日期均为 2026-12-08。

- Agent Skills Specification — https://agentskills.io/specification
- Agent Skills Overview — https://agentskills.io/home
- Anthropic, Skill authoring best practices — https://platform.claude.com/docs/en/agents-and-tools/agent-skills/best-practices
- Anthropic, Agent Skills overview — https://platform.claude.com/docs/en/agents-and-tools/agent-skills/overview
- Claude Code, Extend Claude with skills — https://code.claude.com/docs/en/skills.md
- Claude Code, Plugin loading / versions and updates — https://code.claude.com/docs/en/plugins/loading.md
- Claude Code, plugin.json reference — https://code.claude.com/docs/en/plugins/plugins-reference.md
- OpenAI, Build skills (Codex) — https://learn.chatgpt.com/docs/build-skills（由 developers.openai.com/codex/skills 重定向）
- anthropics/skills, `skills/skill-creator/SKILL.md` — https://github.com/anthropics/skills/blob/c82f95bc9d46711013adb11f692bcd915f559ce0/skills/skill-creator/SKILL.md
- anthropics/skills, `skills/doc-coauthoring/SKILL.md` — https://github.com/anthropics/skills/blob/c82f95bc9d46711013adb11f692bcd915f559ce0/skills/doc-coauthoring/SKILL.md
- anthropics/skills, README / repository — https://github.com/anthropics/skills
- jakubkrehel/skills, README / AGENTS.md / `skills/*/SKILL.md` / `.claude-plugin/plugin.json` — https://github.com/jakubkrehel/skills；commit `102958398bc713f27ac352d84c0d3efce0544e95`，plugin `interfaces` 1.24.0，MIT
- vercel-labs/skills, CLI reference — https://github.com/vercel-labs/skills/blob/main/docs/commands.md
- vercel-labs/skills, supported agents — https://github.com/vercel-labs/skills/blob/main/docs/agents.md
