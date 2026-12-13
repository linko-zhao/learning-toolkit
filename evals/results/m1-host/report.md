# M1 / #22 宿主编排与分级审查

## 开工审计

远端 `main` 与开工本地 HEAD 均为 `a735ac95ec03b2b4696f81482cc288d531fdfe539093076bfe08996673c93787`（PR #23）。Toolkit 内的实际 `lesson-run` / `lesson-approve` 调用方是 CLI 和 `tests/lesson-workflow.test.js`，文档、安装包与历史结果引用该状态契约。MAR #28/#30/#34 文档描述固定输入交接，非已启用自动化；MBI #18 的 02B 用独立报告及人工所有者接受，而非 Toolkit run。

| 处置 | 依据 |
|---|---|
| 保留 | #18 固定安装、发现与回滚；Source/Profile v1、只读 Validator、审查摘要、原子所有者批准及 #20 CI。 |
| 可选 | #19 / PR #23 的 `lesson-run` 保留两版计划、记录、Worker 会话收据和 macOS Strict 强制隔离；没有发现可安全删除的兼容入口。 |
| 日常不再要求 | Worker 包装器、单独 Codex CLI、固定投影、默认 OS 断网。不替宿主实现 Agent 调度、认证或进程生命周期。 |
| 新增检查点 | `lesson-check` 只在显式外部运行目录写记录，复用 Validator/报告/批准，不启动模型。Basic 留在 Draft；Standard 一份综合报告；Deep 另验指定专项及其独立上下文。 |

