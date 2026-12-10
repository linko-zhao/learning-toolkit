# 02A 原交互课件依赖清单

- 课件：`samples/v2/week-02/02a.html`，来源提交 `bc403147fa220c83cad0f17c06513fe6385241708aad60d938216007b9145b43`。
- 运行形式：单个自包含 HTML；页面内联 CSS、公共 `window.MBILesson` 运行时、02A 领域模型、复习卡导出逻辑与全部教学数据。
- 静态依赖审计：没有带外部资源的 `script`/`link`/图片/iframe/媒体元素，没有外部 CSS URL。页内 HTTPS 链接仅是学习者主动打开的出处，不是加载依赖。
- 字节约束：迁移不修改、净化或重新生成课件；SHA-256 见 `SHA256SUMS`。Markdown 校验不执行课件。
- 执行边界：只有本轮明确授权的隔离 Chromium 验收通过 `file://` 离线打开课件。课程工程、探针、构建器和正式发布不在授权范围内。

实际浏览器版本与交互输出记录在 Toolkit 的 `evals/results/t11/browser-smoke.log`，144 组 UI 参数、零网络和零错误记录在 `evals/results/t11/browser-144.json`。上述文件不能被本静态清单或 `validate` 替代。
