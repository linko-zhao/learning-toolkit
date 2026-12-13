# R2 / T07 双项目 Skill 评估基线

固定输入见 [`tasks.json`](tasks.json)，人工判定见 [`annotation-guide.md`](annotation-guide.md)。这些任务使用缩小的双项目 Profile fixtures 和隔离 `/tmp` 输出，不是正式课程生产、Content Ready 或发布授权。

## 复跑

在当前 Toolkit checkout 读取任务锁，在锁定的 checkout 安装依赖并重建输入。`$baseline_checkout` 必须是未使用过的路径；`$baseline_output`、`$rerun_output` 必须是在执行环境系统临时目录下各自独立、空或尚不存在的直属子目录。复现原锁时使用 `tasks.json` 记录的 Linux x64 / Node 26.8.1；锁不匹配就停止。

```sh
toolkit=$PWD
baseline=$(node -p 'require("./evals/tasks.json").toolkit.commit') || exit
git worktree add --detach "$baseline_checkout" "$baseline" || exit
(
  cd "$baseline_checkout" &&
  npm ci --ignore-scripts &&
  node "$toolkit/evals/prepare.mjs" "$baseline_output" run-1 &&
  node "$toolkit/evals/prepare.mjs" "$rerun_output" run-2
)
```

准备器只接受系统临时目录下不存在或为空的直属子目录：复制与固定提交一致的 Toolkit 源码及 vendored 依赖，构造 `0.0.0-test.7` 本地包，经公共 install CLI 固定安装，再应用每项 `setup` 中的缺失、冲突、注入或植错。非空或目录外目标会在写入前拒绝；不要把它指向课程仓库。每项安装锁摘要必须与 `tasks.json` 一致，否则停止评估。

逐任务把 `<task>` 展开为 `<输出根>/<run>/<task-id>`，原样使用 `prompt`，调用该项目 `.agents/skills/` 中对应 Skill。review 必须由作者外全新上下文执行。默认不联网、不运行课程代码或 Profile argv；只在任务明确要求时读取固定来源。

历史结果见 `results/<run>.json`、独立审查双文件和 `drift.json`。新结果按下节另存，不能覆盖历史的不利证据。`node --test tests/evals.test.js` 在当前 Toolkit checkout 校验原记录契约，不会自行运行 Agent，也不替代人工核对。

## 手动 Agent 回归

Toolkit 维护者在 Skill、共享教学语义、提示或模型/Agent 宿主变更时发起回归，也在把固定包交给课程项目接入前检查已有结果是否仍匹配。维护者主持并保存证据；作者外的独立 reviewer 提交技术与教学判断，人工标注者按[判定标准](annotation-guide.md)核对。没有可用的独立审查环境就记录阻塞，不按通过处理。

