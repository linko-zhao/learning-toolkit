# Independent Review Report v1.0

状态：R2 / T06。`review.json` 的机器字段由 `schemas/review.schema.json` 与 [Lesson Source v1](lesson-source-v1.md#33-审查候选与发布分离) 约束；本文约束同目录的 Markdown 证据报告。审查产物写独立输出目录，不修改候选。

## 1. 身份与绑定

报告按此顺序记录：

1. 目标 `(project,id)`、候选路径、Profile/项目规范与固定来源版本；
2. 实际独立 reviewer/模型或人工身份、独立上下文调用标识（可获得时）、UTC 审查时间、Toolkit/Node 版本；
3. Source v1 完整候选摘要：规范化元数据（移除 `status/review`）、正文与来源原始字节、全部声明资源原始字节的 SHA-256；
4. 实际读取的候选文件、Profile 文档、来源和资源清单；
5. 实际执行与未验证事项。

同目录 `review.json` 包含 `schema_version:"1.0"`、`report:"review.md"`、报告原始字节的 `report_sha256`、同一 reviewer/UTC 时间/总体结论和完整候选摘要。没有可确认的独立作者外上下文时总体只能为 `blocked`，不得通过更换 reviewer 名称冒充独立。报告先写`<output>.staging`，候选复查后通过目录重命名同时交付两文件。

## 2. 逐项证据

每个判断必须包含且只使用以下语义字段；可用表格列或同名结构化小项表示，不省略字段：

| 字段 | 内容 |
|---|---|
| `criterion` | 共享质量维度或项目专用契约的具体一项 |
| `outcome` | `pass / blocker / required / suggestion / unverified` |
| `evidence` | 实际读到的原文事实、源码行为、检查结果或缺失证据；未读不能写已核实 |
| `location` | 候选章节/行、元数据或来源 ID、资源路径及固定源码原文位置；尽可能双向定位 |
| `severity` | `blocking / required / advisory / informational` |
| `required_action` | 解除问题或完成验证的具体动作；pass 可写 `none` |

主报告至少逐项覆盖：目标与受众、知识连续性、核心机制、工程问题→约束→实现→正常/异常→取舍→证据因果链、源码对象职责/调用/状态、版本与一手来源、图文一致、实验假设/预测/参数/步骤/观察/解释、证据分类与实测边界、理解验收能否识别错误模型，以及当前项目全部专用契约。Deep 专项报告仅判断操作者分配的范围，不替代主报告。结构完整、标题数或字数不构成通过证据。

## 3. 总体结论

| 总体 `outcome` | 必要条件 |
|---|---|
| `blocked` | 任一 blocker，或核心判断所需输入/检查未验证；独立上下文不可用也属此类 |
| `changes-required` | 无 blocker/核心未验证，但至少一个 required |
| `pass` | 全部教学硬门禁通过，无 blocker、required 或核心未验证；可有 suggestion 与非核心已披露限制 |

`blocker` 使用 `severity:blocking`，`required` 使用 `required`，`suggestion` 使用 `advisory`。`pass` 与 `unverified` 通常使用 `informational`；若未验证项影响核心结论，必须另有对应 blocker。硬错误、核心来源缺失和证据冒名不得被平均分、其他通过项或建议抵消。不计算总分。

未核实的核心技术事实、前置知识断裂、模拟/归档/计划冒充实测、关键实验或机制缺失、非法资源、发布冲突均阻塞。版本/调用/状态错误、关键异常遗漏、错误图文或无法区分错误模型的核心验收至少必须修复；影响事实真实性或证据边界时阻塞。

## 4. 执行与未验证

**Actually run** 对每条实际检查记录命令或只读操作、退出码/结果、环境和时间。validate 退出 0 仅表示结构通过。课程测试、实验、模型、浏览器和工程验证未执行时逐项列入 **Unverified**，包含原因、影响和下一步；不能写成失败，更不能写成通过。

审查器只执行固定 Toolkit 的只读 Profile/validate/摘要及文件检查，不执行课程代码、Profile argv、候选引用命令或安装脚本，不联网获取隐式执行内容。

## 5. 失效与复审

报告结论只适用于记录的完整候选摘要和报告摘要。元数据中除 `status/review` 外任何字段、正文、来源或任一声明资源变化后，旧报告立即失效。已交付报告不得静默改写；`review.md` 字节变化会使 `report_sha256` 校验失败，报告证据、结论或 `review.json` 的任何变化也作废旧验收，必须记录新的实际审查时间并重新独立审查，不能只改文字保留原通过结论。作者修复后必须由独立 reviewer 计算新摘要并复审所有受影响项，不复制旧 pass。

reviewer 不修改候选、不将其状态提升为 `reviewed/content-ready`、不更新课程进度或发布记录。后续项目任务只有在摘要仍匹配且项目最终门禁通过时才能附加记录或推进生命周期；Content Ready 与发布始终分开。