`0.1.0-alpha.3` 从 `869aa227305458b0e243908feb6c033c0ff71693c7d33d9f8bf9978dca2074af` 断网重建，树 SHA-256 `b4b33e0c547e13c9fa6f437dccbc021fd87eb36482d9bf4d7ffae6964ff5663f`、清单 SHA-256 `f6bb897cc186f410cf1f6f02971a234cf20937b116bc85fcdae51b0cd0dca5b1`，匹配[历史总跟踪](https://github.com/linko-zhao/learning-toolkit/issues/1#issuecomment-7648131598)。此前 #22 评论 `7648658784` 的本地历史回读记录：固定包安装成功；Cloud Codex 连通性探测只发固定测试句，WebSocket 和 HTTPS 访问 `chatgpt.com/backend-api/codex/responses` 均为 `403 Forbidden: Domain forbidden`，放行未获批准，未得到真实 Author/Reviewer 响应。远端该评论现返回 404；保留失败结论，不改写为通过。

## 固定包和确定性验证

| 产物 | 固定值 |
|---|---|
| 本地版本 | `0.1.0-alpha.4` |
| 源提交 | `2415e6778ea5b5b9ce17f2cd7f35bcd11b88b8d5aac9c131a5e5931d50424f85` |
| 包树 SHA-256 | `7cbd1700cc5b2ecc8cbcdf39de66187fa78e85d0330eb6809c30425f0a945476` |
| `release.json` SHA-256 | `592f68182751b66fcd0b145ea939e858a56578c37d8fd9f42ee911bf59ab5d2d` |
| 本地归档 SHA-256 | `f1dfc63dae93e54252bb5b3061dd82664febf8e51ac7bb398dbe4e19ee2e0456` |

```sh
npm_config_offline=true node scripts/pack-markdown.mjs 0.1.0-alpha.4 \
  2415e6778ea5b5b9ce17f2cd7f35bcd11b88b8d5aac9c131a5e5931d50424f85 "$package"
node "$package/bin/learning-toolkit.mjs" install --package "$package" --project "$workspace" --format json
node "$workspace/.learning-toolkit/bin/learning-toolkit.mjs" verify --project "$workspace" --format json
```

- macOS arm64 / Node 24.13.0：变更 JS 与测试 `node --check` 全过；`npm test` **96/96**（含 Strict 四项）。从本地归档解包后 `LESSON_WORKFLOW_PACKAGE=… node --test --test-name-pattern='host |concurrent runs' tests/lesson-workflow.test.js` **5/5**。仓库无 typecheck 脚本。
- Linux aarch64 / Node 22.24.0（本机 OrbStack Linux VM）：`node --test tests/lesson-workflow.test.js` **9 通过，4 项 macOS Strict 跳过**；另验证不支持 Strict 时直接阻塞。双项目 fixture 从重建 `alpha.3` 升级到解包 `alpha.4`，回滚再重升，install/verify **16 个命令均零诊断**。Linux 验证不依赖容器运行生产流程；WSL 未实测。
- 真实隔离 MAR `b73517648dc0cdcfdf19f0c2617ba2e2bdef3aee` 与 MBI `08876b72398a656750faec1f05589bce21e567e2ce08f79d03eea64485ab908d`：`alpha.4` 的 install / verify / `lesson-check --project … --plan … --output …` 均零诊断。MBI 02C 预检使用 02B 已有独立报告和历史所有者决定，未产课。MAR 预检只发布 L01，七项工程输入固定；四个 Go 原件与 R0 Gate A `78be98ad43752c007767bf1e66d4d8bd3e09ab59` 逐字节相同。
- 实测负例：Basic 对新课/实质变更阻塞、修改来源阻塞、验证通过不晋升；复用作者/旧 reviewer 会话、旧报告摘要、改候选/权威输入、假专项通过、缺前置、已占用 ID、并发、超限、安装事务待恢复、旧批准摘要不匹配均阻塞。Strict 的进程树写入和联网拒绝及无静默回退保持。

两轴复核后修复：检查点不执行安装恢复；已有 Draft 的授权修订可按 Skill 执行；绑定预检原字节及实际审查溯源；核对历史人工批准和执行记录的 pin；拒绝不在范围内的专项结论，保留返修候选字节。

## 本机真实 MAR L02 Standard

用户指定直接用宿主子代理。macOS arm64 / `omp 19.5.1` / Node `24.13.0`，独立任务回执显示 `openai-codex/gpt-6.1-terra:high`，没有另启 Codex CLI、Worker 或 Strict。操作者只授权[固定计划](mar-plan.json)中的公开输入、安装的 Skill 和隔离候选；角色工具按指令限制读写，无外部工具/搜索授权，不声称 OS 网络或读隔离。没有新增课程工程执行；固定 Scenario 的历史记录与本轮纸上验收分开。

1. `MarL02Author` 在空目标生成[新 Draft](mar/round-0/candidate/content.md)，非旧 HTML 转写。作者和操作者重验均 `0` / [零诊断](mar/round-0/validate.json)；`lesson-check --run … --author-context omp:MarL02Author` 绑定[候选及调用](mar/round-0/bind.json)。
2. `MarL02Review` 的报告首交因证据标题与围栏间有空行被[收取门禁拒绝](mar/round-0/format-rejected/collect.json)。保留原双文件；该独立 reviewer 核对候选字节后，另以正确格式和新时间交付[审查](mar/round-0/review.md)。结论 `changes-required`：A 缺少能推导最终成功的第二轮模型输出条件，B 在预测前泄露答案。收取返回 `changes-required`，原候选另行归档。
3. `MarL02Revision` 只改了[正文](mar/round-1/candidate/content.md)中的 A/B 条件和预测顺序，来源及元数据原字节不变。真实候选 `validate` [零诊断](mar/round-1/validate.json)；`lesson-check --run … --author-context omp:MarL02Revision` 得到[新摘要及调用](mar/round-1/bind.json)，未复用旧报告。
4. 全新 `MarL02ReReview` 综合复审判定 [blocked](mar/round-1/review.md)：当次 Profile 缺 MAR 专业交接简报，且上方轨迹表仍提前展示实验结果。收取退出 1 / [`WORKFLOW_REVIEW_BLOCKED`](mar/round-1/collect.json)，无 Reviewed 结果。操作者不改原运行；在隔离副本增加[当次简报](mar-resume-handoff.md)和 [Profile 引用](mar-resume-learning.yaml)，以[新固定计划](mar-resume-plan.json)在新运行目录预检，返回[零诊断](mar-resume-preflight.json)。
5. `MarL02ExperimentFix` 把预测放在轨迹、观察和解释前，保留原 Scenario 与 C 的反事实限定；[新候选](mar/reopened/candidate/content.md)在 [macOS](mar/reopened/validate-macos.json) 与 [Linux](mar/reopened/validate-linux.json) 的安装版 Validator 均退出 0、零诊断。全新 `MarL02FinalReview` 依据本次交接和固定原件复审 [pass](mar/reopened/review.md)，报告保留一次误用元数据文件名的校验失败和正确复跑，不冒充课程执行。`lesson-check --run …` 收取通过，[Reviewed 结果](mar/reopened/result.json)原字节 SHA-256 `c90d300f2ce0dc8a06cf920b8795b01e2bb7b1e65bed16aceb2394145bdf674b`，候选仍为 Draft。STATUS、正式 manifest、L01 及 Runtime/测试原件未改，没有 `content-ready.json`。

复跑时从上述公共提交取原件并校验计划字节；在独立工作区把 [Profile](mar-resume-learning.yaml) 和[交接](mar-resume-handoff.md)按计划还原。归档候选需完整还原到 Profile 的 `docs/course-v2/toolkit-profile/L02`（它引用固定项目资源，不能移成单独文件）。真正的复审使用新会话、新调用和新运行目录；不要据本归档伪造本地新审查或所有者批准。

下游从固定提交与清单摘要安装或显式回滚，按[宿主单课契约](../../../spec/lesson-workflow-v1.md)提供独立会话或人工 Reviewer；工程选择与所有者接受仍归各课程项目。未创建 Git tag、Release 或发布课件，也未恢复调度。
