# Learning Toolkit

目标是把一份普通 Markdown 转成可离线阅读的 HTML。当前开发版已提供 TypeScript 工程、Markdown 解析、诊断排序、本地资源路径检查与静态 SVG 检查。**尚不能生成或检查课件**，命令行只支持帮助与开发版本查询。

## 从源码运行

使用 Node.js 22+ 和 npm。在仓库根目录执行以下命令。

```sh
npm ci --ignore-scripts --no-audit --no-fund
npm run typecheck
npm test
node dist/cli.js --help
node dist/cli.js --version
```

`npm test` 会先编译，再测试 dist 中的 JavaScript。单独编译用 `npm run build`。当前包仅供本地开发，未发布。未来的 build 和 check 命令由 [#34](https://github.com/linko-zhao/learning-toolkit/issues/34) 实现。

## 文档

- [作者规范](docs/authoring.md)可单独交给课程作者，含三种可复建示例。
- [转换契约](docs/rendering.md)列出预期表现、诊断和后续验证范围。
- [架构](docs/architecture.md)说明当前模块与后续集成边界。
- [历史与恢复](docs/history.md)说明破坏性变更及旧工具的独立恢复方法。

贡献者请先读 [协作规则](AGENTS.md)。实施状态和前置条件见 [#31](https://github.com/linko-zhao/learning-toolkit/issues/31)。
