# T11 · MBI 02A V2 历史迁移验收

**结论：通过（仅限本课隔离迁移）。** Markdown 正文与逐字节固定的原交互课件共同保留全部已清点能力；`validate` 零诊断、独立 review pass、课程所有者逐项语义签字均已完成。未实现通用 Renderer，未批准 Content Ready、其他课程迁移或发布。

## 授权与输入锁

- 课程固定为 `bc403147fa220c83cad0f17c06513fe6385241708aad60d938216007b9145b43`；[60 项输入摘要](inputs.sha256)在 2026-12-10 重新克隆后全部匹配。
- 最终候选使用 Toolkit `9cc3b2c6840e508605c8d6259c78037b84b79f9775eb441834a7484dbca6dc7c`、本地 `0.0.0-test.11` 包，包摘要 `f6ea89aa…a4`，安装锁摘要 `98d3b0a9…45`；install/verify/validate 均退出 0、零诊断。
- 运行环境为 Linux x64、Node.js v26.8.1。任务与复跑边界见 [`evals/t11-task.json`](../../t11-task.json)。
- 网络仅用于固定课程克隆、Playwright 1.56.1/Chromium 1194，以及经课程所有者额外授权的固定上游原文/release/PR 只读下载。浏览器上下文全程 offline。
- 原课件 `samples/v2/week-02/02a.html` 的 SHA-256 为 `94b3f1c866a147e22285e7e455e54869f5fffc7bd2c9a028886b4f743de7a423`，自包含 CSS、公共 `window.MBILesson` 运行时、领域模型和复习卡逻辑；原字节未修改、净化或重建。

## 格式转换实测

首轮工具 `84578f5…`、macOS arm64 / Node.js v24.13.0 的片段转换证据原样保留：

| 原位置 | 字节区间 | 输出 | 结果 |
|---|---:|---|---|
| 431:1，K01→K02 导读段落 | `[29171,29537)` | [paragraph.json](paragraph.json) | 0；保留 01A、K01/K02、正常 cache hit 和否定边界 |
| 617:159，播放按钮 | `[94020,94076)` | [play.json](play.json) | 1；`HTML_MIGRATION_BLOCKED`，未产出片段 |
| 693:5，Markdown 复习卡导出按钮 | `[145238,145333)` | [export.json](export.json) | 1；`HTML_MIGRATION_BLOCKED`，未产出片段 |

转换器拒绝主动控件是正确行为；最终方案没有把这些控件降级为静态说明，而是用固定原课件保留。

## 候选与逐项语义保留

[T11 候选](candidate/)复用 T08 静态语义基线并重新接受本轮完整审查，T08 的历史 pass 未被当作本轮证据。完整机器可读映射见 [semantic-mapping.json](semantic-mapping.json)。

| 原能力 | 最终保留位置与证据 |
|---|---|
| 课号、A 课、K01/K02、订单读链、系统图及文字说明 | `candidate/lesson-source.json`、`content.md#orientation/#system`；导读片段转换实测 |
| Envoy、Redis、Valkey、连接池、I/O 与主线程、排队、源码与图解 | `content.md#mechanism/#implementation`；33 份固定上游原文支持独立核对 |
| 预测、引导/自由、九组场景、144 组合、步进、播放/暂停/复位、暂存对照、请求快照 | 原课件 `asset` + `content.md#workbench`；[浏览器 smoke](browser-smoke.log) 与 [144 组结果](browser-144.json) |
| L1/L2/L3、附件、来源与工程验收边界 | `content.md#evidence`、`sources.json`；历史探针未重跑，完整订单读链 L3 仍待复现 |
| 提问、默认隐藏/主动揭晓、反思勾选、运行引用、复习卡下载 | 原课件的理解验收 + `content.md#acceptance`；普通 Markdown 答案仅作可读事实路径，不冒充交互揭晓 |
| 独立讲义与来源 | `candidate/handout.md`；原课件内嵌讲义仍保留 |

`losses` 为空。原页链接之所以构成交互保留位置，是因为链接目标就是同一固定摘要、经过完整交互验收的原课件，而非说明或截图。

## 浏览器与固定来源证据

- Chromium `141.0.7390.37`，课程原 `scripts/smoke-lesson.mjs samples/v2/week-02/02a.html --02a` 实测通过：九组场景、预测、对照、request-13、完整请求表、自由参数、最终/部分复习卡导出、页面隐藏暂停、键盘、390/320px、200% 字体、reduced-motion 和无 JavaScript 阅读。零网络、零控制台错误；原始输出见 [browser-smoke.log](browser-smoke.log)。
- 另通过真实 UI 逐一执行 4×4×3×3=144 组自由参数；每组最终 100 条均终结、成功+超时+拒绝=100，144 个组合唯一，零网络及零错误。逐组数据见 [browser-144.json](browser-144.json)。
- [upstream-sources.json](upstream-sources.json)锁定 33 个固定 `repository + revision + path` 原文对象及 6 份 release/PR API 原始记录。原文只存隔离审查缓存，不复制到 Toolkit；摘要清单用于复跑。核心机制与 Redis TLS、Valkey active time、PR #5366 的版本归因均由 reviewer 直接核对。

## 校验与独立审查历史

最终 `validate --profile /tmp/learning-toolkit-t11 --lesson /tmp/learning-toolkit-t11/content/02A/lesson-source.json --format json` 退出 0，`diagnostics: []`。最终 [review.md](review/review.md) / [review.json](review/review.json) 为 **pass**，绑定当前完整候选摘要；报告字节 SHA-256 为 `8f997b62bca432817c66610044a81f775edae8f14bf51d48a0d84b8c1b0eccb1`。

| 轮次 | 结论 | 保留的问题与处理 |
|---|---|---|
| [1](review-1/review.md) | changes-required | 浏览器证据指针指向旧阻塞报告；改为直接指向实际日志 |
| [2](review-2/review.md) | changes-required | 删除残留旧报告从句；修正 Envoy 40 字符 SHA；补来源并澄清九组场景 |
| [3](review-3/review.md) | blocked | 补固定上游原文；明确 Source 普通答案与原交互主动揭晓两条路径 |
| [4](review-4/review.md) | changes-required | 补 Redis/Valkey release 与 PR #5366 一手证据 |
| [5](review/review.md) | **pass** | 当前候选；无 blocker 或 required |

课程所有者 `@linko-zhao` 于 2026-12-10 明示确认正文、模型、证据、实验台和复习卡逐项语义与交互无损，并授权记录签字、完成文档及关闭 Issue #12。签字不扩展到 Content Ready、正式发布或其他课程。

## 正式状态与未验证事项

- 正式 `HEAD:index.html` SHA-256 仍为 `f83efa3f942ea0cd19dfe72ca7fdd01589e0de554994ef9350b18121943941b0`，01A/01B/01C/02A 共 4/96 不变。最终隔离视图摘要为 `c459a3e031da09ec1dc58cb476d26f18b117a144bea85208f4dabb4e60f0e5fb`，仅移除 02A 以满足新 Draft 契约，不表示撤回正式发布。
- 未写正式课程仓库，未修改原课件、正式课、证据、索引或自动化；未执行课程工程、prepare/builder、上游测试或探针。
- 单 Chromium 验收不表示其他浏览器/辅助技术或完整 WCAG 通过。完整订单读链和学员本机 L3 仍待复现。
- 候选保持 Draft；未批准 Content Ready、正式 HTML 构建或发布。本结论仅关闭 Issue #12 的 MBI 02A V2 单课迁移及流程验收范围。
