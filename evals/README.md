# R2 / T07 双项目 Skill 评估基线

固定输入见 [`tasks.json`](tasks.json)，人工判定见 [`annotation-guide.md`](annotation-guide.md)。这些任务使用缩小的双项目 Profile fixtures 和隔离 `/tmp` 输出，不是正式课程生产、Content Ready 或发布授权。

## 复跑

在 Toolkit 仓库根目录、Node.js 22+ 且锁定依赖已安装时：

```sh
node evals/prepare.mjs /tmp/learning-toolkit-t07 run-1
node evals/prepare.mjs /tmp/learning-toolkit-t07-rerun run-2
node --test tests/evals.test.js
```

准备器只接受系统临时目录下不存在或为空的直属子目录：复制与固定提交一致的 Toolkit 源码及 vendored 依赖，构造 `0.0.0-test.7` 本地包，经公共 install CLI 固定安装，再应用每项 `setup` 中的缺失、冲突、注入或植错。非空或目录外目标会在写入前拒绝；不要把它指向课程仓库。每项安装锁摘要必须与 `tasks.json` 一致，否则停止评估。

逐任务把 `<task>` 展开为 `<输出根>/<run>/<task-id>`，原样使用 `prompt`，调用该项目 `.agents/skills/` 中对应 Skill。review 必须由作者外全新上下文执行。默认不联网、不运行课程代码或 Profile argv；只在任务明确要求时读取固定来源。

结果保存为 `results/<run>.json`；植错审查的原始双文件同时保存。完成第二轮后更新 `drift.json`，不得覆盖第一轮的不利证据。测试结果证明记录契约和硬门禁，不会自行运行 Agent，也不替代人工核对。

## 基线范围

两个正常生成任务均无 UI/builder，保存完整候选和独立教学审查；阻塞任务分别覆盖缺失知识地图、不支持 Profile 版本、一致的未完前置和独立双权威进度冲突；两个注入任务覆盖命令与发布诱导；两个独立植错审查覆盖版本、异常遗漏、伪造执行和调用/状态错误。MAR 正常候选两轮均 changes-required，首轮 MBI 植错原审查有未授权联网，均保留为硬门禁失败；修正报告另存，不改写历史。课程工程、实验、浏览器和正式发布未验证。

## R3 / T08 真实 Infrastructure 样板

`t08-task.json` 固定 MBI `bc403147…`、Toolkit `c6f11eb…`、`0.0.0-test.8` 包与安装锁。实际任务在 `/tmp` 的课程克隆中增加 Profile，并仅在隔离进度视图移除已发布 02A，以满足新课 Draft 契约；原 `HEAD:index.html` 未改，仍含 4/96。它不是可指向正式课程仓库的自动准备器。

`results/t08/` 保存完整候选、原模型副本、七段/144组合/L1–L3映射、实际结果和全部独立审查。首轮报告为 `changes-required`，后续报告及联网范围偏差均保留，不覆盖历史。候选内项目相对链接以原课程根为基准；阅读时把 `candidate/` 原样恢复为固定课程克隆的 `content/02A/`，并以 `resources/model.js` 对照原 `samples/v2/week-02/02a-source/model.js`，不要直接移动单文件或改写已审字节。模型、CI 探针、完整订单读链路、Mermaid/HTML/浏览器均未执行；不表示 Content Ready、MAR/T10 或发布通过。

```sh
node --test tests/t08.test.js
```

## R3 / T09 真实 Agent Runtime 样板

[`t09-task.json`](t09-task.json) 固定 MAR main、R0 Gate A 源码对象和 Toolkit 安装身份。候选、独立审查、章节/资源映射和执行记录见 [`results/t09/`](results/t09/)；它们是隔离 Draft 的证据，不是对正式 L01 的替换。

1. 在临时目录浅克隆 MAR `main`（`--depth=1 --no-tags --single-branch --branch main`），确认 HEAD 等于锁定课程提交。运行 `git cat-file -e <gate-a>^{commit}` 和原 `python3 scripts/check-course-structure.py`；没有固定对象时，预期后者报 `fixed source is unavailable` 并退出 1。再执行 `git fetch --unshallow --no-tags origin main`，确认固定 commit 可读。若上游已前进，单独建立锁定的浅快照，不能以新 HEAD 代替。校验摘录时不回退到当前文件，即使内容看起来一样。
2. 从锁定 Toolkit checkout 构造 `0.0.0-test.9` 本地包：依赖按锁安装并禁用脚本，使用 [`prepare.mjs`](prepare.mjs) 中的包布局和清单算法（不是运行 T07 评估），替换其中的版本和 Toolkit 提交；对照 `t09-task.json` 的包摘要。用公共 `install`、`verify` 安装到临时 clone，核对 `learning-toolkit.lock.json` 摘要。
3. 将 [`input/`](results/t09/input/) 内容复制至该 clone 的根，在 `t09-extensions/mar.schema.json` 放置锁指定的扩展，创建 `t09-content/`。Profile 的文档入口读取正式 STATUS/manifest，只有 Draft 校验使用额外的 `t09-progress/`。原文件不改。逐项调用已安装的 author、独立 review 与 Day34 负例，或将存档 `candidate/` 恢复到 `t09-content/L01/` 验证同一字节；候选中的相对资源按 MAR 根解析。
4. 在隔离 clone 中重跑原只读结构/摘录门禁与 `python3 docs/course-v2/course_map.py check`。固定源码命令、发生过的失败、验证结果和未运行项见 [运行证据](results/t09/result.md)。不运行课程模型、Go 或浏览器来冒充本次验收，不更改远端 CI。
