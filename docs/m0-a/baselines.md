# #33 · 两份冻结课件如何迁移与复核

本次只核对输入与既有产物，以下迁移均为隔离副本计划。两课均为内容 1.0.0、LDS 0.3.0、Frozen / Unpublished。原课的生产流程、评审记录、选课与状态由各课程维护。行号指冻结 Markdown，供人工追溯，不能用作增强选择器。

## 固定证据

[逐文件 SHA-256](baselines.sha256.json) 按仓库、完整提交、仓根相对路径索引，含正文目录、工程原件、旧构建入口与锁、冻结清单、运行记录、预览、归档索引及 LDS 资源。MBI 的 64 位十六进制提交须原样使用。链接按下列角色分开，恢复时不要用当前分支替代。

|角色|MAR L01|MBI 01A|
|---|---|---|
|审计快照及冻结清单|[c51df8b27774550deee9763c81d5916a648cc979](https://github.com/linko-zhao/mini-agent-runtime/blob/c51df8b27774550deee9763c81d5916a648cc979/docs/acceptance/L01/baseline.json)|[3672bdedd06860b6efdc70f0aec021a6d1dceacab485f6f3d0ac3a6ae581ebfd](https://github.com/linko-zhao/modern-backend-infrastructure/blob/3672bdedd06860b6efdc70f0aec021a6d1dceacab485f6f3d0ac3a6ae581ebfd/docs/acceptance/01A/baseline.json)|
|课件原文与同目录附件|[docs/course-v2/l01-candidate/content.md](https://github.com/linko-zhao/mini-agent-runtime/blob/6de8d682755b026d9749fa4f762b7df10155c749/docs/course-v2/l01-candidate/content.md)|[content/01A/content.md](https://github.com/linko-zhao/modern-backend-infrastructure/blob/34ee260bf94de2f47e065aac54606cff75826c3c92cab65a9ad4d5d792b1b150/content/01A/content.md)|
|工程取证|[sourceSha 工程树](https://github.com/linko-zhao/mini-agent-runtime/tree/78be98ad43752c007767bf1e66d4d8bd3e09ab59)，L9 的 baseSha 仅作开工记录|[sources.json 指向的实验树](https://github.com/linko-zhao/modern-backend-infrastructure/tree/d96b8c8ee7112507303cab9099b15f5e96cf3ff6eb0f629a16c55c2880a44c77/labs/week-01)|
|构建提交及入口|[scripts/build-course-preview.py](https://github.com/linko-zhao/mini-agent-runtime/blob/eb32ab5d4e38d1f2498b688eb4a4ad6fe6a31fac/scripts/build-course-preview.py)|[scripts/build-lesson.mjs](https://github.com/linko-zhao/modern-backend-infrastructure/blob/80f12546cc0fc09f0cad050cbf69e5bf1823ae231c7cec0f2c4432417ff10022/scripts/build-lesson.mjs)|
|对照产物|[MAR-L01-LDS-0.3.0.html](https://github.com/linko-zhao/mini-agent-runtime/blob/c51df8b27774550deee9763c81d5916a648cc979/docs/acceptance/L01/v030/MAR-L01-LDS-0.3.0.html)|[MBI-01A-LDS-0.3.0.html](https://github.com/linko-zhao/modern-backend-infrastructure/blob/3672bdedd06860b6efdc70f0aec021a6d1dceacab485f6f3d0ac3a6ae581ebfd/docs/acceptance/01A/v030/MBI-01A-LDS-0.3.0.html)|
|旧版恢复与冻结版复建|[归档原路径](https://github.com/linko-zhao/mini-agent-runtime/blob/c51df8b27774550deee9763c81d5916a648cc979/docs/course-archive/L01/README.md) · [Python venv、散列锁和 cmp](https://github.com/linko-zhao/mini-agent-runtime/blob/c51df8b27774550deee9763c81d5916a648cc979/docs/acceptance/L01/README.md)|[归档原路径](https://github.com/linko-zhao/modern-backend-infrastructure/blob/3672bdedd06860b6efdc70f0aec021a6d1dceacab485f6f3d0ac3a6ae581ebfd/archive/01A/README.md) · [npm 锁、校验与 cmp](https://github.com/linko-zhao/modern-backend-infrastructure/blob/3672bdedd06860b6efdc70f0aec021a6d1dceacab485f6f3d0ac3a6ae581ebfd/docs/acceptance/01A/README.md)|

### LDS 0.3.0

[正式 Release](https://github.com/linko-zhao/learning-design-system/releases/tag/v0.3.0) 的 ZIP 摘要为 `e7e5f5b5c726ea00693cc284d4ffe4f92e5750adf648fa392e10f98342e9aa11`。两课 vendor-lock.json 的版本、地址、摘要均匹配官方锁，两仓 ZIP 字节摘要一致。[固定集成说明](https://github.com/linko-zhao/learning-design-system/blob/2e06fd3515ca9095791c5e90ed94ed6240a8be1f5c69a9662793390f94ca6275/docs/integration.md) 要求先校验再提取。清单 members 锁定全部 8 CSS、4 JS。先按 tokens、foundations、layout 装配页面壳，再按组件引入阅读、图与工作台资源，page-shell 仅初始化一次。ZIP 未见独立 LICENSE，后续分发前核实许可。T05 再核对实际 DOM、双层目录、Alerts、源码面板、换行和图片放大，点击、滚动与深链高亮列为常规回归。

## MAR · 从远程证据到本地文件

L1–12 保留标题、前置、工程版本与 tested / simulation 区分。原 render.json 的 source 为远程行段，课程按工程提交准备本地文件。下表每行在原段落保留远程出处，增加独立摘录链接 `./excerpts/<编号>.go`。第一次出现该文件时另链 `./originals/<工程路径>` 完整原件。同文件多段共享原件，摘录按闭区间逐字节导出，允许 118–119 等重叠。仅以各唯一摘录链接显式预览，核对下载与原件对应行、原始行号标注和下列语义。Toolkit 不请求 GitHub。

|编号|正文行|工程路径与行号|核对内容|
|---|---:|---|---|
|01|41|cmd/runtime/main.go 22–38|宿主装配|
|02|45|internal/runtime/driver.go 22–62|结果、驱动及初始化|
|03|58|internal/model/model.go 25–58|请求、响应与模型接口|
|04|60|internal/runtime/protocol.go 85–103|复制消息及组装请求|
|05|64|internal/runtime/driver.go 63–94|调用循环与复制响应|
|06|96|internal/runtime/protocol.go 48–83|响应规则|
|07|98|internal/runtime/protocol.go 14–35|文档参数|
|08|108|internal/runtime/driver.go 104–119|查重、额度及派发|
|09|110|internal/document/document.go 9–24|常量与只读函数|
|10|122|internal/runtime/driver.go 118–141|读取后检查与历史接纳|
|11|138|internal/model/scripted.go 9–42|两轮脚本|
|12|142|internal/runtime/driver.go 91–102|final 分支|
|13|160|internal/runtime/errors.go 9–28|取消与错误分类|

L128、144 的 history.svg、run.svg 均按独立 Figure 保留图题与替代文本，检查 P/T 配对及接纳时序。L221 随身讲义、L279 参考答案可按唯一标题折叠，L239 来源与附件独立保留。L243 golden.json 与 L245 起 10 条 integration 测试引用继续作取证入口，后者不计入 13 个预览，另在来源节提供三份完整测试原件。保持 L261 隔离复现说明。

L164 起保留预测与数据下载。旧 mar.scenario 改由课程提供本地模块，按每个数据链接独立挂载。按下表对照 golden、答案与回放，次数为模型／工具。禁脚本或单实例失败仍能作答。

|输入行 → 答案行|文件|预期|
|---|---|---|
|174 → 283|actual.json|A1 2/1，U P T F，人工审核|
|178 → 285|changed.json|A2 2/1，首次请求不变，受控环境|
|184 → 287|direct.json|B 1/0，U F，无读取|
|190 → 289|other.json|C1 1/0，ErrProtocol，U|
|192 → 291|duplicate.json|C2 2/1，重复 c1，ErrProtocol，U P T|
|198 → 293|model-limit.json|D1 1/0，ErrBudget，U|
|200 → 295|tool-limit.json|D2 2/1，ErrBudget，保留第一组|
|208 → 297|cancel.json|E 1/1，ErrCancelled，丢弃返回值，U|

## MBI · 核对 lesson-source.json 后只补缺口

保留 content/01A 及 labs/week-01 相对布局。标题和 sections[].heading 依原 H1/H2 顺序核对，H3 仍在所属章节。L129 参考答案、L143 本课讲义仅按需折叠。status、review、kind、知识节点管理不参与转换。以下为隔离副本中的处理与验收。

|字段|对应正文与资源|差异和复核|
|---|---|---|
|objectives[0]|L11 双时间线、L25–59 等待与取消|导读未点明两条信号，在 L11 的标注要求加入「入口等待、取消」，对照图中两事务的终态|
|objectives[1]|L11 首轮证据反驳、L71–81 观察窗口|已覆盖，保留重试前的反例与 0/0、1/1|
|objectives[2]|L11 原键和副作用、L93–97 重试|已覆盖，核对同意图、冲突与重复购买边界|
|order-topology|L15 order.svg|保留「一笔订单的权威记录在哪里？实线为 W01 写入，虚线为未启用路径。」完整 title 与 alt，在图下标出 SYS、ENV、CFG，核实线写入、虚线未启用|
|transaction-timeline|L53 timeline.svg|保留「为什么同样的 504 不能判单？沿两侧虚线向下读，在横带处比较事务状态。」完整 title 与 alt，标出 CFG、ER、API、DDL、RUN，核横带处终态|
|diagnostic 1.2|L29、51、55、63、65、101|沿用 CFG、RUN、API、DDL。核路由 600 ms、客户端 1500 ms、等待上限 2000 ms、sku-01 数量 1。建连 250 ms 单列。L1 合成推演，L2 未取得，L3 未执行|
|references|L175–182 sources.json|下载保留来源 ID、版本与摘要。上游测试仅为只读断言，图下来源可经索引追溯|
|API|L184 ../../labs/week-01/main.go 27–209|核双写、提交与等待|
|DDL|L186 ../../labs/week-01/schema.sql 1–19|核两表唯一键和引用|
|RUN|L188 ../../labs/week-01/run.py 15–181|核终态门槛、独立查询和重试|

最后三项已核工程提交和课件提交的整文件摘要均等于 sources.json。保留原链接，旁注取证行段，按完整文件预览和下载。需显式允许隔离副本中对应的共享目录，否则越界应在链接处失败，禁止隐式扩大根。

L65 的 replay.json 仍供下载，课程以本地模块替代旧 mbi.order-replay。L63–91 保留遮表、预测、逐步揭示和自由诊断，L129 起留答案。核 prediction、各步顺序、指标、诊断、切换清预测和复位保留所选场景。补齐静态路径时只补缺的基线步骤和编号，按下表查验 expected_observations，勿把 L105–107 的 conflict / recover 实验计划替代丙丁。

|场景|步数|首次结果与后续|
|---|---:|---|
|normal|5|及时创建 101，1/1，重试 existing|
|before 甲|6|504，rollback_ok 后 0/0，重试创建 202|
|after 乙|6|504，commit_ok 后 1/1，重试查回 303|
|unknown 丙|4|commit_unknown，过早 0/0 不能判零，跳过终态查询与重试|
|mismatch 丁|3|404 号订单报告 1/0，对账异常，区分脚本行为和业务结论|

## 分阶段取样与停止条件

- #45 门 A 仍用规定的最小样板，可额外取 MAR L112–144 的两图和 MBI L61–81 的表。保留 H1 和导读，裁剪后补齐引用目标，注明裁剪范围。
- 门 B 取 MAR L33–144、L164–178、L283–285 配图、首段摘录、完整 main.go、A1/A2，MBI L1–83、L175–188 配双图、来源、回放和三原件。保留链接对应章节和全部依赖。验证单页断网、下载摘要、窄屏、深链和无脚本，Shiki 与 Mermaid 另用技术样板。
- 门 C 加入两课讲义、答案与全部场景，测折叠、源码、领域实例独立失败、移除配置、禁脚本及移动后的双模式一致性。三浏览器按 #45 留证。
- #38 使用两份完整冻结目录及以上全部工程材料，对照冻结 HTML 逐章核正文、图题、代码、实验、答案、附件摘要、13 段与 8+5 场景。另需真实新课，缺失保持未验证。增加本地下载、明确来源、补导读为预期变化，换行和控件外观可经视觉审查接受。丢文、错配、错误终态、联网依赖或摘要漂移均阻断。回退到原锁与预览，保留差异记录。

## 如何重查

2026-12-22 UTC 在 Linux 临时克隆用 Git 2.56.1、Python 3.12.14 和 gh 2.46.0 读取上述版本。逐仓以 `git show <完整提交>:<路径> | sha256sum` 比较清单，按清单检查 sourceSha256、htmlSha256、vendorSha256。用 `gh release download v0.3.0 -R linko-zhao/learning-design-system -D <空目录>` 获取三个资产，在目录内执行 `sha256sum -c learning-design-system-0.3.0.zip.sha256`，再以 `unzip -p learning-design-system-0.3.0.zip <成员路径> | sha256sum` 逐项核 members。任一步失败停止使用该副本。

本次读取、摘要断言、ZIP 清单校验均退出 0。逐项检查源文件行界和静态答案。未执行旧构建、历史恢复、课程代码、交互或新渲染，未验证第三方来源长期可取性。后续由课程准备快照和模块，独立验收保留在对应阶段。
