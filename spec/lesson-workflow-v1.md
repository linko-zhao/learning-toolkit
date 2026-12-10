# 单课 Markdown 生产闭环 v1

`lesson-run` 使用同一个固定安装，按 **author → validate → 独立 review → 有限修订** 运行一课。`lesson-approve` 是课程所有者单独调用的本地验收事务。没有 Renderer、HTML 构建、发布、索引或调度步骤。

## 操作者输入

先将固定包安装到**包含权威规范和工程证据的干净输入快照**。不要把正式课程 checkout、凭据、个人资料或未固定的活动仓库用作评估输入。输入须保持不变且不能含符号链接或特殊文件。输出为项目外、操作者控制目录下的新路径（父目录必须存在）；所有运行产物只写到输出，输入项目不变。

```sh
node "$project/.learning-toolkit/bin/learning-toolkit.mjs" lesson-run \
  --project "$project" --plan "$plan" --output "$run" --format json
```

操作者从课程权威教学规范、知识地图及当前工程门禁核准计划。v1 计划示例：

```json
{
  "version": 1,
  "id": "02C",
  "content_root": "content",
  "package_manifest": "<可信 release.json 原字节 SHA-256>",
  "author": "/trusted/bin/course-author",
  "reviewer": "/trusted/bin/offline-course-reviewer",
  "max_revisions": 2,
  "prerequisites": [{"id": "02B", "run": "/private/operations/run-02b"}],
  "engineering": [{"path": "evidence/engineering-result.json", "sha256": "<实际证据 SHA-256>"}]
}
```

- `content_root` 必须是 Markdown-only Profile 声明的根。`prerequisites` 仅列本课的直接知识前置：已发布不需 `run`；未发布引用同项目已批准运行，闭环按该运行的记录递归核对，并在新快照检查原工程证据和资源。普通 `validate` 校验被依赖的 `content-ready` 源包及其独立审查；闭环另外要求已绑定的所有者批准，不能只信状态字符串。
- `engineering` 列出当前课程门禁所需的固定工程原件或既有实测记录，必须显式提供；只有项目确认无此要求时才传空数组。Toolkit 对照 SHA-256，不执行课程代码，也不替项目判断记录是否真的证明工程完成。`prerequisites: []` 的含义同理。项目不需改 Profile 或 Source 版本。上游课程规范不由本仓库覆写。
- `max_revisions` 默认 2（初稿后允许两次修订），显式传非负整数覆盖。只有 `changes-required` 自动重试。已有候选摘要、`blocked`、结构错误、缺证据、丢失报告、worker 失败或超限均停止，由人检查 `failure.json`、各轮报告和日志，再用新输出路径运行。不得把旧失败改成通过。

## Worker 进程接缝

`author` / `reviewer` 是操作者审计过的绝对可执行文件，不从 Profile 或候选推导、不经 shell 解释。每轮分别启动新进程，单个 JSON 请求从 stdin 读取，stdout/stderr 只作日志。运行清单记录已校验包、worker 文件摘要和 Node 版本；worker 自己负责在报告中记录其实际模型、工具版本与独立上下文。

- `role: author` 传入 `project`, `id`, `target`, `output`, `revision`, `prerequisites` 和 `previous`（首轮为 `null`，否则前轮候选和审查报告路径）。加载安装的 `lesson-author`；在 `output.staging` 生成声明文件和 `draft` 元数据，用项目相对的暂存路径声明局部资源，以便原 Skill 校验，然后原子交付到 `output`。控制器收取时将 `path`/`result` 中的该暂存前缀改为稳定 `target`，再独立校验，之后才绑定摘要。
- `role: reviewer` 收到 `project`, `id`, `candidate`, `output`, `revision`, `digest`, `invocation`，不能读取本运行的作者对话、日志或历史轮。加载安装的 `lesson-review`，对照固定原始材料，在 `output`（可先 `.staging`）按 [Review Report v1](review-report-v1.md) 交付双文件及下述本次调用证据。旧摘要、缺证据或报告字节不匹配都阻塞。教学结论仍由独立 reviewer 判断。
- Codex 由操作者的 worker 包装器调用。例如 author 读取 JSON 后，用固定 Codex CLI `codex -a never exec --ephemeral --skip-git-repo-check --cd "$project" -`，通过 stdin 传 JSON 参数和上面的 Skill 与暂存路径要求，不用 `resume`、共享会话、宿主配置或外部工具转发。默认两侧断网。仅当操作者另行授权向指定推理服务提交相应材料并提供独立认证配置时，可设 `author_network: true`；网络许可是对 author 子进程的完整许可，不是主机白名单。凭据不继承，runner 不配置远端服务。
- reviewer 整个进程树禁用网络和 Mach 服务查询，不能用需要远端 API 的 Codex 执行独立 review；需提供可在该限制下工作的离线 worker。缺可用离线 worker 就阻塞，不能以联网 reviewer 或作者自评降级。空 HOME/CODEX_HOME 与新进程无法替第三方 worker 证明它从未缓存会话；只信经过审计的 worker。

### 独立 review 的机器证据

`review.md` 的 `## Workflow evidence v1` 下必须紧跟一个 `json` 围栏。`invocation` 复制本次请求 ID，`context` 是实际新会话或独立人工审查标识。`actually_run` 和 `unverified` 装实际检查与限制的文字说明，前者不得为空。`findings` 是六字段证据的结构化写法；不重复生成 Markdown 表格：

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

除 `blocked` 可因关键输入缺失而提前退出外，必须对 `objectives`, `continuity`, `mechanism`, `engineering`, `source-code`, `primary-sources`, `diagrams`, `experiments`, `evidence`, `acceptance`, `project-contract` 各给一个实质判断。核心未验证须另列 `blocker`；非核心未验证不能冒充任一硬维度的通过证据。结论由 findings 推导并与 `review.json` 核对。结构检查不证明证据内容真实。

## 状态、权限与平台

`lesson-run` 通过后保留各轮证据，生成 `result.json`（Reviewed）及其 `result_sha256`。owner 在独立核实工程、知识与教学证据后，从**与 worker 隔开的受信任操作环境**调用：

```sh
node "$project/.learning-toolkit/bin/learning-toolkit.mjs" lesson-approve \
  --run "$run" --expect "$reviewed_result_sha256" --approver "$course_owner" --format json
```

命令复核源、报告、Profile/权威文档与工程证据，以原子的不覆盖创建生成唯一 `content-ready.json`；第二个调用不能覆盖决策。候选历史源和发布记录不改；后续运行只在自己的快照投影 Content Ready。命令不验证真实身份或签名：批准权来自输出目录及 CLI 调用权的 OS 控制，`--approver` 是审计标识，不是认证。多人/多宿主应把路径放在受项目控制的权限边界内。运行路径已占用即拒绝，不自动回收或合并；不同路径的运行互不共享写状态。`0` 已交付，`1` 门禁阻塞，`2` 调用或环境故障。

`lesson-run` 目前只在有 `sandbox-exec` 的 macOS 启动 worker，利用继承的 OS 文件写权限、网络限制和空环境；不依赖提示词或 Node preload。worker 只能写其本轮工作目录和明确输出，两者都不包括候选、规范、安装或权威进度。平台没有全文件系统读隔离，也不强制 CPU/磁盘配额；仅使用专用账号或隔离主机上的干净快照与可信 worker。其他系统未接入隔离后端，禁止无沙箱回退。不要让不可信宿主进程使用相同 UID 访问运行目录，不并行编辑运行和输入快照。此契约不许可跨仓库写入或向模型披露资料。
