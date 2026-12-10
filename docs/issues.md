# GitHub开发任务索引

总跟踪：[#1 · Learning Toolkit建设](https://github.com/linko-zhao/learning-toolkit/issues/1)。T01–T10已交付；其余任务不因列出而获得实施授权。完整背景、范围、验收、测试和文档同步要求以各Issue正文为准。

所有16项已作为总跟踪的GitHub原生sub-issues关联；下表前置同时使用原生blocked-by关系记录。

| 任务 | Issue / 标题 | 阶段 | 优先级 | 前置Issue |
|---|---|---|---|---|
| T01 | [#2 · Markdown课程源规范、元数据Schema与最小教学语义](https://github.com/linko-zhao/learning-toolkit/issues/2) | R1 | P0 | R0设计交付 |
| T02 | [#3 · Project Profile与双项目权威进度只读适配](https://github.com/linko-zhao/learning-toolkit/issues/3) | R1 | P0 | #2 |
| T03 | [#4 · 最小内容校验器、资源安全与稳定诊断](https://github.com/linko-zhao/learning-toolkit/issues/4) | R1 | P0 | #2、#3 |
| T04 | [#5 · Skills与工具完整固定安装、升级及回滚](https://github.com/linko-zhao/learning-toolkit/issues/5) | R2 | P0 | #4 |
| T05 | [#6 · lesson-author：单课研究与Markdown内容生产](https://github.com/linko-zhao/learning-toolkit/issues/6) | R2 | P0 | #4、#5 |
| T06 | [#7 · lesson-review：独立教学质量审查与证据化结论](https://github.com/linko-zhao/learning-toolkit/issues/7) | R2 | P0 | #4、#5 |
| T07 | [#8 · 双项目生成与审查Skill评估基线](https://github.com/linko-zhao/learning-toolkit/issues/8) | R2 | P0 | #6、#7 |
| T08 | [#9 · Infrastructure 02A隔离Markdown样板验证](https://github.com/linko-zhao/learning-toolkit/issues/9) | R3 | P0 | #8 |
| T09 | [#10 · Agent Runtime L01隔离Markdown样板验证](https://github.com/linko-zhao/learning-toolkit/issues/10) | R3 | P0 | #8 |
| T10 | [#11 · Markdown-only课程生产能力专项验收](https://github.com/linko-zhao/learning-toolkit/issues/11) | R3 | P0 | #9、#10 |
| T11 | [#12 · lesson-migrate及授权历史课程语义保留流程](https://github.com/linko-zhao/learning-toolkit/issues/12) | R4 | P1 | #11 |
| T12 | [#13 · Renderer Contract、教学IR与Design System语义映射](https://github.com/linko-zhao/learning-toolkit/issues/13) | R5 | P1 | #11 |
| T13 | [#14 · Infrastructure现有构建器Markdown Adapter](https://github.com/linko-zhao/learning-toolkit/issues/14) | R5 | P1 | #13 |
| T14 | [#15 · Agent Runtime Markdown Adapter与离线附件保留](https://github.com/linko-zhao/learning-toolkit/issues/15) | R5 | P1 | #13 |
| T15 | [#16 · lesson-render、批量构建与离线产物验收](https://github.com/linko-zhao/learning-toolkit/issues/16) | R5 | P1 | #14、#15 |
| T16 | [#17 · 正式版本集成、持续维护与最终验收](https://github.com/linko-zhao/learning-toolkit/issues/17) | R6 | P1 | #11、#12、#16 |
| M1 固定包 | [#18 · Markdown 内容生产固定预发布版本与安装验收](https://github.com/linko-zhao/learning-toolkit/issues/18) | M1 | P0 | #11 |
| M1 单课闭环 | [#19 · 单课 Markdown 生产、独立审查与有限修订闭环](https://github.com/linko-zhao/learning-toolkit/issues/19) | M1 | P0 | #11；固定包验收用 #18 契约 |
| M1 持续回归 | [#20 · Toolkit 轻量 CI 与持续质量回归](https://github.com/linko-zhao/learning-toolkit/issues/20) | M1 | P1 | #11；与 #18 并行 |

## 推荐顺序与优先节点

#2 → #3 → #4 → #5 →（#6、#7并行）→ #8 →（#9、#10并行）→ **#11 Markdown-only专项验收**。这是最早具备继续日常Markdown课程生产技术条件的节点，无需等待设计系统。自动化恢复仍需课程项目独立授权。

其后#12为授权迁移；#13在实际UI组件/固定资源就绪后进入，#14/#15可并行，#16整合构建验收；#17经独立授权完成正式集成。#12不是#13的技术前置。阶段进入/退出标准见[路线](roadmap.md)。

## 外部约束

- Design System当前只有Foundations；其开放[组件/验收任务](https://github.com/linko-zhao/learning-design-system/issues/1)不是已交付接口，#13及后续必须核实真实就绪条件。
- MAR现有[R0 verify失败](https://github.com/linko-zhao/mini-agent-runtime/actions/runs/47791079081)未更改；#10在隔离环境获取原Gate A对象后复跑了[固定源码校验](../evals/results/t09/result.md)，未以Pages状态替代。
- MBI完整02A订单读链路L3仍待复现；#9不能新增虚假实测。
