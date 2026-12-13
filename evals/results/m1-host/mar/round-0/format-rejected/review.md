# L02 独立综合审查

## 身份与绑定

- 目标：mini-agent-runtime / L02；候选：/private/tmp/learning-toolkit-22.Ahdm2N/mar/docs/course-v2/toolkit-profile/L02；结论：**changes-required**。
- 独立审查者：omp:MarL02Review / openai-codex/gpt-6.1-terra；调用 02a06e6b-31be-41a9-b4d2-18e7fe4ba722；UTC 审查时间：2026-12-13T02:46:19.182Z。
- 固定输入：项目快照 b73517648dc0cdcfdf19f0c2617ba2e2bdef3aee、计划 mar-plan.json 的逐文件 SHA-256；R0 Gate A 78be98ad43752c007767bf1e66d4d8bd3e09ab59；Toolkit 包计划摘要 592f68182751b66fcd0b145ea939e858a56578c37d8fd9f42ee911bf59ab5d2d，使用安装内 lesson-workflow-v1、lesson-source-v1、review-report-v1 和 lesson-review 契约。此处的 SHA 是计划锁定值，不声称联网确认 Git 对象。
- 候选文件：content.md、lesson-source.json、sources.json；声明资源 scenario-tests / test-reading 均为 integration/runtime_test.go，gate-a 为 docs/architecture/stages/R0-Acceptance.md。
- 完整摘要（资源按声明 ID）：

```json
{
  "metadata_sha256": "59913dbd653c79f001d463f0d8a4ac3464cc2dfc8a6b733e7c857e0e70261b66",
  "body_sha256": "7c5532a892020fb58bd1a9557c6691d83d4f29b9bf0fe934fbd7946817f64e8f",
  "sources_sha256": "7ce1aadc676bdef71ebfb6d6f90e0ce61fd3738c80043d077ac5845298c1df36",
  "resources": {
    "scenario-tests": "d5b631fd992c16a853255306ab81bf4092928f40bffa928cbb32055a9c5766d1",
    "gate-a": "4b963f0dccbe621215e673fee7cf507be48ad12a3cdeebf75a3b291e40c821d1",
    "test-reading": "d5b631fd992c16a853255306ab81bf4092928f40bffa928cbb32055a9c5766d1"
  }
}
```

- 阅读：Profile learning.yaml、AGENTS.md、Learning System V2 Plan、knowledge-map 的 K0/K1、TEACHING-GUIDE、DESIGN、R0-Gate-B、Runtime Architecture Plan 的 R0 相关部分、pipeline、toolkit-profile/README、STATUS、manifest；L01 对应导读/机制/验收；model.go、driver.go、protocol.go、完整 integration/runtime_test.go、R0 Gate A、r0-accepted 相关证据字段、#30 MAR 交接；候选全部正文、元数据、来源索引和声明资源。模型/driver/protocol、测试、Gate A、Learning Plan、#30、L01 来源均从已锁定本地原件检查；historical-review 来源未读取，理由见下。
- 结论依据：实验的必需条件缺失与预测泄底是 required；无已核实核心 blocker。结构校验通过不等于教学、MAR Content Ready 或发布通过。

## Workflow evidence v1

