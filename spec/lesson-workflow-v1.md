# 单课 Markdown 生产闭环 v1

默认由可信本机宿主运行一课的 Skills；Toolkit 只提供固定安装、确定性检查点和绑定摘要的所有者批准。没有 Renderer、HTML、发布、进度回写或 Agent 调度。

## 宿主编排（默认）

| 深度 | 用途 | 交付 |
|---|---|---|
| Basic | 操作者确认的错别字、排版或其他非语义正文编辑；仅已有 Draft | 只校验，仍是 Draft，不产生独立审查或可批准结果 |
| Standard | 新课默认；事实、工程证据或实质教学变更至少选此级 | 一次独立综合审查，覆盖共享教学与项目专业契约 |
| Deep | 样板、核心机制、复杂工程或阶段复盘 | 一次综合审查 + `extra_reviews` 指定的独立专项；只补查各自范围 |

1. 在现有 macOS/Linux（含 WSL）项目工作区固定安装 Toolkit。操作者选择一课，确认 Profile、知识地图、进度、项目工程与来源，记录固定 SHA 和允许读取的字节。传宿主 v1 JSON 计划：`id`、`content_root`、`package_manifest`、`project_commit`、`inputs`、`permissions`、`prerequisites`、`engineering` 与下文 Worker v2 的同名字段含义相同；不填写 `mode`、`author` 或 `reviewer`。`review_level` 默认 `standard`，`change` 默认 `new`，已有 Draft 选 `editorial` 或 `substantive`。Basic 只需 `permissions.author`；Deep 另传非空 `extra_reviews` 字符串数组，逐项写专业补查范围。`max_revisions` 默认 2（不含初稿）。
2. 从同一安装运行预检，输出由操作者控制、位于项目外且尚不存在，父目录已存在：

   ```sh
   toolkit="$project/.learning-toolkit/bin/learning-toolkit.mjs"
   node "$toolkit" lesson-check --project "$project" --plan "$plan" --output "$run"
   ```

   `inputs` 列齐 Profile 指向的规范、扩展、权威进度、发布记录及实际使用的既有来源；工程文件、候选外资源、实测记录也要固定。已发布前置只传 `id`；未发布前置另传其绝对 `run`，并由独立授权的项目任务将其确切源码与主报告放入工作区、标为 `content-ready`。历史 Worker 批准可用；宿主不会代你复制或提升。

   对没有 Toolkit run 的历史人工批准（如 MBI 02B），可改传 `{"id":"02B","owner_approval":{"path":"docs/markdown/02b-acceptance.md","approver":"<实际课程所有者>","review_sha256":"<已批准 review.json 原字节摘要>"}}`。操作者须从正式所有者决定核实身份、确切报告和源码，把决策文件及结果附件列入固定 `inputs`。只接受 Validator 已验的 Content Ready 源及相同报告、此前置的前置已发布；不得用无签字或不同版本的文档补造批准。此迁移入口只用于宿主。
3. 在 Codex 宿主交给作者：**“用固定的 `$lesson-author` 写计划中的一课；项目根为 `<project>`，只读获批输入，只写预检返回的 `candidate` Draft，运行同包 Validator，报告实际检查与未验证项。”** 作者交付后，操作者绑定实际作者会话标识：

   ```sh
   node "$toolkit" lesson-check --run "$run" --author-context "$author_context"
   ```

   绑定重跑 Validator。Basic 对照预检基线，除正文外不得改结构、来源或资源；工具不能自动判断正文是否改变语义，操作者负责分类。Basic 不输出审查任务，`result.json` 状态为 `draft`。
4. 对 Standard/Deep，在宿主新建不继承作者对话的子代理或新会话；不能提供时交给独立人工。**“用固定的 `$lesson-review`；只读 `<project>` 的授权输入与 `<candidate>`，不读作者日志或上下文；按 `reviews[]` 的 `scope`、`invocation` 和 `output` 交付同一摘要的报告对，记录实际独立上下文、模型/工具版本、真实权限、所做检查与限制。”** 同一个综合 Reviewer 核查通用与项目专用标准，不重复跑专业审查。只读宿主可返回报告正文，由可信操作者将原字节和 `review.json` 写入指定目录。未独立审查或缺核心证据，停止；不能改名自评。

   ```sh
   node "$toolkit" lesson-check --run "$run"
   ```

   只在必要时修订：`changes-required` 后保留旧候选和报告，另授权作者在同一目标生成新 Draft，再绑定新摘要并独立复审。未改摘要、复用上下文或报告、候选和固定输入变更、重复课号、超限、`blocked` 均不晋升。检查点按运行目录互斥，已完成运行不能重跑；同一工作区的同一目标只交一个操作者，切勿并行编辑。中断残锁或不可恢复的输入改动须人工检查，使用新输出路径重试，不覆盖历史。

   检查点只读验证工作区安装，如有未完成安装，先从受信任的包显式 `verify` 或 `install`。失败审查的候选字节与报告留在本轮输出；作者修改现有 Draft 必须另有明确授权。
