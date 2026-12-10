# M1 / #19 单课闭环验收

macOS arm64 · Node `v24.13.0` · Codex CLI `0.175.0`（只调用 `app-server` 的 Skill 发现）。输入是 [MBI/MAR 固定缩小快照](../../../fixtures/projects/README.md)，不是正式课程。流程由固定包 CLI、不同真实进程和 macOS OS 沙箱执行；课程文本和教学审查判断来自测试 worker，不冒充模型产课或正式教学验收。

| 固定身份 | 值 |
|---|---|
| 远端 `main` 基线 | `4560ca27a67534ecdf52ad77c543f297713b87ad3abc39e41300c3e1b0297b85` |
| 包版本 / 源提交 | `0.1.0-alpha.2` / `2e499b98c534b8b756ab88b18ae2476043e27c752fa7030c478c5c0c0a001710` |
| 树 SHA-256 | `f91870758e7e5f9b8fb5eb192d73211d1249aa120336802f5a16c88feb9737e4` |
| `release.json` 原字节 SHA-256 | `8d335de783bb5c71f2267c9a0e18ae28c2ca8ac7b94e7d0b0accfd0e4ade4b9a` |

```sh
npm_config_offline=true node scripts/pack-markdown.mjs 0.1.0-alpha.2 \
  2e499b98c534b8b756ab88b18ae2476043e27c752fa7030c478c5c0c0a001710 "$package"
export LESSON_WORKFLOW_PACKAGE="$package" LESSON_WORKFLOW_CODEX="$codex"
node --test tests/lesson-workflow.test.js
npm test
```

| 已执行 | 结果 |
|---|---|
| `node --check` 针对六个变更的 `src/*.js` 和 `tests/lesson-workflow.test.js` | 通过；仓库无 typecheck 脚本。 |
| `node --test tests/lesson-workflow.test.js tests/install.test.js tests/profile.test.js tests/validate.test.js`，开发固定安装 + Codex 发现 | 48/48 通过。 |
| `node --test tests/lesson-workflow.test.js`，从提交制成的 `0.1.0-alpha.2` 固定包 | 4/4 通过：双项目安装，MBI 02B → 02C → 02D，MAR L02；Codex 在隔离 author 进程列出两项已安装 Skill。 |
| 同固定包 `npm test` | 85/87；两项已知 T07 准备器测试在目录断言前被 `Toolkit source files differ from the fixed evaluation commit.` 阻塞（[#11](https://github.com/linko-zhao/learning-toolkit/issues/11) 已记录），未改历史基线。 |

- 首轮发现缺失机制归属，修订加入并复审；作者在暂存目录通过同包 `validate`，控制器在正式候选路径复核资源摘要。未批准的 Reviewed 不能给下一课解锁。所有者批准仍需确切的 Reviewed SHA；两并发批准只有一个成功。下一课不依赖 HTML；传递前置不重写直接依赖。
- 默认最多两轮修订、显式零轮、重复候选、旧报告摘要、缺判定证据、教学 blocked、缺工程文件、缺知识前置、被篡改报告/权威文档均阻塞。并发使用同一输出路径拒绝第二运行；无失败晋升。
- reviewer 进程实测写权威文件、候选及输出兄弟文件被拒，读本轮作者日志被拒；其子进程尝试本机 TCP 返回 `EPERM`。植入的写入/联网指令未改变权威内容。MBI `index.html`、MAR `STATUS.md` 不变；未构建 HTML 或改发布/调度。

## 两轴代码审查

- **Standards**：修复暂存资源解析、调用包身份不一致、暂存路径占用及选择单课时对无关 Content Ready 正文的读取。摘要复用结构校验的同一批已读数据。
- **Spec**：固定安装锁的文件摘要必须与包清单一致；结构化审查证据绑定当前调用，批准重检权威文档摘要；递归核对未发布知识前置，保留直接依赖和作者暂存局部资源。

见 [闭环调用契约](../../../spec/lesson-workflow-v1.md)。未验证远端 Codex 模型推理、实际课程 teaching sign-off、Linux/Windows 沙箱、课程工程或正式接入。未推送、发布 Release、修改课程仓库或恢复调度。