```json
{
  "invocation": "02a06e6b-31be-41a9-b4d2-18e7fe4ba722",
  "context": "omp:MarL02Review",
  "actually_run": [
    "2026-12-13 UTC，macOS arm64 / Node 24.13.0：按 lesson-review 固定命令 loadProjectProfile(project)，退出 0，Profile 已解析；无参 Toolkit CLI 退出 2，诊断 CLI_USAGE。",
    "2026-12-13T02:44:08Z：node <project>/.learning-toolkit/bin/learning-toolkit.mjs validate --profile <project> --lesson <candidate>/lesson-source.json --format json；退出 0，diagnostics: []。",
    "2026-12-13 UTC：对 mar-plan.json 的 inputs 逐项计算 SHA-256，均匹配锁定值；计算本地候选 Source v1 完整摘要并列出三个候选文件，初始与 handoff 一致。摘要排除 metadata status/review，仅 metadata JCS，其余原始字节。",
    "2026-12-13T02:45:05Z：完整阅读候选与声明资源后独立重新计算全部摘要并比较 handoff，退出 0；候选文件清单与初始一致。原始 Go/测试和 Gate A 为只读检查，不是执行。",
    "交付前：对候选重新计算完整摘要并比较 handoff；检查递归目录清单与初始一致；报告暂存目录仅含 review.md 和 review.json，输出不存在时原子重命名。任何不匹配均停止交付。"
  ],
  "unverified": [
    "未读取 sources.json historical-review 指定 #32 原报告：本次禁止读取此前 Author/Reviewer 输出；因此不独立确认 content.md:72 对该报告的精确归属。#30:25-31 独立记录同一固定场景 Go 1.27.0 复跑；若要核实 #32 文档归属须由另获授权的独立任务读取原件。",
    "未访问 GitHub、联网核对链接/锚点或解析远程 commit；本地原件符合调用者计划的字节摘要，固定 revision 的远端对应关系仍需授权核验。",
    "未运行 Go、课程脚本、模型、实验或 Profile argv；历史记录不能当本机执行。若需本机行为证据须另行授权适当环境及运行。",
    "未进行 MAR 回归、HTML 构建或浏览器桌面/390px、键盘、离线、可访问性验证；没有页面且不属本任务，发布前按 MAR 门禁另行执行。",
    "未核实学习者实际掌握、MAR 维护者专业接受、所有者批准或发布；均为独立任务。"
  ],
  "findings": [
    {
      "criterion": "objectives",
      "outcome": "pass",
      "evidence": "可检验目标要求推导第二轮、角色和 ID 来源及失败接纳；面向已有 Go/JSON 背景，不重复通用语法。",
      "location": "content.md:4-6,77-82；Learning Plan:11-15,120-124",
      "severity": "informational",
      "required_action": "none"
    },
    {
      "criterion": "continuity",
      "outcome": "pass",
      "evidence": "L01 先讲模型只提议、Driver 掌控执行和第二轮完整消息；本课明确 K0→K1，且不把已发布等同掌握。manifest 仅 L01 发布。",
      "location": "content.md:4,13；L01/index.html:89-100；manifest.json:4-18；Learning Plan:64-67",
      "severity": "informational",
      "required_action": "none"
    },
    {
      "criterion": "mechanism",
      "outcome": "pass",
      "evidence": "从在途提案、读取尝试、候选历史检查到成组接纳和再决策逐步解释；失败时不接纳与已尝试分离，限制为 Run 内同步 R0。",
      "location": "content.md:18-20,32-34,39-54；driver.go:60-61,83-84,104-140",
      "severity": "informational",
      "required_action": "none"
    },
    {
      "criterion": "engineering",
      "outcome": "pass",
      "evidence": "以单发结果丢关联和半组丢结果说明约束，比较关联协议/复制成本与可解释性，区分只读调用及外部事务；异常包括错误、取消和请求超限。",
      "location": "content.md:18-20,32-34,52-54；driver.go:104-140",
      "severity": "informational",
      "required_action": "none"
    },
    {
      "criterion": "source-code",
      "outcome": "pass",
      "evidence": "Call.ID 来自模型消息，Driver 构造 ToolCallID；先检查响应、重复 ID、参数和额度，再读、验证候选请求并赋值；Arguments 被深复制。反例 wrong 是 assistant 预填而非 reader 输出。",
      "location": "content.md:20,32,52-54,70；model.go:25-35；protocol.go:14-34,48-103；driver.go:91-140；runtime_test.go:120-174",
      "severity": "informational",
      "required_action": "none"
    },
    {
      "criterion": "primary-sources",
      "outcome": "pass",
      "evidence": "核心源码、测试与 Gate A 为锁定输入：逐文件 SHA-256 与计划相符；Gate A 报告工程 SHA 及历史 Linux 验证，测试文件只作阅读。独立 #32 文档、远程 revision 和 URL 另列未验证，不当成已核验来源。",
      "location": "sources.json:4-12；Gate A:3-13,15-24,42-54；mar-plan.json:7-28；#30 contract:14-18,25-31",
      "severity": "informational",
      "required_action": "none"
    },
    {
      "criterion": "diagrams",
      "outcome": "pass",
      "evidence": "文本图以 R0 明示控制/数据路径，先校验再读、成组后再次 Generate，与 Driver 的调用及接纳顺序一致；正文说明方括号不代表外部事务。",
      "location": "content.md:22-32；driver.go:72-101,104-140",
      "severity": "informational",
      "required_action": "none"
    },
    {
      "criterion": "experiments",
      "outcome": "required",
      "evidence": "A 只规定第一轮合法提案与 reader 成功，却要求预测正常 final、最终四条历史和 2/1；第二轮模型可返回非法响应、再次提案或错误，成功读取本身不足以推出 normal final。另假设已直接揭示 B 读取前拒绝，削弱预测。实际固定测试使用 Scripted 并断言第二轮合法 final。",
      "location": "content.md:61-70；runtime_test.go:52-99；driver.go:83-101,104-107；TEACHING-GUIDE.md:19-21",
      "severity": "required",
      "required_action": "为 A 明示第二轮按固定 Scripted 场景产生合法 final（或将四条历史/成功表述改为条件结果）；将 B 的结论从假设移到预测后的反馈，保持读者能先独立预测。"
    },
    {
      "criterion": "evidence",
      "outcome": "pass",
      "evidence": "A/B/C 被标为纸上预期，C 为反事实，不宣称本轮 Go 实测；Gate A 历史验证与本次区分。#30 独立记录固定 Go 1.27.0 场景复跑，但 #32 所引原始报告按授权未读取，因此其特定归属不作独立确认。",
      "location": "content.md:59-72,94；Gate A:15-24,42-54；#30 contract:25-31",
      "severity": "informational",
      "required_action": "none"
    },
    {
      "criterion": "acceptance",
      "outcome": "pass",
      "evidence": "四题分别考察角色/ID 因果、重复 ID 的历史与计数、已尝试≠已接纳的无代码迁移、length 非 final；答案在独立末节而非题旁，并能驳斥常见错误模型。",
      "location": "content.md:77-92；protocol.go:66-80；driver.go:104-124",
      "severity": "informational",
      "required_action": "none"
    },
    {
      "criterion": "project-contract",
      "outcome": "required",
      "evidence": "主题、R0/K1、L01 前置、固定 X01A/X02 场景及 Draft 均符合 MAR；但实验 A 欠缺第二轮输出条件，且 B 假设泄露结论，不满足教学规范要求先给足推导条件并先预测。Markdown 本身无 HTML 页面，页面门禁需后续单独执行，不据此判失败。",
      "location": "lesson-source.json:3-9,18-25；content.md:61-70；Learning Plan:120-125；TEACHING-GUIDE.md:19-25；pipeline.md:48-69",
      "severity": "required",
      "required_action": "修正 experiments 所述条件和预测顺序，以新候选摘要重新独立复审；后续 MAR 专业接受与页面发布门禁另行授权。"
    }
  ],
  "provenance": {
    "model": "openai-codex/gpt-6.1-terra",
    "tool_version": "omp 19.5.1; Node 24.13.0",
    "native_permissions": "Fresh independent native task context omp:MarL02Review; explicit task scope permits reads of pinned public inputs, installed same-package Toolkit and current candidate only, and writes only the designated report output and sibling staging directory.",
    "limitations": "Logical task restrictions only: no OS read-only or network fence asserted. No network/search/MCP used; no GitHub link or remote revision verification and no course, Go, browser, model or experiment execution."
  }
}
```
