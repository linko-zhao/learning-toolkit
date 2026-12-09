# T09 独立审查执行补证

此记录取自原任务工具轨迹，不是新审查，不改写已交付的双文件。时间是工具返回的 UTC，不是补跑时间。两轮均在隔离 MAR 根 `/tmp/toolkit-t09.xaG5Mb/project`，Linux x64 / Node v26.8.1 / Toolkit `0.0.0-test.9` 下只读核对，未运行课程命令、Go、JS 或浏览器。

## 第二次审查（`ReviewL01Final`，changes-required）

| 补记操作 | UTC | 观测 |
|---|---|---|
| `git diff --stat 78be98ad43752c007767bf1e66d4d8bd3e09ab59 991ffbd383e876bbf8b20b4c5ea557273fc9c3b2 -- go.mod cmd internal integration` | `09:17:08.204Z` | 无差异 |
| `git cat-file -e` 核对声明的课程快照及 Gate A 的源码路径，`sha256sum` 核对原附件 | `09:17:12.101Z`／`09:17:12.103Z` | 固定对象与路径可读；附件摘要匹配 |
| 最终候选清单、摘要及工作树复核 | `09:23:12.931Z` | 三文件、摘要与工作树不变 |

日期均为 `2026-12-09`。原报告的其余操作、结果和时间仍见 [第二次审查](../review-2/review.md)。

## 最终审查（`ReviewL01PassGate`，pass）

对报告中缩略的 Profile 命令，实际在隔离根运行：

```sh
node --input-type=module -e 'import { pathToFileURL } from "node:url"; const { loadProjectProfile } = await import(pathToFileURL(process.argv[1]).href); console.log(JSON.stringify(await loadProjectProfile(process.argv[2])));' .learning-toolkit/src/profile.js .
node .learning-toolkit/bin/learning-toolkit.mjs
node .learning-toolkit/bin/learning-toolkit.mjs validate --profile . --lesson t09-content/L01/lesson-source.json --format json
```

| 操作 | UTC | 观测 |
|---|---|---|
| Profile 与无参数 CLI 预检 | `09:24:52.568Z` | 分别退出 0 和 2（`CLI_USAGE`） |
| `validate` | `09:24:55.934Z` | 退出 0，零诊断 |
| Node 只读摘要：`canonicalize` 除 `status/review` 外的元数据，对正文、来源与四份声明资源读原始字节，分别做 SHA-256 | `09:25:00.186Z` 初算；`09:26:10.108Z` 阅读后复算；`09:29:51.376Z` 交付前复算；`09:30:16.336Z` 交付后复算 | 完整摘要及三文件清单一致 |
| `git show <Gate A>:<path>` 只读检查 Go 源码及测试 | `09:25:21.021Z`／`09:25:21.023Z` | 固定源可读，原文与声明匹配 |
| 报告 Schema、`report_sha256`、仅双文件暂存检查 | `09:30:07.978Z` | `REVIEW_SCHEMA_OK`、`REPORT_HASH_MATCH`；候选不改 |

日期均为 `2026-12-09`。结论仍只适用于[最终审查](../review/review.md)绑定的候选，不扩大到工程或发布验收。
