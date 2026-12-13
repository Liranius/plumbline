# Plumbline

[English](README.md) · [中文快速开始](docs/quickstart.zh-CN.md) · [Quick start](docs/quickstart.md)

Plumbline 帮助开发者和编程助手确认工程检查到底覆盖了哪些测试。第一个样例是一个 Vue 计数器。两套 Chromium 测试都能通过，其中一套仍会放过类型错误和独占用例。

## 试用只读诊断

准备 Node.js 24.21.0 和 Git，在仓库根目录运行

```sh
node skills/engineering-standards/scripts/inspect.mjs examples/dual-suite --summary zh
```

在键盘套件下查找 `typescript, eslint, forbidOnly`。诊断无需安装项目依赖。[快速开始](docs/quickstart.zh-CN.md)会引导你复现漏检，在临时副本中应用[最小修复](verification/cover-keyboard.patch)，再用两套测试验证生产构建。

## 存量工程接入

对照 [Vue 单包](examples/existing-single/)和 [Nx 工作区](examples/existing-nx/)。[存量工程快速开始](docs/quickstart.zh-CN.md#existing-projects)展示如何核对独立 Nx 目标、应用漏声明的依赖和既有知识标识。三种布局各执行两遍接入，比较文件、Git 索引、工作区状态及 HEAD。

## 适用范围

- [样例](examples/dual-suite/)使用 Vue 3、Vite、TypeScript 和 pnpm workspace，有意保留检查缺口。
- 诊断读取文件和 Git 元数据，能追踪显式 Nx 目标。插件推断和动态配置仍需人工复核。
- [故障复验](verification/dual-suite.mjs)和[存量接入复验](verification/existing.mjs)只在内置样例的临时副本中执行，不接受外部项目路径。

当前交付独立样例和诊断脚本，运行时无需预装 Agent Skill 或知识服务。参见 [MIT 许可](LICENSE)与[素材来源](THIRD_PARTY_NOTICES.md)。
