# ADR 0001：Markdown-first、项目事实引用与独立发布状态

状态：Accepted；R1 / T01已通过真实fixtures冻结Source v1字段与测试依赖，T02已交付受限Profile v1及MBI/MAR只读进度Adapter，T03已交付只读校验CLI。Skills、Renderer与其他阶段仍未实现。

## 问题

MBI已有JSON/HTML片段/模型的离线builder，MAR已有Greenfield工程、课程候选/发布事务与本地多文件资源。共享UI仍只有Foundations。若统一课型/目录/renderer或等待UI，课程生产被阻塞；若把项目规范复制到Skill，内容事实会分叉。依据：[双仓库审计](../research/repository-audit.md)、[Skills研究](../research/skill-ecosystem.md)、[内容工具研究](../research/content-toolchain.md)。

## 候选与决定

| 问题 | 候选 | 决定与理由 | 未采用理由 |
|---|---|---|---|
| 正文长期形式 | 纯Markdown、Front Matter、独立manifest、directives、HTML、MDX | CommonMark+GFM正文，独立JSON元数据；JSON Schema；复用成熟AST | 纯MD不足结构/版本；Front Matter重复旧manifest；directives当前无必要；HTML绑定表现且有安全风险；MDX执行组件/框架增加离线与供应链成本 |
| 语义扩展 | 专有DSL、通用图/实验IR、大量自定义标签、少量普通链接+manifest | 稳定章节映射、资源类型/来源和项目扩展；图与实验保留已有各自格式 | 不为未来课程设计万能节点/状态机/实验语言；不为了UI样式写颜色/class/宽度 |
| 项目适配 | 项目分支Skill、复制规范、条件代码、Profile指针 | 项目内受限learning.yaml，引用权威规范与进度；窄Adapter处理真实差异 | 避免两份共享流程及过时规范；Profile不发展为工作流编程语言 |
| Skill职责 | 一个巨型Skill、许多微型Skill、author/review | R2仅author与独立review；migrate/render后期；UI审查复用成熟能力 | 巨型上下文和共享事实过载；独立review不可被作者自评替代；不重复UI规则 |
| 工具结构 | 从零解析器、多包平台、成熟生态单工具包 | Node单包，remark AST + Schema校验；后期按真实需求扩IR和Adapter | MBI复用builder，MAR新增最小构建Adapter但复用检查/回放/附件；R1即需AST做可靠链接/HTML节点判别 |
| 分发 | 浮动main、仅复制SKILL.md、市场自动更新、完整固定vendor | 完整Release/快照 + 文件摘要/兼容锁 + 项目可发现完整Skill产物 | references/scripts/依赖必须齐全；显式升级/回滚，宿主发现不是版本保障 |
| 生命周期 | 单一published字段、源完成即记发布、分离记录 | Planned→Draft→Reviewed→Content Ready是内容流程；Rendered/Published是绑定源摘要的产物/项目发布记录 | 旧发布事实不能被新草稿覆盖；Markdown完成不能推进正式index/STATUS |
| UI接入 | Toolkit实现主题、LDS理解全部课程语义、各项目Adapter | Toolkit定义源/renderer契约，LDS负责组件，课程拥有领域模型/证据，Adapter映射 | 不复制Token/基础UI，不移动专业内容到共享库，不假设未实现组件 |

## 后果与约束

- 新课可先产生Markdown并接受独立审查，R3门禁不依赖UI。旧HTML不自动迁移。
- 课程目录、课号、课型、知识地图、业务/Runtime模型、工程代码/测试/证据和发布规则留在课程仓库。Toolkit不是新的课程数据库。
- JSON manifest多一个文件，但换来可校验、可版本化的资源/章节契约；不要求重命名成熟旧lesson.json，冲突时新增source元数据并显式Adapter。
- 章节锚点在R1经GitHub Markdown API实测后收敛为唯一受限`<a id="…"></a>`；原注释写法会被删除，不再作为契约。GitHub会添加`user-content-`前缀，正文可读与锚点保留不等于独立Renderer契约。
- 完整vendor增加有意副本，摘要防分叉；课程项目只更新安装产物，不手改共享源码。Node运行环境仍是前置，不等于捆绑所有平台二进制。
- 课程实验代码、Profile命令及外部资料均不因被引用就获执行/发布授权。安全规则与错误处理不能为了最小实现省略。

研究候选中未采用的额外限制：不禁止CommonMark引用式链接，不为拒绝普通冒号/分隔线默认增加两个解析插件，不为了未来Mermaid提前提高R1 Node下限；内容/证据摘要保留原始字节，不做NFC/行尾隐藏归一化。研究探测结果用于选型，不等于产品兼容性已验证。

## 必须验证与重新决策条件

R1用02A/L01真实资源验证Schema/AST/章节与路径安全，锁定实际依赖版本；R2验证Codex项目发现、完整依赖和独立review；R3实际产出各一课完整Markdown并通过专项门禁；R5核实组件可用、两Adapter语义保留、独立HTML/附件/离线/浏览器与确定性。

若普通Markdown+manifest无法无损表达真实课程的必要语义，先提供具体失败样例，再提出最小directive变更；若两Adapter出现真实重复，再提取共享渲染模块。不能仅凭未来可能需要推翻当前轻量选择。
