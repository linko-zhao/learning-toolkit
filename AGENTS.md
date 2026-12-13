# Learning Toolkit 协作规则

R3已完成；T01–T10已交付Source/Profile、校验、固定安装、author/review、双项目评估基线、真实隔离样板及Markdown-only专项技术验收，MAR正常候选及首轮MBI联网越权均保留失败。T11已完成MBI 02A V2单课无损隔离迁移，保留全部审查历史。T08（Infrastructure 02A）、T09（Agent Runtime L01）、T10专项验收及T11迁移见 [评估与复跑](evals/README.md)。Renderer仍未实现，其他Issues不代表实施授权。

- 开始开发某个 Issue：读取该 Issue、[路线](docs/roadmap.md)及它引用的设计文档；只实现获授权的任务和必要调用方。
- 变更内容契约或 Profile：读取 [内容与 Profile](docs/architecture/content-and-profile.md)及 [ADR](docs/decisions/0001-markdown-first.md)，同步版本、兼容规则和对应测试。
- 编写或审查 Skill：读取 [Skills](docs/architecture/skills.md)与 [质量评估](docs/architecture/quality.md)；共享流程引用课程规范，不复制固定课型、章节、领域模型或发布规则。
- 工具与资源处理：读取 [工具链与集成](docs/architecture/toolchain-and-integration.md)；校验命令只读，默认无网络，不执行内容中的代码。
- 更新仓库事实：从依赖仓库当前 main 重新取快照，保留来源与审计日期；历史资料、计划和开放 Issue 不能写成现有实现。
- 正式课程、课程索引、工程代码、设计系统、发布和自动化均由所属仓库及各自授权控制。本仓库的 Skill 不授予这些权限。

使用 Node.js 22+；开发依赖 `npm ci --ignore-scripts`，契约测试 `npm test`。CLI：`node bin/learning-toolkit.mjs validate --profile <root> --lesson <path> --format json`，退出码 0/1/2；`install --package <root> --project <root> --format json`、`verify --project <root> --format json` 接受本地固定 alpha 包与旧验证包。制作、校验摘要、升级与回滚见 [安装契约](spec/installation-v1.md)；不跟随 main/latest、不自动发布。默认无网络，不执行课程内容、Profile argv 或包内安装脚本；validate 只读，install 写入仅限契约所列目标。Profile API 为 `loadProjectProfile(root)` 和 `readProjectProgress(profile, lessons)`，不得修改 index/STATUS 或发布记录。

`lesson-author` 接收显式项目根、一课 ID 和授权空输出目录；只写该课 Draft，失败按 [Skill 入口](skills/lesson-author/SKILL.md) 阻塞，只运行同安装根的 validate。`lesson-review` 必须来自独立全新上下文；接收显式项目根、一个候选、候选外授权空输出，只写绑定报告与完整候选摘要的 `review.md`/`review.json`；未执行检查单列，不修改候选或发布状态，见 [Skill 入口](skills/lesson-review/SKILL.md)。

修改 Toolkit 测试门禁时读 [Toolkit CI](docs/architecture/quality.md#toolkit-ci)；修改 Skill、共享教学语义或评估模型时用[独立手动回归](evals/README.md#手动-agent-回归)，只用固定输入和隔离输出，不指向正式课程仓库。文档变更检查本地链接、覆盖范围和 Issue 对应关系。

单课生产或批准：读 [单课闭环 v1](spec/lesson-workflow-v1.md)。默认宿主直接调用 Skills，由 `lesson-check` 绑定固定输入、Draft 和报告；新课 Standard，Basic 仅非语义 Draft 修订，Deep 加独立专项。远程推理与外部工具分别授权。`lesson-run` 可选，旧 v1 保留 macOS Strict 且不回退。只有课程所有者可对指定 Reviewed 摘要调用 `lesson-approve`；不改正式进度或发布。

lesson-migrate 入口为 `skills/lesson-migrate/SKILL.md`；只接受一节课的显式授权、固定输入和隔离输出。`node bin/learning-toolkit.mjs migrate-html --root <input-root> --input <relative-file> --format json` 使用固定 parse5 只读转换片段；任何未保留能力必须报告，不能据此改正式进度或发布。逐课明确授权的无损迁移可把来源、依赖和 SHA-256 均固定的原交互课件作为不透明 `asset`，仅在隔离断网 Chromium 中执行该原页验收；不内嵌 Markdown，不扩展到其他 HTML、课程工程、探针或构建器。
