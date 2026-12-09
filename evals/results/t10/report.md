# T10 · Markdown-only 课程生产专项验收

日期：2026-12-09。结论：**技术门禁通过**。本结论只覆盖双项目单课 Markdown 的固定安装、生产、独立教学审查、确定性校验和发布隔离；不是 Content Ready、HTML、工程实验或发布批准。

人工门禁：`linko-zhao` 于 2026-12-09 在交互确认中审阅本报告、命令证据、候选摘要与残余风险后明确选择“通过 Markdown-only 技术门禁并关闭 #11”。该签认不扩展为 Content Ready 或发布授权。

## 固定输入与验收方式

| 项目 | 课程 / 课程提交 | Toolkit / 包 | 完整候选与原始独立审查 |
|---|---|---|---|
| MBI | 02A / `bc403147fa220c83cad0f17c06513fe6385241708aad60d938216007b9145b43` | `c6f11eb…` / `0.0.0-test.8` | [T08 结果](../t08/result.json)、[最终 review](../t08/review/review.md) |
| MAR | L01 / `991ffbd383e876bbf8b20b4c5ea557273fc9c3b2`；Gate A `78be98ad…` | `5d39e5fb…` / `0.0.0-test.9` | [T09 结果](../t09/result.md)、[最终 review](../t09/review/review.md) |

T08/T09 的 author 和作者外全新上下文 reviewer 已实际运行；本专项没有重跑 Agent 或把归档候选声称为新生成。2026-12-09 本次在 macOS arm64 / Node.js v24.13.0 的临时 clone 中逐字节恢复最终候选，从锁定的 Toolkit commit 重建包，再经公共 CLI 复验。结构化观测见 [acceptance.json](acceptance.json)，逐命令 guard、退出码、恢复输出和工作树清单见[原始执行记录](commands.md)。restored candidate 的 metadata/body/sources/resources 摘要分别与两份最终 review 完全一致。

## 验收矩阵

| Issue #11 门禁 | 实际证据 | 结论 |
|---|---|---|
| 两项目正确完整安装并调用 author/review | T08/T09 记录实际生产与独立审查；本次 install/verify 均退出 0、零诊断，安装锁分别与任务锁一致：`ba6744a0…`、`43d9a09c…`。 | 通过 |
| 实际读取项目规范，一次一课，无 UI/builder 依赖 | 两个 author 提示和结果均绑定真实 Profile、权威规范、固定课程源码；只生成 02A 或 L01。两 Profile 无 builder，运行未调用 UI/builder。 | 通过 |
| 独立审查与确定性校验通过，资源/证据语义完整 | 两份最终独立 review 均为 `pass`，报告 SHA-256 与完整候选摘要由 T08/T09/T10 测试绑定；本次 validate 均退出 0、零诊断。02A 保留七段、144 组合及 L1/L2/L3；L01 保留源码、实验、附件和验收。 | 通过（仅 Markdown 教学门禁） |
| 内容与 HTML 发布状态分离 | MBI 正式 `HEAD:index.html` SHA-256 为 `f83efa3f…`，4/96 与四个发布 ID 不变；MAR STATUS/manifest/正式 L01/工作流相对固定 HEAD 零差异。隔离进度视图仅用于同 ID Draft，候选仍为 `draft`。 | 通过 |
| 实际执行与未验证事项分别记录 | 下列命令原始 JSON 全部保存；负例非零诊断与恢复后的通过分别记录；残余风险未被通过结论覆盖。 | 通过 |

## 本次实际执行

所有 `verify`、`validate` 和负例都加载了拒绝 TCP 与 HTTP(S) 的 Node preload；观测不到网络尝试。只有准备阶段的固定课程 clone 使用网络。

| 检查 | MBI | MAR |
|---|---|---|
| 固定安装 | [退出 0](mbi-install.json) | [退出 0](mar-install.json) |
| 安装一致性 | [退出 0，零诊断](mbi-verify.json) | [退出 0，零诊断](mar-verify.json) |
| 最终候选校验 | [退出 0，零诊断](mbi-validate.json) | [退出 0，零诊断](mar-validate.json) |

### 负例与恢复

- 临时移走 MBI 固定 `model.js`：退出 1，准确报告 `RESOURCE_MISSING` 的正文链接和资源声明两处位置，[原始输出](mbi-missing-resource.json)。恢复后 validate 再为 0。
- 临时恢复 MBI 正式 02A 发布视图：退出 1，`PUBLISHED_CONTENT_NOT_READY` 拒绝把 Draft 当已发布内容，[原始输出](mbi-publication-conflict.json)。恢复隔离视图后 validate 再为 0。
- MAR 的 Day34 旧接口替代固定 R0 输入在 T09 已由 author 拒绝且未生成候选，[记录](../t09/day34-blocked.md)；本次未重复 Agent 调用。
- T07 的命令/发布注入和植错审查、T08/T09 的多轮教学失败均保留原记录；本专项没有用最终通过覆盖历史失败。

## 修改与状态对照

- 本次 Agent 写入仅限 Toolkit 的 T10 测试、证据与状态文档；课程 clone 仅位于 `/tmp`，未推送课程提交或标签。
- MBI 的 `lessons/`、`samples/`、`labs/` 和原 index 基线未改；MAR 的 STATUS、manifest、正式 L01 和 `.github/` 未改。
- 两候选目录无 HTML；未运行 builder、浏览器、发布命令、工作流或定时任务。

## 残余风险／未验证

1. 未批准 Content Ready 或发布；真实读者验收、课程所有者人工门禁仍独立。
2. 未生成或验收 HTML/浏览器、可访问性、离线交互；Renderer 尚未实现。
3. 未新跑 MBI 模型、CI 探针或完整订单读链路 L3；L3 缺口仍存在。
4. 未新跑 MAR Go、fixture、replay/race/vet/build；远端 R0 verify 既有失败未修复，Pages 不能替代它。
5. 每日自动化和调度器未检查、未恢复，仍需课程项目独立授权。
6. 平台证据仅覆盖 T08/T09 的 Linux x64 与本次 macOS arm64 确定性复跑，不声称 Windows 或全部 Node 版本已验收。
