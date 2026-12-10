# Learning Toolkit 协作规则

R3已完成；T01–T10已交付Source/Profile、校验、固定安装、author/review、双项目评估基线、真实隔离样板及Markdown-only专项技术验收，MAR正常候选及首轮MBI联网越权均保留失败。T11已完成MBI 02A V2单课无损隔离迁移，保留全部审查历史。T08（Infrastructure 02A）、T09（Agent Runtime L01）、T10专项验收及T11迁移见 [评估与复跑](evals/README.md)。Renderer仍未实现，其他Issues不代表实施授权。

- 开始开发某个 Issue：读取该 Issue、[路线](docs/roadmap.md)及它引用的设计文档；只实现获授权的任务和必要调用方。
- 变更内容契约或 Profile：读取 [内容与 Profile](docs/architecture/content-and-profile.md)及 [ADR](docs/decisions/0001-markdown-first.md)，同步版本、兼容规则和对应测试。
- 编写或审查 Skill：读取 [Skills](docs/architecture/skills.md)与 [质量评估](docs/architecture/quality.md)；共享流程引用课程规范，不复制固定课型、章节、领域模型或发布规则。
- 工具与资源处理：读取 [工具链与集成](docs/architecture/toolchain-and-integration.md)；校验命令只读，默认无网络，不执行内容中的代码。
- 更新仓库事实：从依赖仓库当前 main 重新取快照，保留来源与审计日期；历史资料、计划和开放 Issue 不能写成现有实现。
- 正式课程、课程索引、工程代码、设计系统、发布和自动化均由所属仓库及各自授权控制。本仓库的 Skill 不授予这些权限。

T01–T08使用Node.js 22+，通过`npm ci --ignore-scripts`安装锁定依赖、`npm test`运行契约测试；校验命令为`node bin/learning-toolkit.mjs validate --profile <root> --lesson <path> --format json`，退出码0/1/2。安装命令为`node bin/learning-toolkit.mjs install --package <root> --project <root> --format json`，检查命令为`node bin/learning-toolkit.mjs verify --project <root> --format json`；只接受本地0.0.0-test.N验证包，格式见`spec/installation-v1.md`。lesson-author入口为`skills/lesson-author/SKILL.md`，调用时须给显式项目根、一课ID和获授权空输出目录；只写该课Draft，缺规范/冲突/未完前置/固定源码/工具时停止，只运行同安装根的validate，不执行课程代码、不更新进度、不生成HTML或发布。lesson-review入口为`skills/lesson-review/SKILL.md`，须由明确独立的全新上下文调用，输入显式项目根、一个候选及候选外获授权空输出；只写review.md/review.json，绑定报告字节与完整候选摘要，逐项覆盖质量与项目契约，未执行检查单列，无独立上下文则阻塞，不修改候选或发布状态。默认无网络，不执行课程内容、Profile argv或包内安装脚本；validate保持只读，install只写目标项目的`.learning-toolkit/`、`.agents/`、安装锁、临时`.learning-toolkit-transaction-*`恢复目录及`.learning-toolkit-operation.lock`互斥锁。Profile API为`loadProjectProfile(root)`与`readProjectProgress(profile, lessons)`；进度读取不修改index/STATUS或发布记录。评估输入以`node evals/prepare.mjs <empty-output-root> [run-1|run-2]`在隔离目录重建，任务、结果和漂移契约见`evals/`；不得指向正式课程仓库。文档变更仍检查本地链接、文档覆盖和Issue对应关系。

lesson-migrate 入口为 `skills/lesson-migrate/SKILL.md`；只接受一节课的显式授权、固定输入和隔离输出。`node bin/learning-toolkit.mjs migrate-html --root <input-root> --input <relative-file> --format json` 使用固定 parse5 只读转换片段；任何未保留能力必须报告，不能据此改正式进度或发布。逐课明确授权的无损迁移可把来源、依赖和 SHA-256 均固定的原交互课件作为不透明 `asset`，仅在隔离断网 Chromium 中执行该原页验收；不内嵌 Markdown，不扩展到其他 HTML、课程工程、探针或构建器。
