# Learning Toolkit 总体架构

状态：R0 设计决定；实现须逐个 Issue 授权。事实来源见 [仓库审计与差异矩阵](../research/repository-audit.md)，技术选择见 [ADR 0001](../decisions/0001-markdown-first.md)。

## 目标与所有权

先恢复两项目单课 Markdown 内容生产，再接入 HTML。共享的是研究、组织、审查与可机械验证的内容结构，不是教学体系。课程仓库始终是教学规范、课程路线、知识地图、领域模型、源码、测试和工程证据的唯一维护位置。

| 能力层 / Module | 输入与输出 Interface | 职责 | 不拥有 |
|---|---|---|---|
| Skills | 任务 + Profile + 当前课程规范 → 一节候选内容或独立审查报告 | 研究、因果解释、教学设计、判断 | 通用格式转换、发布授权 |
| Content Specification | 版本化元数据 + Markdown + 资源 → 可校验课程包 | ID、引用、来源、语义、生命周期 | 颜色、布局、项目固定章节 |
| Project Profile | 课程仓库内路径/课型/命令声明 → 已解析项目上下文 | 引用现有规范、适配真实差异、范围限制 | 复制教学规范、工作流脚本语言 |
| Toolchain | Profile + 课程包 → 诊断；后期 → HTML + 构建清单 | 确定性解析、校验、资源检查、调用 Adapter | AI 教学判断、任意执行正文代码 |
| Quality & Evaluation | 固定任务/输入版本 + 候选/工具输出 → 事实核验与门禁记录 | 独立技术审查、生成评估、回归 | 用长度或标题计数替代质量 |

依赖方向：Skills 读取 Profile 与规范，并调用 Toolchain；Toolchain 依据 Content Specification 和 Profile；Quality 横向验证二者。Profile 不反向依赖 Agent。无数据库、调度服务、通用 Agent Runtime 或 Web 管理端。

## 真实变化点形成 seam

- 两个项目的教学约束通过 Profile 的规范引用变化，而不是 `if project == ...` 写进共享 Skill。
- 校验器 Interface 为“Profile、课程路径、只读诊断”；内部使用成熟 Markdown AST 和 Schema 库，不公开一套通用工作流 AST。
- Renderer Adapter seam 保留项目差异：MBI复用现有builder，MAR当前没有Markdown构建器，后期新增最小Adapter并复用其课程检查/回放/附件资源。共享模块只处理真正重复的校验与资源清单，不为了统一renderer重写实验。
- 教学语义与 UI 组件之间显式映射；未知项目语义阻塞渲染或由该项目显式降级为文字，不能静默丢弃。

## 两条独立交付线

1. R1 规范/校验 → R2 author/review → R3 双样板与 Markdown-only 验收：不等待 UI、不改发布进度、不生成正式 HTML。
2. R4 授权迁移及完善；R5 设计系统满足真实接入条件后构建；R6 按课程仓库独立授权集成、发布和自动化。

同一节课的内容验收状态与 HTML 产物/发布记录分开。课程内容可已通过，而 HTML 不存在；课程工程尚未实现时只能写明确的规划说明，不能伪造真实实验或跳过工程门禁。

## 仓库结构随实现增长

R0 只创建 README、AGENTS、docs 与 Issue 索引。R1 再增加 spec、schemas、单一工具包和 tests；R2 增加 skills/lesson-author、skills/lesson-review、evals；R3 增加不含正式课程副本的 examples/适配说明。先不拆 parser/validator/renderer 多包；规模与真实复用需求出现后再拆。内容、原始实验和课程项目 Profile 不迁到 Toolkit。

Skill、Source Schema、Profile Schema、Toolchain 与 Design System 独立版本，但发布包给出一组明确兼容版本，安装锁记录全套；不要求版本号同步。
