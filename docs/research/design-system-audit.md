# Learning Design System 当前接入条件

审计日期：2026-12-08。快照：[main / b6bd6562e7a12f43fcbdeaf56a452588b1b16adb02f4b19b730ca682a20288c0](https://github.com/linko-zhao/learning-design-system/tree/b6bd6562e7a12f43fcbdeaf56a452588b1b16adb02f4b19b730ca682a20288c0)。SHA 作为不透明版本标识使用，不假设固定长度。

## 已有实现与规划分开

依据 [README](https://github.com/linko-zhao/learning-design-system/blob/b6bd6562e7a12f43fcbdeaf56a452588b1b16adb02f4b19b730ca682a20288c0/README.md)、[architecture](https://github.com/linko-zhao/learning-design-system/blob/b6bd6562e7a12f43fcbdeaf56a452588b1b16adb02f4b19b730ca682a20288c0/docs/architecture.md)、[AGENTS](https://github.com/linko-zhao/learning-design-system/blob/b6bd6562e7a12f43fcbdeaf56a452588b1b16adb02f4b19b730ca682a20288c0/AGENTS.md)：当前是 R0/R1、v0.1.0 基础草稿，只实现 Foundations，不是完整组件系统或正式课程接入。

已存在：Token JSON、生成的 tokens.css、foundations.css、Showcase 模板与离线 HTML、确定性 build/check 脚本。Node.js 22+，无 npm 运行依赖。Figure、Source、Evidence、Handout、Review、State Track、Workbench 是后续计划，不能作为已交付接口。

## 对 Toolkit 的约束

[集成方案](https://github.com/linko-zhao/learning-design-system/blob/b6bd6562e7a12f43fcbdeaf56a452588b1b16adb02f4b19b730ca682a20288c0/docs/integration.md)明确 Release + Vendor + Build-time Inline：固定版本、摘要和来源，项目构建器内嵌 CSS/JS/SVG，运行时无 CDN、字体和共享仓库请求。历史 HTML 不自动更新。不统一课程 manifest、专业模型、知识组织或发布流程。

Toolkit 因而只定义内容语义及 renderer 输入/输出；UI 组件和可访问性行为归设计系统；订单与 Runtime 实验行为归课程仓库。R1–R3 Markdown 生产不依赖设计系统。R5 不能仅凭版本号开始，需核验实际组件、离线资源和共享验收记录。

## 路线及对接点

[路线](https://github.com/linko-zhao/learning-design-system/blob/b6bd6562e7a12f43fcbdeaf56a452588b1b16adb02f4b19b730ca682a20288c0/docs/roadmap.md)：R2 基础布局/控件，R3 教学/图解/工作台表现，R4 双项目隔离验证，R5 综合验收与 Release 准备，R6 才正式迁移。

已查询开放 Issues：[总跟踪 #1](https://github.com/linko-zhao/learning-design-system/issues/1)、[Figure #8](https://github.com/linko-zhao/learning-design-system/issues/8)、[教学组件 #10](https://github.com/linko-zhao/learning-design-system/issues/10)、[Workbench #11](https://github.com/linko-zhao/learning-design-system/issues/11)、[回归 #13](https://github.com/linko-zhao/learning-design-system/issues/13)、[版本资源 #14](https://github.com/linko-zhao/learning-design-system/issues/14)、[MBI #15](https://github.com/linko-zhao/learning-design-system/issues/15)、[MAR #16](https://github.com/linko-zhao/learning-design-system/issues/16)、[最终验收 #17](https://github.com/linko-zhao/learning-design-system/issues/17)。开放任务不等于实现存在。

## 未验证

本次阅读文档与 Issue 元数据，未修改设计系统、运行其构建或重新做浏览器验收；不据此宣称视觉/离线质量通过。GitHub API 有间歇 EOF，失败请求重试后才引用成功读取的材料；不把读取失败当文件不存在。
