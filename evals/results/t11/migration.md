# T11 · MBI 02A V2 历史迁移验收

**结论：阻塞。** 固定历史输入的安全格式转换、不可转换负例和进度对照均实测通过；整课未迁移。原工作台和复习卡下载不能等价表达为当前 Markdown Source v1，不把静态替代或旧报告当成通过。

## 授权与输入锁

本轮仅授权在隔离目录验收 MBI 02A V2，不写正式仓库。读取时 `origin/main` 与历史输入同为 `bc403147fa220c83cad0f17c06513fe6385241708aad60d938216007b9145b43`；工具为 `84578f5d273df55690846b3930705fc9b4b4daa188f62d774394da8df268a245`、macOS arm64 / Node.js v24.13.0。60 个文件的原始字节见 [inputs.sha256](inputs.sha256)。拉取后，转换与校验经 `tests/no-network.mjs` 运行；没有打开原网页，也未执行课程 JS、模型或实验。

## 格式转换实测

用固定 `parse5` 读取 `samples/v2/week-02/02a.html` 的节点位置，从固定原字节切出下列半开区间。`migrate-html --root <片段根> --input <文件>` 的摘要与切片相符。行列指原页面，CLI JSON 中的行列相对片段。

| 原位置 | 字节区间 | 输出 | 结果 |
|---|---:|---|---|
| 431:1，K01→K02 导读段落 | `[29171,29537)` | [paragraph.json](paragraph.json) | 0；保留 01A、K01/K02、正常 cache hit 和否定边界 |
| 617:159，播放按钮 | `[94020,94076)` | [play.json](play.json) | 1；`HTML_MIGRATION_BLOCKED`，未产出片段 |
| 693:5，Markdown 复习卡导出按钮 | `[145238,145333)` | [export.json](export.json) | 1；`HTML_MIGRATION_BLOCKED`，未产出片段 |

## 原能力清点与差异

下表的“位置”是固定原件或对照位置，不表示已交付新的候选。T08 已有 Markdown 只用于界定哪些静态语义可以表达，以及做进度校验对照。

| 原位置与能力 | 对照 / 保留边界 |
|---|---|
| `lesson.json` 的 `guide`、`system`：原课号、课型、K01/K02、订单读链、四层链路图与文字说明 | 课号和读链可用元数据、正文与文字图表达；导读片段已实测。静态可表达不表示原图的页面行为已迁移。 |
| `envoy`、`cache`、`redis`、`valkey`、`queue`：连接池、I/O 分工、主线程归属、排队、源码与图解 | 项目原 HTML、`source-evidence.md` 及图解设计原件均由输入锁保留；T08 对照包含机制和实现章节。未重写版本、对象、结论或图解。 |
| `experiment`、原页面 610–629 / 860–912、`model.js`：引导/自由、场景与预测、逐步观察、播放/暂停/复位、暂存对照、请求快照、144 组合 | **阻塞。** 模型原字节和参数说明可保留，但不是事件、状态、计时或控件的等价替代；播放控件实测拒绝。须有获授权的交互承载和等价验收。 |
| `verification`、`docs/v2/02a/evidence/`：L1 模拟、L2 记录、附件与证据来源、L3 范围 | 保留原始探针、数据、记录及链接，不另命名执行证据。CI Redis PING 与公开 Valkey 数据不是订单 p99；完整 L3 仍待复现。未运行模型或探针。 |
| `review`、原页面 687–693 / 1113 起：提问、答案揭晓、反思勾选、运行引用、复习卡导出 | 问答可静态呈现；**阻塞**：静态问答不能保留填写状态及下载，导出控件实测拒绝。需独立授权的交互承载与验收。 |
| `handout.html`、`docs/v2/02a/handout.md`：独立讲义及来源 | 原 HTML 和 Markdown 均在输入锁；未用摘要替换讲义，也未删原件。 |

重构：未执行。静态说明、原页链接或复制模型不算无损替代；授权限于隔离验收，不授权增建 Renderer 或改变教学行为。

## 进度与未验证事项

- 用原 `index.html` 的隔离副本校验 **T08 现存 Draft 对照**：退出 1，`PUBLISHED_CONTENT_NOT_READY`，见 [formal-control.json](formal-control.json)。只在单独验收视图删除 02A 发布项后，同一对照退出 0、零诊断，见 [isolated-control.json](isolated-control.json)。正式 01A / 01B / 01C / 02A（4/96）不变；原 index SHA-256 为 `f83efa3f942ea0cd19dfe72ca7fdd01589e0de554994ef9350b18121943941b0`，隔离视图摘要为 `30a696a66e4921e5b5ea67c3f119ad9e8069f76f3d3ee3afc6033c2e91428e4d`。
- 固定输入与从课程提交重新提取的快照 `diff -qr` 无差异。未改正式课、索引、证据、发布记录或自动化。
- `lesson-migrate` 的无损门禁未满足，未写 T11 Draft，因此没有对 T11 候选运行 `validate` 或独立 `lesson-review`，也未做整课人工等价验收。T08 的历史独立 pass 不能替代 T11；浏览器、工程实测、Content Ready 和发布均未执行。#12 不关闭。
