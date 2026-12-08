# Learning Toolkit

跨课程项目的AI内容生产Skills与确定性工具链。Markdown及结构化资源是长期课程源；HTML是后续构建产物，内容生产不等待UI设计系统。

**当前阶段：R1 / T01 已交付 Markdown Source v1；T02 已交付 Project Profile v1、双项目权威进度只读 Adapter 与快照 fixtures。尚未实现通用校验 CLI、Skills 或 Renderer。其他开发 Issues 仍需独立授权。**

## 当前可运行检查

需要 Node.js 22+；依赖版本见 `package-lock.json`。

```sh
npm ci --ignore-scripts
npm test
```

测试覆盖 T01/T02 契约与 fixtures，不联网、不执行课程代码，也不替代 T03 通用校验器或课程教学验收。

## Profile 与只读进度 API

```js
import { loadProjectProfile, readProjectProgress } from './src/profile.js';

const profile = await loadProjectProfile('/path/to/course-project');
const progress = await readProjectProgress(profile, lessonMetadataList);
```

Profile 错误抛出 `ProfileError`，其 `diagnostics` 含稳定 `code/path/message`。`readProjectProgress` 返回 `{adapter, published, diagnostics}`；可选的 `lessonMetadataList` 用于检查前置、循环、课型、项目扩展和内容/发布冲突。`learning.yaml` 中的命令仅是 argv 数据，加载器不执行它们；两个 Adapter 都不写入课程文件或发布记录。双项目快照见 `fixtures/projects/`。

## 设计入口

- [双项目审计与18项差异矩阵](docs/research/repository-audit.md)：[Infrastructure](docs/research/infrastructure-audit.md)、[Agent Runtime](docs/research/runtime-audit.md)、[Design System](docs/research/design-system-audit.md)。
- 外部研究：[Agent Skills](docs/research/skill-ecosystem.md)、[Markdown与内容工具链](docs/research/content-toolchain.md)。
- 架构：[总体](docs/architecture/overview.md)、[Skills](docs/architecture/skills.md)、[内容源与Profile](docs/architecture/content-and-profile.md)、[工具链/分发/UI集成](docs/architecture/toolchain-and-integration.md)、[质量与评估](docs/architecture/quality.md)。
- [Lesson Source v1规范](spec/lesson-source-v1.md)与[GitHub锚点实测](spec/github-render-verification.md)。
- [核心ADR](docs/decisions/0001-markdown-first.md)、[领域术语](GLOSSARY.md)、[R0–R6路线](docs/roadmap.md)、[GitHub开发Issues与依赖](docs/issues.md)。
- [协作规则](AGENTS.md)。

## 职责

Toolkit共享研究/写作/独立审查流程、课程源规范、Profile与只读校验；课程仓库维护教学规范、路线、知识地图、领域模型、代码及工程证据；[Learning Design System](https://github.com/linko-zhao/learning-design-system)维护视觉和通用交互，不生成课程内容。

首版仅建设lesson-author与lesson-review。Markdown采用成熟语法与解析器，不造通用Markdown引擎或实验DSL，不默认引入MDX/React。两项目保留自身课型、编号、教学结构与发布机制；MBI复用现有builder，MAR后期新增最小构建Adapter。

## 优先交付节点

R1内容/Profile/最小校验 → R2核心Skills与完整固定安装 → R3各一节真实隔离样板与 **Markdown-only专项验收（T10）**。通过后即具备恢复日常Markdown课程生产的技术条件，无需等待设计系统；正式发布和自动化恢复仍由课程仓库独立授权。

当前产品能力只有上述 Node API 和契约测试命令；尚无课程校验 CLI、构建或发布产品命令。路线中的其他命令与配置仍是待实施设计，不可当作已可安装功能。
