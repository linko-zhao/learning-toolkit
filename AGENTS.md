# Learning Toolkit 协作规则

- 开工前核对 [总控 #31](https://github.com/linko-zhao/learning-toolkit/issues/31)、具体 Issue 的前置验收、授权范围和就绪标签。历史任务编号只用于追溯。分段通过不关闭整单。合并、发布、创建历史标签和跨仓改动须另获授权。
- 以 [架构](docs/architecture.md)、[转换契约](docs/rendering.md) 和 [作者规范](docs/authoring.md) 为准。接口提案须经真实样例确认。只维护一个严格 TypeScript ESM 包，共用解析器、诊断和资源边界。不得公开内部 Node API。
- 用 Node.js 22+。干净检出执行 `npm ci --ignore-scripts --no-audit --no-fund`、`npm run typecheck`、`npm test`。新增测试放在 tests/*.test.mjs，针对编译产物，正例和负例一起提交。不要手改 dist 或跳过锁文件更新。
- 构建和检查不得执行课件代码或联网取资源。用隔离副本及临时目录验证读写、路径、回退和错误恢复。真实课程、进度和内容批准由课程仓库管理。固定样板与历史恢复入口见 [历史说明](docs/history.md)。
- 当前文档仅保留 README、AGENTS 和 docs 中的 authoring、rendering、architecture、history。变更要验证链接和适用范围。作者规范须可独立使用，验证状态要写明。
- 主控集成共享入口、依赖、锁、CI 和样板清单。独立审查和验收按固定提交记录环境、命令、退出码、差异与未测项。发现依赖冲突、缺失关键证据或需改外仓时停止相关放行。
