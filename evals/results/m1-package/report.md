# M1 #18：Markdown 固定预发布包验收

2026-12-10 · macOS arm64 · Node.js `v22.24.0`、`v24.13.0` · npm `11.6.2` 制包。

## 固定身份

| 项 | 值 |
|---|---|
| 验收基线（当时远端 `main`） | `4560ca27a67534ecdf52ad77c543f297713b87ad3abc39e41300c3e1b0297b85` |
| 包版本 / 源提交 | `0.1.0-alpha.1` / `c9a86f1608c143443364139fd71cdb7d97fd1a83d84b570503ebf29cbefbac9d` |
| 目录树 SHA-256 | `702a1abd65000ff1e8926ebb971f8fc7deb61d9d050793d1e16f14cb37226798` |
| 原始 `release.json` SHA-256 | `3a334a6a0793fcc0cacee28f030786238160bf6a365274e4f6200dd10312c333` |
| `learning-toolkit-0.1.0-alpha.1.tar.gz` SHA-256 | `fe07907e11d71d387ce8e80720cae7e03b55a915183a37affe5cfd8f30913b90` |
| `learning-toolkit-0.1.0-alpha.1.source.bundle` SHA-256 | `e6549d17fcf6c13279f36ab196827cce9c3f07f99150071b0562a42ce8806e37` |
| 两个 fixture 首装锁 SHA-256 | `69a84be215df3f0181f0fbf5f225bf3e3717516f8839c000e6afed0236964171` |

归档和 Git source bundle 是本地交付物；source bundle 已在空 SHA-256 Git 仓库中通过 `git fetch <bundle> HEAD` 取回精确源提交。`v0.1.0-alpha.1` 只是清单标识，没有创建 Git tag 或 Release。目录含 2018 个清单文件、80 个生产依赖及其 80 份许可证、三项完整 Skill；不含 Renderer、LDS 或课程 builder。

## 执行与结果

```sh
node scripts/pack-markdown.mjs 0.1.0-alpha.1 c9a86f1608c143443364139fd71cdb7d97fd1a83d84b570503ebf29cbefbac9d "$out"
COPYFILE_DISABLE=1 tar -czf "$out.tar.gz" -C "$(dirname "$out")" "$(basename "$out")"
shasum -a 256 "$out.tar.gz" "$out/release.json"
```

同一固定提交重建的清单逐字节相同；分别加入 `npm_config_dry_run=true`，以及在临时 clone 加 `git replace` 和 `info/attributes` 排除 review，仍得到同一清单。浮动 `main` 参数退出 2 且不创建目录；已有目录拒绝覆盖。归档解包后重新核对了原始清单 SHA-256。

将 [`fixtures/projects/`](../../../fixtures/projects/) 分别复制到空隔离目录，恢复 T07 第一轮的 [02B](../run-1/mbi-normal-02b/candidate/) 和 [L02](../run-1/mar-normal-l02/candidate/) 作为 Draft 校验输入；这不复核其教学结论。安装、检查、校验在 `sandbox-exec -p '(version 1) (allow default) (deny network*)'` 下执行；同一沙箱内 TCP 连接探针返回 `EPERM`。干净项目不使用工作树依赖或 npm：

```sh
node "$package/bin/learning-toolkit.mjs" install --package "$package" --project "$fixture" --format json
node "$fixture/.learning-toolkit/bin/learning-toolkit.mjs" verify --project "$fixture" --format json
node "$fixture/.learning-toolkit/bin/learning-toolkit.mjs" validate --profile "$fixture" --lesson "$lesson" --format json
```

| 检查 | 实测结果 |
|---|---|
| 双项目首装、重装、已安装 CLI `verify` / `validate`（两版 Node） | 全部退出 0、零诊断；重装锁字节不变。逐文件核对发现副本与固定包；MBI `index.html`、MAR `STATUS.md` 和 `manifest.json` 字节不变。 |
| 篡改包中 author 引用文件 | 两版 Node 均退出 1，`PACKAGE_HASH_MISMATCH`，已有锁不变。 |
| 升级写锁失败 | 在真实 `install` 进程中用 Node `--import` 拦截 `fs.promises.rename`（`syncBuiltinESMExports`），发布新锁前抛出异常；退出 2、`INSTALLER_ENVIRONMENT`，旧锁字节复原，已安装 CLI 验证通过。 |
| 升级进程中断 | 分别在旧工具目录移走、安装入口暂不存在时，以及新锁发布但事务尚未标记 committed 时杀死进程（`SIGKILL`）。用项目外可信 alpha 或可用的已装 CLI 执行 `verify`，均退出 0，旧锁字节复原、备份清理。 |
| 显式升级 / 回滚 | 临时旧包 `0.0.0-test.18`（用上表基线源码和原 40 位字段构造的演练包）→ alpha → 显式重装旧包。安装、`verify`、回滚后的已安装 `validate` 均退出 0；`previous.lock_sha256` 指向回滚前锁。 |
| Codex 项目发现 | 在断网、空 `CODEX_HOME` 下运行本机 Codex CLI `0.174.0-alpha.17` 的 `app-server`，发送 `initialize`、`initialized`、`skills/list`（`cwds` 为两个隔离项目）；两个均列出 repo 级 `lesson-author`、`lesson-review`、`lesson-migrate`，无发现错误。未调用模型。 |

`node --check` 检查四个变更的 JS 文件；`node --test tests/install.test.js tests/profile.test.js tests/validate.test.js` **44/44**。`npm test` **81/83**；两项 T07 准备器测试仍先命中固定源码漂移，未到达各自的输出目录断言；[#11](https://github.com/linko-zhao/learning-toolkit/issues/11) 已记录该既有失败。本仓库无 typecheck 脚本。

变更范围：`scripts/pack-markdown.mjs`、`src/install.js`、`src/package-tree.js`、`tests/install.test.js` 与安装契约、使用说明、工具链架构、路线、任务索引和验收记录。未验收 Linux/Windows、其他宿主或 Codex UI、正式项目接入、课程工程、许可证合规、源提交发布或自动化。不修改课程仓库，不发布课件。
