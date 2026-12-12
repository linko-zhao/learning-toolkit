# 实施路线与开发任务

R0–R3已完成；T11已完成MBI 02A V2单课无损隔离迁移：[Markdown候选 + 固定原交互课件](../evals/results/t11/migration.md)通过144组浏览器验收、只读校验、独立review及课程所有者语义签字。其他历史课输入及迁移范围需明确授权；其余任务独立授权。Issue真实编号见 [任务索引](issues.md)。当前未创建Renderer或正式课件。

## 阶段门禁

| 阶段 | 进入条件 | 交付与退出验收 |
|---|---|---|
| R0 调研设计 | 三个依赖仓库当前main可读 | 固定快照审计、外部研究、差异矩阵、架构/ADR、样板选择、真实Issues及依赖；文档提交可访问 |
| R1 内容基础 | R0设计已记录，对应Issue获授权 | T01–T03：最小Source/Profile Schema、真实资源fixtures、成熟AST校验、安全/状态/进度诊断；所有指定错误用例实际测试 |
| R2 核心Skills | R1最小契约与工具可运行 | T04–T07：完整固定版本安装、author/review、独立上下文审查、基本评估集；不依赖UI、不发布正式Skill版本 |
| R3 双项目Markdown验证 | R1/R2就绪，两项目分别授权隔离样板 | T08/T09各一节完整真实候选，T10专项验收全通过；具备继续日常Markdown内容生产的技术条件，不代表自动化已获授权 |
| R4 迁移与完善 | R3门禁通过；每次迁移另有范围授权 | T11：保留知识/图解/实验/证据/来源/验收的语义映射，授权范围内迁移；进度/校验完善；不默许重写历史课 |
| M1 Markdown 持续生产 | R3 门禁通过；不依赖 R5 或 LDS | [#18](https://github.com/linko-zhao/learning-toolkit/issues/18) 固定包与双项目隔离安装/回滚；[#19 单课闭环](../spec/lesson-workflow-v1.md) 通过独立审查与所有者批准分开推进 Markdown；[#20 确定性 CI 与手动回归](architecture/quality.md#toolkit-ci) 提供工具链证据；[#22](https://github.com/linko-zhao/learning-toolkit/issues/22) 定义 Standard 远程推理和 Strict 隔离两种单课执行策略，真实双项目试生产仍须按各自授权验收。 |
| R5 HTML与UI接入 | Content Ready，所需LDS组件确实实现并固定，课程授权隔离预览 | T12–T15：renderer契约/最小IR、两Adapter、构建Skill、批量与独立HTML、浏览器/离线/确定性/领域回归；无正式发布 |
| R6 正式集成维护 | R3能力稳定、R5构建通过，课程与发布分别明确授权 | T16：版本化发布、两项目正式固定安装/升级/回滚、持续评估、发布辅助；每日自动化另行批准，最终验收可追溯 |

## 开发任务边界

| ID | 目标 | 阶段/优先级 | 前置 |
|---|---|---|---|
| T01 | Markdown课程源、元数据Schema、资源/章节语义最小规范 | R1/P0 | R0 |
| T02 | Project Profile、两项目权威进度的只读Adapter | R1/P0 | T01 |
| T03 | 最小确定性校验器、路径/资源安全与诊断 | R1/P0 | T01,T02 |
| T04 | 完整Skills/toolchain固定安装与升级回滚 | R2/P0 | T03 |
| T05 | lesson-author单课Markdown生产 | R2/P0 | T03,T04 |
| T06 | lesson-review独立教学审查 | R2/P0 | T03,T04 |
| T07 | 双项目Skill任务与植错审查评估集 | R2/P0 | T05,T06 |
| T08 | MBI 02A隔离Markdown样板及Profile适配 | R3/P0 | T07 |
| T09 | MAR L01隔离Markdown样板及Profile适配 | R3/P0 | T07 |
| T10 | Markdown-only生产能力专项验收 | R3/P0 | T08,T09 |
| T11 | lesson-migrate与授权历史迁移/进度完善 | R4/P1 | T10 |
| T12 | Renderer Contract、最小教学IR与组件映射 | R5/P1 | T10；LDS实际接入条件 |
| T13 | MBI现有构建器Markdown Adapter | R5/P1 | T12 |
| T14 | MAR构建器Markdown Adapter及附件保留 | R5/P1 | T12 |
| T15 | lesson-render、批量构建及离线/浏览器产物验收 | R5/P1 | T13,T14 |
| T16 | 正式版本集成、升级回滚、持续生产最终验收 | R6/P1 | T10,T11,T15；各仓库独立授权 |

不机械拆分diagram/experiment等为独立Skill或通用DSL；不提前创建packages/parser等空目录。T05/T06可以并行，T08/T09可并行，T13/T14可并行；其余按真实依赖推进。T11不是T12的技术前置，避免历史迁移阻塞新内容构建。R4、R5可以在各自进入条件满足后并行。

## 样板输入与验收

### Infrastructure：02A V2独立预览

复用 `samples/v2/week-02/02a.html`、`02a-source/`、现有Markdown研究、model.js/证据及项目教学规范。不是将正式02A重发，不把template-demo合成课替代真实输入。验收A课核心机制/工程问题推导、知识节点和订单系统、144组合模型语义、来源与L1/L2/L3边界；完整订单读链路L3待复现保持待验证，不补写假结果。现有V1正式课和published-lessons不变。

### Agent Runtime：L01 / R0

复用 `docs/course-v2/l01/`、当前R0契约/Go源码及fixture、教学规范与STATUS。保留核心讲义、机制实验、真实工程设计和Go实践、调用链与权威状态、理解验收和源附件。`l02-candidate`仅作候选/发布隔离与进度异常评估，不把它当已发布。不得使用Day34归档作为当前接口。正式L01、manifest、STATUS及Runtime工程不在样板中改写。

两个样板只在隔离工作区复用真实项目来源，Toolkit维护可复现任务、输入锁和验证证据。见 [02A / L01 复跑说明](../evals/README.md)。验收不以机械字数或段落数量代替深度，详见 [质量契约](architecture/quality.md)。

MAR隔离输入必须能访问固定Gate A源码对象；T09保留浅克隆失败和获取历史后的原文复核，不改变上游CI和验收规则。不能用Pages部署成功替代教学verify。MBI相关路径未触发CI时也应显式运行相关检查；两项均不得放宽课程原验收。

## 最短恢复路径

T01 → T02 → T03 → T04 →（T05、T06）→ T07 →（T08、T09）→ **T10**。

T10 是 Markdown 课程生产技术门禁；M1 接入用 #18 固定离线包，不依赖 T11–T16 或 LDS。恢复每日自动化仍须 M1 闭环验收和课程项目独立授权。