5. 收齐通过报告后生成 `result.json`（`status: reviewed`）和 `result_sha256`，源包仍为 Draft。所有者逐项核对后按[批准命令](#状态权限与平台)授权；批准记录不替代项目的内容晋升或发布事务。

宿主使用既有权限和会话；不需要空 HOME、第二次登录、容器、离线模型或 `sandbox-exec`。每个角色的推理目的地和外部工具权限分别获准。输入摘要与候选检查是对可信操作者的检测，不是只读沙箱，也不能阻止同 UID 读取无关文件、外发或后台介入。使用宿主的只读/工具控制；无法区分推理与其他目的地时记录限制并由操作者显式接受，否则停止。需要进程树强制隔离时选下述 Strict，不把 Deep 当作隔离级别。

## 兼容 Worker 自动化（可选）

`lesson-run` 继续执行 **author → validate → 独立 review → 有限修订**。旧调用方、记录和 Strict 能力保留；日常流程不要求包装器、调度、进程生命周期或模型认证由 Toolkit 管理。Worker 计划中的 `standard` 是执行模式名，不是宿主的审查级别选项。

### Worker 操作者输入

将固定包安装到包含权威规范和工程证据的项目。输出为项目外、操作者控制目录下的新路径，父目录须已存在。运行中的候选、报告、会话证据和验收决策均留在输出目录。请勿并行编辑本次授权输入。

```sh
node "$project/.learning-toolkit/bin/learning-toolkit.mjs" lesson-run \
  --project "$project" --plan "$plan" --output "$run" --format json
```

v2 计划默认使用 **Standard**。也可以在计划里写 `"mode": "standard"` 或用 `--mode standard`，两处均指定时必须一致。Standard 支持 macOS 和 Linux（含 WSL），在现有 Git 工作区调用，允许未提交文件。运行先校验 `project_commit` 与当前 HEAD，再按 `inputs` 的逐文件 SHA-256 将授权的当前字节复制到 `$run/project`，并复制固定安装和它的 Skill 发现项。只批准课所需的资料，避免复制整仓、无关配置、凭据、个人资料、未授权的工程文件或既有 Agent 对话。

```json
{
  "version": 2,
  "id": "02C",
  "content_root": "content",
  "package_manifest": "<可信 release.json 原字节 SHA-256>",
  "project_commit": "<工程 HEAD 的完整 Git 提交 SHA>",
  "inputs": {
    "learning.yaml": "<原字节 SHA-256>",
    "evidence/engineering-result.json": "<原字节 SHA-256>"
  },
  "permissions": {
    "author": {
      "inference": "https://api.openai.com",
      "external_access": "denied",
      "accept_limitations": true
    },
    "reviewer": {
      "inference": "https://api.openai.com",
      "external_access": "denied",
      "accept_limitations": true
    }
  },
  "author": "/trusted/bin/course-author",
  "reviewer": "/trusted/bin/course-reviewer",
  "max_revisions": 2,
  "prerequisites": [{"id": "02B", "run": "/private/operations/run-02b"}],
  "engineering": [{"path": "evidence/engineering-result.json", "sha256": "<与 inputs 一致>"}]
}
```

- `inputs` 示例只展示两个条目。实际计划须列 Profile 指向的所有权威文件（文档、扩展、进度、发布记录），以及每个需要的原始材料、工程记录和资源，包括引用的前置课程资源。不允许隐藏路径、符号链接和特殊文件。固定 Toolkit 与从已批准运行导入的前置课另外进入投影。操作者应将这些内容和待生成候选都计入远程推理的授权范围。固定 HEAD 标记工程基线，逐文件摘要固定此次选用的工作区字节。
- 每个角色独立授权 `inference`（`"local"` 或 HTTPS 源站）与 `external_access`（`"denied"` 或 `"authorized"`，后者须说明 `external_scope`）。推理授权仅覆盖选定输入和目的地。外部权限涵盖如 Web、MCP、命令发起的网络请求等。Worker 须配置与许可匹配的 Agent 权限，使用原生沙箱、只读能力及工具限制，并记录实际限制。若无法强制区分推理与其他目的地，操作者须以 `accept_limitations: true` 接受真实权限边界。Runner 不配置服务或代理，不提供外部目的地白名单。
- **Strict 兼容规则**：既有 `version: 1` 计划始终走 Strict，允许显式添加 `--mode strict`。迁移到 Standard 必须升级 `version` 至 2、增加项目与输入摘要及双角色权限、移除 `author_network` 并更新 worker 以提交会话凭据。v2 也可显式选 Strict，使用原 Strict 计划字段。Strict 仍需要无链接、无特殊文件且不含无关资料的干净输入快照，在有 `sandbox-exec` 的 macOS 运行。其他平台会在启动 worker 之前阻塞。

- `content_root` 必须是 Markdown-only Profile 声明的根。`prerequisites` 仅列本课的直接知识前置：已发布不需 `run`；未发布引用同项目已批准运行，闭环按该运行的记录递归核对，并在新快照检查原工程证据和资源。普通 `validate` 校验被依赖的 `content-ready` 源包及其独立审查；闭环另外要求已绑定的所有者批准，不能只信状态字符串。
- `engineering` 列出当前课程门禁所需的固定工程原件或既有实测记录，必须显式提供；只有项目确认无此要求时才传空数组。Toolkit 对照 SHA-256，不执行课程代码，也不替项目判断记录是否真的证明工程完成。`prerequisites: []` 的含义同理。项目不需改 Profile 或 Source 版本。上游课程规范不由本仓库覆写。
- `max_revisions` 默认 2（初稿后允许两次修订），显式传非负整数覆盖。只有 `changes-required` 自动重试。已有候选摘要、`blocked`、结构错误、缺证据、丢失报告、worker 失败或超限均停止，由人检查 `failure.json`、各轮报告和日志，再用新输出路径运行。不得把旧失败改成通过。

## Worker 进程接缝

`author` / `reviewer` 是操作者审计过的绝对可执行文件，不从 Profile 或候选推导、不经 shell 解释。每轮分别启动新进程，单个 JSON 请求从 stdin 读取，stdout/stderr 只作日志。运行清单记录已校验包、worker 文件摘要和 Node 版本；worker 自己负责在报告中记录其实际模型、工具版本与独立上下文。

- `role: author` 传入 `project`, `id`, `target`, `output`, `revision`, `prerequisites` 和 `previous`（首轮为 `null`，否则前轮候选和审查报告路径）。加载安装的 `lesson-author`；在 `output.staging` 生成声明文件和 `draft` 元数据，用项目相对的暂存路径声明局部资源，以便原 Skill 校验，然后原子交付到 `output`。控制器收取时将 `path`/`result` 中的该暂存前缀改为稳定 `target`，再独立校验，之后才绑定摘要。
- `role: reviewer` 收到 `project`, `id`, `candidate`, `output`, `revision`, `digest`, `invocation`，不能读取本运行的作者对话、日志或历史轮。加载安装的 `lesson-review`，对照固定原始材料，在 `output`（可先 `.staging`）按 [Review Report v1](review-report-v1.md) 交付双文件及下述本次调用证据。旧摘要、缺证据或报告字节不匹配都阻塞。教学结论仍由独立 reviewer 判断。
- Standard 给每个 worker 一次独立调用，附带 `invocation`、`permissions` 和 `session_receipt` 路径。可信包装器每次新建会话，禁用恢复和上下文共享。Author 修订只通过显式 `previous` 读取前轮候选及意见。Reviewer 只使用投影、当前候选和固定审查输入，禁止读取作者历史、日志和收据，或跨轮恢复。Standard 继承操作者的本地 Agent 环境，包装器应禁用与本次任务无关的配置、工具和记忆，避免把凭据、个人数据或其他输入交给模型。
- Standard 包装器在 `session_receipt` 写入一个 JSON 对象，包含请求的 `invocation` 和原样的 `permissions`，以及 `context`（实际全新会话 ID）、`model`、`tool_version`、`command`（去掉密钥的实际命令）、`native_permissions`（实际启用的限制）、`limitations`（无法强制的权限或目的地）。Reviewer 的 `context` 须与审查报告一致。控制器检查当前调用、角色间及各轮会话 ID 去重；会话与权限证据由可信包装器提供。每个角色的收据与日志留在本轮输出，成功结果包含各轮收据。
- Codex 包装器可用固定版本的 `codex -a never exec --ephemeral --json --skip-git-repo-check --cd "$project" --sandbox workspace-write -` 启动 Author。Reviewer 优先用相同命令的 `--sandbox read-only`，从最终消息取回结构化审查结果，由包装器写独立报告目录和收据。包装器记录实际模型、CLI 版本与 JSON 流的 `thread.started` ID，按本次授权配置并测试网络、工具及权限。不得使用 `resume` 或把 Author 会话送给 Reviewer。Author 依然只有 Draft 路径的业务写入授权。
- Strict 保留原 worker 接缝、空 HOME/CODEX_HOME 和受限的工作目录。默认两侧断网。仅当操作者另行授权，才可设 `author_network: true` 并由包装器配置独立认证。该字段许可 Author 子进程联网；Strict Reviewer 始终断网并禁止 Mach 服务查询。没有兼容离线 worker 时阻塞。

### 独立 review 的机器证据

`review.md` 的 `## Workflow evidence v1` 下必须紧跟一个 `json` 围栏。`invocation` 复制本次交接 ID，`context` 是实际新会话或独立人工审查标识。`actually_run` 和 `unverified` 装实际检查与限制的文字说明，前者不得为空。`findings` 是六字段证据的结构化写法；不重复生成 Markdown 表格：

```json
{
  "invocation": "<本次请求 ID>",
  "context": "<独立上下文标识>",
  "actually_run": ["<实际命令、退出码、环境与时间>"],
  "unverified": [],
  "findings": [
    {
      "criterion": "mechanism",
      "outcome": "required",
      "evidence": "<原文证据>",
      "location": "<章节、行号或固定来源>",
      "severity": "required",
      "required_action": "<解除问题所需的动作>"
    }
  ]
}
```

除 `blocked` 可因关键输入缺失而提前退出外，主报告必须对 `objectives`, `continuity`, `mechanism`, `engineering`, `source-code`, `primary-sources`, `diagrams`, `experiments`, `evidence`, `acceptance`, `project-contract` 各给一个实质判断。Deep 专项至少对其指定范围给出实质判断。核心未验证须另列 `blocker`；非核心未验证不能冒充通过证据。结论由 findings 推导并与 `review.json` 核对。结构检查不证明证据内容真实。

宿主报告还须在同一证据块内加 `provenance: {model, tool_version, native_permissions, limitations}`，记录实际权限和局限（人工审查写明不适用的模型或工具）。专项报告有实质结论的 `criterion` 必须包含对应 `extra_reviews` 字符串；可同时记录更具体的附加发现。旧 Worker 报告与会话收据不改。

## 状态、权限与平台

宿主 `lesson-check` 或可选 `lesson-run` 通过独立审查后生成 `result.json`（Reviewed）及其 `result_sha256`。所有者在独立核实工程、知识与教学证据后，从**与 Agent 隔开的受信任操作环境**调用：

```sh
node "$project/.learning-toolkit/bin/learning-toolkit.mjs" lesson-approve \
  --run "$run" --expect "$reviewed_result_sha256" --approver "$course_owner" --format json
```

命令复核源、报告、Profile/权威文档与工程证据，原子创建唯一 `content-ready.json`；第二个调用不能覆盖决策。候选历史源和发布记录不改；Worker 后续运行只在自己的快照投影 Content Ready，不导入宿主记录。命令不验证真实身份或签名：`--approver` 是审计标识，强制批准权限需使用独立账号及 OS 访问控制。`0` 已交付，`1` 门禁阻塞，`2` 调用或环境故障。

Strict 利用 macOS `sandbox-exec` 强制进程树的写权限、网络限制和空环境。worker 只能写其本轮工作目录和明确输出，两者都不包括候选、规范、安装或权威进度。平台没有全文件系统读隔离，也不强制 CPU/磁盘配额；仅使用专用账号或隔离主机上的干净快照与可信 worker。其他系统未接入隔离后端，禁止无沙箱回退。不要让不可信宿主进程使用相同 UID 访问运行目录，不并行编辑运行和输入快照。此契约不许可跨仓库写入或向模型披露资料。

Standard 的候选投影、Author 交付、Reviewer 报告与批准事务使用不同路径。每次 worker 调用前后，runner 检查受保护运行文件的元数据清单、项目 HEAD、固定输入字节和原项目的目标占用状态（包括其他路径下已占用的课程 ID），发现修改或冲突即阻塞。Validator 仍为只读，审查报告仍绑定完整候选摘要及本次调用。Standard 检查针对可信 worker，使用同一 UID 的进程具有宿主权限。检查范围限于运行目录和显式固定输入，无法防止读取其他路径、外发、短暂修改后恢复或后台进程介入。原生 Agent 权限取决于其实际配置。需要进程树的 OS 写入/网络限制时选 Strict。

`run.json` 记录所选 `mode`、`isolation`、平台、架构、Node 版本、固定包和 worker 可执行文件摘要。Standard 另含工程 SHA、授权输入摘要和每角色权限。成功的 `result.json` 同样记录模式与隔离能力，Standard 还包含工程 SHA、输入摘要及各轮会话证据。既有 Reviewed 和批准记录继续可读；历史记录缺少模式字段时对应旧 Strict 契约。
