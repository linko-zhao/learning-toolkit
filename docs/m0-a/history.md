# 历史说明草案 · M0-A / T01 / #32

2026-12-22 UTC。审计版本为 [Toolkit c2f71bb](https://github.com/linko-zhao/learning-toolkit/tree/c2f71bb92a17314906111fb6b29207401a7ec441cd374196b2c0cf081ae5e40c)。以下仓内路径与行号相对各自固定版本。按 [规格 §7–8](../baselines/v1.0/learning-toolkit-spec-v1.0.md) D05、64、79–84、90、99 执行。规格和作者规范 SHA-256 分别为 `b95df598667b415d61dec8b4996fa8989eee5a8a8e352a9f4943baee6d8b44ee`、`5782ecd9c95c9b432e300f6c9d991e4d6fafd010dc5619dd72bd90b0e72d54e0`，与 #31 一致。本文的旧 T 编号仅指 docs/roadmap.md 的历史课件工作。

**结论**　两个课程的当前生产入口均使用仓内工具。Toolkit 自己的测试、验证、制包和宿主工作流仍调用旧接口。下述固定与替换均为后续方案，尚未演练。#40 清理保持阻断，须等独立验收、活跃调用方处置及恢复验证。

## 可复跑基线

在空临时目录使用支持 SHA-256 仓库的 Git。源码仅计受控 bin 和 src，按 LF 和原始字节统计，不含测试、制包脚本及依赖。安装体积用 GNU du 表观字节，含目录项，不含 npm 缓存。运行一次，缓存单独隔离。

```sh
set -e
work=$(mktemp -d)
git clone https://github.com/linko-zhao/learning-toolkit.git "$work/toolkit"
cd "$work/toolkit"
git checkout --detach c2f71bb92a17314906111fb6b29207401a7ec441cd374196b2c0cf081ae5e40c
sha256sum package-lock.json docs/baselines/v1.0/*.md
git ls-files bin src | wc -l
git ls-files -z bin src | xargs -0 wc -lc | tail -1
node -p "Object.keys(require('./package.json').dependencies).length"
node -p "Object.keys(require('./package-lock.json').packages).length-1"
uname -mrs
node -v
npm -v
export npm_config_cache="$work/cache"
npm ci --ignore-scripts --no-audit --no-fund
du -sb node_modules
node bin/learning-toolkit.mjs lesson-check --help
npm test
git status --short
```

- 当前副本从同一 SHA 的本地克隆取得。Linux 6.18.64 x86_64，Node v24.22.3，npm 11.19.1。15 个文件，2,527 行，132,435 字节。直接运行依赖 9，无开发依赖，锁中除根外 80 个安装位置，实际安装 80 包、6,546,684 字节。锁 SHA-256 为 `b307e2c3dd80887a197232f7147bcf8d51a1334e06686d2baf619fb05b1d06dd`。
- 首次默认缓存无法建目录，npm ci 失败。未安装即运行的测试报缺 jsonc-parser 等，40 项中 0 通过、36 失败、4 跳过，不能作为正常基线。切换临时缓存后安装退出 0，lesson-check 帮助输出三种调用及宿主检查点，退出 0。
- npm test 退出 0，96 项中 92 通过、0 失败、4 跳过，126.285 秒。与历史计数一致。tests/lesson-workflow.test.js:11–15,273 按平台跳过 Strict 的双课批准、修订停止、MAR Profile 及 macOS 并发与注入限制用例。该副本未测 macOS Strict、Windows。Node 22 的独立复测见[主控记录](README.md)。临时克隆 git status --short 为空。
- [历史 CI](https://github.com/linko-zhao/learning-toolkit/actions/runs/49061674923/job/150914499078) 的运行提交为 `f4b12f385f2c8116b663a1d4b2f0e299cb61b51a4830f199d639a19bf13eac16`，API 确认 job 成功。Node 22.24.0 下 96 项、92 通过、0 失败、4 跳过来自 #32，日志下载返回 403，未逐行复核。
- 本版本未实现新 build/check、HTML 和 Mermaid 渲染。新 npm 包体积、浏览器增量、固定页面开销、双模式大小及三类样板冷热耗时不适用。旧 alpha 制品大小未测，原归档只在历史本地交付。真实课程生产、远程模型、浏览器和签批均未运行。

## 运行调用及去向

运行指基准上可执行的路径，含按需入口。所有旧命令都将破坏性退出，不建别名。对仍需调用者先固定完整旧提交、锁和独立安装根，禁止新包覆盖，核实回退后才切换。

| 来源 | 影响 | #40 及后续处置 |
|---|---|---|
| package.json 的 bin、validate、test；bin/learning-toolkit.mjs:2 → src/cli.js:26–42 | validate 依赖 Profile、元数据及只读资源检查，npm test 运行 tests/*.test.js | 旧生产校验固定，转换另建 build/check 与测试脚本，移除旧 npm 调用 |
| src/markdown.js、diagnostics.js、paths.js、resources.js | unified + remark-parse + GFM、定位、真实路径与 SVG 判别 | 仅提取可复用行为，重新按新契约验证。移植 tests/validate.test.js:69,88,118,201 的排序、缺失、编码逃逸、符号链接、不安全 SVG、无写入与不执行声明命令负例，舍弃旧元数据限制 |
| install / verify → src/install.js:6–8,43,159,239；tests/install.test.js:80,90 | 复制 .learning-toolkit、发现到 .agents/skills、写 learning-toolkit.lock.json，校验摘要和中断恢复。丢锁可能覆盖在用安装 | 旧包、锁、发现副本一起固定，回滚用完整旧包。保留篡改与恢复用例思路，新版走标准 npm 分发 |
| scripts/pack-markdown.mjs:6,32 → src/package-tree.js | 直接导入树摘要工具，对固定 commit 执行 npm ci --omit=dev --ignore-scripts --no-bin-links，生成离线包 | 旧制包脚本与 release.json 归档，新版重建依赖锁和包清单 |
| migrate-html → src/migrate-html.js、tests/migrate-html.test.js | parse5 片段迁移可能丢语义 | 原件和损失报告固定，迁移由课程隔离执行，保留遗漏和自动链接负例 |
| src/cli.js:55,65,69 动态 import('./lesson-workflow.js') | lesson-check 预检、绑定和汇集；lesson-run 调 Worker，Strict 依赖 macOS；lesson-approve 绑定 Reviewed 摘要及所有者批准 | 三入口、Worker、授权记录及 tests/lesson-workflow.test.js 固定归档。生产、独立审查与签批留在课程，转换不得晋级 |
| tests/profile.test.js:6 直接导入 src/profile.js，后者从 progress.js 再导出 readProjectProgress | loadProjectProfile、进度读取与课程权威文件、前置阻断耦合 | 读取方固定旧 API，课程另管进度，转换不解析状态 |
| schemas 下 lesson-source、project-profile、review、sources 与 extensions/mar、mbi | 校验旧内容、证据、审查及领域扩展 | 与 spec、src/validate.js、review.js、旧 fixtures 同版本归档，普通 Markdown 无 Schema 前置 |
| skills/lesson-author、lesson-review、lesson-migrate 各 SKILL.md | 分别生成 Draft、独立审查、隔离迁移，依赖安装根和旧 CLI | 保留历史发现路径及运行说明，课程自管写作与审查，新包无 Skills |
| fixtures/{github,invalid,mar-l01,mbi-02a,projects}、tests/markdown-contract.test.js | GitHub 锚点、错误输入、双项目契约 | 提取可读标题、片段与资源负例，旧 ID、Profile 和课程夹具按提交归档 |
| .github/workflows/toolkit-ci.yml、AGENTS.md、README.md | 路径筛选可能跳过文档改动，CI 锁 Node 22.24.0 并禁安装脚本 | 在隔离分支同步替换指令、触发范围、类型检查、编译和真实产物测试，单独验证 Mermaid 浏览器准备，不直接放开任意安装脚本 |

## 历史引用

- 旧 T08 MBI 02A 与 T09 MAR L01 的候选、语义映射及历次审查见 evals/results/t08/result.json、t09/result.md、t09/day34-blocked.md。旧 T10 的 t10/report.md、mbi-missing-resource.json 和 mbi-publication-conflict.json 保留缺资源、发布冲突和恢复对照。旧 T11 的 t11/migration.md 记录 MBI 02A V2 保留固定原交互件及 144 组浏览器验收。连同 tests/t08.test.js 至 t11.test.js 整体归档，不能替代新 MBI 01A 或新渲染实测。
- evals/README.md:52、evals/results/run-1.json:122 记录首轮 MBI 植错审查越权联网执行 git ls-remote，MAR 正常候选两轮 changes-required。原始记录、修订报告、run-2.json 以及 m1-host、m1-workflow、m1-package 另存证据均随旧提交保留。不得用后来通过覆盖早期失败。

## 外仓调用与未确认边界

审计当日分别浅克隆三个外仓 main。对受控文件执行 `git grep -ilE 'learning-toolkit|lesson-(check|run|approve)|loadProjectProfile|readProjectProgress|migrate-html'`，结合生产说明、命中上下文与 package.json 核查。Toolkit 另检索 `git grep -n 'import(' src` 和 `git grep -n 'import .*src/' -- scripts tests`。

| 固定仓库 | 当前运行入口 | 历史引用与处置 |
|---|---|---|
| [MAR](https://github.com/linko-zhao/mini-agent-runtime/tree/c51df8b27774550deee9763c81d5916a648cc979) | AGENTS.md:35–39 → docs/production/controller.md:24–45 → python3 scripts/course.py；无受控 package.json | docs/course-v2/pipeline.md:3,113–117 明确不安装 Toolkit。Profile 在 course-archive，#34 隔离试产已指向 f4b12f3。保留归档与历史审查，不改现行入口 |
| [MBI](https://github.com/linko-zhao/modern-backend-infrastructure/tree/3672bdedd06860b6efdc70f0aec021a6d1dceacab485f6f3d0ac3a6ae581ebfd) | AGENT.md:9–11,75 → docs/production/controller.md、scripts/course.py 和 scripts/build-lesson.mjs；npm test 跑模板、Markdown、索引和 token 检查 | AGENT.md:34 将 Profile 与锁归档。scripts/course_domain.py:275 只保护旧路径，.gitignore 忽略安装。archive/2026-12-14/toolkit/learning-toolkit.lock.json 固定 alpha.1 源 c9a86f1608c143443364139fd71cdb7d97fd1a83d84b570503ebf29cbefbac9d，保留原锁，不误作本次提交 |
| [LDS](https://github.com/linko-zhao/learning-design-system/tree/2e06fd3515ca9095791c5e90ed94ed6240a8be1f5c69a9662793390f94ca6275) | 0.3.0 的 build/check/test 调本仓 scripts 与浏览器测试 | 上述模式无命中，未发现旧接口迁移需求；正式资源锁由 T02 维护 |

未确认项包括其他仓库、私有或未索引分支、个人 shell、全局安装、忽略的 .agents/skills、外部调度与拼接路径。GitHub 用户级代码搜索未返回可用命中，不能据此断言无调用。#40 前请对应维护者核实调用路径、使用版本和安装根，发现调用即记录所有者、完整 SHA、包摘要、旧环境验证和迁移或固定结论，未解决则停止清理。

## #40 B 阶段恢复清单草案

1. 等 #32 与 #33 独立通过，另核实 Tag、隔离分支和清理各自授权。先选定最后保留旧实现的完整提交，记录 Tag 名及解引用 SHA。若不同于本页基准，重跑并解释差异。禁止重写历史、覆盖 Tag 或建立 legacy 副本。
2. 在空目录独立检出，核对 `git rev-parse '标签名^{commit}'`、HEAD、锁摘要、源码及三项 Skill、Schema、fixtures、evals 原始失败文件。确认 Git 对象格式、Node、npm、注册表或离线缓存及依赖完整性。Tag 不保存 npm 服务、浏览器、宿主或课程仓库。
3. 复跑上方命令并比对退出码和跳过原因。用 `node --test tests/profile.test.js tests/install.test.js tests/validate.test.js` 抽验直接导入、安装回滚和 CLI。旧制品另按 spec/installation-v1.md 与 evals/results/m1-package/report.md 核实源 bundle、归档、release.json、树和项目锁各层摘要，再在空 fixture 安装和 verify。旧 alpha 的清单 tag 字段不证明存在 Git Tag。
4. 记录 CI 与本地差异、macOS 限制、不可取依赖及未测证据。缺锁、来源不明、CLI 失败、非预期跳过、活跃依赖未处置、需改外仓或恢复不可复现时停止，禁止进入 C。恢复通过后另在授权隔离分支重建，保留原 main。异常时切回固定工具版本及其独立安装根，课程首课仍由 T02 冻结构建器恢复。
5. 本次仅提交审计依据。独立审查由主控另行记录在 #32，须抽查上述直接导入、安装调用、历史失败与测试计数。未创建 Tag、清理实现或切换外仓。
