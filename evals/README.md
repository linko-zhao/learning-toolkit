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
