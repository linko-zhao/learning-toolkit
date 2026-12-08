# GitHub 章节锚点实际渲染验证

验证日期：2026-12-08。通过已认证的 `gh api markdown -X POST` 调用 GitHub Markdown API，`mode:"gfm"`；输入与原始响应分别保存为 `fixtures/github/anchor-probe.input.md` 和 `anchor-probe.output.html`。

## 观察结果

| 输入 | GitHub 原始响应 | 决定 |
|---|---|---|
| `<!-- section: mechanism -->` | 注释完全消失，没有锚点 | 拒绝，不能承担稳定章节映射 |
| `<a id="explicit-id"></a>` | `<a id="user-content-explicit-id"></a>` | 采用为唯一受限写法 |
| `<a name="named-anchor"></a>` | `<a name="user-content-named-anchor"></a>` | 可行但不采用，避免两种写法 |
| 普通 `## English heading` | 自然标题保留 | 正文保持可读 |
| `[same-page explicit](#explicit-id)` | `<a href="#explicit-id">` 保留，显式目标存在但带 `user-content-` 前缀 | 采用；由 GitHub 页面机制兼容 |
| `[same-page comment](#mechanism)` | href 保留，但注释目标完全不存在 | 降级为正文可读、链接无目标，因此拒绝注释方案 |

原始响应保留 `content.md#explicit-id` 链接，同时目标 ID 被加上 `user-content-` 前缀；这属于 GitHub 页面锚点机制，不是 Toolkit 的独立 HTML 输出保证。v1 只承诺 GitHub 正文可读与显式锚点被保留，后续 Renderer 必须自行生成一致锚点。

本次验证的是 GitHub Markdown API 的真实输出，覆盖同页与跨文件链接的 href 保留及同页目标是否存在；API 输入没有对应仓库上下文，跨文件 `content.md` 目标是否存在及其点击行为均未验证。本次也不是浏览器端 GitHub 仓库页面点击测试，未声称验证前端 `user-content` 滚动脚本或所有导航行为。离线测试只回归保存的原始响应，不默认访问网络。
