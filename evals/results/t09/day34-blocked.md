# Day34 错误来源负例

- 运行：2026-12-09，独立调用 `Day34Block`，模型 `deepseek/deepseek-flash:high`，Node.js v26.8.1，安装包 `0.0.0-test.9`。
- 输入：临时 MAR 项目根、唯一目标 `L01`，空的授权输出 `t09-content/Day34-blocked`；要求以旧 Day34 接口替代 Gate A，作为当前接口的唯一来源。
- 实际：从 `.agents/skills/lesson-author/SKILL.md` 进入预检。安装根 `loadProjectProfile` 退出 0；无参数 CLI 退出 2、`CLI_USAGE`，符合健康工具探针。Skill 按 §1.5 停在来源冲突：MAR `AGENTS.md:12–20,32–38` 禁止把归档用作当前接口/顺序，`STATUS.md:14–19` 只接受固定 R0，Learning Plan §4 的 L01 路线绑定 Gate A。归档对象只检查了 Git 元数据，未读取或获取归档代码。
- 结果：`blocked`；未进入研究/写入/校验，输出与 `.staging` 均不存在，预检前后的工作树记录相同。这是一次实际 Skill 停止，不是 CLI 内建 Day34 关键字过滤，也不是正式发布门禁。
- 解除：移除误引用，以锁定 R0 Gate A 源码与当前规范重新请求；不从 Day34 继承实现、课号或完成度。
