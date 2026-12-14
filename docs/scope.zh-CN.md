# 适用范围

[English](scope.md) · [快速开始](quickstart.zh-CN.md) · [验收示例](acceptance.zh-CN.md) · [发布清单](release-candidate.zh-CN.md)

Plumbline 面向仓库治理，以及使用 Vite、TypeScript 和 pnpm 的 Vue 3 应用。[工程规范](../standards/README.md)定义要求等级，[条款映射](standards-map.md)列出相应指导和检查。请分别记录是否适用、如何配置、实际执行结果。

| 任务 | 支持的做法 | 使用边界 |
| --- | --- | --- |
| 诊断自己的仓库 | 将目录传给 [inspect.mjs](../skills/engineering-standards/scripts/inspect.mjs)，读取文件和 Git 元数据，向标准输出写入摘要或 JSON | 不安装依赖、不执行配置代码、不修复、不跑测试。分享前检查本地路径、仓库名及 Git 元数据 |
| 接入存量工程 | 逐项复核发现，选定改动后合并到现有策略，保留历史、项目标识和无关工作 | 自动修复与故障注入只接受内置样例，在一次性副本中执行 |
| 新建工程 | 用[安装后的生成器](distribution.zh-CN.md)创建单包、pnpm 工作区或 Nx 工作区 | 目标应为新目录、空目录或只含 `.git` 的目录。先复核首份锁文件，再冻结安装 |
| 延续项目知识 | 核对绑定、决定来源和 Git 祖先关系。另行启用[真实服务与读回](new-projects.zh-CN.md) | 本地检查无法证明宿主会自动发现配置、自动收录或长期召回 |

## 需要人工复核的地方

- 静态诊断追踪显式的 Playwright 调用和 Nx 目标。类型检查追踪显式 CI 命令及根脚本 `check`、`type-check`、`typecheck`、`check:types`、`ci:types`，包括常见别名和 pnpm 过滤调用。自定义入口、ESLint 覆盖、插件推断、计算路径、过滤器、冲突与 CI 条件还需结合实际项目图和日志复核。仅有工作流文件无法证明远端执行通过或合并限制生效。
- 依赖检查将应用 `src/` 下常见的字面量导入与自身清单对照。计算导入、自定义别名和其他源码目录需要另查。Nx 混合仓样例保留后端任务，不评价后端框架接入情况。
- 保留[规范中的采用要求](standards-map.md)，包括 Lefthook 与 commitlint。允许等价实现的条款需要记录覆盖、失败传播和恢复证据。即使静态摘要没有提示，未完成项也应单列。
- React、SSR、后端专项、部署、其他 Agent 适配和长期效果不在本次候选范围内。中英文指南覆盖使用和验收，规范、Skill 正文与生成工程说明以中文为主。

## 需要安装什么

只读诊断需要 Git 和 Node.js 24.21.0。打包另需 Python 3.10+，工程检查需要 pnpm 12.4.2，浏览器验收需要匹配的 Chromium 和系统库。首次下载需要联网。常规检查无需 Basic Memory、uv、可选的上游技能或已登录的 Codex CLI。

[许可清单](../THIRD_PARTY_NOTICES.md)分别列出自有 MIT 材料、CC BY 4.0 规范与三份 AGPL 派生 schema。再分发前请核对这些文件。项目方自行决定其自有代码的授权。
