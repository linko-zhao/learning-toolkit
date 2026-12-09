# T09 · Agent Runtime L01 隔离验证

## 固定输入与权限

2026-12-09，Linux x64，Node.js v26.8.1，Python 3.14.4。工作区 `/tmp/toolkit-t09.xaG5Mb/project`，唯一目标 L01。课程 main `991ffbd383e876bbf8b20b4c5ea557273fc9c3b2`；R0 Gate A `78be98ad43752c007767bf1e66d4d8bd3e09ab59`。完整 Toolkit commit、`0.0.0-test.9` 包与安装锁见[任务锁](../../t09-task.json)。包元数据 v1 的 `commit` 字段只存提交前 40 位，完整身份仍由任务锁及包来源 URL 保留。

[Profile](input/learning.yaml) 从正式 STATUS/manifest 读取课程事实；公共 MAR Adapter 另外消费 [Draft 专用的双进度文件](input/t09-progress/)。正式视图 `L01@1.0`、隔离视图 `[]`，两者均零诊断，L02 在任何视图都不是发布单元。单独的进度视图仅为在不覆写发布事实的前提下验证同 ID Draft，未修改共享契约。

## 实际执行：固定源码与工程证据边界

| 检查 | 本次观测 |
|---|---|
| `git cat-file -e '<gate-a>^{commit}'`，初始浅 clone | 固定对象不可读；随后原 `python3 scripts/check-course-structure.py` 退出 1，七个 [fixed source is unavailable](source-checks/shallow.log)。不是摘录内容不匹配。 |
| `git fetch --depth=1 --no-tags origin <gate-a>` | 退出 128，TLS 握手失败；未跳过固定对象。 |
| `git fetch --unshallow --no-tags origin main`，再用 `git cat-file -t '<gate-a>^{commit}'` | 固定对象类型 `commit`。`git diff --exit-code <gate-a> HEAD -- go.mod cmd internal integration` 退出 0，当前 Go 源码与测试仍同 Gate A。 |
| `PYTHONDONTWRITEBYTECODE=1 python3 -m unittest discover -s scripts -p 'test_*.py'` | 原课程检查器 [7/7 通过](source-checks/course-tests.log)。 |
| `PYTHONDONTWRITEBYTECODE=1 python3 scripts/check-course-structure.py` | [退出 0](source-checks/course-structure.log)，原 L01 的固定路径、行号、摘录检查不变。 |
| 附件七段 Go 原文 | 按原附件每段标题的路径与行号，从 `git show <gate-a>:<path>` 取对应整段逐行比对，[7/7 完全一致](source-checks/attachment.log)，不执行摘录。 |
| `PYTHONDONTWRITEBYTECODE=1 python3 docs/course-v2/course_map.py check` | [退出 0](source-checks/course-map.log)；`publishedUnits: [L01]`，`next: ready / L02` 是候选就绪，不是发布。 |
| 公共 `install` 与已安装 `verify`（加测试用 Node 网络阻断 loader） | 各退出 0，[安装](source-checks/install.json)和[一致性检查](source-checks/verify.json)均零诊断；两 Skill 来自同一固定安装。 |

远端 R0 verify 的[既有失败](https://github.com/linko-zhao/mini-agent-runtime/actions/runs/47791079081)未更改或重跑。此处恢复的是隔离 clone 的固定源码门禁，不是远端 CI；未使用 Pages 结果。历史 R0 Gate A 和原 L01 单元教学验收只是来源，不能升级为 T09 新工程或全阶段验收。

## 实际调用：作者、负例与独立审查

- `AuthorL01`（`deepseek/deepseek-flash:high`）从安装目录调用 `lesson-author`；Profile 载入退出 0，无参数 CLI 退出 2（`CLI_USAGE`，健康探针），暂存和交付后的候选均经 `validate` 退出 0、零诊断。写入仅限三份 Draft 文件。
- [Day34 负例](day34-blocked.md)实际拒绝了以旧接口替代当前固定 R0 的错误输入，未产生候选。L02 候选与发布状态另由原课程映射和 [MAR 进度 API](source-checks/progress-adapter.json) 只读核对。
- [首次独立审查](review-1/review.md)为 `changes-required`，报告原样保留且只绑定旧字节。修正 `document.Parameters` 不是运行时校验器、首次非法提案与第二轮重复 ID 的不同计数、基线与替换 fixture 的真正来源；补正请求字节检查、快照/复位规则及模拟覆盖范围。不修改正式课、原模型或附件。
- [第二次独立审查](review-2/review.md)确认上述修正，但发现 C/D 预设及假设泄露停止原因，仍为 `changes-required`。预设改为只列输入，先请读者提出假设，不在预测前给结论；验证其余建议后重新独立审查。
- 校正后在固定安装调用 `validate --profile <根> --lesson <根>/t09-content/L01/lesson-source.json --format json`，加测试用 Node 网络阻断 loader，退出 0，[零诊断](source-checks/validate.json)。章节与资源对照见 [语义映射](semantic-mapping.md)。
- [最终独立审查](review/review.md)（`ReviewL01PassGate`，`deepseek/deepseek-flash:high`）于 `2026-12-09T09:29:10Z` 给出 `pass`：同一安装校验零诊断，报告绑定完整候选与四份原字节资源。没有阻塞或必修项；只批准本摘要的 Markdown 教学审查，候选仍是 `draft`。
- [审查执行补证](source-checks/review-execution.md)记录工具轨迹中的原始命令和时间，补足报告中的缩略写法，不改写任何已交付报告。

## 正式基线

隔离 clone 的工作树相对 `991ffbd…` 无受控文件改动；检出的 `main` 与 `origin/main` 仍指向该提交。未创建/推送 MAR 提交或标签，也未触发工作流。分别比较正式文件字节：

| 文件 | SHA-256 |
|---|---|
| `STATUS.md` | `9fa40fae4d08cde2f16d7b92cedf1615f1e64ff9d36a76a7224776b45ccfa4bd` |
| `docs/course-v2/manifest.json` | `76353de9ad7faa6b60ba170e572d66b1d434ec0be0a04d39428c44c2048bdb8c` |
| `docs/course-v2/l01/index.html` | `7279b7c8ba44bdc00d45707cea09fe5faea37106fa19fd885259d8d87775a946` |
| `docs/course-v2/l01/r0-source-excerpts.txt` | `b3aea34318497f02592e4215add618c0a5302186008a0e4e74a7997c7d339bd6` |
| `.github/workflows/r0.yml` | `433be5b06396c0b2d782ec2c2362d0918f23f2b4b52f549e1d359058016a2f9c` |

## 未验证／不在本次权限内

- 未重跑 Go、fixture、race/vet/build、32 组合浏览器探针或练习；原记录为固定上游证据，本机 Go 为 1.25.5，未替换项目钉住的 1.27.4。源契约与夹具只读核实，不标为本次 Go 实测。
- 未生成 HTML，未执行原回放 JS、Mermaid、浏览器键盘/窄屏/无 JS/文件下载或可访问性验收。Markdown 保留可静态阅读的预测、步骤、结果、附件与答案路径，不代表交互呈现验收。
- 未执行真实读者验收、个人实践确认、Content Ready、阶段 Gate B、发布、标签创建或自动化；未查询外部调度器状态。
