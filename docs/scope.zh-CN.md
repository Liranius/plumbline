# 适用范围

[English](scope.md) · [快速开始](quickstart.zh-CN.md) · [安装指南](distribution.zh-CN.md)

主动调用 `$engineering-standards`，让助手按[工程规范](../standards/README.md)处理仓库治理和使用 Vite、TypeScript、pnpm 的 Vue 3 应用。[条款映射](standards-map.md)说明适用条件和要求等级。

| 任务 | 支持的做法 | 使用边界 |
| --- | --- | --- |
| [接入已有项目](quickstart.zh-CN.md#adopt) | 让助手核对约定和已批准例外，按授权范围逐项合并并验证 | 保留业务、历史、项目身份和无关改动。混合仓库只处理治理和 Vue 部分，保留后端任务 |
| [新建项目](quickstart.zh-CN.md#new-project) | 让助手预览并创建单包、pnpm 工作区或 Nx 工程 | 目标应为新目录、空目录或只含 `.git` 的目录。先复核首份锁文件，再冻结安装 |
| [只读检查](quickstart.zh-CN.md#your-project) | 让助手读取项目文件和 Git 元数据，按影响标注依据和未知项 | 不安装依赖、不执行配置代码、不修改文件、不跑项目测试。分享前核对本地路径、仓库名和 Git 信息 |
| [延续项目决定](quickstart.zh-CN.md#knowledge) | 核对项目身份、决定来源和复查条件 | 本地记录无法保证宿主自动发现、自动收录或长期召回 |

## 需要人工复核的地方

- 静态诊断追踪显式的 Playwright 调用和 Nx 目标。类型检查追踪显式 CI 命令及根脚本 `check`、`type-check`、`typecheck`、`check:types`、`ci:types`，包括常见别名和 pnpm 过滤调用。自定义入口、ESLint 覆盖、插件推断、计算路径、过滤器、冲突与 CI 条件还需结合实际项目图和日志复核。仅有工作流文件无法证明远端执行通过或合并限制生效。
- 依赖检查将应用 `src/` 下常见的字面量导入与自身清单对照。计算导入、自定义别名和其他源码目录需要另查。Nx 混合仓样例保留后端任务，不评价后端框架接入情况。
- 保留[规范中的采用要求](standards-map.md)，包括 Lefthook 与 commitlint。允许等价实现的条款需要记录覆盖、失败传播和恢复证据。即使静态摘要没有提示，未完成项也应单列。
- React、SSR、后端专项、部署、其他助手的全面适配和长期效果不在本次候选范围内。中英文指南覆盖使用和验收，规范、Skill 正文与生成工程说明以中文为主。

<a id="requirements"></a>

## 需要安装什么

使用工程 Skill 需要 Git 和 Node.js 24.21.0。工程检查需要 pnpm 12.4.2，浏览器验收需要匹配的 Chromium 和系统库。首次下载需要联网。常规检查无需 Basic Memory、uv、可选的上游技能或已登录的 Codex CLI。

[许可清单](../THIRD_PARTY_NOTICES.md)分别列出自有 MIT 材料、CC BY 4.0 规范与三份 AGPL 派生 schema。再分发前请核对这些文件。项目方自行决定其自有代码的授权。
