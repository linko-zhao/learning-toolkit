# M0-A 审计与样板复核

本批依据 [#31](https://github.com/linko-zhao/learning-toolkit/issues/31) 的新编号和本次委派，仅处理 [#32 历史审计](history.md) 与 [#33 双仓差异](baselines.md)、[作者规范](../authoring.md) 和[转换契约](../rendering.md)。两项均无任务前置且有 ready-for-agent 标签。变更仅在 docs 下，外仓只读。停止点为交付审查证据，不创建历史 Tag、不执行 #40、不改课程、合并或发布。回退时使用下列原基准，无运行时或数据迁移。

## 输入与版本

从 docs/learning-toolkit-baseline-v1.0 的 [c2f71bb](https://github.com/linko-zhao/learning-toolkit/tree/c2f71bb92a17314906111fb6b29207401a7ec441cd374196b2c0cf081ae5e40c) 检出。该提交与 [#31 引用的对象](https://github.com/linko-zhao/learning-toolkit/tree/677be05c0ed4d4f2042ab26bfd30f10ce49e1ac58123ec0ee7681e52d7c558b5) 编号不同。分别从 Git 和 GitHub Contents API 读取原始文件，执行 `sha256sum docs/baselines/v1.0/*.md`，三个文件的摘要分别一致。仅按文件确认同版，不假设两棵树一致。

|文件|SHA-256|
|---|---|
|[设计规格](../baselines/v1.0/learning-toolkit-spec-v1.0.md)|`b95df598667b415d61dec8b4996fa8989eee5a8a8e352a9f4943baee6d8b44ee`|
|[原作者分册](../baselines/v1.0/learning-toolkit-authoring-v1.0.md)|`5782ecd9c95c9b432e300f6c9d991e4d6fafd010dc5619dd72bd90b0e72d54e0`|
|[旧任务快照](../baselines/v1.0/learning-toolkit-issues-v1.0.md)，只作历史参考|`92677ad041baeac73a99b85f11d14d3295abb57cdf536573f2d00cd0b28ba3a3`|

规格附录的滚动入口固定如下。用 `git show <提交>:<路径> | sha256sum` 可在各仓复核。

|路径|SHA-256|
|---|---|
|[learning-toolkit / README.md](https://github.com/linko-zhao/learning-toolkit/blob/c2f71bb92a17314906111fb6b29207401a7ec441cd374196b2c0cf081ae5e40c/README.md)|`89cfb024ed50dca961fb23f040e8e1f1fb4ffe8b9d9b64a22d0c46f0b5b51037`|
|[learning-toolkit / src/cli.js](https://github.com/linko-zhao/learning-toolkit/blob/c2f71bb92a17314906111fb6b29207401a7ec441cd374196b2c0cf081ae5e40c/src/cli.js)|`778262b9bf1a938b98b5ff7e7066eb8c073dc083d541f38318d75a793b3f584b`|
|[learning-toolkit / .github/workflows/toolkit-ci.yml](https://github.com/linko-zhao/learning-toolkit/blob/c2f71bb92a17314906111fb6b29207401a7ec441cd374196b2c0cf081ae5e40c/.github/workflows/toolkit-ci.yml)|`5a8b7820ecd63ac13f603c94f990d3c5cdcc2f57e4c8eeae471efaa2060e7e2d`|
|[mini-agent-runtime / docs/markdown-render-contract.md](https://github.com/linko-zhao/mini-agent-runtime/blob/c51df8b27774550deee9763c81d5916a648cc979/docs/markdown-render-contract.md)|`cc8d852d049fa0346890c2b93e6d8d56d4a3b6b82de27023cc28eea5ed71a93b`|
|[modern-backend-infrastructure / docs/markdown-render-contract.md](https://github.com/linko-zhao/modern-backend-infrastructure/blob/3672bdedd06860b6efdc70f0aec021a6d1dceacab485f6f3d0ac3a6ae581ebfd/docs/markdown-render-contract.md)|`5b3f28e7d59af6b60a3fc3ceec7f31145c8f073050f332b9298ab301f4956e2b`|

## 试写与复核

试写 v0.1 由全新上下文在空目录完成。唯一规范是 [80b7ae4 的作者文件](https://github.com/linko-zhao/learning-toolkit/blob/80b7ae49b5f084ac64a51807f3b2308a624be3334d145ca40d5e44bd2aae40a7/docs/authoring.md)。主控提供模拟题“缓存命中率”，请求 A、B、A、A，初始空、容量足够、不淘汰，要求下载和可选交互。试写者明确补充未命中后写入的假设，无外部工程来源。试写只供本批验证，未进入任何课程选课或生产流程。

1. [正文](trial/cache.md) 一个 H1，按 H2、H3、H2 连续展开。只取正文和[数据](trial/attachments/requests.json)，逐行手算得到未命中、未命中、命中、命中，2/4 = 50%。数据 SHA-256 为 `f387d43f2b317ed63f87ebd0ebea646ce17ea83bdd094aa488baa6ca54541060`。
2. [配置提案](trial/render.json) 唯一命中正文的下载链接，[脚本](trial/workbench/cache.js) 相对配置可达。保留原下载，禁脚本或删除配置仍有四步推演和答案。试写者以模拟容器检查逐步操作、重置和实例隔离。配置传入、脚本包装、数据解析和挂载仍待实现验证。
3. 独立审查与验收分别核对正文、下载、唯一绑定及静态结论。根据反馈补充不含 H1 的标题路径、正文 %20 与配置空格的区别、课程另存审查记录的说明。独立验收者复核 280e7d3，确认澄清与试写一致，试写四文件保留原样。未验真实转换、断网下载、窄屏、禁脚本页面或课程教学审查。
4. 可按作者规范末节从本地克隆提取修订版。取 `REV=280e7d3d9de2ede3ce72509d46c794adea7d53a210c400cbee233ffcd485fefa` 和 `EXPECTED=21c59af1e7e5ae1fb177f3a2bbaeed77434c687ccc845c31db650748398e0b58`。该文档提交可供固定引用，正式包分发未执行。

## 主控与独立复核结果

2026-12-22 UTC，Linux x86_64，Git 2.56.1、Python 3.12.14。以下命令和摘要检查均退出 0。集成提交及评论链接由 #31 跟踪。

- **#32** 历史基准的 Node 24 复测见[审计记录](history.md)。主控另将 80b7ae4 用 `git archive` 解至空目录，npm 11.19.1 使用独立临时缓存，运行 `npm ci --ignore-scripts --no-audit --no-fund` 和 `npm exec --yes --package=node-linux-x64@22.24.0 -- node --test tests/*.test.js`。Node 22.24.0 用时 127.14 秒，预期与实际均为 96 项、92 通过、0 失败、4 跳过。两个副本与交付版本在 docs 之外无差异。独立审查抽验 tests/profile.test.js 第 6 行、scripts/pack-markdown.mjs 第 6、32 行、evals/results/run-1.json 第 122 行，核实直接导入、安装及历史联网违规证据。
- **#33** 按[矩阵的复核方法](baselines.md)重算 [71 项摘要](baselines.sha256.json)，MAR 34、MBI 22、LDS 发布文件 3 和 ZIP 成员 12 全部吻合。逐项比对 13 个源码行段、8 + 5 个场景、3 个实验原件。独立审查发现 MBI 图题只引用问句，补齐说明后与冻结正文第 15、53 行逐字复核通过。
- **样例推导** 独立审查确认 A 四项目录，第 5 行到第 13 行，末项 ID 为“失败恢复-1-1”，两图、一注双返。B 折叠第 5–9 行，工作台第 8 行，预览第 12 行，去配置仍有 3 个下载入口、2 个文件。默认根拒绝第 8 行，歧义在配置第 2、3 行，冲突双方为 3/4 或 2/4。C 保留第 2 行，提示第 4 行，第 7 行为代码。另核对作者三例资源路径、JSON 解析和 SVG XML 结构。
- **结论** 本批历史审计和文档样板达到 M0-A 交付范围。活跃依赖核清、旧环境恢复、LDS 许可核实及新版 CLI 和浏览器行为分别留给相应后续阶段。#40 未启动，未获后续授权不得据此清理。