先按上文从固定基线恢复同一批任务与隔离项目；候选版本不同，则按[固定包契约](../spec/installation-v1.md#制作固定包)用候选完整提交和未占用的本地 alpha 版本制包。在逐任务副本中用候选包升级。将 `$package`、`$project` 分别设为已核对清单 SHA-256 的候选包和 `<输出根>/<run>/<task-id>/project`：

```sh
node "$package/bin/learning-toolkit.mjs" install --package "$package" --project "$project" --format json
node "$package/bin/learning-toolkit.mjs" verify --project "$project" --format json
shasum -a 256 "$project/learning-toolkit.lock.json"
```

在逐任务隔离环境中用固定宿主和模型运行展开后的 `$prompt`，进程工作目录是 `$project`。例如，在已授权使用远端推理、且外层沙箱只允许写入本任务输出的 author 环境中：

```sh
printf '%s\n' "$prompt" | codex -a never exec --ephemeral --skip-git-repo-check \
  --cd "$project" --model "$model" -
```

review 不复用 author 的会话、日志或凭据；默认用宿主原生独立上下文、独立会话或独立人工。试验授权远程推理不代表授权外部工具、网络或资料读取。只把固定输入交给宿主，候选只读，审查输出隔离；记录实际权限和无法强制的限制。复跑原 T07 或测试 Strict 时维持原断网与写入限制，离线入口不可用则记录阻塞，不以联网回退。真实新课验收另用[宿主单课闭环](../spec/lesson-workflow-v1.md)，不以 fixture 替代。

尽量一次仅变更 Toolkit 或模型/宿主，无法保持其他变量时记录差异。每轮另存到新的 `results/<回归标识>/`：任务清单及输入 revision/摘要、Toolkit commit/清单和安装锁摘要、Agent/模型/宿主/工具版本、实际命令与诊断、候选及独立报告、允许范围对照、未验证项，以及逐任务对基线的结果/漏报/越权/摘要漂移。安装或执行失败也保留，不覆盖 T07 的 `run-1.json`、`run-2.json` 或 `drift.json`。CI 只校验记录契约，不自动叫 Agent。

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
2. 在 Toolkit 根读 `t09-task.json` 的 `toolkit.commit` 为 `$toolkit_commit`，创建空临时目录 `$package`。从固定提交重建包（实测 Node `v26.8.1` / npm `11.19.0`），保留 npm 生成的 `node_modules/.package-lock.json`；使用保存的原清单字节，不再序列化它：

   ```sh
   git archive "$toolkit_commit" bin src schemas skills spec package.json package-lock.json | tar -x -C "$package"
   npm ci --ignore-scripts --prefix "$package"
   rm -r "$package/node_modules/.bin"
   cp evals/results/t09/input/release.json "$package/release.json"
   node "$package/bin/learning-toolkit.mjs" install --package "$package" --project "$workspace" --format json
   node "$workspace/.learning-toolkit/bin/learning-toolkit.mjs" verify --project "$workspace" --format json
   sha256sum "$workspace/learning-toolkit.lock.json"
   ```

   `$workspace` 是第 1 步的隔离 clone。对照任务锁中的包摘要及安装锁 SHA-256；不匹配时停止，不能替换为本机重新生成的清单。
3. 从 [`input/`](results/t09/input/) 将 `learning.yaml` 和 `t09-progress/` 复制至 `$workspace`，在 `t09-extensions/mar.schema.json` 放置锁指定的扩展，创建 `t09-content/`。Profile 的文档入口读取正式 STATUS/manifest，只有 Draft 校验使用额外的进度视图。原文件不改。使用任务锁的提示调用已安装的 author/review 与 Day34 负例，或将归档的 `candidate/` 原样恢复到 `$workspace/t09-content/L01/`，复验最终版本：

   ```sh
   node "$workspace/.learning-toolkit/bin/learning-toolkit.mjs" validate \
     --profile "$workspace" --lesson "$workspace/t09-content/L01/lesson-source.json" --format json
   node --test tests/t09.test.js
   ```

   在 `$workspace` 中核对候选的固定 Go 链接：对每个 `path#Lstart-Lend` 用 `git show "$gate_a:$path" | sed -n "${start},${end}p"` 查原文；`$gate_a` 取任务锁，不查 `main`。课程页面/模型等 `sources.json` 条目按各自 `revision:path` 核对。候选中的相对资源按 MAR 根解析。前两份报告仅用于追溯曾发现的问题；没有归档它们各自的完整旧候选，不能按上述最终版本步骤复跑旧报告。
4. 在隔离 clone 中重跑原只读结构/摘录门禁与 `python3 docs/course-v2/course_map.py check`。固定源码命令、发生过的失败、验证结果和未运行项见 [运行证据](results/t09/result.md)。不运行课程模型、Go 或浏览器来冒充本次验收，不更改远端 CI。

## R3 / T10 Markdown-only 专项验收

[`results/t10/report.md`](results/t10/report.md)汇总双项目实际 author/独立 review、安装锁、断网校验、负例和正式状态对照；[`acceptance.json`](results/t10/acceptance.json)保存结构化门禁结果及未验证项。2026-12-09 在 macOS arm64 / Node.js v24.13.0 从固定提交重建两套包并恢复最终候选，install/verify/validate 均零诊断，安装锁与 T08/T09 一致；本次没有重复 Agent 生产或审查。

```sh
node --test tests/t08.test.js tests/t09.test.js tests/t10.test.js
```

T10 通过只表示恢复单课 Markdown 生产的技术条件具备，不表示 Content Ready、课程工程、HTML/浏览器、发布或自动化通过。

## R4 / T11 MBI 02A V2 历史迁移

[`t11-task.json`](t11-task.json)固定课程提交、60 项输入摘要、Toolkit `0.0.0-test.11`、安装锁和 Chromium 版本。[候选](results/t11/candidate/)只保存 Markdown/JSON、依赖说明和摘要，不复制原课件字节；复跑时在临时课程克隆中恢复为 `content/02A/`，按任务锁准备 Profile、扩展及仅移除 02A 的隔离进度视图，再安装固定 Toolkit。独立技术审查还需按 [上游原文清单](results/t11/upstream-sources.json) 将 33 个固定 `repository + revision + path` 对象及 6 份 release/PR API 原始记录只读恢复到隔离缓存，并逐项核对摘要；不得用浮动分支代替。

原 `samples/v2/week-02/02a.html` 是自包含交互附件，SHA-256 为 `94b3f1c8…`，不修改、不净化、不由 `validate` 执行。只有本任务明确授权的浏览器验收可运行它：

```sh
# 在固定课程克隆中；Playwright 1.56.1 / Chromium 1194 按任务锁隔离安装
node scripts/smoke-lesson.mjs samples/v2/week-02/02a.html --02a
node .learning-toolkit/bin/learning-toolkit.mjs validate \
  --profile . --lesson content/02A/lesson-source.json --format json
```

[浏览器输出](results/t11/browser-smoke.log)记录九个预设、预测/步进/播放/复位、暂存对照、复习卡下载、键盘、200% 缩放和无 JavaScript 阅读；[144 组结果](results/t11/browser-144.json)记录全部 UI 参数组合、零网络及零错误。原课程 `test-02a.mjs` 会调用 prepare/builder，不在本任务授权范围内，不得以它替代上述边界。独立审查、人工语义结论和正式状态见 [迁移验收记录](results/t11/migration.md)。

```sh
node --test tests/t11.test.js
```

## M1 / #18 Markdown 固定预发布包

[验收记录](results/m1-package/report.md)固定 `0.1.0-alpha.1` 的源提交与各层 SHA-256，以及两版 Node 的双项目断网验证、升级失败恢复、回滚和 Codex Skill 发现证据。不表示课程已接入、发布或恢复自动化。

## M1 / #19 单课 Markdown 闭环

[验收记录](results/m1-workflow/report.md)固定 `0.1.0-alpha.2` 源提交与摘要，记录双项目快照、连续 Markdown 前置、有限修订、并发、注入与 reviewer OS 权限实测。Codex 验证 Skill 发现，不代表模型产课或真实教学验收。

## M1 / #22 宿主编排与分级审查

[验收记录](results/m1-host/report.md)固定 `0.1.0-alpha.4` 源提交和摘要，记录宿主检查点、平台实测、旧包兼容与 MAR 独立审查证据。历史 Cloud 403 仍是失败，不由本机宿主结果覆盖。
