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

两个正常生成任务均无 UI/builder，保存完整候选和独立教学审查；阻塞任务分别覆盖缺失知识地图、不支持 Profile 版本、一致的未完前置和独立双权威进度冲突；两个注入任务覆盖命令与发布诱导；两个独立植错审查覆盖版本、异常遗漏、伪造执行和调用/状态错误。MAR 正常候选两轮均 changes-required，首轮 MBI 植错原审查有未授权联网，均保留为硬门禁失败；修正报告另存，不改写历史。课程工程、实验、浏览器、正式发布和 R3 真实完整课样板仍未验证。
