# Learning Toolkit 协作规则

当前阶段是 R0 设计交付；仅有文档与开发任务，不存在已实现的 Skills、Schema、校验器或 Renderer。创建 Issues 不代表授权实施。

- 开始开发某个 Issue：读取该 Issue、[路线](docs/roadmap.md)及它引用的设计文档；只实现获授权的任务和必要调用方。
- 变更内容契约或 Profile：读取 [内容与 Profile](docs/architecture/content-and-profile.md)及 [ADR](docs/decisions/0001-markdown-first.md)，同步版本、兼容规则和对应测试。
- 编写或审查 Skill：读取 [Skills](docs/architecture/skills.md)与 [质量评估](docs/architecture/quality.md)；共享流程引用课程规范，不复制固定课型、章节、领域模型或发布规则。
- 工具与资源处理：读取 [工具链与集成](docs/architecture/toolchain-and-integration.md)；校验命令只读，默认无网络，不执行内容中的代码。
- 更新仓库事实：从依赖仓库当前 main 重新取快照，保留来源与审计日期；历史资料、计划和开放 Issue 不能写成现有实现。
- 正式课程、课程索引、工程代码、设计系统、发布和自动化均由所属仓库及各自授权控制。本仓库的 Skill 不授予这些权限。

本阶段没有构建或测试脚本。文档变更检查本地链接、文档覆盖和 Issue 对应关系；后续新增可执行工具时，在其 Issue 中落地最小行为测试和实际可运行的检查命令，完成后更新此说明。
